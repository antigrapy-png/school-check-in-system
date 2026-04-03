import React, { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { QrCode, CheckCircle, XCircle, MapPin } from 'lucide-react';
import { toast } from 'sonner';

// Halaman scan QR untuk siswa
const ScanAbsensiPage: React.FC = () => {
  const { user } = useAuth();
  const [token, setToken] = useState('');
  const [scanning, setScanning] = useState(false);
  const [result, setResult] = useState<'success' | 'error' | null>(null);
  const [message, setMessage] = useState('');

  const handleScan = async () => {
    if (!token.trim() || !user) return;
    setScanning(true);
    setResult(null);

    try {
      // Parse QR data
      let qrPayload: any;
      try { qrPayload = JSON.parse(token); } catch { qrPayload = { token: token }; }

      // Validasi QR session
      const { data: session, error: sessionErr } = await supabase
        .from('qr_sessions')
        .select('*')
        .eq('token', qrPayload.token)
        .eq('is_active', true)
        .single();

      if (sessionErr || !session) { setResult('error'); setMessage('QR Code tidak valid atau sudah tidak aktif'); return; }
      if (new Date(session.expired_at) < new Date()) { setResult('error'); setMessage('QR Code sudah expired'); return; }

      // Ambil lokasi
      let latitude: number | undefined, longitude: number | undefined;
      try {
        const pos = await new Promise<GeolocationPosition>((resolve, reject) => 
          navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 5000 })
        );
        latitude = pos.coords.latitude;
        longitude = pos.coords.longitude;
      } catch { /* Lokasi opsional */ }

      // Device info
      const deviceInfo = {
        userAgent: navigator.userAgent,
        screenWidth: screen.width,
        screenHeight: screen.height,
        platform: navigator.platform,
      };

      // Simpan absensi
      if (session.tipe === 'mapel' && session.jadwal_id) {
        const { error } = await supabase.from('absensi_mapel').insert({
          siswa_id: user.id,
          jadwal_id: session.jadwal_id,
          qr_session_id: session.id,
          status: 'hadir',
          tahun_ajaran_id: session.tahun_ajaran_id,
          device_info: deviceInfo,
          latitude, longitude,
        });
        if (error?.code === '23505') { setResult('error'); setMessage('Anda sudah absen untuk sesi ini'); return; }
        if (error) throw error;
      } else {
        const { error } = await supabase.from('absensi_harian').insert({
          siswa_id: user.id,
          kelas_id: session.kelas_id,
          status: 'hadir',
          qr_session_id: session.id,
          tahun_ajaran_id: session.tahun_ajaran_id,
          device_info: deviceInfo,
          latitude, longitude,
        });
        if (error?.code === '23505') { setResult('error'); setMessage('Anda sudah absen hari ini'); return; }
        if (error) throw error;
      }

      setResult('success');
      setMessage('Absensi berhasil dicatat! ✅');
      toast.success('Absensi berhasil!');
    } catch (err: any) {
      setResult('error');
      setMessage(err.message || 'Terjadi kesalahan');
    } finally {
      setScanning(false);
    }
  };

  return (
    <div className="max-w-md mx-auto space-y-6">
      <div className="text-center">
        <div className="w-20 h-20 rounded-full gradient-siswa flex items-center justify-center mx-auto mb-4">
          <QrCode className="w-10 h-10 text-primary-foreground" />
        </div>
        <h2 className="text-2xl font-bold text-foreground">Scan Absensi</h2>
        <p className="text-muted-foreground">Masukkan kode QR dari guru untuk mencatat kehadiran</p>
      </div>

      <div className="glass-card p-6 space-y-4">
        <div>
          <Label>Kode QR / Token</Label>
          <Input
            value={token}
            onChange={e => setToken(e.target.value)}
            placeholder="Paste QR code content disini..."
            className="font-mono text-sm"
          />
          <p className="text-xs text-muted-foreground mt-1">Salin isi QR code dan paste di sini</p>
        </div>

        <Button onClick={handleScan} disabled={scanning || !token.trim()} className="w-full gradient-siswa text-primary-foreground">
          {scanning ? 'Memproses...' : 'Konfirmasi Absensi'}
        </Button>

        {result && (
          <div className={`p-4 rounded-xl flex items-center gap-3 ${result === 'success' ? 'bg-emerald-50 border border-emerald-200' : 'bg-red-50 border border-red-200'}`}>
            {result === 'success' ? <CheckCircle className="w-6 h-6 text-emerald-500" /> : <XCircle className="w-6 h-6 text-red-500" />}
            <p className={`text-sm font-medium ${result === 'success' ? 'text-emerald-800' : 'text-red-800'}`}>{message}</p>
          </div>
        )}
      </div>

      <div className="glass-card p-4 flex items-center gap-3">
        <MapPin className="w-5 h-5 text-muted-foreground" />
        <div>
          <p className="text-sm font-medium text-foreground">Validasi Lokasi</p>
          <p className="text-xs text-muted-foreground">Lokasi GPS akan dicatat untuk verifikasi kehadiran</p>
        </div>
      </div>
    </div>
  );
};

export default ScanAbsensiPage;
