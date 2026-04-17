import { supabase } from '@/integrations/supabase/client';
import type { TablesInsert, TablesUpdate } from '@/integrations/supabase/types';

// ============= Jurusan =============
export const jurusanService = {
  async getAll() {
    return supabase.from('jurusan').select('*').is('deleted_at', null).order('kode');
  },
  async create(data: { kode: string; nama: string; deskripsi?: string | null }) {
    return supabase.from('jurusan').insert(data);
  },
  async update(id: string, data: { kode: string; nama: string; deskripsi?: string | null }) {
    return supabase.from('jurusan').update(data).eq('id', id);
  },
  async softDelete(id: string) {
    return supabase.from('jurusan').update({ deleted_at: new Date().toISOString() }).eq('id', id);
  },
};

// ============= Kelas =============
export const kelasService = {
  async getAll() {
    return supabase.from('kelas')
      .select('*, jurusan:jurusan_id(kode, nama), tahun_ajaran:tahun_ajaran_id(nama)')
      .is('deleted_at', null).order('tingkat').order('nama');
  },
  async create(data: TablesInsert<'kelas'>) {
    return supabase.from('kelas').insert(data);
  },
  async update(id: string, data: TablesUpdate<'kelas'>) {
    return supabase.from('kelas').update(data).eq('id', id);
  },
  async softDelete(id: string) {
    return supabase.from('kelas').update({ deleted_at: new Date().toISOString() }).eq('id', id);
  },
};

// ============= Mapel =============
export const mapelService = {
  async getAll() {
    return supabase.from('mapel')
      .select('*, jurusan:jurusan_id(kode, nama)')
      .is('deleted_at', null).order('kode');
  },
  async create(data: TablesInsert<'mapel'>) {
    return supabase.from('mapel').insert(data);
  },
  async update(id: string, data: TablesUpdate<'mapel'>) {
    return supabase.from('mapel').update(data).eq('id', id);
  },
  async softDelete(id: string) {
    return supabase.from('mapel').update({ deleted_at: new Date().toISOString() }).eq('id', id);
  },
};

// ============= Tahun Ajaran =============
export const tahunAjaranService = {
  async getAll() {
    return supabase.from('tahun_ajaran').select('*').is('deleted_at', null).order('nama', { ascending: false });
  },
  async getActive() {
    return supabase.from('tahun_ajaran').select('id').eq('is_active', true).single();
  },
  async create(data: TablesInsert<'tahun_ajaran'>) {
    return supabase.from('tahun_ajaran').insert(data);
  },
  async update(id: string, data: TablesUpdate<'tahun_ajaran'>) {
    return supabase.from('tahun_ajaran').update(data).eq('id', id);
  },
  async deactivateAll(exceptId?: string) {
    let query = supabase.from('tahun_ajaran').update({ is_active: false });
    if (exceptId) query = query.neq('id', exceptId);
    return query;
  },
  async softDelete(id: string) {
    return supabase.from('tahun_ajaran').update({ deleted_at: new Date().toISOString() }).eq('id', id);
  },
};

// ============= Guru (Profiles with NIP) =============
export const guruService = {
  async getAll() {
    return supabase.from('profiles')
      .select('*, user_roles!inner(role)')
      .eq('user_roles.role', 'guru')
      .is('deleted_at', null)
      .order('full_name');
  },
  async getList() {
    return supabase.from('profiles')
      .select('id, full_name, nip')
      .not('nip', 'is', null)
      .is('deleted_at', null);
  },
};

// ============= Siswa (Profiles with NIS) =============
export const siswaService = {
  async getAll() {
    return supabase.from('profiles')
      .select('*, kelas:kelas_id(nama), jurusan:jurusan_id(kode, nama), user_roles!inner(role)')
      .eq('user_roles.role', 'siswa')
      .is('deleted_at', null)
      .order('full_name');
  },
  async getByKelas(kelasId: string) {
    return supabase.from('profiles')
      .select('id, full_name, nis')
      .eq('kelas_id', kelasId)
      .is('deleted_at', null)
      .order('full_name');
  },
};
