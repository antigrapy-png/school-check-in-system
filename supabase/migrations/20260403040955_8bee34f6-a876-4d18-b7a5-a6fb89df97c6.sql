
DROP POLICY "absensi_harian_insert" ON public.absensi_harian;
CREATE POLICY "absensi_harian_insert" ON public.absensi_harian FOR INSERT TO authenticated 
  WITH CHECK (siswa_id = auth.uid() OR has_role(auth.uid(), 'guru') OR has_role(auth.uid(), 'admin'));

DROP POLICY "absensi_mapel_insert" ON public.absensi_mapel;
CREATE POLICY "absensi_mapel_insert" ON public.absensi_mapel FOR INSERT TO authenticated 
  WITH CHECK (siswa_id = auth.uid() OR has_role(auth.uid(), 'guru') OR has_role(auth.uid(), 'admin'));

DROP POLICY "logs_insert" ON public.activity_logs;
CREATE POLICY "logs_insert" ON public.activity_logs FOR INSERT TO authenticated 
  WITH CHECK (user_id = auth.uid() OR has_role(auth.uid(), 'admin'));
