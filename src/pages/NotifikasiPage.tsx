import React, { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Bell, Plus, CheckCheck, Send } from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { id as idLocale } from 'date-fns/locale';
import type { Tables } from '@/integrations/supabase/types';

const NotifikasiPage: React.FC = () => {
  const { user, role } = useAuth();
  const [notifications, setNotifications] = useState<Tables<'notifications'>[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState({ title: '', message: '', target: 'all' });

  const fetchNotifs = async () => {
    const { data } = await supabase
      .from('notifications')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);
    setNotifications(data || []);
    setLoading(false);
  };

  useEffect(() => { fetchNotifs(); }, []);

  useEffect(() => {
    const channel = supabase.channel('notif-realtime')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications' }, () => fetchNotifs())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  const markAsRead = async (id: string) => {
    await supabase.from('notifications').update({ is_read: true }).eq('id', id);
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
  };

  const markAllRead = async () => {
    if (!user) return;
    await supabase.from('notifications').update({ is_read: true }).eq('user_id', user.id).eq('is_read', false);
    setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
    toast.success('Semua notifikasi ditandai dibaca');
  };

  const handleBroadcast = async () => {
    if (!form.title || !form.message || !user) { toast.error('Judul dan pesan wajib diisi'); return; }

    // Get target users
    let targetUsers: string[] = [];
    if (form.target === 'all') {
      const { data } = await supabase.from('profiles').select('id').is('deleted_at', null);
      targetUsers = (data || []).map(p => p.id);
    } else {
      const { data: roles } = await supabase.from('user_roles').select('user_id').eq('role', form.target as 'guru' | 'siswa');
      targetUsers = (roles || []).map(r => r.user_id);
    }

    const records = targetUsers.map(uid => ({
      user_id: uid,
      title: form.title,
      message: form.message,
      type: 'broadcast',
      created_by: user.id,
    }));

    if (records.length === 0) { toast.error('Tidak ada penerima'); return; }

    const { error } = await supabase.from('notifications').insert(records);
    if (error) toast.error('Gagal: ' + error.message);
    else {
      toast.success(`Broadcast terkirim ke ${records.length} user`);
      setDialogOpen(false);
      setForm({ title: '', message: '', target: 'all' });
      fetchNotifs();
    }
  };

  const unreadCount = notifications.filter(n => !n.is_read).length;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h2 className="text-2xl font-bold text-foreground flex items-center gap-2">
          <Bell className="w-6 h-6" /> Notifikasi
          {unreadCount > 0 && <Badge className="bg-destructive text-destructive-foreground">{unreadCount}</Badge>}
        </h2>
        <div className="flex gap-2">
          {unreadCount > 0 && (
            <Button variant="outline" size="sm" onClick={markAllRead}>
              <CheckCheck className="w-4 h-4 mr-2" /> Tandai Semua Dibaca
            </Button>
          )}
          {(role === 'admin' || role === 'guru') && (
            <Button onClick={() => setDialogOpen(true)} className="gradient-admin text-primary-foreground">
              <Send className="w-4 h-4 mr-2" /> Broadcast
            </Button>
          )}
        </div>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Kirim Broadcast</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div><Label>Judul</Label><Input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="Judul notifikasi" /></div>
            <div><Label>Pesan</Label><Textarea value={form.message} onChange={e => setForm({ ...form, message: e.target.value })} placeholder="Isi pesan..." rows={4} /></div>
            <div><Label>Target</Label>
              <Select value={form.target} onValueChange={v => setForm({ ...form, target: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua User</SelectItem>
                  <SelectItem value="guru">Semua Guru</SelectItem>
                  <SelectItem value="siswa">Semua Siswa</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button onClick={handleBroadcast} className="w-full"><Send className="w-4 h-4 mr-2" /> Kirim</Button>
          </div>
        </DialogContent>
      </Dialog>

      <div className="space-y-2">
        {loading ? (
          <div className="glass-card p-8 text-center text-muted-foreground">Memuat...</div>
        ) : notifications.length === 0 ? (
          <div className="glass-card p-8 text-center text-muted-foreground">Tidak ada notifikasi</div>
        ) : notifications.map(n => (
          <div
            key={n.id}
            onClick={() => !n.is_read && markAsRead(n.id)}
            className={`glass-card p-4 cursor-pointer transition-all hover:shadow-md ${!n.is_read ? 'border-l-4 border-l-primary' : 'opacity-70'}`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1">
                <p className={`font-medium text-foreground ${!n.is_read ? 'font-semibold' : ''}`}>{n.title}</p>
                <p className="text-sm text-muted-foreground mt-1">{n.message}</p>
              </div>
              <div className="text-xs text-muted-foreground whitespace-nowrap">
                {n.created_at ? format(new Date(n.created_at), 'dd MMM HH:mm', { locale: idLocale }) : ''}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default NotifikasiPage;
