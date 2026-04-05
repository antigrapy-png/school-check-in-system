import React, { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import {
  Users, GraduationCap, BookOpen, ClipboardList,
  TrendingUp, UserCheck, AlertTriangle, Calendar, Clock
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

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

// Admin Dashboard with real data
const AdminDashboard: React.FC = () => {
  const [stats, setStats] = useState({ siswa: 0, guru: 0, kelas: 0, kehadiran: '0' });
  const [weeklyData, setWeeklyData] = useState<any[]>([]);
  const [recentLogs, setRecentLogs] = useState<any[]>([]);

  useEffect(() => {
    const fetchStats = async () => {
      const [siswaRoles, guruRoles, kelasRes] = await Promise.all([
        supabase.from('user_roles').select('user_id', { count: 'exact', head: true }).eq('role', 'siswa'),
        supabase.from('user_roles').select('user_id', { count: 'exact', head: true }).eq('role', 'guru'),
        supabase.from('kelas').select('id', { count: 'exact', head: true }).is('deleted_at', null),
      ]);

      // Today's attendance
      const today = new Date().toISOString().split('T')[0];
      const { data: todayAbs } = await supabase.from('absensi_harian').select('status').eq('tanggal', today);
      const totalToday = todayAbs?.length || 0;
      const hadirToday = todayAbs?.filter(a => a.status === 'hadir').length || 0;
      const pct = totalToday > 0 ? ((hadirToday / totalToday) * 100).toFixed(1) : '0';

      setStats({
        siswa: siswaRoles.count || 0,
        guru: guruRoles.count || 0,
        kelas: kelasRes.count || 0,
        kehadiran: pct + '%',
      });

      // Weekly data
      const days = [];
      const hariNames = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const dateStr = d.toISOString().split('T')[0];
        const { data } = await supabase.from('absensi_harian').select('status').eq('tanggal', dateStr);
        const h = data?.filter(a => a.status === 'hadir').length || 0;
        const a = data?.filter(a => a.status === 'alpha').length || 0;
        days.push({ name: hariNames[d.getDay()], hadir: h, alpha: a });
      }
      setWeeklyData(days);

      // Recent logs
      const { data: logs } = await supabase.from('activity_logs').select('*').order('created_at', { ascending: false }).limit(5);
      setRecentLogs(logs || []);
    };
    fetchStats();
  }, []);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Siswa" value={stats.siswa} icon={<GraduationCap />} gradient="gradient-siswa" />
        <StatCard title="Total Guru" value={stats.guru} icon={<Users />} gradient="gradient-guru" />
        <StatCard title="Kehadiran Hari Ini" value={stats.kehadiran} icon={<UserCheck />} gradient="gradient-admin" />
        <StatCard title="Kelas Aktif" value={stats.kelas} icon={<BookOpen />} gradient="gradient-siswa" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="glass-card p-6">
          <h3 className="font-semibold text-foreground mb-4">Tren Kehadiran Minggu Ini</h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={weeklyData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" fontSize={12} />
              <YAxis fontSize={12} />
              <Tooltip />
              <Bar dataKey="hadir" fill="hsl(var(--guru))" name="Hadir" />
              <Bar dataKey="alpha" fill="hsl(var(--destructive))" name="Alpha" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="glass-card p-6">
          <h3 className="font-semibold text-foreground mb-4">Aktivitas Terbaru</h3>
          <div className="space-y-3">
            {recentLogs.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">Belum ada aktivitas</p>
            ) : recentLogs.map((log, i) => (
              <div key={i} className="flex items-center gap-3 p-3 rounded-xl hover:bg-accent/50 transition-colors">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                  <Clock className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-foreground truncate">{log.action} - {log.entity_type || ''}</p>
                  <p className="text-xs text-muted-foreground">{log.created_at ? new Date(log.created_at).toLocaleString('id-ID') : ''}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

// Guru Dashboard with real data
const GuruDashboard: React.FC = () => {
  const { user } = useAuth();
  const [jadwalHariIni, setJadwalHariIni] = useState<any[]>([]);
  const [izinPending, setIzinPending] = useState(0);

  useEffect(() => {
    if (!user) return;
    const fetchData = async () => {
      const today = new Date().getDay(); // 0=Sun, 1=Mon...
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
    };
    fetchData();
  }, [user]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard title="Jadwal Hari Ini" value={jadwalHariIni.length} icon={<Calendar />} gradient="gradient-guru" />
        <StatCard title="Izin Pending" value={izinPending} icon={<ClipboardList />} gradient="gradient-siswa" />
        <StatCard title="Status" value="Aktif" icon={<UserCheck />} gradient="gradient-guru" subtitle="Semester Ganjil" />
      </div>
      <div className="glass-card p-6">
        <h3 className="font-semibold text-foreground mb-4">Jadwal Mengajar Hari Ini</h3>
        {jadwalHariIni.length === 0 ? (
          <p className="text-center text-muted-foreground py-4">Tidak ada jadwal hari ini</p>
        ) : (
          <div className="space-y-3">
            {jadwalHariIni.map((j, i) => (
              <div key={i} className="flex items-center gap-4 p-4 rounded-xl bg-accent/30 hover:bg-accent/50 transition-colors">
                <div className="text-sm font-mono text-primary font-medium w-32">{j.jam_mulai} - {j.jam_selesai}</div>
                <div className="flex-1">
                  <p className="font-medium text-foreground">{(j.kelas as any)?.nama}</p>
                  <p className="text-sm text-muted-foreground">{(j.mapel as any)?.nama}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

// Siswa Dashboard with real data
const SiswaDashboard: React.FC = () => {
  const { user, profile } = useAuth();
  const [stats, setStats] = useState({ hadir: 0, izin: 0, sakit: 0, alpha: 0 });
  const [jadwalHariIni, setJadwalHariIni] = useState<any[]>([]);

  useEffect(() => {
    if (!user) return;
    const fetchData = async () => {
      // Attendance stats
      const { data: absensi } = await supabase
        .from('absensi_harian')
        .select('status')
        .eq('siswa_id', user.id);
      const counts = { hadir: 0, izin: 0, sakit: 0, alpha: 0 };
      (absensi || []).forEach(a => {
        if (a.status in counts) counts[a.status as keyof typeof counts]++;
      });
      setStats(counts);

      // Today's schedule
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
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Hadir" value={stats.hadir} icon={<UserCheck />} gradient="gradient-siswa" />
        <StatCard title="Izin/Sakit" value={stats.izin + stats.sakit} icon={<ClipboardList />} gradient="gradient-guru" />
        <StatCard title="Alpha" value={stats.alpha} icon={<AlertTriangle />} gradient="gradient-admin" />
        <StatCard title="Persentase" value={pct + '%'} icon={<TrendingUp />} gradient="gradient-siswa" />
      </div>
      <div className="glass-card p-6">
        <h3 className="font-semibold text-foreground mb-4">Jadwal Hari Ini</h3>
        {jadwalHariIni.length === 0 ? (
          <p className="text-center text-muted-foreground py-4">Tidak ada jadwal hari ini</p>
        ) : (
          <div className="space-y-3">
            {jadwalHariIni.map((j, i) => (
              <div key={i} className="flex items-center gap-4 p-4 rounded-xl hover:bg-accent/50 transition-colors">
                <div className="text-sm font-mono text-primary font-medium w-32">{j.jam_mulai} - {j.jam_selesai}</div>
                <div className="flex-1">
                  <p className="font-medium text-foreground">{(j.mapel as any)?.nama}</p>
                  <p className="text-sm text-muted-foreground">{(j.guru as any)?.full_name}</p>
                </div>
              </div>
            ))}
          </div>
        )}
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
