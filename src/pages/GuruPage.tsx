import React, { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Plus, Pencil, Users, Search } from 'lucide-react';
import SearchInput from '@/components/common/SearchInput';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import PageHeader from '@/components/common/PageHeader';
import { toast } from 'sonner';
import type { Tables } from '@/integrations/supabase/types';

const GuruPage: React.FC = () => {
  const [data, setData] = useState<(Tables<'profiles'> & { kelas?: { nama: string } | null })[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Tables<'profiles'> | null>(null);
  const [form, setForm] = useState({ full_name: '', nip: '', password: '' });

  const fetchData = async () => {
    // Get all profiles that have guru role
    const { data: roles } = await supabase
      .from('user_roles')
      .select('user_id')
      .eq('role', 'guru');

    if (!roles?.length) { setData([]); setLoading(false); return; }

    const userIds = roles.map(r => r.user_id);
    const { data: profiles } = await supabase
      .from('profiles')
      .select('*, kelas:kelas_id(nama)')
      .in('id', userIds)
      .is('deleted_at', null)
      .order('full_name');

    setData(profiles || []);
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, []);

  const handleSubmit = async () => {
    if (!form.full_name || !form.nip) { toast.error('Nama dan NIP wajib diisi'); return; }

    if (editing) {
      const { error } = await supabase.from('profiles')
        .update({ full_name: form.full_name, nip: form.nip })
        .eq('id', editing.id);
      if (error) toast.error('Gagal: ' + error.message);
      else toast.success('Data guru diupdate');
    } else {
      if (!form.password || form.password.length < 6) { toast.error('Password minimal 6 karakter'); return; }

      // Create auth user with email format guru_NIP@sekolah.local
      const email = `guru_${form.nip}@sekolah.local`;
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email,
        password: form.password,
        options: { data: { full_name: form.full_name } },
      });

      if (authError) { toast.error('Gagal membuat akun: ' + authError.message); return; }
      if (!authData.user) { toast.error('Gagal membuat user'); return; }

      // Update profile with NIP
      await supabase.from('profiles').update({ 
        full_name: form.full_name, 
        nip: form.nip 
      }).eq('id', authData.user.id);

      // Assign guru role
      await supabase.from('user_roles').insert({ 
        user_id: authData.user.id, 
        role: 'guru'
      });

      toast.success('Guru berhasil ditambahkan');
    }

    setDialogOpen(false);
    setEditing(null);
    setForm({ full_name: '', nip: '', password: '' });
    fetchData();
  };

  const handleDelete = async (id: string) => {
    await supabase.from('profiles').update({ deleted_at: new Date().toISOString() }).eq('id', id);
    toast.success('Guru dihapus');
    fetchData();
  };

  const openEdit = (item: (Tables<'profiles'> & { kelas?: { nama: string } | null })) => {
    setEditing(item);
    setForm({ full_name: item.full_name, nip: item.nip || '', password: '' });
    setDialogOpen(true);
  };

  const filtered = data.filter(d =>
    d.full_name?.toLowerCase().includes(search.toLowerCase()) ||
    d.nip?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-4">
      <PageHeader
        title="Data Guru"
        icon={<Users className="w-6 h-6" />}
        action={
          <Button onClick={() => { setEditing(null); setForm({ full_name: '', nip: '', password: '' }); setDialogOpen(true); }} className="gradient-guru text-primary-foreground">
            <Plus className="w-4 h-4 mr-2" /> Tambah Guru
          </Button>
        }
      />

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editing ? 'Edit' : 'Tambah'} Guru</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div><Label>Nama Lengkap</Label><Input value={form.full_name} onChange={e => setForm({ ...form, full_name: e.target.value })} placeholder="Nama guru" /></div>
            <div><Label>NIP</Label><Input value={form.nip} onChange={e => setForm({ ...form, nip: e.target.value })} placeholder="198501012010011001" /></div>
            {!editing && (
              <div><Label>Password</Label><Input type="password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} placeholder="Min. 6 karakter" /></div>
            )}
            <Button onClick={handleSubmit} className="w-full">{editing ? 'Update' : 'Simpan'}</Button>
          </div>
        </DialogContent>
      </Dialog>

      <div className="glass-card p-4">
        <div className="mb-4"><SearchInput value={search} onChange={setSearch} placeholder="Cari guru..." /></div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>No</TableHead>
              <TableHead>Nama</TableHead>
              <TableHead>NIP</TableHead>
              <TableHead>Wali Kelas</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="w-24">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground">Memuat...</TableCell></TableRow>
            ) : filtered.length === 0 ? (
              <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground">Tidak ada data guru</TableCell></TableRow>
            ) : filtered.map((item, i) => (
              <TableRow key={item.id}>
                <TableCell>{i + 1}</TableCell>
                <TableCell className="font-medium">{item.full_name}</TableCell>
                <TableCell className="font-mono text-muted-foreground">{item.nip || '-'}</TableCell>
                <TableCell>{item.is_wali_kelas ? <Badge className="bg-guru/10 text-guru">{item.kelas?.nama || 'Ya'}</Badge> : '-'}</TableCell>
                <TableCell><Badge variant="outline" className="text-guru border-guru/30">Aktif</Badge></TableCell>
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

export default GuruPage;
