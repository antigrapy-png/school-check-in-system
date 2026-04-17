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

const KelasPage: React.FC = () => {
  const [data, setData] = useState<(Tables<'kelas'> & { jurusan?: { kode: string, nama: string } | null, tahun_ajaran?: { nama: string } | null })[]>([]);
  const [jurusanList, setJurusanList] = useState<Tables<'jurusan'>[]>([]);
  const [tahunList, setTahunList] = useState<Tables<'tahun_ajaran'>[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Tables<'kelas'> | null>(null);
  const [form, setForm] = useState({ jurusan_id: '', tingkat: '10', nomor_kelas: '1', tahun_ajaran_id: '' });

  const fetchData = async () => {
    const [kelasRes, jurusanRes, tahunRes] = await Promise.all([
      supabase.from('kelas').select('*, jurusan:jurusan_id(kode, nama), tahun_ajaran:tahun_ajaran_id(nama)').is('deleted_at', null).order('tingkat').order('nama'),
      supabase.from('jurusan').select('*').is('deleted_at', null).order('kode'),
      supabase.from('tahun_ajaran').select('*').is('deleted_at', null).order('nama', { ascending: false }),
    ]);
    setData(kelasRes.data || []);
    setJurusanList(jurusanRes.data || []);
    setTahunList(tahunRes.data || []);
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, []);

  const handleSubmit = async () => {
    if (!form.jurusan_id || !form.tahun_ajaran_id) { toast.error('Jurusan dan Tahun Ajaran wajib dipilih'); return; }
    const jurusan = jurusanList.find(j => j.id === form.jurusan_id);
    const nama = `${form.tingkat} ${jurusan?.kode || ''} ${form.nomor_kelas}`;
    const payload = { jurusan_id: form.jurusan_id, tingkat: parseInt(form.tingkat), nomor_kelas: parseInt(form.nomor_kelas), nama, tahun_ajaran_id: form.tahun_ajaran_id };

    if (editing) {
      const { error } = await supabase.from('kelas').update(payload).eq('id', editing.id);
      if (error) toast.error('Gagal mengupdate: ' + error.message); else toast.success('Kelas diupdate');
    } else {
      const { error } = await supabase.from('kelas').insert(payload);
      if (error) toast.error('Gagal menambah: ' + error.message); else toast.success('Kelas ditambahkan');
    }
    setDialogOpen(false); setEditing(null); fetchData();
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from('kelas').update({ deleted_at: new Date().toISOString() }).eq('id', id);
    if (error) toast.error('Gagal menghapus'); else { toast.success('Kelas dihapus'); fetchData(); }
  };

  const openEdit = (item: (Tables<'kelas'> & { jurusan?: { kode: string, nama: string } | null, tahun_ajaran?: { nama: string } | null })) => {
    setEditing(item);
    setForm({ jurusan_id: item.jurusan_id, tingkat: String(item.tingkat), nomor_kelas: String(item.nomor_kelas), tahun_ajaran_id: item.tahun_ajaran_id });
    setDialogOpen(true);
  };

  const openAdd = () => { setEditing(null); setForm({ jurusan_id: '', tingkat: '10', nomor_kelas: '1', tahun_ajaran_id: tahunList.find(t => t.is_active)?.id || '' }); setDialogOpen(true); };

  const filtered = data.filter(d => d.nama.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-foreground">Data Kelas</h2>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild><Button onClick={openAdd} className="gradient-admin text-primary-foreground"><Plus className="w-4 h-4 mr-2" /> Tambah Kelas</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>{editing ? 'Edit' : 'Tambah'} Kelas</DialogTitle></DialogHeader>
            <div className="space-y-4">
              <div><Label>Jurusan</Label>
                <Select value={form.jurusan_id} onValueChange={v => setForm({...form, jurusan_id: v})}>
                  <SelectTrigger><SelectValue placeholder="Pilih jurusan" /></SelectTrigger>
                  <SelectContent>{jurusanList.map(j => <SelectItem key={j.id} value={j.id}>{j.kode} - {j.nama}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div><Label>Tingkat</Label>
                  <Select value={form.tingkat} onValueChange={v => setForm({...form, tingkat: v})}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{['10','11','12'].map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div><Label>Nomor Kelas</Label>
                  <Select value={form.nomor_kelas} onValueChange={v => setForm({...form, nomor_kelas: v})}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{['1','2'].map(n => <SelectItem key={n} value={n}>{n}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>
              <div><Label>Tahun Ajaran</Label>
                <Select value={form.tahun_ajaran_id} onValueChange={v => setForm({...form, tahun_ajaran_id: v})}>
                  <SelectTrigger><SelectValue placeholder="Pilih tahun ajaran" /></SelectTrigger>
                  <SelectContent>{tahunList.map(t => <SelectItem key={t.id} value={t.id}>{t.nama} {t.is_active ? '(Aktif)' : ''}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <Button onClick={handleSubmit} className="w-full">{editing ? 'Update' : 'Simpan'}</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="glass-card p-4">
        <div className="relative mb-4"><Search className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" /><Input className="pl-10" placeholder="Cari kelas..." value={search} onChange={e => setSearch(e.target.value)} /></div>
        <Table>
          <TableHeader><TableRow><TableHead>Nama Kelas</TableHead><TableHead>Jurusan</TableHead><TableHead>Tingkat</TableHead><TableHead>Tahun Ajaran</TableHead><TableHead className="w-24">Aksi</TableHead></TableRow></TableHeader>
          <TableBody>
            {loading ? <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground">Memuat...</TableCell></TableRow>
            : filtered.length === 0 ? <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground">Tidak ada data</TableCell></TableRow>
            : filtered.map(item => (
              <TableRow key={item.id}>
                <TableCell className="font-medium">{item.nama}</TableCell>
                <TableCell>{item.jurusan?.nama || '-'}</TableCell>
                <TableCell>{item.tingkat}</TableCell>
                <TableCell>{item.tahun_ajaran?.nama || '-'}</TableCell>
                <TableCell><div className="flex gap-1"><Button size="icon" variant="ghost" onClick={() => openEdit(item)}><Pencil className="w-4 h-4" /></Button><Button size="icon" variant="ghost" className="text-destructive" onClick={() => handleDelete(item.id)}><Trash2 className="w-4 h-4" /></Button></div></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
};

export default KelasPage;
