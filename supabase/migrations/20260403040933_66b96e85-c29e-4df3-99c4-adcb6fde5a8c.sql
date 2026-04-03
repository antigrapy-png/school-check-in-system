
-- Tabel Tahun Ajaran
CREATE TABLE public.tahun_ajaran (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nama TEXT NOT NULL,
  is_active BOOLEAN DEFAULT false,
  tanggal_mulai DATE NOT NULL,
  tanggal_selesai DATE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  deleted_at TIMESTAMPTZ
);

-- Tabel Semester
CREATE TABLE public.semester (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tahun_ajaran_id UUID REFERENCES public.tahun_ajaran(id) ON DELETE CASCADE NOT NULL,
  tipe TEXT NOT NULL CHECK (tipe IN ('ganjil', 'genap')),
  is_active BOOLEAN DEFAULT false,
  tanggal_mulai DATE NOT NULL,
  tanggal_selesai DATE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  deleted_at TIMESTAMPTZ,
  UNIQUE(tahun_ajaran_id, tipe)
);

-- Tabel Jurusan
CREATE TABLE public.jurusan (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  kode TEXT NOT NULL UNIQUE,
  nama TEXT NOT NULL,
  deskripsi TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  deleted_at TIMESTAMPTZ
);

-- Tabel Kelas
CREATE TABLE public.kelas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  jurusan_id UUID REFERENCES public.jurusan(id) ON DELETE CASCADE NOT NULL,
  tingkat INTEGER NOT NULL CHECK (tingkat IN (10, 11, 12)),
  nomor_kelas INTEGER NOT NULL DEFAULT 1,
  nama TEXT NOT NULL,
  wali_kelas_id UUID,
  ketua_kelas_id UUID,
  tahun_ajaran_id UUID REFERENCES public.tahun_ajaran(id) ON DELETE CASCADE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  deleted_at TIMESTAMPTZ,
  UNIQUE(jurusan_id, tingkat, nomor_kelas, tahun_ajaran_id)
);

-- Tabel Mata Pelajaran
CREATE TABLE public.mapel (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  kode TEXT NOT NULL UNIQUE,
  nama TEXT NOT NULL,
  jurusan_id UUID REFERENCES public.jurusan(id),
  is_piket BOOLEAN DEFAULT false,
  jam_per_minggu INTEGER DEFAULT 2,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  deleted_at TIMESTAMPTZ
);

-- Tabel Jadwal
CREATE TABLE public.jadwal (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  kelas_id UUID REFERENCES public.kelas(id) ON DELETE CASCADE NOT NULL,
  mapel_id UUID REFERENCES public.mapel(id) ON DELETE CASCADE NOT NULL,
  guru_id UUID NOT NULL,
  hari INTEGER NOT NULL CHECK (hari >= 1 AND hari <= 5),
  jam_ke INTEGER NOT NULL CHECK (jam_ke >= 1 AND jam_ke <= 10),
  jam_mulai TIME NOT NULL,
  jam_selesai TIME NOT NULL,
  semester_id UUID REFERENCES public.semester(id) ON DELETE CASCADE NOT NULL,
  minggu_tipe TEXT DEFAULT 'semua' CHECK (minggu_tipe IN ('semua', 'ganjil', 'genap')),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  deleted_at TIMESTAMPTZ
);

-- Tabel QR Sessions
CREATE TABLE public.qr_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  jadwal_id UUID REFERENCES public.jadwal(id) ON DELETE CASCADE,
  kelas_id UUID REFERENCES public.kelas(id) ON DELETE CASCADE NOT NULL,
  mapel_id UUID REFERENCES public.mapel(id),
  guru_id UUID NOT NULL,
  tipe TEXT NOT NULL CHECK (tipe IN ('harian', 'mapel')),
  tanggal DATE NOT NULL DEFAULT CURRENT_DATE,
  tahun_ajaran_id UUID REFERENCES public.tahun_ajaran(id) NOT NULL,
  token TEXT NOT NULL UNIQUE,
  expired_at TIMESTAMPTZ NOT NULL,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Tabel Absensi Harian
