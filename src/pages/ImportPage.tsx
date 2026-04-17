import React, { useState, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Upload, FileSpreadsheet, CheckCircle, XCircle, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

interface ImportRow {
  full_name: string;
  identifier: string; // NIP or NIS
  kelas?: string;
  password: string;
  status?: 'pending' | 'success' | 'error';
  message?: string;
}

const ImportPage: React.FC = () => {
  const [importType, setImportType] = useState<'guru' | 'siswa'>('siswa');
  const [rows, setRows] = useState<ImportRow[]>([]);
  const [importing, setImporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target?.result as string;
      const lines = text.split('\n').filter(l => l.trim());
      if (lines.length < 2) { toast.error('File kosong atau format salah'); return; }

      const parsed: ImportRow[] = lines.slice(1).map(line => {
        const cols = line.split(',').map(c => c.trim().replace(/"/g, ''));
        return {
          full_name: cols[0] || '',
          identifier: cols[1] || '',
          kelas: cols[2] || '',
          password: cols[3] || 'password123',
          status: 'pending' as const,
        };
      }).filter(r => r.full_name && r.identifier);

      setRows(parsed);
      toast.success(`${parsed.length} baris data terbaca`);
    };
    reader.readAsText(file);
  };

  const handleImport = async () => {
    if (rows.length === 0) return;
    setImporting(true);
    setProgress(0);

    const kelasList: Record<string, string> = {};
    if (importType === 'siswa') {
      const { data } = await supabase.from('kelas').select('id, nama').is('deleted_at', null);
      (data || []).forEach(k => { kelasList[k.nama] = k.id; });
    }

    const updatedRows = [...rows];

    for (let i = 0; i < updatedRows.length; i++) {
      const row = updatedRows[i];
      try {
        const prefix = importType === 'guru' ? 'guru' : 'siswa';
        const email = `${prefix}_${row.identifier}@sekolah.local`;

        const { data: authData, error: authErr } = await supabase.auth.signUp({
          email,
          password: row.password,
          options: { data: { full_name: row.full_name } },
        });

        if (authErr) throw authErr;
        if (!authData.user) throw new Error('Gagal buat user');

        if (importType === 'guru') {
          await supabase.from('profiles').update({ full_name: row.full_name, nip: row.identifier }).eq('id', authData.user.id);
        } else {
          const kelasId = row.kelas && kelasList[row.kelas] ? kelasList[row.kelas] : null;
          await supabase.from('profiles').update({ full_name: row.full_name, nis: row.identifier, kelas_id: kelasId }).eq('id', authData.user.id);
        }
        await supabase.from('user_roles').insert({ user_id: authData.user.id, role: importType });

        updatedRows[i] = { ...row, status: 'success', message: 'Berhasil' };
      } catch (err: unknown) {
        updatedRows[i] = { ...row, status: 'error', message: err instanceof Error ? err.message : 'Unknown error' };
      }

      setProgress(Math.round(((i + 1) / updatedRows.length) * 100));
      setRows([...updatedRows]);
    }

    setImporting(false);
    const successCount = updatedRows.filter(r => r.status === 'success').length;
    toast.success(`Import selesai: ${successCount}/${updatedRows.length} berhasil`);
  };

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold text-foreground flex items-center gap-2">
        <Upload className="w-6 h-6" /> Import Data Bulk
      </h2>

      <div className="glass-card p-6 space-y-4">
        <div className="flex gap-4 flex-wrap">
          <div>
            <Label>Tipe Import</Label>
            <Select value={importType} onValueChange={v => { setImportType(v as 'guru' | 'siswa'); setRows([]); }}>
              <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="guru">Guru</SelectItem>
                <SelectItem value="siswa">Siswa</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex-1">
            <Label>File CSV</Label>
            <Input ref={fileRef} type="file" accept=".csv" onChange={handleFileChange} />
          </div>
        </div>

        <div className="p-4 rounded-xl bg-accent/50 text-sm text-muted-foreground">
          <p className="font-medium text-foreground mb-1"><FileSpreadsheet className="w-4 h-4 inline mr-1" /> Format CSV:</p>
          {importType === 'guru' ? (
            <code>nama_lengkap,nip,,password</code>
          ) : (
            <code>nama_lengkap,nis,nama_kelas,password</code>
          )}
          <p className="mt-1 text-xs">Header wajib di baris pertama. Password opsional (default: password123).</p>
        </div>

        {rows.length > 0 && (
          <>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">{rows.length} baris siap diimport</span>
              <Button onClick={handleImport} disabled={importing}>
                {importing ? <><Loader2 className="w-4 h-4 animate-spin mr-2" /> {progress}%</> : <><Upload className="w-4 h-4 mr-2" /> Mulai Import</>}
              </Button>
            </div>

            <div className="max-h-96 overflow-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>No</TableHead>
                    <TableHead>Nama</TableHead>
                    <TableHead>{importType === 'guru' ? 'NIP' : 'NIS'}</TableHead>
                    {importType === 'siswa' && <TableHead>Kelas</TableHead>}
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((row, i) => (
                    <TableRow key={i}>
                      <TableCell>{i + 1}</TableCell>
                      <TableCell>{row.full_name}</TableCell>
                      <TableCell className="font-mono">{row.identifier}</TableCell>
                      {importType === 'siswa' && <TableCell>{row.kelas || '-'}</TableCell>}
                      <TableCell>
                        {row.status === 'pending' && <Badge variant="outline">Pending</Badge>}
                        {row.status === 'success' && <Badge className="bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400"><CheckCircle className="w-3 h-3 mr-1" /> OK</Badge>}
                        {row.status === 'error' && (
                          <Badge className="bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400" title={row.message}>
                            <XCircle className="w-3 h-3 mr-1" /> Gagal
                          </Badge>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default ImportPage;
