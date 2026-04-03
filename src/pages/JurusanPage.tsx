import React, { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Plus, Pencil, Trash2, Search } from 'lucide-react';
import { toast } from 'sonner';

interface Jurusan {
  id: string;
  kode: string;
  nama: string;
  deskripsi: string | null;
}

const JurusanPage: React.FC = () => {
  const [data, setData] = useState<Jurusan[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Jurusan | null>(null);
  const [form, setForm] = useState({ kode: '', nama: '', deskripsi: '' });

  const fetchData = async () => {
    const { data, error } = await supabase
      .from('jurusan')
      .select('*')
      .is('deleted_at', null)
      .order('kode');
    if (error) toast.error('Gagal memuat data jurusan');
    else setData(data || []);
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, []);

  const handleSubmit = async () => {
    if (!form.kode || !form.nama) { toast.error('Kode dan Nama wajib diisi'); return; }
    
    if (editing) {
      const { error } = await supabase.from('jurusan').update({ kode: form.kode, nama: form.nama, deskripsi: form.deskripsi || null }).eq('id', editing.id);
      if (error) toast.error('Gagal mengupdate: ' + error.message);
      else toast.success('Jurusan berhasil diupdate');
    } else {
      const { error } = await supabase.from('jurusan').insert({ kode: form.kode, nama: form.nama, deskripsi: form.deskripsi || null });
      if (error) toast.error('Gagal menambahkan: ' + error.message);
      else toast.success('Jurusan berhasil ditambahkan');
    }
    setDialogOpen(false);
    setEditing(null);
    setForm({ kode: '', nama: '', deskripsi: '' });
    fetchData();
  };

  const handleDelete = async (id: string) => {
    // Soft delete
    const { error } = await supabase.from('jurusan').update({ deleted_at: new Date().toISOString() }).eq('id', id);
    if (error) toast.error('Gagal menghapus');
    else { toast.success('Jurusan dihapus'); fetchData(); }
  };

  const openEdit = (item: Jurusan) => {
    setEditing(item);
    setForm({ kode: item.kode, nama: item.nama, deskripsi: item.deskripsi || '' });
    setDialogOpen(true);
  };

  const openAdd = () => {
    setEditing(null);
    setForm({ kode: '', nama: '', deskripsi: '' });
    setDialogOpen(true);
  };

  const filtered = data.filter(d => d.nama.toLowerCase().includes(search.toLowerCase()) || d.kode.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-foreground">Data Jurusan</h2>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={openAdd} className="gradient-admin text-primary-foreground"><Plus className="w-4 h-4 mr-2" /> Tambah Jurusan</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>{editing ? 'Edit' : 'Tambah'} Jurusan</DialogTitle></DialogHeader>
            <div className="space-y-4">
              <div><Label>Kode</Label><Input value={form.kode} onChange={e => setForm({...form, kode: e.target.value})} placeholder="RPL" /></div>
              <div><Label>Nama</Label><Input value={form.nama} onChange={e => setForm({...form, nama: e.target.value})} placeholder="Rekayasa Perangkat Lunak" /></div>
              <div><Label>Deskripsi</Label><Input value={form.deskripsi} onChange={e => setForm({...form, deskripsi: e.target.value})} placeholder="Deskripsi jurusan" /></div>
              <Button onClick={handleSubmit} className="w-full">{editing ? 'Update' : 'Simpan'}</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="glass-card p-4">
        <div className="relative mb-4">
          <Search className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
          <Input className="pl-10" placeholder="Cari jurusan..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Kode</TableHead>
              <TableHead>Nama</TableHead>
              <TableHead>Deskripsi</TableHead>
              <TableHead className="w-24">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={4} className="text-center text-muted-foreground">Memuat...</TableCell></TableRow>
            ) : filtered.length === 0 ? (
              <TableRow><TableCell colSpan={4} className="text-center text-muted-foreground">Tidak ada data</TableCell></TableRow>
            ) : filtered.map(item => (
              <TableRow key={item.id}>
                <TableCell className="font-mono font-medium">{item.kode}</TableCell>
                <TableCell>{item.nama}</TableCell>
                <TableCell className="text-muted-foreground">{item.deskripsi || '-'}</TableCell>
                <TableCell>
                  <div className="flex gap-1">
                    <Button size="icon" variant="ghost" onClick={() => openEdit(item)}><Pencil className="w-4 h-4" /></Button>
                    <Button size="icon" variant="ghost" className="text-destructive" onClick={() => handleDelete(item.id)}><Trash2 className="w-4 h-4" /></Button>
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

export default JurusanPage;