CREATE TABLE public.absensi_harian (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  siswa_id UUID NOT NULL,
  kelas_id UUID REFERENCES public.kelas(id) ON DELETE CASCADE NOT NULL,
  tanggal DATE NOT NULL DEFAULT CURRENT_DATE,
  status TEXT NOT NULL CHECK (status IN ('hadir', 'izin', 'sakit', 'alpha')),
  qr_session_id UUID REFERENCES public.qr_sessions(id),
  tahun_ajaran_id UUID REFERENCES public.tahun_ajaran(id) NOT NULL,
  catatan TEXT,
  device_info JSONB,
  ip_address TEXT,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(siswa_id, tanggal, kelas_id)
);

-- Tabel Absensi Mapel
CREATE TABLE public.absensi_mapel (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  siswa_id UUID NOT NULL,
  jadwal_id UUID REFERENCES public.jadwal(id) ON DELETE CASCADE NOT NULL,
  qr_session_id UUID REFERENCES public.qr_sessions(id),
  tanggal DATE NOT NULL DEFAULT CURRENT_DATE,
  status TEXT NOT NULL CHECK (status IN ('hadir', 'izin', 'sakit', 'alpha')),
  tahun_ajaran_id UUID REFERENCES public.tahun_ajaran(id) NOT NULL,
  device_info JSONB,
  ip_address TEXT,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(siswa_id, jadwal_id, tanggal)
);

-- Tabel Perizinan
CREATE TABLE public.izin (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  siswa_id UUID NOT NULL,
  kelas_id UUID REFERENCES public.kelas(id) ON DELETE CASCADE NOT NULL,
  tipe TEXT NOT NULL CHECK (tipe IN ('izin', 'sakit')),
  tanggal_mulai DATE NOT NULL,
  tanggal_selesai DATE NOT NULL,
  alasan TEXT NOT NULL,
  file_url TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  approved_by UUID,
  approved_at TIMESTAMPTZ,
  catatan_approval TEXT,
  tahun_ajaran_id UUID REFERENCES public.tahun_ajaran(id) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Tabel Activity Logs
CREATE TABLE public.activity_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID,
  action TEXT NOT NULL,
  entity_type TEXT,
  entity_id UUID,
  details JSONB,
  ip_address TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Add jurusan_id to profiles
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS jurusan_id UUID REFERENCES public.jurusan(id);

-- Indexes
CREATE INDEX idx_kelas_jurusan ON public.kelas(jurusan_id);
CREATE INDEX idx_kelas_tahun ON public.kelas(tahun_ajaran_id);
CREATE INDEX idx_jadwal_kelas ON public.jadwal(kelas_id);
CREATE INDEX idx_jadwal_guru ON public.jadwal(guru_id);
CREATE INDEX idx_jadwal_semester ON public.jadwal(semester_id);
CREATE INDEX idx_absensi_harian_siswa ON public.absensi_harian(siswa_id);
CREATE INDEX idx_absensi_harian_tanggal ON public.absensi_harian(tanggal);
CREATE INDEX idx_absensi_harian_kelas ON public.absensi_harian(kelas_id);
CREATE INDEX idx_absensi_mapel_siswa ON public.absensi_mapel(siswa_id);
CREATE INDEX idx_absensi_mapel_tanggal ON public.absensi_mapel(tanggal);
CREATE INDEX idx_izin_siswa ON public.izin(siswa_id);
CREATE INDEX idx_izin_status ON public.izin(status);
CREATE INDEX idx_qr_sessions_token ON public.qr_sessions(token);
CREATE INDEX idx_qr_sessions_kelas ON public.qr_sessions(kelas_id);
CREATE INDEX idx_profiles_nis ON public.profiles(nis);
CREATE INDEX idx_profiles_nip ON public.profiles(nip);
CREATE INDEX idx_profiles_kelas ON public.profiles(kelas_id);
CREATE INDEX idx_activity_logs_user ON public.activity_logs(user_id);

-- Triggers for new tables
CREATE TRIGGER update_tahun_ajaran_updated_at BEFORE UPDATE ON public.tahun_ajaran FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_semester_updated_at BEFORE UPDATE ON public.semester FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_jurusan_updated_at BEFORE UPDATE ON public.jurusan FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_kelas_updated_at BEFORE UPDATE ON public.kelas FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_mapel_updated_at BEFORE UPDATE ON public.mapel FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_jadwal_updated_at BEFORE UPDATE ON public.jadwal FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_absensi_harian_updated_at BEFORE UPDATE ON public.absensi_harian FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_absensi_mapel_updated_at BEFORE UPDATE ON public.absensi_mapel FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_izin_updated_at BEFORE UPDATE ON public.izin FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- RLS
ALTER TABLE public.tahun_ajaran ENABLE ROW LEVEL SECURITY;
CREATE POLICY "tahun_ajaran_select" ON public.tahun_ajaran FOR SELECT TO authenticated USING (true);
CREATE POLICY "tahun_ajaran_admin" ON public.tahun_ajaran FOR ALL TO authenticated USING (has_role(auth.uid(), 'admin'));

ALTER TABLE public.semester ENABLE ROW LEVEL SECURITY;
CREATE POLICY "semester_select" ON public.semester FOR SELECT TO authenticated USING (true);
CREATE POLICY "semester_admin" ON public.semester FOR ALL TO authenticated USING (has_role(auth.uid(), 'admin'));

ALTER TABLE public.jurusan ENABLE ROW LEVEL SECURITY;
CREATE POLICY "jurusan_select" ON public.jurusan FOR SELECT TO authenticated USING (true);
CREATE POLICY "jurusan_admin" ON public.jurusan FOR ALL TO authenticated USING (has_role(auth.uid(), 'admin'));

ALTER TABLE public.kelas ENABLE ROW LEVEL SECURITY;
CREATE POLICY "kelas_select" ON public.kelas FOR SELECT TO authenticated USING (true);
CREATE POLICY "kelas_admin" ON public.kelas FOR ALL TO authenticated USING (has_role(auth.uid(), 'admin'));

ALTER TABLE public.mapel ENABLE ROW LEVEL SECURITY;
CREATE POLICY "mapel_select" ON public.mapel FOR SELECT TO authenticated USING (true);
CREATE POLICY "mapel_admin" ON public.mapel FOR ALL TO authenticated USING (has_role(auth.uid(), 'admin'));

ALTER TABLE public.jadwal ENABLE ROW LEVEL SECURITY;
CREATE POLICY "jadwal_select" ON public.jadwal FOR SELECT TO authenticated USING (true);
CREATE POLICY "jadwal_admin" ON public.jadwal FOR ALL TO authenticated USING (has_role(auth.uid(), 'admin'));

ALTER TABLE public.qr_sessions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "qr_select" ON public.qr_sessions FOR SELECT TO authenticated USING (true);
CREATE POLICY "qr_insert_guru" ON public.qr_sessions FOR INSERT TO authenticated WITH CHECK (has_role(auth.uid(), 'guru') OR has_role(auth.uid(), 'admin'));
CREATE POLICY "qr_update_guru" ON public.qr_sessions FOR UPDATE TO authenticated USING (guru_id = auth.uid() OR has_role(auth.uid(), 'admin'));

ALTER TABLE public.absensi_harian ENABLE ROW LEVEL SECURITY;
CREATE POLICY "absensi_harian_select" ON public.absensi_harian FOR SELECT TO authenticated USING (true);
CREATE POLICY "absensi_harian_insert" ON public.absensi_harian FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "absensi_harian_update_admin" ON public.absensi_harian FOR UPDATE TO authenticated USING (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'guru'));

