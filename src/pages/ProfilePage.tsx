import React, { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { User, Lock, Save, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

const ProfilePage: React.FC = () => {
  const { user, profile, role } = useAuth();
  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [saving, setSaving] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changingPw, setChangingPw] = useState(false);

  const handleUpdateProfile = async () => {
    if (!user || !fullName.trim()) return;
    setSaving(true);
    const { error } = await supabase.from('profiles').update({ full_name: fullName }).eq('id', user.id);
    if (error) toast.error('Gagal update: ' + error.message);
    else toast.success('Profil berhasil diupdate');
    setSaving(false);
  };

  const handleChangePassword = async () => {
    if (newPassword.length < 6) { toast.error('Password minimal 6 karakter'); return; }
    if (newPassword !== confirmPassword) { toast.error('Password tidak cocok'); return; }
    setChangingPw(true);
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) toast.error('Gagal: ' + error.message);
    else {
      toast.success('Password berhasil diubah');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    }
    setChangingPw(false);
  };

  const roleLabel = role === 'admin' ? 'Administrator' : role === 'guru' ? 'Guru' : 'Siswa';

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <h2 className="text-2xl font-bold text-foreground flex items-center gap-2">
        <User className="w-6 h-6" /> Profil Saya
      </h2>

      <Card className="glass-card">
        <CardHeader><CardTitle className="text-lg">Informasi Akun</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-4">
            <div className={`w-16 h-16 rounded-full gradient-${role || 'admin'} flex items-center justify-center`}>
              <span className="text-2xl font-bold text-primary-foreground">
                {profile?.full_name?.charAt(0)?.toUpperCase() || 'U'}
              </span>
            </div>
            <div>
              <p className="font-semibold text-foreground text-lg">{profile?.full_name}</p>
              <p className="text-sm text-muted-foreground">{roleLabel}</p>
              {profile?.nip && <p className="text-xs font-mono text-muted-foreground">NIP: {profile.nip}</p>}
              {profile?.nis && <p className="text-xs font-mono text-muted-foreground">NIS: {profile.nis}</p>}
            </div>
          </div>

          <div className="space-y-2">
            <Label>Nama Lengkap</Label>
            <Input value={fullName} onChange={e => setFullName(e.target.value)} />
          </div>

          <Button onClick={handleUpdateProfile} disabled={saving}>
            {saving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Save className="w-4 h-4 mr-2" />}
            Simpan Perubahan
          </Button>
        </CardContent>
      </Card>

      <Card className="glass-card">
        <CardHeader><CardTitle className="text-lg flex items-center gap-2"><Lock className="w-5 h-5" /> Ganti Password</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div><Label>Password Baru</Label><Input type="password" value={newPassword} onChange={e => setNewPassword(e.target.value)} placeholder="Min. 6 karakter" /></div>
          <div><Label>Konfirmasi Password</Label><Input type="password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} placeholder="Ulangi password baru" /></div>
          <Button onClick={handleChangePassword} disabled={changingPw} variant="outline">
            {changingPw ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Lock className="w-4 h-4 mr-2" />}
            Ubah Password
          </Button>
        </CardContent>
      </Card>
    </div>
  );
};

export default ProfilePage;
