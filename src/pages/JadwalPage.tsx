import React, { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Plus, Calendar } from 'lucide-react';
import { toast } from 'sonner';
import type { Tables } from '@/integrations/supabase/types';

const HARI = ['', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat'];
const JAM_RANGE: Record<number, string> = {
  1: '07:00 - 07:45', 2: '07:45 - 08:30', 3: '08:30 - 09:15', 4: '09:15 - 10:00',
  5: '10:15 - 11:00', 6: '11:00 - 11:45', 7: '12:15 - 13:00', 8: '13:00 - 13:45',
  9: '13:45 - 14:30', 10: '14:30 - 15:15'
};

const JadwalPage: React.FC = () => {
  const { role } = useAuth();
  const [jadwal, setJadwal] = useState<(Tables<'jadwal'> & { mapel?: { kode: string, nama: string } | null, guru?: { full_name: string } | null })[]>([]);
  const [kelasList, setKelasList] = useState<Tables<'kelas'>[]>([]);
  const [mapelList, setMapelList] = useState<Tables<'mapel'>[]>([]);
  const [guruList, setGuruList] = useState<Pick<Tables<'profiles'>, 'id' | 'full_name' | 'nip'>[]>([]);
  const [semesterList, setSemesterList] = useState<(Tables<'semester'> & { tahun_ajaran?: { nama: string } | null })[]>([]);
  const [selectedKelas, setSelectedKelas] = useState('');
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState({ kelas_id: '', mapel_id: '', guru_id: '', hari: '1', jam_ke: '1', semester_id: '' });

  const fetchRefs = async () => {
    const [kRes, mRes, gRes, sRes] = await Promise.all([
      supabase.from('kelas').select('id, nama').is('deleted_at', null).order('nama'),
      supabase.from('mapel').select('id, kode, nama').is('deleted_at', null).order('nama'),
      supabase.from('profiles').select('id, full_name, nip').not('nip', 'is', null).is('deleted_at', null),
      supabase.from('semester').select('id, tipe, tahun_ajaran:tahun_ajaran_id(nama), is_active').is('deleted_at', null),
    ]);
    setKelasList(kRes.data || []);
    setMapelList(mRes.data || []);
    setGuruList(gRes.data || []);
    setSemesterList(sRes.data || []);
    if (kRes.data?.length) setSelectedKelas(kRes.data[0].id);
    setLoading(false);
  };

  const fetchJadwal = React.useCallback(async () => {
    if (!selectedKelas) return;
    const { data } = await supabase.from('jadwal')
      .select('*, mapel:mapel_id(kode, nama), guru:guru_id(full_name)')
      .eq('kelas_id', selectedKelas).is('deleted_at', null).order('hari').order('jam_ke');
    setJadwal(data || []);
  }, [selectedKelas]);

  useEffect(() => { fetchRefs(); }, []);
  useEffect(() => { fetchJadwal(); }, [fetchJadwal]);

  const handleSubmit = async () => {
    const jamInfo = JAM_RANGE[parseInt(form.jam_ke)];
    const [mulai, selesai] = jamInfo.split(' - ');
    const payload = {
      kelas_id: form.kelas_id || selectedKelas,
      mapel_id: form.mapel_id, guru_id: form.guru_id,
      hari: parseInt(form.hari), jam_ke: parseInt(form.jam_ke),
      jam_mulai: mulai + ':00', jam_selesai: selesai + ':00',
      semester_id: form.semester_id,
    };

    // Cek bentrok
    const { data: conflict } = await supabase.from('jadwal')
      .select('id').eq('hari', payload.hari).eq('jam_ke', payload.jam_ke)
      .eq('semester_id', payload.semester_id).is('deleted_at', null)
      .or(`kelas_id.eq.${payload.kelas_id},guru_id.eq.${payload.guru_id}`);

    if (conflict && conflict.length > 0) { toast.error('Jadwal bentrok! Guru atau kelas sudah terisi di waktu tersebut.'); return; }

    const { error } = await supabase.from('jadwal').insert(payload);
    if (error) toast.error('Gagal: ' + error.message); else { toast.success('Jadwal ditambahkan'); setDialogOpen(false); fetchJadwal(); }
  };

  // Buat grid jadwal per hari
  const jadwalGrid: Record<number, Record<number, (Tables<'jadwal'> & { mapel?: { kode: string, nama: string } | null, guru?: { full_name: string } | null })>> = {};
  jadwal.forEach(j => { if (!jadwalGrid[j.hari]) jadwalGrid[j.hari] = {}; jadwalGrid[j.hari][j.jam_ke] = j; });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h2 className="text-2xl font-bold text-foreground flex items-center gap-2"><Calendar className="w-6 h-6" /> Jadwal Pelajaran</h2>
        <div className="flex gap-2 items-center">
          <Select value={selectedKelas} onValueChange={setSelectedKelas}>
            <SelectTrigger className="w-48"><SelectValue placeholder="Pilih kelas" /></SelectTrigger>
            <SelectContent>{kelasList.map(k => <SelectItem key={k.id} value={k.id}>{k.nama}</SelectItem>)}</SelectContent>
          </Select>
          {role === 'admin' && (
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
              <DialogTrigger asChild><Button className="gradient-admin text-primary-foreground"><Plus className="w-4 h-4 mr-2" /> Tambah</Button></DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Tambah Jadwal</DialogTitle></DialogHeader>
                <div className="space-y-4">
                  <div><Label>Kelas</Label><Select value={form.kelas_id || selectedKelas} onValueChange={v => setForm({...form, kelas_id: v})}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{kelasList.map(k => <SelectItem key={k.id} value={k.id}>{k.nama}</SelectItem>)}</SelectContent></Select></div>
                  <div><Label>Mata Pelajaran</Label><Select value={form.mapel_id} onValueChange={v => setForm({...form, mapel_id: v})}><SelectTrigger><SelectValue placeholder="Pilih mapel" /></SelectTrigger><SelectContent>{mapelList.map(m => <SelectItem key={m.id} value={m.id}>{m.kode} - {m.nama}</SelectItem>)}</SelectContent></Select></div>
                  <div><Label>Guru</Label><Select value={form.guru_id} onValueChange={v => setForm({...form, guru_id: v})}><SelectTrigger><SelectValue placeholder="Pilih guru" /></SelectTrigger><SelectContent>{guruList.map(g => <SelectItem key={g.id} value={g.id}>{g.full_name} ({g.nip})</SelectItem>)}</SelectContent></Select></div>
                  <div className="grid grid-cols-2 gap-4">
                    <div><Label>Hari</Label><Select value={form.hari} onValueChange={v => setForm({...form, hari: v})}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{[1,2,3,4,5].map(h => <SelectItem key={h} value={String(h)}>{HARI[h]}</SelectItem>)}</SelectContent></Select></div>
                    <div><Label>Jam Ke</Label><Select value={form.jam_ke} onValueChange={v => setForm({...form, jam_ke: v})}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{Object.entries(JAM_RANGE).map(([k,v]) => <SelectItem key={k} value={k}>Jam {k} ({v})</SelectItem>)}</SelectContent></Select></div>
                  </div>
                  <div><Label>Semester</Label><Select value={form.semester_id} onValueChange={v => setForm({...form, semester_id: v})}><SelectTrigger><SelectValue placeholder="Pilih semester" /></SelectTrigger><SelectContent>{semesterList.map(s => <SelectItem key={s.id} value={s.id}>{s.tahun_ajaran?.nama} - {s.tipe} {s.is_active ? '(Aktif)' : ''}</SelectItem>)}</SelectContent></Select></div>
                  <Button onClick={handleSubmit} className="w-full">Simpan</Button>
                </div>
              </DialogContent>
            </Dialog>
          )}
        </div>
      </div>

      <div className="glass-card p-4 overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-20">Jam</TableHead>
              {[1,2,3,4,5].map(h => <TableHead key={h} className="text-center">{HARI[h]}</TableHead>)}
            </TableRow>
          </TableHeader>
          <TableBody>
            {Object.entries(JAM_RANGE).map(([jamKe, waktu]) => (
              <TableRow key={jamKe}>
                <TableCell className="font-mono text-xs text-muted-foreground">{waktu}</TableCell>
                {[1,2,3,4,5].map(hari => {
                  const item = jadwalGrid[hari]?.[parseInt(jamKe)];
                  return (
                    <TableCell key={hari} className="text-center p-1">
                      {item ? (
                        <div className="bg-primary/10 rounded-lg p-2 text-xs">
                          <p className="font-medium text-foreground">{item.mapel?.nama}</p>
                          <p className="text-muted-foreground">{item.guru?.full_name}</p>
                        </div>
                      ) : (
                        <div className="text-muted-foreground/30 text-xs">-</div>
                      )}
                    </TableCell>
                  );
                })}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
};

export default JadwalPage;
