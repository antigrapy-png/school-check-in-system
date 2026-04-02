import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import schoolLogo from '@/assets/school-logo.png';
import { Label } from '@/components/ui/label';
import type { AppRole } from '@/types/auth';
import { Shield, GraduationCap, Users, Eye, EyeOff, Loader2 } from 'lucide-react';

// Tab konfigurasi untuk setiap role
const roleTabs: { role: AppRole; label: string; icon: React.ReactNode; placeholder: string; fieldLabel: string }[] = [
  {
    role: 'admin',
    label: 'Admin',
    icon: <Shield className="w-5 h-5" />,
    placeholder: 'admin@sekolah.id',
    fieldLabel: 'Email',
  },
  {
    role: 'guru',
    label: 'Guru',
    icon: <Users className="w-5 h-5" />,
    placeholder: 'Masukkan NIP',
    fieldLabel: 'NIP',
  },
  {
    role: 'siswa',
    label: 'Siswa',
    icon: <GraduationCap className="w-5 h-5" />,
    placeholder: 'Masukkan NIS',
    fieldLabel: 'NIS',
  },
];

const LoginPage: React.FC = () => {
  const [activeRole, setActiveRole] = useState<AppRole>('admin');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { signIn } = useAuth();
  const navigate = useNavigate();

  const activeTab = roleTabs.find(t => t.role === activeRole)!;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      // Untuk guru/siswa, konversi NIP/NIS ke format email
      let email = identifier;
      if (activeRole === 'guru') {
        email = `guru_${identifier}@sekolah.local`;
      } else if (activeRole === 'siswa') {
        email = `siswa_${identifier}@sekolah.local`;
      }

      const { error: signInError } = await signIn(email, password);
      if (signInError) {
        setError('Login gagal. Periksa kembali kredensial Anda.');
      } else {
        navigate('/dashboard');
      }
    } catch {
      setError('Terjadi kesalahan. Silakan coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="gradient-bg flex items-center justify-center p-4 relative overflow-hidden">
      {/* Dekorasi background */}
      <div className="absolute top-20 left-20 w-72 h-72 rounded-full bg-primary/10 blur-3xl animate-float" />
      <div className="absolute bottom-20 right-20 w-96 h-96 rounded-full bg-siswa/10 blur-3xl animate-float" style={{ animationDelay: '3s' }} />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-guru/5 blur-3xl" />

      <div className="w-full max-w-md animate-scale-in relative z-10">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl gradient-admin mb-4">
            <GraduationCap className="w-8 h-8 text-admin-foreground" />
          </div>
          <h1 className="text-2xl font-bold text-foreground">Sistem Absensi Sekolah</h1>
          <p className="text-muted-foreground mt-1">Masuk untuk melanjutkan</p>
        </div>

        {/* Card Login */}
        <div className="glass-card p-8">
          {/* Role Tabs */}
          <div className="flex gap-2 mb-6">
            {roleTabs.map((tab) => (
              <button
                key={tab.role}
                onClick={() => {
                  setActiveRole(tab.role);
                  setIdentifier('');
                  setPassword('');
                  setError('');
                }}
                className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-medium transition-all duration-300 ${
                  activeRole === tab.role
                    ? `gradient-${tab.role} text-${tab.role}-foreground shadow-lg`
                    : 'text-muted-foreground hover:bg-accent'
                }`}
              >
                {tab.icon}
                <span className="hidden sm:inline">{tab.label}</span>
              </button>
            ))}
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="identifier" className="text-foreground font-medium">
                {activeTab.fieldLabel}
              </Label>
              <Input
                id="identifier"
                type={activeRole === 'admin' ? 'email' : 'text'}
                placeholder={activeTab.placeholder}
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                required
                className="h-12 bg-background/50 border-border/50 focus:border-primary/50 rounded-xl"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password" className="text-foreground font-medium">
                Password
              </Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Masukkan password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="h-12 bg-background/50 border-border/50 focus:border-primary/50 rounded-xl pr-12"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-destructive/10 text-destructive text-sm animate-fade-in">
                {error}
              </div>
            )}

            <Button
              type="submit"
              disabled={loading}
              variant="role"
              data-role={activeRole}
              className="w-full h-12 rounded-xl text-base font-semibold"
            >
              {loading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                'Masuk'
              )}
            </Button>
          </form>
        </div>

        {/* Footer */}
        <p className="text-center text-muted-foreground text-sm mt-6">
          © 2026 Sistem Absensi Sekolah. All rights reserved.
        </p>
      </div>
    </div>
  );
};

export default LoginPage;
