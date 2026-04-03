import React, { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { FileText, Download, TrendingUp } from 'lucide-react';

const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444'];

const LaporanPage: React.FC = () => {
  const [kelasList, setKelasList] = useState<any[]>([]);
  const [selectedKelas, setSelectedKelas] = useState('');
  const [absensiData, setAbsensiData] = useState<any[]>([]);
  const [summary, setSummary] = useState({ hadir: 0, izin: 0, sakit: 0, alpha: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchKelas = async () => {
      const { data } = await supabase.from('kelas').select('id, nama').is('deleted_at', null).order('nama');
      setKelasList(data || []);
      setLoading(false);
    };
    fetchKelas();
  }, []);

  useEffect(() => {
    if (!selectedKelas) return;
    const fetchAbsensi = async () => {
      const { data } = await supabase.from('absensi_harian')
        .select('*, siswa:siswa_id(full_name, nis)')
        .eq('kelas_id', selectedKelas)
        .order('tanggal', { ascending: false })
        .limit(200);
      
      setAbsensiData(data || []);

      // Hitung ringkasan
      const counts = { hadir: 0, izin: 0, sakit: 0, alpha: 0 };
      (data || []).forEach(d => { if (counts[d.status as keyof typeof counts] !== undefined) counts[d.status as keyof typeof counts]++; });
      setSummary(counts);
    };
    fetchAbsensi();
  }, [selectedKelas]);

  const pieData = [
    { name: 'Hadir', value: summary.hadir },
    { name: 'Izin', value: summary.izin },
    { name: 'Sakit', value: summary.sakit },
    { name: 'Alpha', value: summary.alpha },
  ].filter(d => d.value > 0);

  const total = summary.hadir + summary.izin + summary.sakit + summary.alpha;
  const percentage = total > 0 ? ((summary.hadir / total) * 100).toFixed(1) : '0';

  // Group by tanggal untuk bar chart
  const dateGroups: Record<string, Record<string, number>> = {};
  absensiData.forEach(d => {
    if (!dateGroups[d.tanggal]) dateGroups[d.tanggal] = { hadir: 0, izin: 0, sakit: 0, alpha: 0 };
    dateGroups[d.tanggal][d.status]++;
  });
  const barData = Object.entries(dateGroups).slice(0, 14).reverse().map(([date, counts]) => ({ date: date.slice(5), ...counts }));

  // Export CSV
  const exportCSV = () => {
    if (absensiData.length === 0) return;
    const header = 'Tanggal,Nama Siswa,NIS,Status\n';
    const rows = absensiData.map(d => `${d.tanggal},${(d.siswa as any)?.full_name || ''},${(d.siswa as any)?.nis || ''},${d.status}`).join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `laporan-absensi-${selectedKelas}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h2 className="text-2xl font-bold text-foreground flex items-center gap-2"><FileText className="w-6 h-6" /> Laporan Absensi</h2>
        <div className="flex gap-2">
          <Select value={selectedKelas} onValueChange={setSelectedKelas}>
            <SelectTrigger className="w-48"><SelectValue placeholder="Pilih kelas" /></SelectTrigger>
            <SelectContent>{kelasList.map(k => <SelectItem key={k.id} value={k.id}>{k.nama}</SelectItem>)}</SelectContent>
          </Select>
          <Button variant="outline" onClick={exportCSV} disabled={absensiData.length === 0}><Download className="w-4 h-4 mr-2" /> Export CSV</Button>
        </div>
      </div>

      {selectedKelas && (
        <>
          {/* Statistik Ringkasan */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="glass-card p-4 text-center">
              <p className="text-3xl font-bold text-foreground">{percentage}%</p>
              <p className="text-sm text-muted-foreground flex items-center justify-center gap-1"><TrendingUp className="w-4 h-4" /> Kehadiran</p>
            </div>
            {[
              { label: 'Hadir', value: summary.hadir, color: 'text-emerald-600' },
              { label: 'Izin', value: summary.izin, color: 'text-blue-600' },
              { label: 'Sakit', value: summary.sakit, color: 'text-amber-600' },
              { label: 'Alpha', value: summary.alpha, color: 'text-red-600' },
            ].map(s => (
              <div key={s.label} className="glass-card p-4 text-center">
                <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
                <p className="text-sm text-muted-foreground">{s.label}</p>
              </div>
            ))}
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="glass-card p-4">
              <h3 className="font-semibold text-foreground mb-4">Tren Kehadiran Harian</h3>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={barData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" fontSize={12} />
                  <YAxis fontSize={12} />
                  <Tooltip />
                  <Bar dataKey="hadir" fill="#10b981" stackId="a" />
                  <Bar dataKey="izin" fill="#3b82f6" stackId="a" />
                  <Bar dataKey="sakit" fill="#f59e0b" stackId="a" />
                  <Bar dataKey="alpha" fill="#ef4444" stackId="a" />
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

          {/* Tabel Detail */}
          <div className="glass-card p-4">
            <h3 className="font-semibold text-foreground mb-4">Detail Absensi</h3>
            <Table>
              <TableHeader>
                <TableRow><TableHead>Tanggal</TableHead><TableHead>Nama</TableHead><TableHead>NIS</TableHead><TableHead>Status</TableHead></TableRow>
              </TableHeader>
              <TableBody>
                {absensiData.slice(0, 50).map(item => (
                  <TableRow key={item.id}>
                    <TableCell className="font-mono text-sm">{item.tanggal}</TableCell>
                    <TableCell>{(item.siswa as any)?.full_name}</TableCell>
                    <TableCell className="font-mono text-muted-foreground">{(item.siswa as any)?.nis || '-'}</TableCell>
                    <TableCell><Badge className={`${
                      item.status === 'hadir' ? 'bg-emerald-100 text-emerald-800' :
                      item.status === 'izin' ? 'bg-blue-100 text-blue-800' :
                      item.status === 'sakit' ? 'bg-amber-100 text-amber-800' :
                      'bg-red-100 text-red-800'
                    }`}>{item.status}</Badge></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </>
      )}
    </div>
  );
};

export default LaporanPage;
