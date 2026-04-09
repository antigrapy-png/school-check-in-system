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

    const defaultPassword = "password123";
    const results: string[] = [];

    // Helper to create user
    async function createUser(email: string, fullName: string, role: string, extra: Record<string, unknown>) {
      const { data: authData, error: authError } = await supabase.auth.admin.createUser({
        email,
        password: defaultPassword,
        email_confirm: true,
        user_metadata: { full_name: fullName },
      });

      if (authError) {
        // Skip if already exists
        if (authError.message?.includes("already been registered")) {
          results.push(`SKIP: ${email} already exists`);
          return null;
        }
        throw authError;
      }

      const userId = authData.user.id;

      // Update profile with extra fields
      await supabase.from("profiles").update({ ...extra, full_name: fullName }).eq("id", userId);

      // Assign role
      await supabase.from("user_roles").insert({ user_id: userId, role });

      results.push(`OK: ${email} (${role}) - ${fullName}`);
      return userId;
    }

    // 1. Admin
    await createUser("admin@sekolah.id", "Administrator", "admin", {});

    // 2. Get jurusan & kelas for assignments
    const { data: jurusanList } = await supabase.from("jurusan").select("id, kode").is("deleted_at", null);
    const { data: kelasList } = await supabase.from("kelas").select("id, nama, jurusan_id, tingkat, nomor_kelas").is("deleted_at", null);

    // 3. Seed 10 Guru with NIP
    const guruData = [
      { name: "Budi Santoso", nip: "198501012010011001" },
      { name: "Siti Rahayu", nip: "198602022011012002" },
      { name: "Ahmad Hidayat", nip: "198703032012011003" },
      { name: "Dewi Lestari", nip: "198804042013012004" },
      { name: "Eko Prasetyo", nip: "198905052014011005" },
      { name: "Fitri Handayani", nip: "199006062015012006" },
      { name: "Gunawan Wibowo", nip: "199107072016011007" },
      { name: "Hesti Nurjanah", nip: "199208082017012008" },
      { name: "Irfan Hakim", nip: "199309092018011009" },
      { name: "Joko Widodo", nip: "199410102019011010" },
    ];

    for (const g of guruData) {
      const email = `guru.${g.nip}@sekolah.internal`;
      await createUser(email, g.name, "guru", { nip: g.nip });
    }

    // 4. Seed 30 Siswa (1 per kelas) with NIS
    if (kelasList && kelasList.length > 0) {
      const siswaNames = [
        "Andi Pratama", "Bima Setiawan", "Citra Dewi", "Dian Safitri", "Eka Putri",
        "Farhan Maulana", "Gita Permata", "Hana Safira", "Ivan Kurniawan", "Jasmine Aulia",
        "Kevin Saputra", "Lina Marlina", "Mira Susanti", "Nadia Rahma", "Oscar Firmansyah",
        "Putri Amelia", "Qorin Fadilah", "Reza Mahendra", "Sari Indah", "Teguh Prabowo",
        "Ulfa Maysaroh", "Vino Bastian", "Wulan Sari", "Xena Valentina", "Yusuf Ramadhan",
        "Zahra Khairunnisa", "Arief Budiman", "Bella Octavia", "Cahyo Nugroho", "Dinda Permatasari",
      ];

      for (let i = 0; i < kelasList.length && i < siswaNames.length; i++) {
        const kelas = kelasList[i];
        const nis = `2025${String(i + 1).padStart(4, "0")}`;
        const email = `siswa.${nis}@sekolah.internal`;
        await createUser(email, siswaNames[i], "siswa", {
          nis,
          kelas_id: kelas.id,
        });
      }
    }

    return new Response(JSON.stringify({ success: true, results }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
