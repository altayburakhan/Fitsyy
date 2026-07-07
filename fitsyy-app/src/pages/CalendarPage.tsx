import { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Plus, Users, Clock, MapPin, Pencil, Trash2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import type { ClassEvent } from '../types';
import { ACCENT } from '../theme';
import { Modal } from '../components/ui/Modal';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { Label } from '../components/ui/Label';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { LoadingState } from '../components/ui/LoadingState';
import { ErrorBanner } from '../components/ui/ErrorBanner';
import { DeleteConfirmPanel } from '../components/ui/DeleteConfirmPanel';
import { cn } from '../lib/utils';

const typeLabels: Record<ClassEvent['type'], string> = {
  yoga: 'Yoga', pilates: 'Pilates', cardio: 'Kardiyo',
  strength: 'Güç', boxing: 'Boks', spinning: 'Spinning', zumba: 'Zumba',
};
const DAYS = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
const MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const getDaysInMonth = (y: number, m: number) => new Date(y, m + 1, 0).getDate();
const getFirstDay = (y: number, m: number) => { const d = new Date(y, m, 1).getDay(); return d === 0 ? 6 : d - 1; };
const todayStr = () => new Date().toISOString().split('T')[0];

function mapEvent(r: Record<string, unknown>): ClassEvent {
  return {
    id: r.id as string,
    title: r.title as string,
    trainer: (r.trainer as string) ?? '',
    date: r.date as string,
    startTime: (r.start_time as string).slice(0, 5),
    endTime: (r.end_time as string).slice(0, 5),
    capacity: r.capacity as number,
    enrolled: r.enrolled as number,
    room: (r.room as string) ?? '',
    type: r.type as ClassEvent['type'],
    color: ACCENT,
  };
}

function EventModal({
  ev, onClose, onUpdated, onDeleted,
}: {
  ev: ClassEvent;
  onClose: () => void;
  onUpdated: (updated: ClassEvent) => void;
  onDeleted: (id: string) => void;
}) {
  const [mode, setMode] = useState<'view' | 'edit' | 'delete'>('view');
  const [form, setForm] = useState({
    title: ev.title,
    type: ev.type as string,
    trainer: ev.trainer,
    date: ev.date,
    start_time: ev.startTime,
    end_time: ev.endTime,
    capacity: String(ev.capacity),
    room: ev.room,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }));

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');
    const { data, error: err } = await supabase.from('class_events').update({
      title: form.title,
      type: form.type,
      trainer: form.trainer || null,
      date: form.date,
      start_time: form.start_time,
      end_time: form.end_time,
      capacity: parseInt(form.capacity) || 20,
      room: form.room || null,
    }).eq('id', ev.id).select('*').single();

    if (err) { setError('Kaydedilemedi.'); setSaving(false); return; }
    onUpdated(mapEvent(data as Record<string, unknown>));
    onClose();
  }

  async function handleDelete() {
    setSaving(true);
    const { error: err } = await supabase.from('class_events').delete().eq('id', ev.id);
    if (err) { setError('Silinemedi.'); setSaving(false); return; }
    onDeleted(ev.id);
    onClose();
  }

  const fillPct = Math.min(ev.capacity > 0 ? (ev.enrolled / ev.capacity) * 100 : 0, 100);
  const isFull = ev.enrolled >= ev.capacity;

  const details: { icon: React.ReactNode; label: string; value: string }[] = [
    { icon: <Clock size={14} />, label: 'Saat', value: `${ev.startTime} – ${ev.endTime}` },
    { icon: <MapPin size={14} />, label: 'Salon', value: ev.room || '-' },
    { icon: <Users size={14} />, label: 'Antrenör', value: ev.trainer || 'Belirtilmemiş' },
    { icon: null, label: 'Tarih', value: new Date(ev.date + 'T00:00:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }) },
  ];

  const title = mode === 'edit' ? 'Ders Düzenle' : mode === 'delete' ? 'Ders Sil' : 'Ders Detayı';

  return (
    <Modal isOpen onClose={onClose} title={title} className="max-w-[480px]">
      {/* VIEW */}
      {mode === 'view' && (
        <div className="mt-2 flex flex-col gap-4">
          <div className="flex items-center gap-2.5">
            <Badge tone="mint">{typeLabels[ev.type]}</Badge>
            <span className="text-[17px] font-bold text-white">{ev.title}</span>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {details.map(({ icon, label, value }) => (
              <div key={label} className="rounded-md bg-surface-item p-3">
                <div className="mb-1 flex items-center gap-1 text-xs text-ink-faint">{icon}{label}</div>
                <div className="text-sm font-medium text-white">{value}</div>
              </div>
            ))}
          </div>
          <div className="rounded-md bg-surface-item p-4">
            <div className="mb-2 flex justify-between">
              <span className="text-xs text-ink-faint">Doluluk</span>
              <span className={cn('text-xs font-medium', isFull ? 'text-error' : 'text-ink-muted')}>{ev.enrolled}/{ev.capacity}</span>
            </div>
            <div className="h-1.5 rounded-pill bg-line">
              <div
                className={cn('h-1.5 rounded-pill shadow-glow-sm', isFull ? 'bg-error' : 'bg-mint-500')}
                style={{ width: `${fillPct}%` }}
              />
            </div>
          </div>
          <div className="flex gap-2.5">
            <Button onClick={() => setMode('edit')} className="flex-1 shadow-glow-sm">
              <Pencil size={14} /> Düzenle
            </Button>
            <Button variant="danger" onClick={() => setMode('delete')} className="flex-1">
              <Trash2 size={14} /> Sil
            </Button>
          </div>
        </div>
      )}

      {/* EDIT */}
      {mode === 'edit' && (
        <form onSubmit={handleSave} className="mt-2 flex flex-col gap-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <Label>Ders Adı *</Label>
              <Input required value={form.title} onChange={e => set('title', e.target.value)} />
            </div>
            <div>
              <Label>Tür</Label>
              <Select value={form.type} onChange={e => set('type', e.target.value)}>
                {Object.entries(typeLabels).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </Select>
            </div>
            <div>
              <Label>Antrenör</Label>
              <Input value={form.trainer} onChange={e => set('trainer', e.target.value)} />
            </div>
            <div className="col-span-2">
              <Label>Tarih</Label>
              <Input type="date" value={form.date} onChange={e => set('date', e.target.value)} />
            </div>
            <div>
              <Label>Başlangıç</Label>
              <Input type="time" value={form.start_time} onChange={e => set('start_time', e.target.value)} />
            </div>
            <div>
              <Label>Bitiş</Label>
              <Input type="time" value={form.end_time} onChange={e => set('end_time', e.target.value)} />
            </div>
            <div>
              <Label>Kapasite</Label>
              <Input type="number" min="1" value={form.capacity} onChange={e => set('capacity', e.target.value)} />
            </div>
            <div>
              <Label>Salon / Oda</Label>
              <Input value={form.room} onChange={e => set('room', e.target.value)} />
            </div>
          </div>
          {error && <ErrorBanner>{error}</ErrorBanner>}
          <div className="mt-1 flex gap-2.5">
            <Button type="button" variant="secondary" onClick={() => setMode('view')} className="flex-1">İptal</Button>
            <Button type="submit" disabled={saving} className="flex-[2]">
              {saving ? 'Kaydediliyor...' : 'Kaydet'}
            </Button>
          </div>
        </form>
      )}

      {/* DELETE */}
      {mode === 'delete' && (
        <DeleteConfirmPanel
          title={`"${ev.title}" silinsin mi?`}
          onCancel={() => setMode('view')}
          onConfirm={handleDelete}
          saving={saving}
          error={error}
        />
      )}
    </Modal>
  );
}

function AddClassModal({
  gymId, onClose, onAdded,
}: {
  gymId: string;
  onClose: () => void;
  onAdded: (e: ClassEvent) => void;
}) {
  const [form, setForm] = useState({
    title: '',
    type: 'cardio' as ClassEvent['type'],
    trainer: '',
    date: todayStr(),
    start_time: '09:00',
    end_time: '10:00',
    capacity: '20',
    room: '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }));

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');

    const { data, error: err } = await supabase.from('class_events').insert({
      gym_id: gymId,
      title: form.title,
      type: form.type,
      trainer: form.trainer || null,
      date: form.date,
      start_time: form.start_time,
      end_time: form.end_time,
      capacity: parseInt(form.capacity) || 20,
      enrolled: 0,
      room: form.room || null,
    }).select('*').single();

    if (err) { setError('Ders eklenemedi.'); setSaving(false); return; }

    onAdded(mapEvent(data as Record<string, unknown>));
    onClose();
  }

  return (
    <Modal isOpen onClose={onClose} title="Ders Ekle" className="max-w-[480px]">
      <form onSubmit={handleSave} className="mt-2 flex flex-col gap-3.5">
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2">
            <Label>Ders Adı *</Label>
            <Input required value={form.title} onChange={e => set('title', e.target.value)} placeholder="Sabah Yogası" />
          </div>
          <div>
            <Label>Tür</Label>
            <Select value={form.type} onChange={e => set('type', e.target.value)}>
              {Object.entries(typeLabels).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </Select>
          </div>
          <div>
            <Label>Antrenör</Label>
            <Input value={form.trainer} onChange={e => set('trainer', e.target.value)} placeholder="Ahmet Yılmaz" />
          </div>
          <div className="col-span-2">
            <Label>Tarih</Label>
            <Input type="date" value={form.date} onChange={e => set('date', e.target.value)} />
          </div>
          <div>
            <Label>Başlangıç</Label>
            <Input type="time" value={form.start_time} onChange={e => set('start_time', e.target.value)} />
          </div>
          <div>
            <Label>Bitiş</Label>
            <Input type="time" value={form.end_time} onChange={e => set('end_time', e.target.value)} />
          </div>
          <div>
            <Label>Kapasite</Label>
            <Input type="number" min="1" value={form.capacity} onChange={e => set('capacity', e.target.value)} placeholder="20" />
          </div>
          <div>
            <Label>Salon / Oda</Label>
            <Input value={form.room} onChange={e => set('room', e.target.value)} placeholder="Studio A" />
          </div>
        </div>

        {error && <ErrorBanner>{error}</ErrorBanner>}

        <div className="mt-1 flex gap-2.5">
          <Button type="button" variant="secondary" onClick={onClose} className="flex-1">İptal</Button>
          <Button type="submit" disabled={saving} className="flex-[2] shadow-glow-sm">
            {saving ? 'Kaydediliyor...' : 'Ders Ekle'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export default function CalendarPage() {
  const { profile } = useAuth();
  const [events, setEvents] = useState<ClassEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [addOpen, setAddOpen] = useState(false);
  const [selEvent, setSelEvent] = useState<ClassEvent | null>(null);

  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const [selected, setSelected] = useState(todayStr());

  useEffect(() => {
    if (!profile?.gym_id) return;
    supabase
      .from('class_events')
      .select('*')
      .eq('gym_id', profile.gym_id)
      .order('date', { ascending: true })
      .then(({ data }) => {
        setEvents((data ?? []).map(r => mapEvent(r as Record<string, unknown>)));
        setLoading(false);
      });
  }, [profile?.gym_id]);

  const days = getDaysInMonth(year, month);
  const firstDay = getFirstDay(year, month);
  const prevM = () => { if (month === 0) { setMonth(11); setYear(y => y - 1); } else setMonth(m => m - 1); };
  const nextM = () => { if (month === 11) { setMonth(0); setYear(y => y + 1); } else setMonth(m => m + 1); };

  const eventsFor = (day: number) => {
    const ds = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return events.filter(e => e.date === ds);
  };
  const selEvents = events.filter(e => e.date === selected).sort((a, b) => a.startTime.localeCompare(b.startTime));
  const today = todayStr();
  const upcoming = events.filter(e => e.date >= today).sort((a, b) => (a.date + a.startTime).localeCompare(b.date + b.startTime)).slice(0, 8);

  if (loading) return <LoadingState label="Takvim yükleniyor..." />;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-white">Ders Takvimi</h2>
          <p className="mt-1 text-sm text-ink-muted">{events.length} ders planlandı</p>
        </div>
        <Button onClick={() => setAddOpen(true)} className="shadow-glow-md">
          <Plus size={16} /> Ders Ekle
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[2fr_1fr]">
        {/* Calendar */}
        <Card>
          <div className="mb-5 flex items-center justify-between">
            <span className="text-base font-semibold text-white">{MONTHS[month]} {year}</span>
            <div className="flex gap-2">
              {[prevM, nextM].map((fn, i) => (
                <button key={i} onClick={fn} className="flex size-8 items-center justify-center rounded-sm border border-line bg-surface-item text-ink-muted">
                  {i === 0 ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
                </button>
              ))}
            </div>
          </div>

          <div className="mb-2 grid grid-cols-7">
            {DAYS.map(d => <div key={d} className="py-1.5 text-center text-xs font-medium text-ink-faint">{d}</div>)}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {Array.from({ length: firstDay }).map((_, i) => <div key={`e${i}`} />)}
            {Array.from({ length: days }).map((_, i) => {
              const day = i + 1;
              const ds = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
              const evs = eventsFor(day);
              const isSel = selected === ds;
              const isToday = ds === today;
              return (
                <div
                  key={day}
                  onClick={() => setSelected(ds)}
                  className={cn(
                    'flex min-h-[52px] cursor-pointer flex-col rounded-sm border p-1.5 sm:min-h-[70px]',
                    isSel ? 'border-mint-500/50 bg-mint-500/10' : isToday ? 'border-line bg-surface-item' : 'border-transparent'
                  )}
                >
                  <span className={cn(
                    'mb-1 flex size-[22px] items-center justify-center rounded-pill text-xs',
                    isToday ? 'bg-mint-500 font-bold text-black' : isSel ? 'text-mint-500' : 'text-ink-muted'
                  )}>
                    {day}
                  </span>
                  {evs.slice(0, 2).map(ev => (
                    <div key={ev.id} className="mb-0.5 h-[5px] rounded-pill bg-mint-500 opacity-70" />
                  ))}
                  {evs.length > 2 && <span className="text-[10px] text-ink-faint">+{evs.length - 2}</span>}
                </div>
              );
            })}
          </div>
        </Card>

        {/* Side panel */}
        <div className="flex flex-col gap-4">
          <Card>
            <div className="mb-4 text-[15px] font-semibold text-white">
              {selected
                ? new Date(selected + 'T00:00:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'long' })
                : 'Gün Seçin'}
            </div>
            {selEvents.length > 0 ? (
              <div className="flex flex-col gap-2.5">
                {selEvents.map(ev => (
                  <div
                    key={ev.id}
                    onClick={() => setSelEvent(ev)}
                    className="cursor-pointer rounded-md bg-surface-item p-3 transition-colors hover:bg-mint-500/10"
                  >
                    <div className="mb-2 flex justify-between">
                      <Badge tone="mint">{typeLabels[ev.type]}</Badge>
                      <span className={cn('text-xs', ev.enrolled >= ev.capacity ? 'text-error' : 'text-ink-faint')}>{ev.enrolled}/{ev.capacity}</span>
                    </div>
                    <div className="text-sm font-semibold text-white">{ev.title}</div>
                    {[
                      { Icon: Clock, t: `${ev.startTime} – ${ev.endTime}` },
                      { Icon: MapPin, t: ev.room || '-' },
                      { Icon: Users, t: ev.trainer || 'Antrenör yok' },
                    ].map(({ Icon, t }) => (
                      <div key={t} className="mt-1.5 flex items-center gap-1.5 text-xs text-ink-faint">
                        <Icon size={14} />{t}
                      </div>
                    ))}
                    <div className="mt-2 h-[5px] rounded-pill bg-line">
                      <div
                        className="h-[5px] rounded-pill bg-mint-500 shadow-glow-sm"
                        style={{ width: `${Math.min((ev.enrolled / ev.capacity) * 100, 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="py-6 text-center text-sm text-ink-faint">Bu gün için ders yok</p>
            )}
          </Card>

          <Card>
            <div className="mb-4 text-[15px] font-semibold text-white">Yaklaşan Dersler</div>
            {upcoming.length > 0 ? (
              <div className="flex flex-col gap-2.5">
                {upcoming.map(ev => (
                  <div
                    key={ev.id}
                    onClick={() => { setSelEvent(ev); setSelected(ev.date); setYear(parseInt(ev.date.slice(0, 4))); setMonth(parseInt(ev.date.slice(5, 7)) - 1); }}
                    className="flex cursor-pointer items-center gap-2.5 rounded-sm py-1 transition-opacity hover:opacity-75"
                  >
                    <div className="h-8 w-[3px] shrink-0 rounded-pill bg-mint-500" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs font-medium text-white">{ev.title}</div>
                      <div className="text-xs text-ink-faint">
                        {new Date(ev.date + 'T00:00:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })} · {ev.startTime}
                      </div>
                    </div>
                    <span className="text-xs text-ink-faint">{ev.enrolled}/{ev.capacity}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="py-4 text-center text-sm text-ink-faint">Yaklaşan ders yok</p>
            )}
          </Card>
        </div>
      </div>

      {addOpen && profile?.gym_id && (
        <AddClassModal
          gymId={profile.gym_id}
          onClose={() => setAddOpen(false)}
          onAdded={ev => {
            setEvents(prev => [...prev, ev].sort((a, b) => (a.date + a.startTime).localeCompare(b.date + b.startTime)));
            setSelected(ev.date);
          }}
        />
      )}

      {selEvent && (
        <EventModal
          ev={selEvent}
          onClose={() => setSelEvent(null)}
          onUpdated={updated => setEvents(prev => prev.map(e => e.id === updated.id ? updated : e))}
          onDeleted={id => setEvents(prev => prev.filter(e => e.id !== id))}
        />
      )}
    </div>
  );
}
