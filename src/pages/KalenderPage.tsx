import React, { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Calendar, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

interface KalenderEvent {
  id: string;
  judul: string;
  deskripsi: string | null;
  tanggal_mulai: string;
  tanggal_selesai: string;
  tipe: string;
  tahun_ajaran_id: string | null;
}

const tipeColors: Record<string, string> = {
  libur: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
  ujian: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400',
  event: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400',
  kegiatan: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400',
};

const KalenderPage: React.FC = () => {
  const { role } = useAuth();
  const [events, setEvents] = useState<KalenderEvent[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ judul: '', deskripsi: '', tanggal_mulai: '', tanggal_selesai: '', tipe: 'event' });
  const [currentMonth, setCurrentMonth] = useState(new Date());

  const fetchEvents = async () => {
    const { data } = await supabase.from('kalender_akademik').select('*').order('tanggal_mulai');
    setEvents(data || []);
  };

  useEffect(() => { fetchEvents(); }, []);

  const handleSubmit = async () => {
    if (!form.judul || !form.tanggal_mulai || !form.tanggal_selesai) { toast.error('Lengkapi semua field wajib'); return; }
    const { error } = await supabase.from('kalender_akademik').insert({
      judul: form.judul, deskripsi: form.deskripsi || null,
      tanggal_mulai: form.tanggal_mulai, tanggal_selesai: form.tanggal_selesai, tipe: form.tipe,
    });
    if (error) { toast.error(error.message); return; }
    toast.success('Event ditambahkan');
    setForm({ judul: '', deskripsi: '', tanggal_mulai: '', tanggal_selesai: '', tipe: 'event' });
    setOpen(false);
    fetchEvents();
  };

  const handleDelete = async (id: string) => {
    await supabase.from('kalender_akademik').delete().eq('id', id);
    toast.success('Event dihapus');
    fetchEvents();
  };

  // Generate calendar grid
  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const today = new Date().toISOString().split('T')[0];

  const getEventsForDate = (dateStr: string) =>
    events.filter(e => dateStr >= e.tanggal_mulai && dateStr <= e.tanggal_selesai);

  const monthNames = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h2 className="text-2xl font-bold text-foreground flex items-center gap-2">
          <Calendar className="w-6 h-6" /> Kalender Akademik
        </h2>
        {role === 'admin' && (
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button className="gradient-admin text-primary-foreground"><Plus className="w-4 h-4 mr-2" /> Tambah Event</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Tambah Event</DialogTitle></DialogHeader>
              <div className="space-y-3">
                <div><Label>Judul *</Label><Input value={form.judul} onChange={e => setForm({ ...form, judul: e.target.value })} /></div>
                <div><Label>Deskripsi</Label><Input value={form.deskripsi} onChange={e => setForm({ ...form, deskripsi: e.target.value })} /></div>
                <div className="grid grid-cols-2 gap-2">
                  <div><Label>Mulai *</Label><Input type="date" value={form.tanggal_mulai} onChange={e => setForm({ ...form, tanggal_mulai: e.target.value })} /></div>
                  <div><Label>Selesai *</Label><Input type="date" value={form.tanggal_selesai} onChange={e => setForm({ ...form, tanggal_selesai: e.target.value })} /></div>
                </div>
                <div>
                  <Label>Tipe</Label>
                  <Select value={form.tipe} onValueChange={v => setForm({ ...form, tipe: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="libur">Libur</SelectItem>
                      <SelectItem value="ujian">Ujian</SelectItem>
                      <SelectItem value="event">Event</SelectItem>
                      <SelectItem value="kegiatan">Kegiatan</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button onClick={handleSubmit} className="w-full">Simpan</Button>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {/* Month navigation */}
      <div className="glass-card p-4">
        <div className="flex items-center justify-between mb-4">
          <Button variant="outline" size="sm" onClick={() => setCurrentMonth(new Date(year, month - 1))}>← Prev</Button>
          <h3 className="font-bold text-lg text-foreground">{monthNames[month]} {year}</h3>
          <Button variant="outline" size="sm" onClick={() => setCurrentMonth(new Date(year, month + 1))}>Next →</Button>
        </div>

        {/* Calendar grid */}
        <div className="grid grid-cols-7 gap-1">
          {['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'].map(d => (
            <div key={d} className="text-center text-xs font-semibold text-muted-foreground py-2">{d}</div>
          ))}
          {Array.from({ length: firstDay }).map((_, i) => <div key={`e${i}`} />)}
          {Array.from({ length: daysInMonth }).map((_, i) => {
            const day = i + 1;
            const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const dayEvents = getEventsForDate(dateStr);
            const isToday = dateStr === today;
            return (
              <div key={day} className={`min-h-[60px] p-1 rounded-lg border text-xs ${isToday ? 'border-primary bg-primary/5' : 'border-border/30'}`}>
                <span className={`font-medium ${isToday ? 'text-primary' : 'text-foreground'}`}>{day}</span>
                {dayEvents.slice(0, 2).map((ev, j) => (
                  <div key={j} className={`mt-0.5 px-1 py-0.5 rounded text-[10px] truncate ${tipeColors[ev.tipe] || 'bg-muted text-muted-foreground'}`}>
                    {ev.judul}
                  </div>
                ))}
                {dayEvents.length > 2 && <span className="text-[10px] text-muted-foreground">+{dayEvents.length - 2}</span>}
              </div>
            );
          })}
        </div>
      </div>

      {/* Event list */}
      <div className="glass-card p-4">
        <h3 className="font-semibold text-foreground mb-3">Daftar Event</h3>
        <div className="space-y-2">
          {events.length === 0 ? (
            <p className="text-center text-muted-foreground py-4">Belum ada event</p>
          ) : events.map(ev => (
            <div key={ev.id} className="flex items-center justify-between p-3 rounded-xl hover:bg-accent/50 transition-colors">
              <div className="flex items-center gap-3">
                <Badge className={tipeColors[ev.tipe] || ''}>{ev.tipe}</Badge>
                <div>
                  <p className="font-medium text-foreground">{ev.judul}</p>
                  <p className="text-xs text-muted-foreground">{ev.tanggal_mulai} — {ev.tanggal_selesai}</p>
                </div>
              </div>
              {role === 'admin' && (
                <Button variant="ghost" size="sm" onClick={() => handleDelete(ev.id)} className="text-destructive hover:text-destructive">
                  <Trash2 className="w-4 h-4" />
                </Button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default KalenderPage;
