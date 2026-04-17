import React, { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import { FileText, Download, TrendingUp, FileSpreadsheet } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/types';

const COLORS = ['hsl(var(--primary))', 'hsl(var(--accent-foreground))', 'hsl(38 92% 50%)', 'hsl(var(--destructive))'];

const LaporanPage: React.FC = () => {
  const { role, user, profile } = useAuth();
  const [kelasList, setKelasList] = useState<Pick<Tables<'kelas'>, 'id' | 'nama'>[]>([]);
  const [selectedKelas, setSelectedKelas] = useState('');
  const [absensiData, setAbsensiData] = useState<(Tables<'absensi_harian'> & { siswa?: { full_name: string, nis: string | null } | null })[]>([]);
  const [summary, setSummary] = useState({ hadir: 0, izin: 0, sakit: 0, alpha: 0 });
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState({ start: '', end: '' });

  useEffect(() => {
    const fetchKelas = async () => {
      if (role === 'guru' && user) {
        // Guru only sees classes they teach
        const { data: jadwal } = await supabase.from('jadwal').select('kelas_id').eq('guru_id', user.id).is('deleted_at', null);
        const kelasIds = [...new Set((jadwal || []).map(j => j.kelas_id))];
        if (kelasIds.length > 0) {
          const { data } = await supabase.from('kelas').select('id, nama').in('id', kelasIds).is('deleted_at', null).order('nama');
          setKelasList(data || []);
        }
      } else if (role === 'siswa' && profile?.kelas_id) {
        setSelectedKelas(profile.kelas_id);
        const { data } = await supabase.from('kelas').select('id, nama').eq('id', profile.kelas_id);
        setKelasList(data || []);
      } else {
        const { data } = await supabase.from('kelas').select('id, nama').is('deleted_at', null).order('nama');
        setKelasList(data || []);
      }
      setLoading(false);
    };
    fetchKelas();
  }, [role, user, profile]);

  useEffect(() => {
    if (!selectedKelas) return;
    const fetchAbsensi = async () => {
      let query = supabase.from('absensi_harian')
        .select('*, siswa:siswa_id(full_name, nis)')
        .eq('kelas_id', selectedKelas)
        .order('tanggal', { ascending: false })
        .limit(500);
      if (dateRange.start) query = query.gte('tanggal', dateRange.start);
      if (dateRange.end) query = query.lte('tanggal', dateRange.end);
      const { data } = await query;
      setAbsensiData(data || []);
      const counts = { hadir: 0, izin: 0, sakit: 0, alpha: 0 };
      (data || []).forEach(d => { if (counts[d.status as keyof typeof counts] !== undefined) counts[d.status as keyof typeof counts]++; });
      setSummary(counts);
    };
    fetchAbsensi();
  }, [selectedKelas, dateRange]);

  const pieData = [
    { name: 'Hadir', value: summary.hadir },
    { name: 'Izin', value: summary.izin },
    { name: 'Sakit', value: summary.sakit },
    { name: 'Alpha', value: summary.alpha },
  ].filter(d => d.value > 0);

  const total = summary.hadir + summary.izin + summary.sakit + summary.alpha;
  const percentage = total > 0 ? ((summary.hadir / total) * 100).toFixed(1) : '0';

  const dateGroups: Record<string, Record<string, number>> = {};
  absensiData.forEach(d => {
    if (!dateGroups[d.tanggal]) dateGroups[d.tanggal] = { hadir: 0, izin: 0, sakit: 0, alpha: 0 };
    dateGroups[d.tanggal][d.status]++;
  });
  const barData = Object.entries(dateGroups).slice(0, 14).reverse().map(([date, counts]) => ({ date: date.slice(5), ...counts }));

  const exportCSV = () => {
    if (absensiData.length === 0) return;
    const header = 'Tanggal,Nama Siswa,NIS,Status\n';
    const rows = absensiData.map(d => `${d.tanggal},${d.siswa?.full_name || ''},${d.siswa?.nis || ''},${d.status}`).join('\n');
    const blob = new Blob(['\ufeff' + header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url;
    a.download = `laporan-absensi-${new Date().toISOString().split('T')[0]}.csv`;
    a.click(); URL.revokeObjectURL(url);
  };

  const exportExcel = () => {
    if (absensiData.length === 0) return;
    // Generate simple HTML table that Excel can open
    let html = '<html><head><meta charset="utf-8"></head><body>';
    html += '<h2>Laporan Absensi</h2>';
    html += `<p>Periode: ${dateRange.start || 'Semua'} - ${dateRange.end || 'Semua'}</p>`;
    html += `<p>Kehadiran: ${percentage}%</p>`;
    html += '<table border="1" style="border-collapse:collapse">';
    html += '<tr><th>No</th><th>Tanggal</th><th>Nama</th><th>NIS</th><th>Status</th></tr>';
    absensiData.forEach((d, i) => {
      html += `<tr><td>${i + 1}</td><td>${d.tanggal}</td><td>${d.siswa?.full_name || ''}</td><td>${d.siswa?.nis || ''}</td><td>${d.status}</td></tr>`;
    });
    html += '</table></body></html>';
    const blob = new Blob([html], { type: 'application/vnd.ms-excel' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url;
    a.download = `laporan-absensi-${new Date().toISOString().split('T')[0]}.xls`;
    a.click(); URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h2 className="text-2xl font-bold text-foreground flex items-center gap-2"><FileText className="w-6 h-6" /> Laporan Absensi</h2>
      </div>

      {/* Filters */}
      <div className="glass-card p-4">
        <div className="flex flex-wrap gap-3 items-end">
          {role !== 'siswa' && (
            <div>
              <label className="text-xs font-medium text-muted-foreground">Kelas</label>
              <Select value={selectedKelas} onValueChange={setSelectedKelas}>
                <SelectTrigger className="w-48"><SelectValue placeholder="Pilih kelas" /></SelectTrigger>
                <SelectContent>{kelasList.map(k => <SelectItem key={k.id} value={k.id}>{k.nama}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          )}
          <div>
            <label className="text-xs font-medium text-muted-foreground">Dari Tanggal</label>
            <input type="date" value={dateRange.start} onChange={e => setDateRange(p => ({ ...p, start: e.target.value }))}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground">Sampai Tanggal</label>
            <input type="date" value={dateRange.end} onChange={e => setDateRange(p => ({ ...p, end: e.target.value }))}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" />
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={exportCSV} disabled={absensiData.length === 0} size="sm">
              <Download className="w-4 h-4 mr-1" /> CSV
            </Button>
            <Button variant="outline" onClick={exportExcel} disabled={absensiData.length === 0} size="sm">
              <FileSpreadsheet className="w-4 h-4 mr-1" /> Excel
            </Button>
          </div>
        </div>
      </div>

      {selectedKelas && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="glass-card p-4 text-center">
              <p className="text-3xl font-bold text-foreground">{percentage}%</p>
              <p className="text-sm text-muted-foreground flex items-center justify-center gap-1"><TrendingUp className="w-4 h-4" /> Kehadiran</p>
            </div>
            {[
              { label: 'Hadir', value: summary.hadir, cls: 'text-primary' },
              { label: 'Izin', value: summary.izin, cls: 'text-accent-foreground' },
              { label: 'Sakit', value: summary.sakit, cls: 'text-foreground' },
              { label: 'Alpha', value: summary.alpha, cls: 'text-destructive' },
            ].map(s => (
              <div key={s.label} className="glass-card p-4 text-center">
                <p className={`text-2xl font-bold ${s.cls}`}>{s.value}</p>
                <p className="text-sm text-muted-foreground">{s.label}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="glass-card p-4">
              <h3 className="font-semibold text-foreground mb-4">Tren Kehadiran Harian</h3>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={barData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" fontSize={12} />
                  <YAxis fontSize={12} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="hadir" fill="hsl(var(--primary))" name="Hadir" stackId="a" />
                  <Bar dataKey="izin" fill="hsl(220 70% 55%)" name="Izin" stackId="a" />
                  <Bar dataKey="sakit" fill="hsl(38 92% 50%)" name="Sakit" stackId="a" />
                  <Bar dataKey="alpha" fill="hsl(var(--destructive))" name="Alpha" stackId="a" />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="glass-card p-4">
              <h3 className="font-semibold text-foreground mb-4">Distribusi Status</h3>
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" outerRadius={80} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                    {pieData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="glass-card p-4">
            <h3 className="font-semibold text-foreground mb-4">Detail Absensi ({absensiData.length} record)</h3>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow><TableHead>Tanggal</TableHead><TableHead>Nama</TableHead><TableHead>NIS</TableHead><TableHead>Status</TableHead></TableRow>
                </TableHeader>
                <TableBody>
                  {absensiData.slice(0, 100).map(item => (
                    <TableRow key={item.id}>
                      <TableCell className="font-mono text-sm">{item.tanggal}</TableCell>
                      <TableCell>{item.siswa?.full_name}</TableCell>
                      <TableCell className="font-mono text-muted-foreground">{item.siswa?.nis || '-'}</TableCell>
                      <TableCell><Badge variant={item.status === 'hadir' ? 'default' : item.status === 'alpha' ? 'destructive' : 'secondary'}>{item.status}</Badge></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default LaporanPage;
