import React, { useEffect, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import ThemeToggle from '@/components/common/ThemeToggle';
import { supabase } from '@/integrations/supabase/client';
import {
  LayoutDashboard, Users, GraduationCap, BookOpen, Calendar,
  ClipboardList, QrCode, FileText, LogOut, Shield,
  ChevronLeft, ChevronRight, Bell, User, Upload, Activity, Menu, X, CreditCard
} from 'lucide-react';
import type { AppRole } from '@/types/auth';

const menuConfig: Record<AppRole, { label: string; icon: React.ReactNode; path: string }[]> = {
  admin: [
    { label: 'Dashboard', icon: <LayoutDashboard className="w-5 h-5" />, path: '/dashboard' },
    { label: 'Tahun Ajaran', icon: <Calendar className="w-5 h-5" />, path: '/dashboard/tahun-ajaran' },
    { label: 'Jurusan', icon: <Shield className="w-5 h-5" />, path: '/dashboard/jurusan' },
    { label: 'Kelas', icon: <BookOpen className="w-5 h-5" />, path: '/dashboard/kelas' },
    { label: 'Mata Pelajaran', icon: <BookOpen className="w-5 h-5" />, path: '/dashboard/mapel' },
    { label: 'Guru', icon: <Users className="w-5 h-5" />, path: '/dashboard/guru' },
    { label: 'Siswa', icon: <GraduationCap className="w-5 h-5" />, path: '/dashboard/siswa' },
    { label: 'Import Data', icon: <Upload className="w-5 h-5" />, path: '/dashboard/import' },
    { label: 'Jadwal', icon: <Calendar className="w-5 h-5" />, path: '/dashboard/jadwal' },
    { label: 'Absensi', icon: <ClipboardList className="w-5 h-5" />, path: '/dashboard/absensi' },
    { label: 'Rekap Absensi', icon: <ClipboardList className="w-5 h-5" />, path: '/dashboard/rekap' },
    { label: 'Perizinan', icon: <FileText className="w-5 h-5" />, path: '/dashboard/perizinan' },
    { label: 'Laporan', icon: <FileText className="w-5 h-5" />, path: '/dashboard/laporan' },
    { label: 'Kalender', icon: <Calendar className="w-5 h-5" />, path: '/dashboard/kalender' },
    { label: 'Notifikasi', icon: <Bell className="w-5 h-5" />, path: '/dashboard/notifikasi' },
    { label: 'Kartu Siswa', icon: <CreditCard className="w-5 h-5" />, path: '/dashboard/kartu-siswa' },
    { label: 'Activity Log', icon: <Activity className="w-5 h-5" />, path: '/dashboard/activity-log' },
  ],
  guru: [
    { label: 'Dashboard', icon: <LayoutDashboard className="w-5 h-5" />, path: '/dashboard' },
    { label: 'Absensi Mapel', icon: <QrCode className="w-5 h-5" />, path: '/dashboard/absensi-mapel' },
    { label: 'Rekap Absensi', icon: <ClipboardList className="w-5 h-5" />, path: '/dashboard/rekap' },
    { label: 'Perizinan', icon: <ClipboardList className="w-5 h-5" />, path: '/dashboard/perizinan' },
    { label: 'Jadwal Saya', icon: <Calendar className="w-5 h-5" />, path: '/dashboard/jadwal-saya' },
    { label: 'Laporan', icon: <FileText className="w-5 h-5" />, path: '/dashboard/laporan' },
    { label: 'Kalender', icon: <Calendar className="w-5 h-5" />, path: '/dashboard/kalender' },
    { label: 'Notifikasi', icon: <Bell className="w-5 h-5" />, path: '/dashboard/notifikasi' },
  ],
  siswa: [
    { label: 'Dashboard', icon: <LayoutDashboard className="w-5 h-5" />, path: '/dashboard' },
    { label: 'Scan Absensi', icon: <QrCode className="w-5 h-5" />, path: '/dashboard/scan' },
    { label: 'Riwayat', icon: <ClipboardList className="w-5 h-5" />, path: '/dashboard/riwayat' },
    { label: 'Perizinan', icon: <FileText className="w-5 h-5" />, path: '/dashboard/perizinan' },
    { label: 'Jadwal', icon: <Calendar className="w-5 h-5" />, path: '/dashboard/jadwal' },
    { label: 'Kalender', icon: <Calendar className="w-5 h-5" />, path: '/dashboard/kalender' },
    { label: 'Notifikasi', icon: <Bell className="w-5 h-5" />, path: '/dashboard/notifikasi' },
  ],
};

const roleGradient: Record<AppRole, string> = { admin: 'gradient-admin', guru: 'gradient-guru', siswa: 'gradient-siswa' };
const roleLabel: Record<AppRole, string> = { admin: 'Administrator', guru: 'Guru', siswa: 'Siswa' };

interface DashboardLayoutProps { children: React.ReactNode; }

const DashboardLayout: React.FC<DashboardLayoutProps> = ({ children }) => {
  const { profile, role, signOut } = useAuth();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const currentRole = role || 'admin';
  const menus = menuConfig[currentRole];

  // Fetch unread notifications count
  useEffect(() => {
    const fetchUnread = async () => {
      const { count } = await supabase
        .from('notifications')
        .select('id', { count: 'exact', head: true })
        .eq('is_read', false);
      setUnreadCount(count || 0);
    };
    fetchUnread();

    const channel = supabase.channel('notif-count')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'notifications' }, () => fetchUnread())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  const handleLogout = async () => {
    await signOut();
    navigate('/login');
  };

  const SidebarContent = () => (
    <>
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

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {menus.map((menu) => (
          <NavLink
            key={menu.path}
            to={menu.path}
            end={menu.path === '/dashboard'}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              `${isActive ? 'sidebar-item-active' : 'sidebar-item-inactive'} ${collapsed ? 'justify-center px-0' : ''}`
            }
          >
            {menu.icon}
            {!collapsed && (
              <span className="flex-1">{menu.label}</span>
            )}
            {!collapsed && menu.label === 'Notifikasi' && unreadCount > 0 && (
              <span className="ml-auto bg-destructive text-destructive-foreground text-xs rounded-full px-1.5 py-0.5 font-bold">{unreadCount}</span>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="p-3 border-t border-border/50">
        <NavLink
          to="/dashboard/profil"
          onClick={() => setMobileOpen(false)}
          className={({ isActive }) =>
            `${isActive ? 'sidebar-item-active' : 'sidebar-item-inactive'} ${collapsed ? 'justify-center px-0' : ''}`
          }
        >
          <User className="w-5 h-5" />
          {!collapsed && <span>Profil</span>}
        </NavLink>

        <div className={`flex items-center gap-3 mt-2 ${collapsed ? 'justify-center' : ''}`}>
          <div className={`w-9 h-9 rounded-full ${roleGradient[currentRole]} flex items-center justify-center flex-shrink-0`}>
            <span className="text-sm font-bold text-primary-foreground">
              {profile?.full_name?.charAt(0)?.toUpperCase() || 'U'}
            </span>
          </div>
          {!collapsed && (
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-foreground truncate">{profile?.full_name || 'Pengguna'}</p>
              <p className="text-xs text-muted-foreground truncate">{profile?.nip || profile?.nis || ''}</p>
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
    </>
  );

  return (
    <div className="flex min-h-screen gradient-bg">
      {/* Mobile overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 bg-black/50 z-40 lg:hidden" onClick={() => setMobileOpen(false)} />
      )}

      {/* Sidebar - Desktop */}
      <aside className={`hidden lg:flex glass-sidebar flex-col transition-all duration-300 ${collapsed ? 'w-20' : 'w-64'} fixed h-screen z-30`}>
        <SidebarContent />
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="absolute -right-3 top-8 w-6 h-6 rounded-full bg-card border border-border flex items-center justify-center shadow-sm hover:shadow-md transition-shadow"
        >
          {collapsed ? <ChevronRight className="w-3 h-3" /> : <ChevronLeft className="w-3 h-3" />}
        </button>
      </aside>

      {/* Sidebar - Mobile */}
      <aside className={`lg:hidden glass-sidebar flex flex-col fixed h-screen z-50 w-64 transition-transform duration-300 ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <SidebarContent />
      </aside>

      {/* Main Content */}
      <main className={`flex-1 transition-all duration-300 ${collapsed ? 'lg:ml-20' : 'lg:ml-64'}`}>
        <header className="glass-card mx-3 sm:mx-4 mt-3 sm:mt-4 px-4 sm:px-6 py-3 sm:py-4 flex items-center justify-between rounded-2xl">
          <div className="flex items-center gap-3">
            <button onClick={() => setMobileOpen(true)} className="lg:hidden p-1.5 rounded-lg hover:bg-accent">
              <Menu className="w-5 h-5 text-foreground" />
            </button>
            <div>
              <h1 className="text-base sm:text-lg font-bold text-foreground">
                Selamat Datang, {profile?.full_name?.split(' ')[0] || 'Pengguna'}! 👋
              </h1>
              <p className="text-xs sm:text-sm text-muted-foreground hidden sm:block">
                {new Date().toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1 sm:gap-2">
            <ThemeToggle />
            <button
              onClick={() => navigate('/dashboard/notifikasi')}
              className="relative p-2 rounded-xl hover:bg-accent transition-colors"
            >
              <Bell className="w-5 h-5 text-muted-foreground" />
              {unreadCount > 0 && <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-destructive" />}
            </button>
          </div>
        </header>

        <div className="p-3 sm:p-4 animate-fade-in">
          {children}
        </div>
      </main>
    </div>
  );
};

export default DashboardLayout;
