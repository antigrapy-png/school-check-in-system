import React, { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import {
  Users, GraduationCap, BookOpen, ClipboardList,
  TrendingUp, UserCheck, AlertTriangle, Calendar, Clock, FileText, QrCode
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { Progress } from '@/components/ui/progress';
import type { Tables } from '@/integrations/supabase/types';

const StatCard: React.FC<{
  title: string; value: string | number; icon: React.ReactNode; subtitle?: string; gradient?: string;
}> = ({ title, value, icon, subtitle, gradient = 'gradient-admin' }) => (
  <div className="stat-card animate-slide-up">
    <div className="flex items-start justify-between">
      <div>
        <p className="text-sm text-muted-foreground font-medium">{title}</p>
        <p className="text-3xl font-bold text-foreground mt-2">{value}</p>
        {subtitle && <p className="text-sm text-muted-foreground mt-1">{subtitle}</p>}
      </div>
      <div className={`w-12 h-12 rounded-2xl ${gradient} flex items-center justify-center`}>
        {React.cloneElement(icon as React.ReactElement, { className: 'w-6 h-6 text-primary-foreground' })}
      </div>
    </div>
  </div>
);

// Admin Dashboard
const AdminDashboard: React.FC = () => {
  const [stats, setStats] = useState({ siswa: 0, guru: 0, kelas: 0, kehadiran: '0', izinPending: 0, totalAbsensi: 0 });
  const [weeklyData, setWeeklyData] = useState<{ name: string; hadir: number; alpha: number; izin: number }[]>([]);
  const [recentLogs, setRecentLogs] = useState<Tables<'activity_logs'>[]>([]);
  const [topAlpha, setTopAlpha] = useState<{ name: string; nis: string; count: number }[]>([]);

  useEffect(() => {
    const fetchAll = async () => {
      const [siswaRoles, guruRoles, kelasRes, izinRes] = await Promise.all([
        supabase.from('user_roles').select('user_id', { count: 'exact', head: true }).eq('role', 'siswa'),
        supabase.from('user_roles').select('user_id', { count: 'exact', head: true }).eq('role', 'guru'),
        supabase.from('kelas').select('id', { count: 'exact', head: true }).is('deleted_at', null),
        supabase.from('izin').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
      ]);

      const today = new Date().toISOString().split('T')[0];
      const { data: todayAbs } = await supabase.from('absensi_harian').select('status').eq('tanggal', today);
      const totalToday = todayAbs?.length || 0;
      const hadirToday = todayAbs?.filter(a => a.status === 'hadir').length || 0;
      const pct = totalToday > 0 ? ((hadirToday / totalToday) * 100).toFixed(1) : '0';

      setStats({
        siswa: siswaRoles.count || 0, guru: guruRoles.count || 0, kelas: kelasRes.count || 0,
        kehadiran: pct + '%', izinPending: izinRes.count || 0, totalAbsensi: totalToday,
      });

      // Weekly trend
      const days = [];
      const hariNames = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
      for (let i = 6; i >= 0; i--) {
        const d = new Date(); d.setDate(d.getDate() - i);
        const dateStr = d.toISOString().split('T')[0];
        const { data } = await supabase.from('absensi_harian').select('status').eq('tanggal', dateStr);
        days.push({
          name: hariNames[d.getDay()],
          hadir: data?.filter(a => a.status === 'hadir').length || 0,
          alpha: data?.filter(a => a.status === 'alpha').length || 0,
          izin: data?.filter(a => a.status === 'izin' || a.status === 'sakit').length || 0,
        });
      }
      setWeeklyData(days);

      // Recent logs
      const { data: logs } = await supabase.from('activity_logs').select('*').order('created_at', { ascending: false }).limit(5);
      setRecentLogs(logs || []);

      // Top alpha students
      const { data: allAbs } = await supabase.from('absensi_harian').select('siswa_id, status').eq('status', 'alpha');
      const alphaCounts: Record<string, number> = {};
      (allAbs || []).forEach(a => { alphaCounts[a.siswa_id] = (alphaCounts[a.siswa_id] || 0) + 1; });
      const topIds = Object.entries(alphaCounts).sort((a, b) => b[1] - a[1]).slice(0, 5);
      if (topIds.length > 0) {
        const { data: profiles } = await supabase.from('profiles').select('id, full_name, nis').in('id', topIds.map(t => t[0]));
        setTopAlpha(topIds.map(([id, count]) => {
          const p = profiles?.find(pr => pr.id === id);
          return { name: p?.full_name || 'Unknown', nis: p?.nis || '-', count };
        }));
      }
    };
    fetchAll();
  }, []);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Siswa" value={stats.siswa} icon={<GraduationCap />} gradient="gradient-siswa" />
        <StatCard title="Total Guru" value={stats.guru} icon={<Users />} gradient="gradient-guru" />
        <StatCard title="Kehadiran Hari Ini" value={stats.kehadiran} icon={<UserCheck />} gradient="gradient-admin" subtitle={`${stats.totalAbsensi} siswa tercatat`} />
        <StatCard title="Izin Pending" value={stats.izinPending} icon={<FileText />} gradient="gradient-siswa" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="glass-card p-6">
          <h3 className="font-semibold text-foreground mb-4">Tren Kehadiran Minggu Ini</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={weeklyData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" fontSize={12} />
              <YAxis fontSize={12} />
              <Tooltip />
              <Legend />
              <Bar dataKey="hadir" fill="hsl(var(--primary))" name="Hadir" />
              <Bar dataKey="izin" fill="hsl(220 70% 55%)" name="Izin/Sakit" />
              <Bar dataKey="alpha" fill="hsl(var(--destructive))" name="Alpha" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="glass-card p-6">
          <h3 className="font-semibold text-foreground mb-4">Siswa Paling Sering Alpha</h3>
          {topAlpha.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">Belum ada data alpha</p>
          ) : (
            <div className="space-y-3">
              {topAlpha.map((s, i) => (
                <div key={i} className="flex items-center gap-3">
                  <span className="w-6 h-6 rounded-full bg-destructive/10 flex items-center justify-center text-xs font-bold text-destructive">{i + 1}</span>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-foreground">{s.name}</p>
                    <p className="text-xs text-muted-foreground">{s.nis}</p>
                  </div>
                  <span className="text-sm font-bold text-destructive">{s.count}x</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="glass-card p-6">
        <h3 className="font-semibold text-foreground mb-4">Aktivitas Terbaru</h3>
        <div className="space-y-3">
          {recentLogs.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">Belum ada aktivitas</p>
          ) : recentLogs.map((log, i) => (
            <div key={i} className="flex items-center gap-3 p-3 rounded-xl hover:bg-accent/50 transition-colors">
              <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary"><Clock className="w-4 h-4" /></div>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-foreground truncate">{log.action} - {log.entity_type || ''}</p>
                <p className="text-xs text-muted-foreground">{log.created_at ? new Date(log.created_at).toLocaleString('id-ID') : ''}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// Guru Dashboard with wali kelas support
const GuruDashboard: React.FC = () => {
  const { user, profile } = useAuth();
  const [jadwalHariIni, setJadwalHariIni] = useState<(Tables<'jadwal'> & { mapel?: { nama: string } | null, kelas?: { nama: string } | null })[]>([]);
  const [izinPending, setIzinPending] = useState(0);
  const [waliKelasStats, setWaliKelasStats] = useState<{ kelas: string; hadir: number; total: number } | null>(null);
  const [totalSiswa, setTotalSiswa] = useState(0);

  useEffect(() => {
    if (!user) return;
    const fetchData = async () => {
      const today = new Date().getDay();
      const { data: jadwal } = await supabase
        .from('jadwal')
        .select('*, mapel:mapel_id(nama, kode), kelas:kelas_id(nama)')
        .eq('guru_id', user.id)
        .eq('hari', today)
        .is('deleted_at', null)
        .order('jam_ke');
      setJadwalHariIni(jadwal || []);

      const { count } = await supabase.from('izin').select('id', { count: 'exact', head: true }).eq('status', 'pending');
      setIzinPending(count || 0);

      // Count unique classes taught
      const { data: allJadwal } = await supabase.from('jadwal').select('kelas_id').eq('guru_id', user.id).is('deleted_at', null);
      const uniqueKelas = new Set((allJadwal || []).map(j => j.kelas_id));

      // Check if wali kelas
      if (profile?.is_wali_kelas && profile?.kelas_id) {
        const { data: kelas } = await supabase.from('kelas').select('nama').eq('id', profile.kelas_id).single();
        const todayStr = new Date().toISOString().split('T')[0];
        const { data: absensi } = await supabase.from('absensi_harian').select('status').eq('kelas_id', profile.kelas_id).eq('tanggal', todayStr);
        const hadirCount = absensi?.filter(a => a.status === 'hadir').length || 0;
        setWaliKelasStats({ kelas: kelas?.nama || '', hadir: hadirCount, total: absensi?.length || 0 });
      }

      // Count students in taught classes
      if (uniqueKelas.size > 0) {
        const { count: sc } = await supabase.from('profiles').select('id', { count: 'exact', head: true }).in('kelas_id', Array.from(uniqueKelas));
        setTotalSiswa(sc || 0);
      }
    };
    fetchData();
  }, [user, profile]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Jadwal Hari Ini" value={jadwalHariIni.length} icon={<Calendar />} gradient="gradient-guru" />
        <StatCard title="Izin Pending" value={izinPending} icon={<ClipboardList />} gradient="gradient-siswa" />
        <StatCard title="Total Siswa Diajar" value={totalSiswa} icon={<GraduationCap />} gradient="gradient-admin" />
        <StatCard title="Status" value="Aktif" icon={<UserCheck />} gradient="gradient-guru" subtitle={profile?.is_wali_kelas ? 'Wali Kelas' : 'Guru Mapel'} />
      </div>

      {waliKelasStats && (
        <div className="glass-card p-6">
          <h3 className="font-semibold text-foreground mb-4">🎓 Wali Kelas: {waliKelasStats.kelas}</h3>
          <div className="flex items-center gap-4">
            <div className="flex-1">
              <div className="flex justify-between mb-1">
                <span className="text-sm text-muted-foreground">Kehadiran Hari Ini</span>
                <span className="text-sm font-bold text-foreground">{waliKelasStats.hadir}/{waliKelasStats.total}</span>
              </div>
              <Progress value={waliKelasStats.total > 0 ? (waliKelasStats.hadir / waliKelasStats.total) * 100 : 0} className="h-3" />
            </div>
          </div>
        </div>
      )}

      <div className="glass-card p-6">
        <h3 className="font-semibold text-foreground mb-4">Jadwal Mengajar Hari Ini</h3>
        {jadwalHariIni.length === 0 ? (
          <p className="text-center text-muted-foreground py-4">Tidak ada jadwal hari ini</p>
        ) : (
          <div className="space-y-3">
            {jadwalHariIni.map((j, i) => (
              <div key={i} className="flex items-center gap-4 p-4 rounded-xl bg-accent/30 hover:bg-accent/50 transition-colors">
                <div className="w-10 h-10 rounded-xl gradient-guru flex items-center justify-center">
                  <BookOpen className="w-5 h-5 text-primary-foreground" />
                </div>
                <div className="text-sm font-mono text-primary font-medium w-32">{j.jam_mulai} - {j.jam_selesai}</div>
                <div className="flex-1">
                  <p className="font-medium text-foreground">{j.kelas?.nama}</p>
                  <p className="text-sm text-muted-foreground">{j.mapel?.nama}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

// Siswa Dashboard
const SiswaDashboard: React.FC = () => {
  const { user, profile } = useAuth();
  const [stats, setStats] = useState({ hadir: 0, izin: 0, sakit: 0, alpha: 0 });
  const [jadwalHariIni, setJadwalHariIni] = useState<(Tables<'jadwal'> & { mapel?: { nama: string } | null, guru?: { full_name: string } | null })[]>([]);
  const [recentAbsensi, setRecentAbsensi] = useState<Tables<'absensi_harian'>[]>([]);

  useEffect(() => {
    if (!user) return;
    const fetchData = async () => {
      const { data: absensi } = await supabase.from('absensi_harian').select('status, tanggal').eq('siswa_id', user.id).order('tanggal', { ascending: false });
      const counts = { hadir: 0, izin: 0, sakit: 0, alpha: 0 };
      (absensi || []).forEach(a => { if (a.status in counts) counts[a.status as keyof typeof counts]++; });
      setStats(counts);
      setRecentAbsensi((absensi || []).slice(0, 7));

      if (profile?.kelas_id) {
        const today = new Date().getDay();
        const { data: jadwal } = await supabase
          .from('jadwal')
          .select('*, mapel:mapel_id(nama), guru:guru_id(full_name)')
          .eq('kelas_id', profile.kelas_id)
          .eq('hari', today)
          .is('deleted_at', null)
          .order('jam_ke');
        setJadwalHariIni(jadwal || []);
      }
    };
    fetchData();
  }, [user, profile]);

  const total = stats.hadir + stats.izin + stats.sakit + stats.alpha;
  const pct = total > 0 ? ((stats.hadir / total) * 100).toFixed(1) : '0';

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Hadir" value={stats.hadir} icon={<UserCheck />} gradient="gradient-siswa" />
        <StatCard title="Izin/Sakit" value={stats.izin + stats.sakit} icon={<ClipboardList />} gradient="gradient-guru" />
        <StatCard title="Alpha" value={stats.alpha} icon={<AlertTriangle />} gradient="gradient-admin" />
        <StatCard title="Persentase" value={pct + '%'} icon={<TrendingUp />} gradient="gradient-siswa" subtitle={`dari ${total} hari`} />
      </div>

      {/* Progress bar */}
      <div className="glass-card p-6">
        <div className="flex items-center justify-between mb-2">
          <h3 className="font-semibold text-foreground">Tingkat Kehadiran</h3>
          <span className={`text-lg font-bold ${Number(pct) >= 80 ? 'text-primary' : Number(pct) >= 60 ? 'text-foreground' : 'text-destructive'}`}>{pct}%</span>
        </div>
        <Progress value={Number(pct)} className="h-4" />
        <p className="text-xs text-muted-foreground mt-2">Minimum kehadiran yang disarankan: 80%</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Recent attendance */}
        <div className="glass-card p-6">
          <h3 className="font-semibold text-foreground mb-4">Riwayat 7 Hari Terakhir</h3>
          <div className="space-y-2">
            {recentAbsensi.length === 0 ? (
              <p className="text-center text-muted-foreground py-4">Belum ada data</p>
            ) : recentAbsensi.map((a, i) => (
              <div key={i} className="flex items-center justify-between p-3 rounded-xl hover:bg-accent/50 transition-colors">
                <span className="text-sm font-mono text-muted-foreground">{a.tanggal}</span>
                <span className={`text-sm font-semibold px-3 py-1 rounded-full ${
                  a.status === 'hadir' ? 'bg-primary/10 text-primary' :
                  a.status === 'alpha' ? 'bg-destructive/10 text-destructive' :
                  'bg-secondary text-secondary-foreground'
                }`}>{a.status}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Today's schedule */}
        <div className="glass-card p-6">
          <h3 className="font-semibold text-foreground mb-4">Jadwal Hari Ini</h3>
          {jadwalHariIni.length === 0 ? (
            <p className="text-center text-muted-foreground py-4">Tidak ada jadwal hari ini</p>
          ) : (
            <div className="space-y-3">
              {jadwalHariIni.map((j, i) => (
                <div key={i} className="flex items-center gap-4 p-3 rounded-xl hover:bg-accent/50 transition-colors">
                  <div className="w-8 h-8 rounded-lg gradient-siswa flex items-center justify-center">
                    <BookOpen className="w-4 h-4 text-primary-foreground" />
                  </div>
                  <div className="text-xs font-mono text-primary font-medium w-28">{j.jam_mulai} - {j.jam_selesai}</div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-foreground">{j.mapel?.nama}</p>
                    <p className="text-xs text-muted-foreground">{j.guru?.full_name}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const DashboardPage: React.FC = () => {
  const { role } = useAuth();
  switch (role) {
    case 'guru': return <GuruDashboard />;
    case 'siswa': return <SiswaDashboard />;
    default: return <AdminDashboard />;
  }
};

export default DashboardPage;
