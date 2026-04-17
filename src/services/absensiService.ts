import { supabase } from '@/integrations/supabase/client';
import type { TablesInsert } from '@/integrations/supabase/types';

export const absensiService = {
  async getHarianByKelas(kelasId: string, limit = 200) {
    return supabase.from('absensi_harian')
      .select('*, siswa:siswa_id(full_name, nis)')
      .eq('kelas_id', kelasId)
      .order('tanggal', { ascending: false })
      .limit(limit);
  },

  async insertHarian(records: TablesInsert<'absensi_harian'>[]) {
    return supabase.from('absensi_harian').upsert(records, { onConflict: 'siswa_id,tanggal,kelas_id' });
  },

  async insertMapel(data: TablesInsert<'absensi_mapel'>) {
    return supabase.from('absensi_mapel').insert(data);
  },

  async insertHarianSingle(data: TablesInsert<'absensi_harian'>) {
    return supabase.from('absensi_harian').insert(data);
  },
};

export const qrSessionService = {
  async create(data: TablesInsert<'qr_sessions'>) {
    return supabase.from('qr_sessions').insert(data);
  },

  async validateToken(token: string) {
    return supabase.from('qr_sessions')
      .select('*')
      .eq('token', token)
      .eq('is_active', true)
      .single();
  },
};

export const izinService = {
  async getAll(role?: string, userId?: string) {
    let query = supabase.from('izin')
      .select('*, siswa:siswa_id(full_name, nis), kelas:kelas_id(nama), approver:approved_by(full_name)')
      .order('created_at', { ascending: false });
    if (role === 'siswa' && userId) query = query.eq('siswa_id', userId);
    return query;
  },

  async create(data: TablesInsert<'izin'>) {
    return supabase.from('izin').insert(data);
  },

  async approve(id: string, userId: string, status: 'approved' | 'rejected') {
    return supabase.from('izin').update({
      status,
      approved_by: userId,
      approved_at: new Date().toISOString(),
    }).eq('id', id);
  },
};
