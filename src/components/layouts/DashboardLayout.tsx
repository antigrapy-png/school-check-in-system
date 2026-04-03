import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import {
  LayoutDashboard, Users, GraduationCap, BookOpen, Calendar,
  ClipboardList, QrCode, FileText, Settings, LogOut, Shield,
  ChevronLeft, ChevronRight, Bell
} from 'lucide-react';
import type { AppRole } from '@/types/auth';

// Menu berdasarkan role
const menuConfig: Record<AppRole, { label: string; icon: React.ReactNode; path: string }[]> = {
  admin: [
    { label: 'Dashboard', icon: <LayoutDashboard className="w-5 h-5" />, path: '/dashboard' },
    { label: 'Tahun Ajaran', icon: <Calendar className="w-5 h-5" />, path: '/dashboard/tahun-ajaran' },
    { label: 'Jurusan', icon: <Shield className="w-5 h-5" />, path: '/dashboard/jurusan' },
    { label: 'Kelas', icon: <BookOpen className="w-5 h-5" />, path: '/dashboard/kelas' },
    { label: 'Mata Pelajaran', icon: <BookOpen className="w-5 h-5" />, path: '/dashboard/mapel' },
    { label: 'Jadwal', icon: <Calendar className="w-5 h-5" />, path: '/dashboard/jadwal' },
    { label: 'Absensi', icon: <ClipboardList className="w-5 h-5" />, path: '/dashboard/absensi' },
    { label: 'Perizinan', icon: <FileText className="w-5 h-5" />, path: '/dashboard/perizinan' },
    { label: 'Laporan', icon: <FileText className="w-5 h-5" />, path: '/dashboard/laporan' },
    { label: 'Pengaturan', icon: <Settings className="w-5 h-5" />, path: '/dashboard/pengaturan' },
  ],
  guru: [
    { label: 'Dashboard', icon: <LayoutDashboard className="w-5 h-5" />, path: '/dashboard' },
    { label: 'Absensi Mapel', icon: <QrCode className="w-5 h-5" />, path: '/dashboard/absensi-mapel' },
    { label: 'Kelas Saya', icon: <BookOpen className="w-5 h-5" />, path: '/dashboard/kelas-saya' },
    { label: 'Perizinan', icon: <ClipboardList className="w-5 h-5" />, path: '/dashboard/perizinan' },
    { label: 'Jadwal Saya', icon: <Calendar className="w-5 h-5" />, path: '/dashboard/jadwal-saya' },
    { label: 'Laporan', icon: <FileText className="w-5 h-5" />, path: '/dashboard/laporan' },
  ],
  siswa: [
    { label: 'Dashboard', icon: <LayoutDashboard className="w-5 h-5" />, path: '/dashboard' },
    { label: 'Scan Absensi', icon: <QrCode className="w-5 h-5" />, path: '/dashboard/scan' },
    { label: 'Riwayat', icon: <ClipboardList className="w-5 h-5" />, path: '/dashboard/riwayat' },
    { label: 'Perizinan', icon: <FileText className="w-5 h-5" />, path: '/dashboard/perizinan' },
    { label: 'Jadwal', icon: <Calendar className="w-5 h-5" />, path: '/dashboard/jadwal' },
  ],
};

const roleGradient: Record<AppRole, string> = {
  admin: 'gradient-admin',
  guru: 'gradient-guru',
  siswa: 'gradient-siswa',
};

const roleLabel: Record<AppRole, string> = {
  admin: 'Administrator',
  guru: 'Guru',
  siswa: 'Siswa',
};

interface DashboardLayoutProps {
  children: React.ReactNode;
}

const DashboardLayout: React.FC<DashboardLayoutProps> = ({ children }) => {
  const { profile, role, signOut } = useAuth();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = React.useState(false);
  const currentRole = role || 'admin';
  const menus = menuConfig[currentRole];

  const handleLogout = async () => {
    await signOut();
    navigate('/login');
  };

  return (
    <div className="flex min-h-screen gradient-bg">
      {/* Sidebar */}
      <aside className={`glass-sidebar flex flex-col transition-all duration-300 ${collapsed ? 'w-20' : 'w-64'} fixed h-screen z-30`}>
        {/* Logo */}
        <div className="p-4 flex items-center gap-3">
          <div className={`w-10 h-10 rounded-xl ${roleGradient[currentRole]} flex items-center justify-center flex-shrink-0`}>
            <Shield className="w-5 h-5 text-primary-foreground" />
          </div>
          {!collapsed && (
            <div className="animate-fade-in">
              <h2 className="font-bold text-foreground text-sm">Absensi Sekolah</h2>
              <p className="text-xs text-muted-foreground">{roleLabel[currentRole]}</p>
            </div>
          )}
        </div>

        {/* Menu navigasi */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {menus.map((menu) => (
            <NavLink
              key={menu.path}
              to={menu.path}
              end={menu.path === '/dashboard'}
              className={({ isActive }) =>
                `${isActive ? 'sidebar-item-active' : 'sidebar-item-inactive'} ${collapsed ? 'justify-center px-0' : ''}`
              }
            >
              {menu.icon}
              {!collapsed && <span>{menu.label}</span>}
            </NavLink>
          ))}
        </nav>

        {/* User info & logout */}
        <div className="p-3 border-t border-border/50">
          <div className={`flex items-center gap-3 ${collapsed ? 'justify-center' : ''}`}>
            <div className={`w-9 h-9 rounded-full ${roleGradient[currentRole]} flex items-center justify-center flex-shrink-0`}>
              <span className="text-sm font-bold text-primary-foreground">
                {profile?.full_name?.charAt(0)?.toUpperCase() || 'U'}
              </span>
            </div>
            {!collapsed && (
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-foreground truncate">{profile?.full_name || 'Pengguna'}</p>
                <p className="text-xs text-muted-foreground truncate">
                  {profile?.nip || profile?.nis || 'user'}
                </p>
              </div>
            )}
          </div>
          <button
            onClick={handleLogout}
            className={`sidebar-item-inactive w-full mt-2 text-destructive hover:bg-destructive/10 ${collapsed ? 'justify-center px-0' : ''}`}
          >
            <LogOut className="w-5 h-5" />
            {!collapsed && <span>Keluar</span>}
          </button>
        </div>

        {/* Toggle collapse */}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="absolute -right-3 top-8 w-6 h-6 rounded-full bg-card border border-border flex items-center justify-center shadow-sm hover:shadow-md transition-shadow"
        >
          {collapsed ? <ChevronRight className="w-3 h-3" /> : <ChevronLeft className="w-3 h-3" />}
        </button>
      </aside>

      {/* Main Content */}
      <main className={`flex-1 transition-all duration-300 ${collapsed ? 'ml-20' : 'ml-64'}`}>
        {/* Top Bar */}
        <header className="glass-card mx-4 mt-4 px-6 py-4 flex items-center justify-between rounded-2xl">
          <div>
            <h1 className="text-lg font-bold text-foreground">
              Selamat Datang, {profile?.full_name || 'Pengguna'}! 👋
            </h1>
            <p className="text-sm text-muted-foreground">
              {new Date().toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button className="relative p-2 rounded-xl hover:bg-accent transition-colors">
              <Bell className="w-5 h-5 text-muted-foreground" />
              <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-destructive" />
            </button>
          </div>
        </header>

        {/* Content */}
        <div className="p-4 animate-fade-in">
          {children}
        </div>
      </main>
    </div>
  );
};

export default DashboardLayout;
