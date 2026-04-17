import React, { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { ClipboardList, Download, FileSpreadsheet } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/types';

interface RekapSiswa {
  id: string;
  full_name: string;
  nis: string;
  hadir: number;
  izin: number;
  sakit: number;
  alpha: number;
  total: number;
  percentage: number;
}

const RekapAbsensiPage: React.FC = () => {
  const { role, user, profile } = useAuth();
  const [kelasList, setKelasList] = useState<Tables<'kelas'>[]>([]);
  const [selectedKelas, setSelectedKelas] = useState('');
  const [rekap, setRekap] = useState<RekapSiswa[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchKelas = async () => {
      const { data } = await supabase.from('kelas').select('id, nama').is('deleted_at', null).order('nama');
      setKelasList(data || []);
      // Auto-select for siswa
      if (role === 'siswa' && profile?.kelas_id) setSelectedKelas(profile.kelas_id);
    };
    fetchKelas();
  }, [role, profile]);

  useEffect(() => {
    if (!selectedKelas) return;
    setLoading(true);

    const fetchRekap = async () => {
      // Get all students in class
      const { data: siswa } = await supabase
        .from('profiles')
        .select('id, full_name, nis')
        .eq('kelas_id', selectedKelas)
        .is('deleted_at', null)
        .order('full_name');

      if (!siswa?.length) { setRekap([]); setLoading(false); return; }

      // Get attendance for these students
      const ids = siswa.map(s => s.id);
      const { data: absensi } = await supabase
        .from('absensi_harian')
        .select('siswa_id, status')
        .in('siswa_id', ids)
        .eq('kelas_id', selectedKelas);

      const counts: Record<string, { hadir: number; izin: number; sakit: number; alpha: number }> = {};
      ids.forEach(id => { counts[id] = { hadir: 0, izin: 0, sakit: 0, alpha: 0 }; });
      (absensi || []).forEach(a => {
        if (counts[a.siswa_id] && a.status in counts[a.siswa_id]) {
          counts[a.siswa_id][a.status as keyof typeof counts[string]]++;
        }
      });

      const result: RekapSiswa[] = siswa.map(s => {
        const c = counts[s.id];
        const total = c.hadir + c.izin + c.sakit + c.alpha;
        return {
          id: s.id,
          full_name: s.full_name,
          nis: s.nis || '-',
          ...c,
          total,
          percentage: total > 0 ? Math.round((c.hadir / total) * 100) : 0,
        };
      });

      setRekap(result);
      setLoading(false);
    };

    fetchRekap();
  }, [selectedKelas]);

  const exportCSV = () => {
    if (rekap.length === 0) return;
    const header = 'No,Nama,NIS,Hadir,Izin,Sakit,Alpha,Total,Persentase\n';
    const rows = rekap.map((r, i) => `${i + 1},${r.full_name},${r.nis},${r.hadir},${r.izin},${r.sakit},${r.alpha},${r.total},${r.percentage}%`).join('\n');
    const blob = new Blob(['\ufeff' + header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url;
    a.download = `rekap-absensi-${new Date().toISOString().split('T')[0]}.csv`;
    a.click(); URL.revokeObjectURL(url);
  };

  const exportExcel = () => {
    if (rekap.length === 0) return;
    let html = '<html><head><meta charset="utf-8"></head><body><h2>Rekap Absensi</h2>';
    html += '<table border="1" style="border-collapse:collapse"><tr><th>No</th><th>Nama</th><th>NIS</th><th>Hadir</th><th>Izin</th><th>Sakit</th><th>Alpha</th><th>Total</th><th>%</th></tr>';
    rekap.forEach((r, i) => { html += `<tr><td>${i+1}</td><td>${r.full_name}</td><td>${r.nis}</td><td>${r.hadir}</td><td>${r.izin}</td><td>${r.sakit}</td><td>${r.alpha}</td><td>${r.total}</td><td>${r.percentage}%</td></tr>`; });
    html += '</table></body></html>';
    const blob = new Blob([html], { type: 'application/vnd.ms-excel' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url;
    a.download = `rekap-absensi-${new Date().toISOString().split('T')[0]}.xls`;
    a.click(); URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h2 className="text-2xl font-bold text-foreground flex items-center gap-2">
          <ClipboardList className="w-6 h-6" /> Rekap Absensi
        </h2>
        <div className="flex gap-2 flex-wrap">
          {role !== 'siswa' && (
            <Select value={selectedKelas} onValueChange={setSelectedKelas}>
              <SelectTrigger className="w-48"><SelectValue placeholder="Pilih kelas" /></SelectTrigger>
              <SelectContent>{kelasList.map(k => <SelectItem key={k.id} value={k.id}>{k.nama}</SelectItem>)}</SelectContent>
            </Select>
          )}
          <Button variant="outline" size="sm" onClick={exportCSV} disabled={rekap.length === 0}>
            <Download className="w-4 h-4 mr-1" /> CSV
          </Button>
          <Button variant="outline" size="sm" onClick={exportExcel} disabled={rekap.length === 0}>
            <FileSpreadsheet className="w-4 h-4 mr-1" /> Excel
          </Button>
        </div>
      </div>

      {selectedKelas && (
        <div className="glass-card p-4">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>No</TableHead>
                <TableHead>Nama</TableHead>
                <TableHead>NIS</TableHead>
                <TableHead className="text-center">Hadir</TableHead>
                <TableHead className="text-center">Izin</TableHead>
                <TableHead className="text-center">Sakit</TableHead>
                <TableHead className="text-center">Alpha</TableHead>
                <TableHead className="text-center">Total</TableHead>
                <TableHead>Persentase</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={9} className="text-center text-muted-foreground">Memuat...</TableCell></TableRow>
              ) : rekap.length === 0 ? (
                <TableRow><TableCell colSpan={9} className="text-center text-muted-foreground">Tidak ada data</TableCell></TableRow>
              ) : rekap.map((r, i) => (
                <TableRow key={r.id}>
                  <TableCell>{i + 1}</TableCell>
                  <TableCell className="font-medium">{r.full_name}</TableCell>
                  <TableCell className="font-mono text-muted-foreground">{r.nis}</TableCell>
                  <TableCell className="text-center"><Badge className="bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400">{r.hadir}</Badge></TableCell>
                  <TableCell className="text-center"><Badge className="bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400">{r.izin}</Badge></TableCell>
                  <TableCell className="text-center"><Badge className="bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400">{r.sakit}</Badge></TableCell>
                  <TableCell className="text-center"><Badge className="bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400">{r.alpha}</Badge></TableCell>
                  <TableCell className="text-center font-semibold">{r.total}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Progress value={r.percentage} className="flex-1 h-2" />
                      <span className={`text-sm font-semibold ${r.percentage >= 80 ? 'text-emerald-600' : r.percentage >= 60 ? 'text-amber-600' : 'text-red-600'}`}>
                        {r.percentage}%
                      </span>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
};

export default RekapAbsensiPage;
