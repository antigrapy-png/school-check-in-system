
-- Only add FKs that don't exist yet. Use DO blocks to check.
DO $$
BEGIN
  -- absensi_harian.siswa_id
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'absensi_harian_siswa_id_fkey') THEN
    ALTER TABLE public.absensi_harian ADD CONSTRAINT absensi_harian_siswa_id_fkey FOREIGN KEY (siswa_id) REFERENCES public.profiles(id) ON DELETE CASCADE;
  END IF;
  -- absensi_mapel.siswa_id
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'absensi_mapel_siswa_id_fkey') THEN
    ALTER TABLE public.absensi_mapel ADD CONSTRAINT absensi_mapel_siswa_id_fkey FOREIGN KEY (siswa_id) REFERENCES public.profiles(id) ON DELETE CASCADE;
  END IF;
  -- izin.siswa_id
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'izin_siswa_id_fkey') THEN
    ALTER TABLE public.izin ADD CONSTRAINT izin_siswa_id_fkey FOREIGN KEY (siswa_id) REFERENCES public.profiles(id) ON DELETE CASCADE;
  END IF;
  -- jadwal.guru_id
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'jadwal_guru_id_fkey') THEN
    ALTER TABLE public.jadwal ADD CONSTRAINT jadwal_guru_id_fkey FOREIGN KEY (guru_id) REFERENCES public.profiles(id);
  END IF;
  -- qr_sessions.guru_id
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'qr_sessions_guru_id_fkey') THEN
    ALTER TABLE public.qr_sessions ADD CONSTRAINT qr_sessions_guru_id_fkey FOREIGN KEY (guru_id) REFERENCES public.profiles(id);
  END IF;
  -- user_roles.user_id
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'user_roles_user_id_fkey') THEN
    ALTER TABLE public.user_roles ADD CONSTRAINT user_roles_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
  END IF;
  -- activity_logs.user_id
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'activity_logs_user_id_fkey') THEN
    ALTER TABLE public.activity_logs ADD CONSTRAINT activity_logs_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE SET NULL;
  END IF;
  -- notifications.user_id
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'notifications_user_id_fkey') THEN
    ALTER TABLE public.notifications ADD CONSTRAINT notifications_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
  END IF;
  -- notifications.created_by
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'notifications_created_by_fkey') THEN
    ALTER TABLE public.notifications ADD CONSTRAINT notifications_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE SET NULL;
  END IF;
  -- unique constraints
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'absensi_harian_unique_daily') THEN
    ALTER TABLE public.absensi_harian ADD CONSTRAINT absensi_harian_unique_daily UNIQUE (siswa_id, tanggal, kelas_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'absensi_mapel_unique_daily') THEN
    ALTER TABLE public.absensi_mapel ADD CONSTRAINT absensi_mapel_unique_daily UNIQUE (siswa_id, tanggal, jadwal_id);
  END IF;
END$$;

-- Kalender Akademik table
CREATE TABLE IF NOT EXISTS public.kalender_akademik (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  judul TEXT NOT NULL,
  deskripsi TEXT,
  tanggal_mulai DATE NOT NULL,
  tanggal_selesai DATE NOT NULL,
  tipe TEXT NOT NULL DEFAULT 'event',
  tahun_ajaran_id UUID REFERENCES public.tahun_ajaran(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

ALTER TABLE public.kalender_akademik ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'kalender_select' AND tablename = 'kalender_akademik') THEN
    CREATE POLICY "kalender_select" ON public.kalender_akademik FOR SELECT TO authenticated USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'kalender_admin' AND tablename = 'kalender_akademik') THEN
    CREATE POLICY "kalender_admin" ON public.kalender_akademik FOR ALL TO authenticated USING (has_role(auth.uid(), 'admin'::app_role));
  END IF;
END$$;

CREATE OR REPLACE TRIGGER update_kalender_updated_at BEFORE UPDATE ON public.kalender_akademik
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
