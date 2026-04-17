import React, { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Plus, Pencil, Trash2, Search } from 'lucide-react';
import { toast } from 'sonner';
import type { Tables } from '@/integrations/supabase/types';

const MapelPage: React.FC = () => {
  const [data, setData] = useState<(Tables<'mapel'> & { jurusan?: { kode: string, nama: string } | null })[]>([]);
  const [jurusanList, setJurusanList] = useState<Tables<'jurusan'>[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Tables<'mapel'> | null>(null);
  const [form, setForm] = useState({ kode: '', nama: '', jurusan_id: '', jam_per_minggu: '2' });

  const fetchData = async () => {
    const [mapelRes, jurusanRes] = await Promise.all([
      supabase.from('mapel').select('*, jurusan:jurusan_id(kode, nama)').is('deleted_at', null).order('kode'),
      supabase.from('jurusan').select('*').is('deleted_at', null).order('kode'),
    ]);
    setData(mapelRes.data || []);
    setJurusanList(jurusanRes.data || []);
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, []);

  const handleSubmit = async () => {
    if (!form.kode || !form.nama) { toast.error('Kode dan Nama wajib diisi'); return; }
    const payload = { kode: form.kode, nama: form.nama, jurusan_id: form.jurusan_id || null, jam_per_minggu: parseInt(form.jam_per_minggu) };

    if (editing) {
      const { error } = await supabase.from('mapel').update(payload).eq('id', editing.id);
      if (error) toast.error('Gagal: ' + error.message); else toast.success('Mapel diupdate');
    } else {
      const { error } = await supabase.from('mapel').insert(payload);
      if (error) toast.error('Gagal: ' + error.message); else toast.success('Mapel ditambahkan');
    }
    setDialogOpen(false); setEditing(null); setForm({ kode: '', nama: '', jurusan_id: '', jam_per_minggu: '2' }); fetchData();
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from('mapel').update({ deleted_at: new Date().toISOString() }).eq('id', id);
    if (error) toast.error('Gagal menghapus'); else { toast.success('Mapel dihapus'); fetchData(); }
  };

  const openEdit = (item: (Tables<'mapel'> & { jurusan?: { kode: string, nama: string } | null })) => {
    setEditing(item);
    setForm({ kode: item.kode, nama: item.nama, jurusan_id: item.jurusan_id || '', jam_per_minggu: String(item.jam_per_minggu) });
    setDialogOpen(true);
  };

  const filtered = data.filter(d => d.nama.toLowerCase().includes(search.toLowerCase()) || d.kode.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-foreground">Data Mata Pelajaran</h2>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild><Button onClick={() => { setEditing(null); setForm({ kode: '', nama: '', jurusan_id: '', jam_per_minggu: '2' }); setDialogOpen(true); }} className="gradient-admin text-primary-foreground"><Plus className="w-4 h-4 mr-2" /> Tambah Mapel</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>{editing ? 'Edit' : 'Tambah'} Mata Pelajaran</DialogTitle></DialogHeader>
            <div className="space-y-4">
              <div><Label>Kode</Label><Input value={form.kode} onChange={e => setForm({...form, kode: e.target.value})} placeholder="MTK" /></div>
              <div><Label>Nama</Label><Input value={form.nama} onChange={e => setForm({...form, nama: e.target.value})} placeholder="Matematika" /></div>
              <div><Label>Jurusan (opsional)</Label>
                <Select value={form.jurusan_id} onValueChange={v => setForm({...form, jurusan_id: v})}>
                  <SelectTrigger><SelectValue placeholder="Umum (semua jurusan)" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Umum</SelectItem>
                    {jurusanList.map(j => <SelectItem key={j.id} value={j.id}>{j.kode} - {j.nama}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div><Label>Jam per Minggu</Label><Input type="number" value={form.jam_per_minggu} onChange={e => setForm({...form, jam_per_minggu: e.target.value})} min="1" max="10" /></div>
              <Button onClick={handleSubmit} className="w-full">{editing ? 'Update' : 'Simpan'}</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="glass-card p-4">
        <div className="relative mb-4"><Search className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" /><Input className="pl-10" placeholder="Cari mapel..." value={search} onChange={e => setSearch(e.target.value)} /></div>
        <Table>
          <TableHeader><TableRow><TableHead>Kode</TableHead><TableHead>Nama</TableHead><TableHead>Jurusan</TableHead><TableHead>Jam/Minggu</TableHead><TableHead className="w-24">Aksi</TableHead></TableRow></TableHeader>
          <TableBody>
            {loading ? <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground">Memuat...</TableCell></TableRow>
            : filtered.length === 0 ? <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground">Tidak ada data</TableCell></TableRow>
            : filtered.map(item => (
              <TableRow key={item.id}>
                <TableCell className="font-mono font-medium">{item.kode}</TableCell>
                <TableCell>{item.nama}</TableCell>
                <TableCell className="text-muted-foreground">{item.jurusan?.nama || 'Umum'}</TableCell>
                <TableCell>{item.jam_per_minggu}</TableCell>
                <TableCell><div className="flex gap-1"><Button size="icon" variant="ghost" onClick={() => openEdit(item)}><Pencil className="w-4 h-4" /></Button><Button size="icon" variant="ghost" className="text-destructive" onClick={() => handleDelete(item.id)}><Trash2 className="w-4 h-4" /></Button></div></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
};

export default MapelPage;
