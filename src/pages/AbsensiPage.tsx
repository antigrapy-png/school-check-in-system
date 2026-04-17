import React, { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { QrCode, ClipboardList, Users } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { toast } from 'sonner';
import type { Tables } from '@/integrations/supabase/types';

const statusColors: Record<string, string> = {
  hadir: 'bg-emerald-100 text-emerald-800',
  izin: 'bg-blue-100 text-blue-800',
  sakit: 'bg-amber-100 text-amber-800',
  alpha: 'bg-red-100 text-red-800',
};

const AbsensiPage: React.FC = () => {
  const { user, role } = useAuth();
  const [kelasList, setKelasList] = useState<Tables<'kelas'>[]>([]);
  const [mapelList, setMapelList] = useState<Tables<'mapel'>[]>([]);
  const [selectedKelas, setSelectedKelas] = useState('');
  const [selectedMapel, setSelectedMapel] = useState('');
  const [siswaList, setSiswaList] = useState<Pick<Tables<'profiles'>, 'id' | 'full_name' | 'nis'>[]>([]);
  const [absensi, setAbsensi] = useState<Record<string, string>>({});
  const [qrData, setQrData] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRefs = async () => {
      const [kRes, mRes] = await Promise.all([
        supabase.from('kelas').select('id, nama').is('deleted_at', null).order('nama'),
        supabase.from('mapel').select('id, kode, nama').is('deleted_at', null).order('nama'),
      ]);
      setKelasList(kRes.data || []);
      setMapelList(mRes.data || []);
      setLoading(false);
    };
    fetchRefs();
  }, []);

  useEffect(() => {
    if (!selectedKelas) return;
    const fetchSiswa = async () => {
      const { data } = await supabase.from('profiles')
        .select('id, full_name, nis')
        .eq('kelas_id', selectedKelas)
        .is('deleted_at', null)
        .order('full_name');
      setSiswaList(data || []);
      // Reset absensi state
      const initial: Record<string, string> = {};
      (data || []).forEach(s => { initial[s.id] = 'hadir'; });
      setAbsensi(initial);
    };
    fetchSiswa();
  }, [selectedKelas]);

  // Generate QR untuk absensi mapel
  const generateQR = async () => {
    if (!selectedKelas || !selectedMapel || !user) { toast.error('Pilih kelas dan mapel'); return; }
    
    // Ambil tahun ajaran aktif
    const { data: tahun } = await supabase.from('tahun_ajaran').select('id').eq('is_active', true).single();
    if (!tahun) { toast.error('Tidak ada tahun ajaran aktif'); return; }

    const token = crypto.randomUUID();
    const expiredAt = new Date(Date.now() + 15 * 60 * 1000).toISOString(); // 15 menit

    const { error } = await supabase.from('qr_sessions').insert({
      kelas_id: selectedKelas,
      mapel_id: selectedMapel,
      guru_id: user.id,
      tipe: 'mapel',
      tahun_ajaran_id: tahun.id,
      token,
      expired_at: expiredAt,
    });

    if (error) { toast.error('Gagal membuat QR: ' + error.message); return; }

    const qrPayload = JSON.stringify({ token, kelas_id: selectedKelas, mapel_id: selectedMapel, expired_at: expiredAt });
    setQrData(qrPayload);
    toast.success('QR Code berhasil dibuat! Berlaku 15 menit.');
  };

  // Simpan absensi manual
  const saveAbsensi = async () => {
    if (!selectedKelas || !user) { toast.error('Pilih kelas'); return; }
    const { data: tahun } = await supabase.from('tahun_ajaran').select('id').eq('is_active', true).single();
    if (!tahun) { toast.error('Tidak ada tahun ajaran aktif'); return; }

    const records = Object.entries(absensi).map(([siswa_id, status]) => ({
      siswa_id,
      kelas_id: selectedKelas,
      status,
      tahun_ajaran_id: tahun.id,
    }));

    const { error } = await supabase.from('absensi_harian').upsert(records, { onConflict: 'siswa_id,tanggal,kelas_id' });
    if (error) toast.error('Gagal menyimpan: ' + error.message);
    else toast.success('Absensi berhasil disimpan!');
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h2 className="text-2xl font-bold text-foreground flex items-center gap-2"><ClipboardList className="w-6 h-6" /> Absensi</h2>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Panel Absensi Manual */}
        <div className="lg:col-span-2 glass-card p-4 space-y-4">
          <div className="flex gap-2 flex-wrap">
            <Select value={selectedKelas} onValueChange={setSelectedKelas}>
              <SelectTrigger className="w-48"><SelectValue placeholder="Pilih kelas" /></SelectTrigger>
              <SelectContent>{kelasList.map(k => <SelectItem key={k.id} value={k.id}>{k.nama}</SelectItem>)}</SelectContent>
            </Select>
            {(role === 'guru' || role === 'admin') && (
              <Select value={selectedMapel} onValueChange={setSelectedMapel}>
                <SelectTrigger className="w-48"><SelectValue placeholder="Pilih mapel (QR)" /></SelectTrigger>
                <SelectContent>{mapelList.map(m => <SelectItem key={m.id} value={m.id}>{m.kode} - {m.nama}</SelectItem>)}</SelectContent>
              </Select>
            )}
          </div>

          {selectedKelas && (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>No</TableHead>
                    <TableHead>Nama Siswa</TableHead>
                    <TableHead>NIS</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {siswaList.length === 0 ? (
                    <TableRow><TableCell colSpan={4} className="text-center text-muted-foreground">Tidak ada siswa di kelas ini</TableCell></TableRow>
                  ) : siswaList.map((s, i) => (
                    <TableRow key={s.id}>
                      <TableCell>{i + 1}</TableCell>
                      <TableCell className="font-medium">{s.full_name}</TableCell>
                      <TableCell className="font-mono text-muted-foreground">{s.nis || '-'}</TableCell>
                      <TableCell>
                        <Select value={absensi[s.id] || 'hadir'} onValueChange={v => setAbsensi({...absensi, [s.id]: v})}>
                          <SelectTrigger className="w-28"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {['hadir', 'izin', 'sakit', 'alpha'].map(st => (
                              <SelectItem key={st} value={st}><Badge className={statusColors[st]}>{st.charAt(0).toUpperCase() + st.slice(1)}</Badge></SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <Button onClick={saveAbsensi} className="w-full gradient-guru text-primary-foreground">
                <Users className="w-4 h-4 mr-2" /> Simpan Absensi Harian
              </Button>
            </>
          )}
        </div>

        {/* Panel QR Code */}
        {(role === 'guru' || role === 'admin') && (
          <div className="glass-card p-4 space-y-4">
            <h3 className="font-semibold text-foreground flex items-center gap-2"><QrCode className="w-5 h-5" /> QR Code Absensi</h3>
            <p className="text-sm text-muted-foreground">Generate QR untuk absensi per mata pelajaran. Siswa scan QR untuk mencatat kehadiran.</p>
            <Button onClick={generateQR} className="w-full gradient-siswa text-primary-foreground" disabled={!selectedKelas || !selectedMapel}>
              <QrCode className="w-4 h-4 mr-2" /> Generate QR Code
            </Button>
            {qrData && (
              <div className="flex flex-col items-center gap-3 p-4 bg-card rounded-xl">
                <QRCodeSVG value={qrData} size={200} level="H" includeMargin />
                <p className="text-xs text-muted-foreground text-center">QR berlaku 15 menit. Siswa scan untuk absensi.</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default AbsensiPage;
