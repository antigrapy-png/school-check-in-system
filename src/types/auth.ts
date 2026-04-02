// Tipe data untuk sistem absensi sekolah

export type AppRole = 'admin' | 'guru' | 'siswa';

export interface UserProfile {
  id: string;
  full_name: string;
  role?: AppRole;
  avatar_url?: string;
  nip?: string; // Untuk guru
  nis?: string; // Untuk siswa
  is_wali_kelas?: boolean;
  is_ketua_kelas?: boolean;
  kelas_id?: string;
  created_at: string;
}

export interface LoginCredentials {
  role: AppRole;
  identifier: string; // email (admin), NIP (guru), NIS (siswa)
  password: string;
}
