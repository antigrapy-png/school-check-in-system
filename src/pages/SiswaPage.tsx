import React, { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Plus, Pencil, GraduationCap } from 'lucide-react';
import SearchInput from '@/components/common/SearchInput';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import PageHeader from '@/components/common/PageHeader';
import { toast } from 'sonner';
import type { Tables } from '@/integrations/supabase/types';

const SiswaPage: React.FC = () => {
  const [data, setData] = useState<(Tables<'profiles'> & { kelas?: { nama: string } | null, jurusan?: { kode: string, nama: string } | null })[]>([]);
  const [kelasList, setKelasList] = useState<Tables<'kelas'>[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterKelas, setFilterKelas] = useState('all');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Tables<'profiles'> | null>(null);
  const [form, setForm] = useState({ full_name: '', nis: '', kelas_id: '', password: '' });

  const fetchData = async () => {
    const [kelasRes, rolesRes] = await Promise.all([
      supabase.from('kelas').select('id, nama').is('deleted_at', null).order('nama'),
      supabase.from('user_roles').select('user_id').eq('role', 'siswa'),
    ]);

    setKelasList(kelasRes.data || []);

    if (!rolesRes.data?.length) { setData([]); setLoading(false); return; }

    const userIds = rolesRes.data.map(r => r.user_id);
    const { data: profiles } = await supabase
      .from('profiles')
      .select('*, kelas:kelas_id(nama), jurusan:jurusan_id(kode, nama)')
      .in('id', userIds)
      .is('deleted_at', null)
      .order('full_name');

    setData(profiles || []);
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, []);

  const handleSubmit = async () => {
    if (!form.full_name || !form.nis) { toast.error('Nama dan NIS wajib diisi'); return; }

    if (editing) {
      const { error } = await supabase.from('profiles')
        .update({ full_name: form.full_name, nis: form.nis, kelas_id: form.kelas_id || null })
        .eq('id', editing.id);
      if (error) toast.error('Gagal: ' + error.message);
      else toast.success('Data siswa diupdate');
    } else {
      if (!form.password || form.password.length < 6) { toast.error('Password minimal 6 karakter'); return; }

      const email = `siswa_${form.nis}@sekolah.local`;
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email,
        password: form.password,
        options: { data: { full_name: form.full_name } },
      });

      if (authError) { toast.error('Gagal membuat akun: ' + authError.message); return; }
      if (!authData.user) { toast.error('Gagal membuat user'); return; }

      await supabase.from('profiles').update({
        full_name: form.full_name,
        nis: form.nis,
        kelas_id: form.kelas_id || null,
      }).eq('id', authData.user.id);

      await supabase.from('user_roles').insert({
        user_id: authData.user.id,
        role: 'siswa',
      });

      toast.success('Siswa berhasil ditambahkan');
    }

    setDialogOpen(false);
    setEditing(null);
    setForm({ full_name: '', nis: '', kelas_id: '', password: '' });
    fetchData();
  };

  const handleDelete = async (id: string) => {
    await supabase.from('profiles').update({ deleted_at: new Date().toISOString() }).eq('id', id);
    toast.success('Siswa dihapus');
    fetchData();
  };

  const openEdit = (item: (Tables<'profiles'> & { kelas?: { nama: string } | null, jurusan?: { kode: string, nama: string } | null })) => {
    setEditing(item);
    setForm({ full_name: item.full_name, nis: item.nis || '', kelas_id: item.kelas_id || '', password: '' });
    setDialogOpen(true);
  };

  const filtered = data.filter(d => {
    const matchSearch = d.full_name?.toLowerCase().includes(search.toLowerCase()) ||
      d.nis?.toLowerCase().includes(search.toLowerCase());
    const matchKelas = filterKelas === 'all' || d.kelas_id === filterKelas;
    return matchSearch && matchKelas;
  });

  return (
    <div className="space-y-4">
      <PageHeader
        title="Data Siswa"
        icon={<GraduationCap className="w-6 h-6" />}
        action={
          <Button onClick={() => { setEditing(null); setForm({ full_name: '', nis: '', kelas_id: '', password: '' }); setDialogOpen(true); }} className="gradient-siswa text-primary-foreground">
            <Plus className="w-4 h-4 mr-2" /> Tambah Siswa
          </Button>
        }
      />

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editing ? 'Edit' : 'Tambah'} Siswa</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div><Label>Nama Lengkap</Label><Input value={form.full_name} onChange={e => setForm({ ...form, full_name: e.target.value })} placeholder="Nama siswa" /></div>
            <div><Label>NIS</Label><Input value={form.nis} onChange={e => setForm({ ...form, nis: e.target.value })} placeholder="12345" /></div>
            <div>
              <Label>Kelas</Label>
              <Select value={form.kelas_id} onValueChange={v => setForm({ ...form, kelas_id: v })}>
                <SelectTrigger><SelectValue placeholder="Pilih kelas" /></SelectTrigger>
                <SelectContent>{kelasList.map(k => <SelectItem key={k.id} value={k.id}>{k.nama}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            {!editing && (
              <div><Label>Password</Label><Input type="password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} placeholder="Min. 6 karakter" /></div>
            )}
            <Button onClick={handleSubmit} className="w-full">{editing ? 'Update' : 'Simpan'}</Button>
          </div>
        </DialogContent>
      </Dialog>

      <div className="glass-card p-4">
        <div className="flex gap-2 mb-4 flex-wrap">
          <div className="flex-1 min-w-[200px]"><SearchInput value={search} onChange={setSearch} placeholder="Cari siswa..." /></div>
          <Select value={filterKelas} onValueChange={setFilterKelas}>
            <SelectTrigger className="w-48"><SelectValue placeholder="Filter kelas" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua Kelas</SelectItem>
              {kelasList.map(k => <SelectItem key={k.id} value={k.id}>{k.nama}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="text-sm text-muted-foreground mb-2">Total: {filtered.length} siswa</div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>No</TableHead>
              <TableHead>Nama</TableHead>
              <TableHead>NIS</TableHead>
              <TableHead>Kelas</TableHead>
              <TableHead>Jurusan</TableHead>
              <TableHead className="w-24">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground">Memuat...</TableCell></TableRow>
            ) : filtered.length === 0 ? (
              <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground">Tidak ada data siswa</TableCell></TableRow>
            ) : filtered.map((item, i) => (
              <TableRow key={item.id}>
                <TableCell>{i + 1}</TableCell>
                <TableCell className="font-medium">{item.full_name}</TableCell>
                <TableCell className="font-mono text-muted-foreground">{item.nis || '-'}</TableCell>
                <TableCell>{item.kelas?.nama || <span className="text-muted-foreground italic">Belum diassign</span>}</TableCell>
                <TableCell>{item.jurusan?.kode || '-'}</TableCell>
                <TableCell>
                  <div className="flex gap-1">
                    <Button size="icon" variant="ghost" onClick={() => openEdit(item)}><Pencil className="w-4 h-4" /></Button>
                    <ConfirmDialog onConfirm={() => handleDelete(item.id)} />
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
};

export default SiswaPage;
