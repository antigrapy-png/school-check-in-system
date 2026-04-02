import React from 'react';
import { useAuth } from '@/contexts/AuthContext';
import {
  Users, GraduationCap, BookOpen, ClipboardList,
  TrendingUp, UserCheck, AlertTriangle, Calendar
} from 'lucide-react';

// Komponen kartu statistik
const StatCard: React.FC<{
  title: string;
  value: string | number;
  icon: React.ReactNode;
  change?: string;
  gradient?: string;
}> = ({ title, value, icon, change, gradient = 'gradient-admin' }) => (
  <div className="stat-card animate-slide-up">
    <div className="flex items-start justify-between">
      <div>
        <p className="text-sm text-muted-foreground font-medium">{title}</p>
        <p className="text-3xl font-bold text-foreground mt-2">{value}</p>
        {change && (
          <p className="text-sm text-guru mt-1 flex items-center gap-1">
            <TrendingUp className="w-4 h-4" /> {change}
          </p>
        )}
      </div>
      <div className={`w-12 h-12 rounded-2xl ${gradient} flex items-center justify-center`}>
        {React.cloneElement(icon as React.ReactElement, { className: 'w-6 h-6 text-primary-foreground' })}
      </div>
    </div>
  </div>
);

// Dashboard Admin
const AdminDashboard: React.FC = () => (
  <div className="space-y-6">
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      <StatCard title="Total Siswa" value="750" icon={<GraduationCap />} change="+12 bulan ini" gradient="gradient-siswa" />
      <StatCard title="Total Guru" value="48" icon={<Users />} gradient="gradient-guru" />
      <StatCard title="Kehadiran Hari Ini" value="94%" icon={<UserCheck />} change="+2.1%" gradient="gradient-admin" />
      <StatCard title="Kelas Aktif" value="30" icon={<BookOpen />} gradient="gradient-siswa" />
    </div>

    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <div className="glass-card p-6">
        <h3 className="font-semibold text-foreground mb-4">Ringkasan Absensi Minggu Ini</h3>
        <div className="space-y-3">
          {['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat'].map((hari, i) => (
            <div key={hari} className="flex items-center gap-3">
              <span className="text-sm text-muted-foreground w-16">{hari}</span>
              <div className="flex-1 bg-secondary rounded-full h-3 overflow-hidden">
                <div
                  className="h-full rounded-full gradient-admin transition-all duration-500"
                  style={{ width: `${85 + Math.random() * 15}%`, animationDelay: `${i * 100}ms` }}
                />
              </div>
              <span className="text-sm font-medium text-foreground w-12 text-right">
                {Math.floor(85 + Math.random() * 15)}%
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="glass-card p-6">
        <h3 className="font-semibold text-foreground mb-4">Aktivitas Terbaru</h3>
        <div className="space-y-3">
          {[
            { text: 'Absensi 10 RPL 1 selesai', time: '08:15', icon: <ClipboardList className="w-4 h-4" /> },
            { text: 'Izin disetujui: Ahmad F.', time: '08:30', icon: <UserCheck className="w-4 h-4" /> },
            { text: '3 siswa alpha di 11 TKR 2', time: '09:00', icon: <AlertTriangle className="w-4 h-4" /> },
            { text: 'Jadwal minggu depan diupdate', time: '10:15', icon: <Calendar className="w-4 h-4" /> },
          ].map((item, i) => (
            <div key={i} className="flex items-center gap-3 p-3 rounded-xl hover:bg-accent/50 transition-colors">
              <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                {item.icon}
              </div>
              <div className="flex-1">
                <p className="text-sm text-foreground">{item.text}</p>
                <p className="text-xs text-muted-foreground">{item.time}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  </div>
);

// Dashboard Guru
const GuruDashboard: React.FC = () => (
  <div className="space-y-6">
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      <StatCard title="Kelas Saya" value="4" icon={<BookOpen />} gradient="gradient-guru" />
      <StatCard title="Kehadiran Hari Ini" value="96%" icon={<UserCheck />} change="+1.5%" gradient="gradient-guru" />
      <StatCard title="Izin Pending" value="3" icon={<ClipboardList />} gradient="gradient-siswa" />
    </div>
    <div className="glass-card p-6">
      <h3 className="font-semibold text-foreground mb-4">Jadwal Mengajar Hari Ini</h3>
      <div className="space-y-3">
        {[
          { jam: '07:00 - 08:30', kelas: '10 RPL 1', mapel: 'Pemrograman Web' },
          { jam: '08:30 - 10:00', kelas: '11 RPL 2', mapel: 'Basis Data' },
          { jam: '10:15 - 11:45', kelas: '12 RPL 1', mapel: 'Projek Akhir' },
        ].map((item, i) => (
          <div key={i} className="flex items-center gap-4 p-4 rounded-xl bg-guru-light/50 hover:bg-guru-light transition-colors">
            <div className="text-sm font-mono text-guru font-medium w-32">{item.jam}</div>
            <div className="flex-1">
              <p className="font-medium text-foreground">{item.kelas}</p>
              <p className="text-sm text-muted-foreground">{item.mapel}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  </div>
);

// Dashboard Siswa
const SiswaDashboard: React.FC = () => (
  <div className="space-y-6">
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      <StatCard title="Total Hadir" value="45" icon={<UserCheck />} gradient="gradient-siswa" />
      <StatCard title="Total Izin" value="2" icon={<ClipboardList />} gradient="gradient-guru" />
      <StatCard title="Persentase" value="97.8%" icon={<TrendingUp />} change="+0.3%" gradient="gradient-siswa" />
    </div>
    <div className="glass-card p-6">
      <h3 className="font-semibold text-foreground mb-4">Jadwal Pelajaran Hari Ini</h3>
      <div className="space-y-3">
        {[
          { jam: '07:00 - 08:30', mapel: 'Pemrograman Web', guru: 'Pak Ahmad', status: 'Hadir' },
          { jam: '08:30 - 10:00', mapel: 'Matematika', guru: 'Bu Siti', status: 'Hadir' },
          { jam: '10:15 - 11:45', mapel: 'Bahasa Inggris', guru: 'Pak John', status: 'Belum' },
          { jam: '12:15 - 13:45', mapel: 'Basis Data', guru: 'Pak Budi', status: 'Belum' },
        ].map((item, i) => (
          <div key={i} className="flex items-center gap-4 p-4 rounded-xl hover:bg-accent/50 transition-colors">
            <div className="text-sm font-mono text-siswa font-medium w-32">{item.jam}</div>
            <div className="flex-1">
              <p className="font-medium text-foreground">{item.mapel}</p>
              <p className="text-sm text-muted-foreground">{item.guru}</p>
            </div>
            <span className={`text-xs font-medium px-3 py-1 rounded-full ${
              item.status === 'Hadir' ? 'bg-guru/10 text-guru' : 'bg-secondary text-muted-foreground'
            }`}>
              {item.status}
            </span>
          </div>
        ))}
      </div>
    </div>
  </div>
);

// Halaman Dashboard utama - tampilkan berdasarkan role
const DashboardPage: React.FC = () => {
  const { role } = useAuth();

  switch (role) {
    case 'guru':
      return <GuruDashboard />;
    case 'siswa':
      return <SiswaDashboard />;
    default:
      return <AdminDashboard />;
  }
};

export default DashboardPage;
