import React, { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Plus, CheckCircle, XCircle, Clock } from 'lucide-react';
import { toast } from 'sonner';
import type { Tables } from '@/integrations/supabase/types';

const statusIcons: Record<string, React.ReactNode> = {
  pending: <Clock className="w-4 h-4 text-amber-500" />,
  approved: <CheckCircle className="w-4 h-4 text-emerald-500" />,
  rejected: <XCircle className="w-4 h-4 text-red-500" />,
};

const statusBadge: Record<string, string> = {
  pending: 'bg-amber-100 text-amber-800',
  approved: 'bg-emerald-100 text-emerald-800',
  rejected: 'bg-red-100 text-red-800',
};

const PerizinanPage: React.FC = () => {
  const { user, role, profile } = useAuth();
  const [data, setData] = useState<(Tables<'izin'> & { siswa?: { full_name: string, nis: string | null } | null, kelas?: { nama: string } | null, approver?: { full_name: string } | null })[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState({ tipe: 'izin', tanggal_mulai: '', tanggal_selesai: '', alasan: '' });

  const fetchData = React.useCallback(async () => {
    let query = supabase.from('izin')
      .select('*, siswa:siswa_id(full_name, nis), kelas:kelas_id(nama), approver:approved_by(full_name)')
      .order('created_at', { ascending: false });

    // Siswa hanya lihat miliknya
    if (role === 'siswa' && user) query = query.eq('siswa_id', user.id);
    
    const { data, error } = await query;
    if (error) toast.error('Gagal memuat data');
    setData(data || []);
    setLoading(false);
  }, [role, user]);

  useEffect(() => { fetchData(); }, [fetchData]);

  // Realtime subscription
  useEffect(() => {
    const channel = supabase.channel('izin-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'izin' }, () => fetchData())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [fetchData]);

  const handleSubmit = async () => {
    if (!form.tanggal_mulai || !form.tanggal_selesai || !form.alasan) { toast.error('Semua field wajib diisi'); return; }
    if (!user || !profile?.kelas_id) { toast.error('Kelas belum terdaftar'); return; }

    const { data: tahun } = await supabase.from('tahun_ajaran').select('id').eq('is_active', true).single();
    if (!tahun) { toast.error('Tidak ada tahun ajaran aktif'); return; }

    const { error } = await supabase.from('izin').insert({
      siswa_id: user.id,
      kelas_id: profile.kelas_id,
      tipe: form.tipe,
      tanggal_mulai: form.tanggal_mulai,
      tanggal_selesai: form.tanggal_selesai,
      alasan: form.alasan,
      tahun_ajaran_id: tahun.id,
    });

    if (error) toast.error('Gagal: ' + error.message);
    else { toast.success('Izin berhasil diajukan'); setDialogOpen(false); fetchData(); }
  };

  const handleApproval = async (id: string, status: 'approved' | 'rejected') => {
    const { error } = await supabase.from('izin').update({
      status,
      approved_by: user?.id,
      approved_at: new Date().toISOString(),
    }).eq('id', id);
    if (error) toast.error('Gagal: ' + error.message);
    else { toast.success(`Izin ${status === 'approved' ? 'disetujui' : 'ditolak'}`); fetchData(); }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-foreground">Perizinan</h2>
        {role === 'siswa' && (
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild><Button className="gradient-siswa text-primary-foreground"><Plus className="w-4 h-4 mr-2" /> Ajukan Izin</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Ajukan Izin / Sakit</DialogTitle></DialogHeader>
              <div className="space-y-4">
                <div><Label>Tipe</Label>
                  <Select value={form.tipe} onValueChange={v => setForm({...form, tipe: v})}><SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent><SelectItem value="izin">Izin</SelectItem><SelectItem value="sakit">Sakit</SelectItem></SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div><Label>Tanggal Mulai</Label><Input type="date" value={form.tanggal_mulai} onChange={e => setForm({...form, tanggal_mulai: e.target.value})} /></div>
                  <div><Label>Tanggal Selesai</Label><Input type="date" value={form.tanggal_selesai} onChange={e => setForm({...form, tanggal_selesai: e.target.value})} /></div>
                </div>
                <div><Label>Alasan</Label><Textarea value={form.alasan} onChange={e => setForm({...form, alasan: e.target.value})} placeholder="Tuliskan alasan izin..." /></div>
                <Button onClick={handleSubmit} className="w-full">Kirim Pengajuan</Button>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </div>

      <div className="glass-card p-4">
        <Table>
          <TableHeader>
            <TableRow>
              {role !== 'siswa' && <TableHead>Siswa</TableHead>}
              <TableHead>Kelas</TableHead>
              <TableHead>Tipe</TableHead>
              <TableHead>Tanggal</TableHead>
              <TableHead>Alasan</TableHead>
              <TableHead>Status</TableHead>
              {(role === 'guru' || role === 'admin') && <TableHead>Aksi</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground">Memuat...</TableCell></TableRow>
            : data.length === 0 ? <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground">Tidak ada data</TableCell></TableRow>
            : data.map(item => (
              <TableRow key={item.id}>
                {role !== 'siswa' && <TableCell className="font-medium">{item.siswa?.full_name || '-'}</TableCell>}
                <TableCell>{item.kelas?.nama || '-'}</TableCell>
                <TableCell><Badge variant="outline" className="capitalize">{item.tipe}</Badge></TableCell>
                <TableCell className="text-sm">{item.tanggal_mulai} s/d {item.tanggal_selesai}</TableCell>
                <TableCell className="text-sm text-muted-foreground max-w-48 truncate">{item.alasan}</TableCell>
                <TableCell><Badge className={statusBadge[item.status]}>{statusIcons[item.status]} <span className="ml-1 capitalize">{item.status}</span></Badge></TableCell>
                {(role === 'guru' || role === 'admin') && (
                  <TableCell>
                    {item.status === 'pending' && (
                      <div className="flex gap-1">
                        <Button size="sm" variant="outline" className="text-emerald-600" onClick={() => handleApproval(item.id, 'approved')}><CheckCircle className="w-4 h-4" /></Button>
                        <Button size="sm" variant="outline" className="text-red-600" onClick={() => handleApproval(item.id, 'rejected')}><XCircle className="w-4 h-4" /></Button>
                      </div>
                    )}
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
};

export default PerizinanPage;