ALTER TABLE public.absensi_mapel ENABLE ROW LEVEL SECURITY;
CREATE POLICY "absensi_mapel_select" ON public.absensi_mapel FOR SELECT TO authenticated USING (true);
CREATE POLICY "absensi_mapel_insert" ON public.absensi_mapel FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "absensi_mapel_update" ON public.absensi_mapel FOR UPDATE TO authenticated USING (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'guru'));

ALTER TABLE public.izin ENABLE ROW LEVEL SECURITY;
CREATE POLICY "izin_select" ON public.izin FOR SELECT TO authenticated USING (true);
CREATE POLICY "izin_insert_siswa" ON public.izin FOR INSERT TO authenticated WITH CHECK (siswa_id = auth.uid());
CREATE POLICY "izin_update_guru" ON public.izin FOR UPDATE TO authenticated USING (has_role(auth.uid(), 'guru') OR has_role(auth.uid(), 'admin'));

ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "logs_select_admin" ON public.activity_logs FOR SELECT TO authenticated USING (has_role(auth.uid(), 'admin'));
CREATE POLICY "logs_insert" ON public.activity_logs FOR INSERT TO authenticated WITH CHECK (true);

-- Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.absensi_harian;
ALTER PUBLICATION supabase_realtime ADD TABLE public.absensi_mapel;
ALTER PUBLICATION supabase_realtime ADD TABLE public.qr_sessions;
ALTER PUBLICATION supabase_realtime ADD TABLE public.izin;
