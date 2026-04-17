import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceRoleKey);
    const results: string[] = [];

    // Get reference data
    const { data: tahunAjaran } = await supabase.from("tahun_ajaran").select("id").eq("is_active", true).single();
    const taId = tahunAjaran!.id;

    const { data: semesters } = await supabase.from("semester").select("id, tipe").eq("tahun_ajaran_id", taId);
    const semGanjil = semesters?.find(s => s.tipe === "ganjil")?.id;
    const semGenap = semesters?.find(s => s.tipe === "genap")?.id;
    const activeSemId = semGenap || semGanjil;

    const { data: kelasList } = await supabase.from("kelas").select("id, nama").is("deleted_at", null);
    const { data: mapelList } = await supabase.from("mapel").select("id, kode, nama").is("deleted_at", null);
    const { data: guruList } = await supabase.from("profiles").select("id, full_name").not("nip", "is", null).is("deleted_at", null);
    const { data: siswaList } = await supabase.from("profiles").select("id, full_name, kelas_id").not("nis", "is", null).is("deleted_at", null);

    if (!kelasList || !mapelList || !guruList || !siswaList || !activeSemId) {
      throw new Error("Missing reference data");
    }

    // ========== 1. SEED JADWAL ==========
    const { count: jadwalCount } = await supabase.from("jadwal").select("id", { count: "exact", head: true });
    if ((jadwalCount || 0) === 0) {
      const jadwalRows: Record<string, unknown>[] = [];
      const jamSlots = [
        { ke: 1, mulai: "07:00", selesai: "07:45" },
        { ke: 2, mulai: "07:45", selesai: "08:30" },
        { ke: 3, mulai: "08:30", selesai: "09:15" },
        { ke: 4, mulai: "09:30", selesai: "10:15" },
        { ke: 5, mulai: "10:15", selesai: "11:00" },
        { ke: 6, mulai: "11:00", selesai: "11:45" },
        { ke: 7, mulai: "12:30", selesai: "13:15" },
        { ke: 8, mulai: "13:15", selesai: "14:00" },
      ];

      // For each kelas, assign 6 mapel across Mon-Sat (hari 1-6)
      const commonMapel = mapelList.filter(m => !["PW","BD","PBO","TKRO","TBOD","PKS","TEID"].includes(m.kode));

      for (const kelas of kelasList.slice(0, 10)) {
        for (let hari = 1; hari <= 5; hari++) {
          // 4 jam per hari per kelas
          const slotsPerDay = [0, 1, 2, 3];
          for (const si of slotsPerDay) {
            const mapel = commonMapel[(hari * 4 + si) % commonMapel.length];
            const guru = guruList[(hari + si) % guruList.length];
            const slot = jamSlots[si];
            jadwalRows.push({
              kelas_id: kelas.id,
              mapel_id: mapel.id,
              guru_id: guru.id,
              hari,
              jam_ke: slot.ke,
              jam_mulai: slot.mulai,
              jam_selesai: slot.selesai,
              semester_id: activeSemId,
            });
          }
        }
      }

      // Insert in batches
      for (let i = 0; i < jadwalRows.length; i += 50) {
        const batch = jadwalRows.slice(i, i + 50);
        const { error } = await supabase.from("jadwal").insert(batch);
        if (error) {
          results.push(`ERROR jadwal batch ${i}: ${error.message}`);
        }
      }
      results.push(`OK: ${jadwalRows.length} jadwal records created`);
    } else {
      results.push(`SKIP: jadwal already has ${jadwalCount} records`);
    }

    // ========== 2. SEED ABSENSI HARIAN (last 30 days) ==========
    const { count: absCount } = await supabase.from("absensi_harian").select("id", { count: "exact", head: true });
    if ((absCount || 0) === 0) {
      const absRows: Record<string, unknown>[] = [];
      const statuses = ["hadir", "hadir", "hadir", "hadir", "hadir", "hadir", "hadir", "izin", "sakit", "alpha"];
      
      for (let dayOffset = 30; dayOffset >= 1; dayOffset--) {
        const d = new Date();
        d.setDate(d.getDate() - dayOffset);
        if (d.getDay() === 0) continue; // Skip Sunday
        const dateStr = d.toISOString().split("T")[0];

        for (const siswa of siswaList) {
          if (!siswa.kelas_id) continue;
          const status = statuses[Math.floor(Math.random() * statuses.length)];
          absRows.push({
            siswa_id: siswa.id,
            kelas_id: siswa.kelas_id,
            tanggal: dateStr,
            status,
            tahun_ajaran_id: taId,
          });
        }
      }

      // Insert in batches of 100
      for (let i = 0; i < absRows.length; i += 100) {
        const batch = absRows.slice(i, i + 100);
        const { error } = await supabase.from("absensi_harian").insert(batch);
        if (error) {
          results.push(`ERROR absensi batch ${i}: ${error.message}`);
        }
      }
      results.push(`OK: ${absRows.length} absensi_harian records created`);
    } else {
      results.push(`SKIP: absensi_harian already has ${absCount} records`);
    }

    // ========== 3. SEED IZIN (some leave requests) ==========
    const { count: izinCount } = await supabase.from("izin").select("id", { count: "exact", head: true });
    if ((izinCount || 0) === 0) {
      const izinRows: Record<string, unknown>[] = [];
      const tipes = ["sakit", "izin", "sakit", "izin", "sakit"];
      const alasanList = [
        "Demam dan flu", "Acara keluarga", "Kontrol ke dokter", 
        "Lomba antar sekolah", "Sakit perut", "Urusan keluarga mendesak",
        "Kecelakaan ringan", "Mengikuti pelatihan", "Sakit gigi", "Pernikahan keluarga",
      ];

      for (let i = 0; i < 15; i++) {
        const siswa = siswaList[i % siswaList.length];
        if (!siswa.kelas_id) continue;
        const startOffset = Math.floor(Math.random() * 20) + 1;
        const duration = Math.floor(Math.random() * 3) + 1;
        const startDate = new Date();
        startDate.setDate(startDate.getDate() - startOffset);
        const endDate = new Date(startDate);
        endDate.setDate(endDate.getDate() + duration);

        const statusOptions = ["pending", "approved", "approved", "rejected"];
        const status = statusOptions[Math.floor(Math.random() * statusOptions.length)];
        
        izinRows.push({
          siswa_id: siswa.id,
          kelas_id: siswa.kelas_id,
          tahun_ajaran_id: taId,
          tipe: tipes[i % tipes.length],
          alasan: alasanList[i % alasanList.length],
          tanggal_mulai: startDate.toISOString().split("T")[0],
          tanggal_selesai: endDate.toISOString().split("T")[0],
          status,
          approved_by: status !== "pending" ? guruList[0].id : null,
          approved_at: status !== "pending" ? new Date().toISOString() : null,
        });
      }

      const { error: izinErr } = await supabase.from("izin").insert(izinRows);
      if (izinErr) results.push(`ERROR izin: ${izinErr.message}`);
      results.push(`OK: ${izinRows.length} izin records created`);
    } else {
      results.push(`SKIP: izin already has ${izinCount} records`);
    }

    // ========== 4. SEED KALENDER AKADEMIK ==========
    const { count: kalCount } = await supabase.from("kalender_akademik").select("id", { count: "exact", head: true });
    if ((kalCount || 0) === 0) {
      const kalRows = [
        { judul: "Hari Pertama Masuk Sekolah", tipe: "event", tanggal_mulai: "2025-07-14", tanggal_selesai: "2025-07-14", tahun_ajaran_id: taId },
        { judul: "Upacara HUT RI ke-80", tipe: "event", tanggal_mulai: "2025-08-17", tanggal_selesai: "2025-08-17", tahun_ajaran_id: taId },
        { judul: "Ujian Tengah Semester Ganjil", tipe: "ujian", tanggal_mulai: "2025-09-22", tanggal_selesai: "2025-09-27", tahun_ajaran_id: taId },
        { judul: "Libur Maulid Nabi", tipe: "libur", tanggal_mulai: "2025-10-06", tanggal_selesai: "2025-10-06", tahun_ajaran_id: taId },
        { judul: "Ujian Akhir Semester Ganjil", tipe: "ujian", tanggal_mulai: "2025-12-01", tanggal_selesai: "2025-12-10", tahun_ajaran_id: taId },
        { judul: "Pembagian Rapor Semester Ganjil", tipe: "event", tanggal_mulai: "2025-12-20", tanggal_selesai: "2025-12-20", tahun_ajaran_id: taId },
        { judul: "Libur Semester Ganjil", tipe: "libur", tanggal_mulai: "2025-12-22", tanggal_selesai: "2026-01-03", tahun_ajaran_id: taId },
        { judul: "Masuk Semester Genap", tipe: "event", tanggal_mulai: "2026-01-05", tanggal_selesai: "2026-01-05", tahun_ajaran_id: taId },
        { judul: "Ujian Tengah Semester Genap", tipe: "ujian", tanggal_mulai: "2026-03-09", tanggal_selesai: "2026-03-14", tahun_ajaran_id: taId },
        { judul: "Libur Idul Fitri 1447H", tipe: "libur", tanggal_mulai: "2026-03-20", tanggal_selesai: "2026-04-01", tahun_ajaran_id: taId },
        { judul: "Ujian Akhir Semester Genap", tipe: "ujian", tanggal_mulai: "2026-05-25", tanggal_selesai: "2026-06-05", tahun_ajaran_id: taId },
        { judul: "Pembagian Rapor Semester Genap", tipe: "event", tanggal_mulai: "2026-06-20", tanggal_selesai: "2026-06-20", tahun_ajaran_id: taId },
      ];
      await supabase.from("kalender_akademik").insert(kalRows);
      results.push(`OK: ${kalRows.length} kalender_akademik records created`);
    } else {
      results.push(`SKIP: kalender already has ${kalCount} records`);
    }

    // ========== 5. SEED NOTIFICATIONS ==========
    const { count: notifCount } = await supabase.from("notifications").select("id", { count: "exact", head: true });
    if ((notifCount || 0) === 0) {
      const adminId = (await supabase.from("user_roles").select("user_id").eq("role", "admin").single()).data?.user_id;
      const notifRows: Record<string, unknown>[] = [];

      // Broadcast to all siswa
      for (const siswa of siswaList.slice(0, 10)) {
        notifRows.push({
          user_id: siswa.id,
          title: "Selamat Datang di Sistem Absensi",
          message: "Silakan scan QR Code untuk absensi harian. Pastikan hadir tepat waktu!",
          type: "broadcast",
          created_by: adminId,
        });
        notifRows.push({
          user_id: siswa.id,
          title: "Pengumuman Ujian Tengah Semester",
          message: "UTS Semester Genap akan dilaksanakan tanggal 9-14 Maret 2026. Persiapkan diri dengan baik.",
          type: "broadcast",
          created_by: adminId,
        });
      }

      // Notifications for guru
      for (const guru of guruList.slice(0, 5)) {
        notifRows.push({
          user_id: guru.id,
          title: "Reminder: Input Jadwal Mengajar",
          message: "Pastikan jadwal mengajar Anda sudah terupdate untuk semester ini.",
          type: "info",
          created_by: adminId,
        });
      }

      await supabase.from("notifications").insert(notifRows);
      results.push(`OK: ${notifRows.length} notifications created`);
    } else {
      results.push(`SKIP: notifications already has ${notifCount} records`);
    }

    // ========== 6. SEED ACTIVITY LOGS ==========
    const { count: logCount } = await supabase.from("activity_logs").select("id", { count: "exact", head: true });
    if ((logCount || 0) === 0) {
      const adminId = (await supabase.from("user_roles").select("user_id").eq("role", "admin").single()).data?.user_id;
      const logRows = [
        { user_id: adminId, action: "login", entity_type: "auth", details: { method: "email" }, ip_address: "192.168.1.1" },
        { user_id: adminId, action: "create", entity_type: "jurusan", details: { nama: "RPL" }, ip_address: "192.168.1.1" },
        { user_id: adminId, action: "create", entity_type: "kelas", details: { nama: "10 RPL 1" }, ip_address: "192.168.1.1" },
        { user_id: adminId, action: "create", entity_type: "mapel", details: { nama: "Matematika" }, ip_address: "192.168.1.1" },
        { user_id: adminId, action: "update", entity_type: "tahun_ajaran", details: { nama: "2025/2026", status: "active" }, ip_address: "192.168.1.1" },
        { user_id: guruList[0]?.id, action: "login", entity_type: "auth", details: { method: "nip" }, ip_address: "192.168.1.10" },
        { user_id: guruList[0]?.id, action: "create", entity_type: "qr_session", details: { kelas: "10 RPL 1", tipe: "harian" }, ip_address: "192.168.1.10" },
        { user_id: siswaList[0]?.id, action: "login", entity_type: "auth", details: { method: "nis" }, ip_address: "192.168.1.20" },
        { user_id: siswaList[0]?.id, action: "create", entity_type: "absensi", details: { status: "hadir" }, ip_address: "192.168.1.20" },
        { user_id: adminId, action: "create", entity_type: "broadcast", details: { title: "Pengumuman UTS" }, ip_address: "192.168.1.1" },
      ];
      await supabase.from("activity_logs").insert(logRows);
      results.push(`OK: ${logRows.length} activity_logs created`);
    } else {
      results.push(`SKIP: activity_logs already has ${logCount} records`);
    }

    return new Response(JSON.stringify({ success: true, results }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: (err as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
