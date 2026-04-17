import React, { useEffect, useState, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { QRCodeSVG } from 'qrcode.react';
import { CreditCard, Printer, Download, GraduationCap } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/types';

const KartuSiswaPage: React.FC = () => {
  const { role, profile } = useAuth();
  const [kelasList, setKelasList] = useState<Tables<'kelas'>[]>([]);
  const [selectedKelas, setSelectedKelas] = useState('');
  const [siswaList, setSiswaList] = useState<Tables<'profiles'>[]>([]);
  const [selectedSiswa, setSelectedSiswa] = useState<Tables<'profiles'> | null>(null);
  const printRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchKelas = async () => {
      if (role === 'siswa' && profile) {
        setSelectedSiswa(profile);
        return;
      }
      const { data } = await supabase.from('kelas').select('id, nama').is('deleted_at', null).order('nama');
      setKelasList(data || []);
    };
    fetchKelas();
  }, [role, profile]);

  useEffect(() => {
    if (!selectedKelas) return;
    const fetchSiswa = async () => {
      const { data } = await supabase
        .from('profiles')
        .select('id, full_name, nis, kelas_id, avatar_url')
        .eq('kelas_id', selectedKelas)
        .is('deleted_at', null)
        .order('full_name');
      setSiswaList(data || []);
    };
    fetchSiswa();
  }, [selectedKelas]);

  const handlePrint = () => {
    if (!printRef.current) return;
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;
    printWindow.document.write(`
      <html>
        <head>
          <title>Kartu Siswa</title>
          <style>
            body { margin: 0; padding: 20px; font-family: 'Segoe UI', sans-serif; }
            .card { width: 340px; border: 2px solid #1e40af; border-radius: 16px; overflow: hidden; page-break-inside: avoid; margin: 10px; display: inline-block; }
            .card-header { background: linear-gradient(135deg, #1e40af, #3b82f6); color: white; padding: 12px 16px; text-align: center; }
            .card-header h3 { margin: 0; font-size: 14px; }
            .card-header p { margin: 2px 0 0; font-size: 10px; opacity: 0.9; }
            .card-body { padding: 16px; display: flex; gap: 12px; align-items: center; }
            .qr { flex-shrink: 0; }
            .info h4 { margin: 0 0 4px; font-size: 15px; color: #1e293b; }
            .info p { margin: 2px 0; font-size: 11px; color: #64748b; }
            .info .nis { font-family: monospace; font-size: 13px; font-weight: bold; color: #1e40af; }
            .card-footer { background: #f1f5f9; padding: 8px 16px; text-align: center; font-size: 9px; color: #94a3b8; }
            @media print { .no-print { display: none; } }
          </style>
        </head>
        <body>
          ${printRef.current.innerHTML}
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.print();
  };

  const CardPreview: React.FC<{ siswa: Tables<'profiles'>; kelasNama?: string }> = ({ siswa, kelasNama }) => {
    const qrValue = JSON.stringify({ id: siswa.id, nis: siswa.nis, name: siswa.full_name });
    return (
      <div className="w-[340px] rounded-2xl border-2 border-primary overflow-hidden shadow-lg bg-card">
        <div className="bg-gradient-to-r from-primary to-primary/70 text-primary-foreground px-4 py-3 text-center">
          <div className="flex items-center justify-center gap-2">
            <GraduationCap className="w-5 h-5" />
            <h3 className="font-bold text-sm">SMK NEGERI 1</h3>
          </div>
          <p className="text-xs opacity-90">Kartu Identitas Siswa</p>
        </div>
        <div className="p-4 flex gap-3 items-center">
          <div className="flex-shrink-0 bg-background p-1 rounded-lg border">
            <QRCodeSVG value={qrValue} size={80} level="M" />
          </div>
          <div className="flex-1 min-w-0">
            <h4 className="font-bold text-foreground text-sm truncate">{siswa.full_name}</h4>
            <p className="text-xs text-muted-foreground font-mono font-bold text-primary mt-1">NIS: {siswa.nis || '-'}</p>
            {kelasNama && <p className="text-xs text-muted-foreground mt-0.5">Kelas: {kelasNama}</p>}
            <Badge variant="outline" className="mt-1 text-xs">Tahun Ajaran 2025/2026</Badge>
          </div>
        </div>
        <div className="bg-muted px-4 py-2 text-center">
          <p className="text-[10px] text-muted-foreground">Kartu ini merupakan identitas resmi siswa. Jika ditemukan harap kembalikan.</p>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h2 className="text-2xl font-bold text-foreground flex items-center gap-2">
          <CreditCard className="w-6 h-6" /> Kartu Siswa QR
        </h2>
        {(selectedSiswa || siswaList.length > 0) && (
          <Button onClick={handlePrint} variant="outline" size="sm">
            <Printer className="w-4 h-4 mr-2" /> Cetak Kartu
          </Button>
        )}
      </div>

      {role !== 'siswa' && (
        <div className="glass-card p-4 flex flex-wrap gap-3">
          <div>
            <label className="text-xs font-medium text-muted-foreground">Kelas</label>
            <Select value={selectedKelas} onValueChange={setSelectedKelas}>
              <SelectTrigger className="w-48"><SelectValue placeholder="Pilih kelas" /></SelectTrigger>
              <SelectContent>{kelasList.map(k => <SelectItem key={k.id} value={k.id}>{k.nama}</SelectItem>)}</SelectContent>
            </Select>
          </div>
        </div>
      )}

      {/* Print area */}
      <div ref={printRef}>
        {role === 'siswa' && selectedSiswa ? (
          <div className="flex justify-center">
            <CardPreview siswa={selectedSiswa} />
          </div>
        ) : (
          <div className="flex flex-wrap gap-4 justify-center">
            {siswaList.map(s => {
              const kelas = kelasList.find(k => k.id === selectedKelas);
              return <CardPreview key={s.id} siswa={s} kelasNama={kelas?.nama} />;
            })}
            {siswaList.length === 0 && selectedKelas && (
              <p className="text-muted-foreground text-center py-8 w-full">Tidak ada siswa di kelas ini</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default KartuSiswaPage;
