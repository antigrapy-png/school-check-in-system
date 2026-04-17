import React, { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import type { Tables } from '@/integrations/supabase/types';

const TahunAjaranPage: React.FC = () => {
  const [data, setData] = useState<Tables<'tahun_ajaran'>[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Tables<'tahun_ajaran'> | null>(null);
  const [form, setForm] = useState({ nama: '', tanggal_mulai: '', tanggal_selesai: '', is_active: false });

  const fetchData = async () => {
    const { data } = await supabase.from('tahun_ajaran').select('*').is('deleted_at', null).order('nama', { ascending: false });
    setData(data || []);
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, []);

  const handleSubmit = async () => {
    if (!form.nama || !form.tanggal_mulai || !form.tanggal_selesai) { toast.error('Semua field wajib diisi'); return; }
    const payload = { nama: form.nama, tanggal_mulai: form.tanggal_mulai, tanggal_selesai: form.tanggal_selesai, is_active: form.is_active };

    // Jika aktif, nonaktifkan yang lain
    if (form.is_active) {
      await supabase.from('tahun_ajaran').update({ is_active: false }).neq('id', editing?.id || '');
    }

    if (editing) {
      const { error } = await supabase.from('tahun_ajaran').update(payload).eq('id', editing.id);
      if (error) toast.error('Gagal: ' + error.message); else toast.success('Tahun ajaran diupdate');
    } else {
      const { error } = await supabase.from('tahun_ajaran').insert(payload);
      if (error) toast.error('Gagal: ' + error.message); else toast.success('Tahun ajaran ditambahkan');
    }
    setDialogOpen(false); setEditing(null); fetchData();
  };

  const handleDelete = async (id: string) => {
    await supabase.from('tahun_ajaran').update({ deleted_at: new Date().toISOString() }).eq('id', id);
    toast.success('Dihapus'); fetchData();
  };

  const openEdit = (item: Tables<'tahun_ajaran'>) => {
    setEditing(item);
    setForm({ nama: item.nama, tanggal_mulai: item.tanggal_mulai, tanggal_selesai: item.tanggal_selesai, is_active: item.is_active });
    setDialogOpen(true);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-foreground">Tahun Ajaran</h2>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild><Button onClick={() => { setEditing(null); setForm({ nama: '', tanggal_mulai: '', tanggal_selesai: '', is_active: false }); setDialogOpen(true); }} className="gradient-admin text-primary-foreground"><Plus className="w-4 h-4 mr-2" /> Tambah</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>{editing ? 'Edit' : 'Tambah'} Tahun Ajaran</DialogTitle></DialogHeader>
            <div className="space-y-4">
              <div><Label>Nama</Label><Input value={form.nama} onChange={e => setForm({...form, nama: e.target.value})} placeholder="2025/2026" /></div>
              <div className="grid grid-cols-2 gap-4">
                <div><Label>Mulai</Label><Input type="date" value={form.tanggal_mulai} onChange={e => setForm({...form, tanggal_mulai: e.target.value})} /></div>
                <div><Label>Selesai</Label><Input type="date" value={form.tanggal_selesai} onChange={e => setForm({...form, tanggal_selesai: e.target.value})} /></div>
              </div>
              <div className="flex items-center gap-2"><Switch checked={form.is_active} onCheckedChange={v => setForm({...form, is_active: v})} /><Label>Aktif</Label></div>
              <Button onClick={handleSubmit} className="w-full">{editing ? 'Update' : 'Simpan'}</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
      <div className="glass-card p-4">
        <Table>
          <TableHeader><TableRow><TableHead>Nama</TableHead><TableHead>Periode</TableHead><TableHead>Status</TableHead><TableHead className="w-24">Aksi</TableHead></TableRow></TableHeader>
          <TableBody>
            {loading ? <TableRow><TableCell colSpan={4} className="text-center text-muted-foreground">Memuat...</TableCell></TableRow>
            : data.map(item => (
              <TableRow key={item.id}>
                <TableCell className="font-medium">{item.nama}</TableCell>
                <TableCell className="text-sm text-muted-foreground">{item.tanggal_mulai} s/d {item.tanggal_selesai}</TableCell>
                <TableCell>{item.is_active ? <Badge className="bg-emerald-100 text-emerald-800">Aktif</Badge> : <Badge variant="outline">Nonaktif</Badge>}</TableCell>
                <TableCell><div className="flex gap-1"><Button size="icon" variant="ghost" onClick={() => openEdit(item)}><Pencil className="w-4 h-4" /></Button><Button size="icon" variant="ghost" className="text-destructive" onClick={() => handleDelete(item.id)}><Trash2 className="w-4 h-4" /></Button></div></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
};

export default TahunAjaranPage;
