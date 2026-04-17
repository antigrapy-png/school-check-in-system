import { supabase } from '@/integrations/supabase/client';
import type { TablesInsert } from '@/integrations/supabase/types';

export const jadwalService = {
  async getByKelas(kelasId: string) {
    return supabase.from('jadwal')
      .select('*, mapel:mapel_id(kode, nama), guru:guru_id(full_name)')
      .eq('kelas_id', kelasId)
      .is('deleted_at', null)
      .order('hari')
      .order('jam_ke');
  },

  async checkConflict(hari: number, jamKe: number, semesterId: string, kelasId: string, guruId: string) {
    return supabase.from('jadwal')
      .select('id')
      .eq('hari', hari)
      .eq('jam_ke', jamKe)
      .eq('semester_id', semesterId)
      .is('deleted_at', null)
      .or(`kelas_id.eq.${kelasId},guru_id.eq.${guruId}`);
  },

  async create(data: TablesInsert<'jadwal'>) {
    return supabase.from('jadwal').insert(data);
  },

  async softDelete(id: string) {
    return supabase.from('jadwal').update({ deleted_at: new Date().toISOString() }).eq('id', id);
  },
};

export const semesterService = {
  async getAll() {
    return supabase.from('semester')
      .select('id, tipe, tahun_ajaran:tahun_ajaran_id(nama), is_active')
      .is('deleted_at', null);
  },
};
