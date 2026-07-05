import { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Plus, Users, Clock, MapPin, X, Pencil, Trash2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import type { ClassEvent } from '../types';
import { ACCENT, CARD, BORDER, ITEM, TEXT2, TEXT3 } from '../theme';

const typeLabels: Record<ClassEvent['type'], string> = {
  yoga: 'Yoga', pilates: 'Pilates', cardio: 'Kardiyo',
  strength: 'Güç', boxing: 'Boks', spinning: 'Spinning', zumba: 'Zumba',
};
const DAYS = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
const MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const getDaysInMonth = (y: number, m: number) => new Date(y, m + 1, 0).getDate();
const getFirstDay = (y: number, m: number) => { const d = new Date(y, m, 1).getDay(); return d === 0 ? 6 : d - 1; };
const todayStr = () => new Date().toISOString().split('T')[0];

const inp: React.CSSProperties = {
  background: '#080810', border: `1px solid ${BORDER}`, borderRadius: 12,
  padding: '11px 14px', color: '#fff', fontSize: 13, outline: 'none',
  width: '100%', boxSizing: 'border-box',
};
const lbl: React.CSSProperties = { color: TEXT2, fontSize: 12, display: 'block', marginBottom: 6 };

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

  const details: { icon: React.ReactNode; label: string; value: string }[] = [
    { icon: <Clock size={12} />, label: 'Saat', value: `${ev.startTime} – ${ev.endTime}` },
    { icon: <MapPin size={12} />, label: 'Salon', value: ev.room || '-' },
    { icon: <Users size={12} />, label: 'Antrenör', value: ev.trainer || 'Belirtilmemiş' },
    { icon: null, label: 'Tarih', value: new Date(ev.date + 'T00:00:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }) },
  ];

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.75)', backdropFilter: 'blur(6px)', zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div style={{ background: '#0c0c18', border: `1px solid ${ACCENT}40`, borderRadius: 20, width: '100%', maxWidth: 480 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px 24px', borderBottom: `1px solid ${BORDER}` }}>
          <span style={{ color: '#fff', fontWeight: 600, fontSize: 16 }}>
            {mode === 'edit' ? 'Ders Düzenle' : mode === 'delete' ? 'Ders Sil' : 'Ders Detayı'}
          </span>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: TEXT3, cursor: 'pointer' }}><X size={20} /></button>
        </div>

        {/* VIEW */}
        {mode === 'view' && (
          <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ background: `${ACCENT}15`, color: ACCENT, fontSize: 12, padding: '4px 10px', borderRadius: 999 }}>{typeLabels[ev.type]}</span>
              <span style={{ color: '#fff', fontWeight: 700, fontSize: 17 }}>{ev.title}</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              {details.map(({ icon, label, value }) => (
                <div key={label} style={{ background: ITEM, borderRadius: 12, padding: 12 }}>
                  <div style={{ color: TEXT3, fontSize: 11, marginBottom: 4, display: 'flex', alignItems: 'center', gap: 4 }}>{icon}{label}</div>
                  <div style={{ color: '#fff', fontSize: 13, fontWeight: 500 }}>{value}</div>
                </div>
              ))}
            </div>
            <div style={{ background: ITEM, borderRadius: 12, padding: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <span style={{ color: TEXT3, fontSize: 12 }}>Doluluk</span>
                <span style={{ color: ev.enrolled >= ev.capacity ? '#f87171' : TEXT2, fontSize: 12, fontWeight: 500 }}>{ev.enrolled}/{ev.capacity}</span>
              </div>
              <div style={{ background: BORDER, borderRadius: 999, height: 6 }}>
                <div style={{ width: `${fillPct}%`, height: 6, borderRadius: 999, background: ev.enrolled >= ev.capacity ? '#f87171' : ACCENT, boxShadow: `0 0 6px ${ACCENT}50` }} />
              </div>
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={() => setMode('edit')} style={{ flex: 1, background: ACCENT, color: '#000', border: 'none', borderRadius: 12, padding: '11px 0', fontWeight: 700, fontSize: 14, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, boxShadow: `0 0 16px ${ACCENT}30` }}>
                <Pencil size={14} /> Düzenle
              </button>
              <button onClick={() => setMode('delete')} style={{ flex: 1, background: '#ef444415', color: '#ef4444', border: '1px solid #ef444430', borderRadius: 12, padding: '11px 0', fontSize: 14, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
                <Trash2 size={14} /> Sil
              </button>
            </div>
          </div>
        )}

        {/* EDIT */}
        {mode === 'edit' && (
          <form onSubmit={handleSave} style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={lbl}>Ders Adı *</label>
                <input style={inp} required value={form.title} onChange={e => set('title', e.target.value)} />
              </div>
              <div>
                <label style={lbl}>Tür</label>
                <select style={{ ...inp, cursor: 'pointer' }} value={form.type} onChange={e => set('type', e.target.value)}>
                  {Object.entries(typeLabels).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
              </div>
              <div>
                <label style={lbl}>Antrenör</label>
                <input style={inp} value={form.trainer} onChange={e => set('trainer', e.target.value)} />
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={lbl}>Tarih</label>
                <input style={inp} type="date" value={form.date} onChange={e => set('date', e.target.value)} />
              </div>
              <div>
                <label style={lbl}>Başlangıç</label>
                <input style={inp} type="time" value={form.start_time} onChange={e => set('start_time', e.target.value)} />
              </div>
              <div>
                <label style={lbl}>Bitiş</label>
                <input style={inp} type="time" value={form.end_time} onChange={e => set('end_time', e.target.value)} />
              </div>
              <div>
                <label style={lbl}>Kapasite</label>
                <input style={inp} type="number" min="1" value={form.capacity} onChange={e => set('capacity', e.target.value)} />
              </div>
              <div>
                <label style={lbl}>Salon / Oda</label>
                <input style={inp} value={form.room} onChange={e => set('room', e.target.value)} />
              </div>
            </div>
            {error && <div style={{ background: '#ff444420', border: '1px solid #ff444440', borderRadius: 10, padding: '10px 14px', color: '#ff8888', fontSize: 13 }}>{error}</div>}
            <div style={{ display: 'flex', gap: 10, marginTop: 4 }}>
              <button type="button" onClick={() => setMode('view')} style={{ flex: 1, background: ITEM, color: TEXT2, border: `1px solid ${BORDER}`, borderRadius: 12, padding: '12px 0', fontSize: 14, cursor: 'pointer' }}>İptal</button>
              <button type="submit" disabled={saving} style={{ flex: 2, background: ACCENT, color: '#000', border: 'none', borderRadius: 12, padding: '12px 0', fontWeight: 700, fontSize: 14, cursor: saving ? 'not-allowed' : 'pointer', opacity: saving ? 0.7 : 1 }}>
                {saving ? 'Kaydediliyor...' : 'Kaydet'}
              </button>
            </div>
          </form>
        )}

        {/* DELETE */}
        {mode === 'delete' && (
          <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div style={{ textAlign: 'center', padding: '8px 0' }}>
              <div style={{ width: 56, height: 56, borderRadius: 999, background: '#ef444420', border: '1px solid #ef444440', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
                <Trash2 size={24} color="#ef4444" />
              </div>
              <div style={{ color: '#fff', fontWeight: 600, fontSize: 16, marginBottom: 8 }}>"{ev.title}" silinsin mi?</div>
              <div style={{ color: TEXT3, fontSize: 13 }}>Bu işlem geri alınamaz.</div>
            </div>
            {error && <div style={{ background: '#ff444420', border: '1px solid #ff444440', borderRadius: 10, padding: '10px 14px', color: '#ff8888', fontSize: 13 }}>{error}</div>}
            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={() => setMode('view')} style={{ flex: 1, background: ITEM, color: TEXT2, border: `1px solid ${BORDER}`, borderRadius: 12, padding: '12px 0', fontSize: 14, cursor: 'pointer' }}>İptal</button>
              <button onClick={handleDelete} disabled={saving} style={{ flex: 1, background: '#ef4444', color: '#fff', border: 'none', borderRadius: 12, padding: '12px 0', fontWeight: 700, fontSize: 14, cursor: saving ? 'not-allowed' : 'pointer', opacity: saving ? 0.7 : 1 }}>
                {saving ? 'Siliniyor...' : 'Evet, Sil'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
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
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.75)', backdropFilter: 'blur(6px)', zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div style={{ background: '#0c0c18', border: `1px solid ${ACCENT}40`, borderRadius: 20, width: '100%', maxWidth: 480 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px 24px', borderBottom: `1px solid ${BORDER}` }}>
          <span style={{ color: '#fff', fontWeight: 600, fontSize: 16 }}>Ders Ekle</span>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: TEXT3, cursor: 'pointer' }}><X size={20} /></button>
        </div>
        <form onSubmit={handleSave} style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div style={{ gridColumn: '1 / -1' }}>
              <label style={lbl}>Ders Adı *</label>
              <input style={inp} required value={form.title} onChange={e => set('title', e.target.value)} placeholder="Sabah Yogası" />
            </div>
            <div>
              <label style={lbl}>Tür</label>
              <select style={{ ...inp, cursor: 'pointer' }} value={form.type} onChange={e => set('type', e.target.value)}>
                {Object.entries(typeLabels).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </div>
            <div>
              <label style={lbl}>Antrenör</label>
              <input style={inp} value={form.trainer} onChange={e => set('trainer', e.target.value)} placeholder="Ahmet Yılmaz" />
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <label style={lbl}>Tarih</label>
              <input style={inp} type="date" value={form.date} onChange={e => set('date', e.target.value)} />
            </div>
            <div>
              <label style={lbl}>Başlangıç</label>
              <input style={inp} type="time" value={form.start_time} onChange={e => set('start_time', e.target.value)} />
            </div>
            <div>
              <label style={lbl}>Bitiş</label>
              <input style={inp} type="time" value={form.end_time} onChange={e => set('end_time', e.target.value)} />
            </div>
            <div>
              <label style={lbl}>Kapasite</label>
              <input style={inp} type="number" min="1" value={form.capacity} onChange={e => set('capacity', e.target.value)} placeholder="20" />
            </div>
            <div>
              <label style={lbl}>Salon / Oda</label>
              <input style={inp} value={form.room} onChange={e => set('room', e.target.value)} placeholder="Studio A" />
            </div>
          </div>

          {error && (
            <div style={{ background: '#ff444420', border: '1px solid #ff444440', borderRadius: 10, padding: '10px 14px', color: '#ff8888', fontSize: 13 }}>
              {error}
            </div>
          )}

          <div style={{ display: 'flex', gap: 10, marginTop: 4 }}>
            <button type="button" onClick={onClose} style={{ flex: 1, background: ITEM, color: TEXT2, border: `1px solid ${BORDER}`, borderRadius: 12, padding: '12px 0', fontSize: 14, cursor: 'pointer' }}>İptal</button>
            <button type="submit" disabled={saving} style={{ flex: 2, background: ACCENT, color: '#000', border: 'none', borderRadius: 12, padding: '12px 0', fontWeight: 700, fontSize: 14, cursor: saving ? 'not-allowed' : 'pointer', opacity: saving ? 0.7 : 1, boxShadow: `0 0 16px ${ACCENT}30` }}>
              {saving ? 'Kaydediliyor...' : 'Ders Ekle'}
            </button>
          </div>
        </form>
      </div>
    </div>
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

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 300, color: TEXT3, fontSize: 14 }}>
      Yükleniyor...
    </div>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h2 style={{ color: '#fff', fontSize: 24, fontWeight: 700, margin: 0 }}>Ders Takvimi</h2>
          <p style={{ color: TEXT2, fontSize: 14, marginTop: 4 }}>{events.length} ders planlandı</p>
        </div>
        <button onClick={() => setAddOpen(true)} style={{ background: ACCENT, color: '#000', border: 'none', padding: '10px 18px', borderRadius: 12, fontWeight: 700, fontSize: 14, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8, boxShadow: `0 0 24px ${ACCENT}40` }}>
          <Plus size={16} /> Ders Ekle
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 20 }}>
        {/* Calendar */}
        <div style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 16, padding: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
            <span style={{ color: '#fff', fontWeight: 600, fontSize: 16 }}>{MONTHS[month]} {year}</span>
            <div style={{ display: 'flex', gap: 8 }}>
              {[prevM, nextM].map((fn, i) => (
                <button key={i} onClick={fn} style={{ width: 32, height: 32, background: ITEM, border: `1px solid ${BORDER}`, borderRadius: 8, color: TEXT2, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {i === 0 ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', marginBottom: 8 }}>
            {DAYS.map(d => <div key={d} style={{ textAlign: 'center', color: TEXT3, fontSize: 12, fontWeight: 500, padding: '6px 0' }}>{d}</div>)}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4 }}>
            {Array.from({ length: firstDay }).map((_, i) => <div key={`e${i}`} />)}
            {Array.from({ length: days }).map((_, i) => {
              const day = i + 1;
              const ds = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
              const evs = eventsFor(day);
              const isSel = selected === ds;
              const isToday = ds === today;
              return (
                <div key={day} onClick={() => setSelected(ds)}
                  style={{
                    minHeight: 70, borderRadius: 10, padding: 6, cursor: 'pointer',
                    background: isSel ? `${ACCENT}12` : isToday ? ITEM : 'transparent',
                    border: `1px solid ${isSel ? `${ACCENT}50` : isToday ? BORDER : 'transparent'}`,
                    display: 'flex', flexDirection: 'column',
                  }}>
                  <span style={{
                    fontSize: 12, width: 22, height: 22, borderRadius: 999,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    background: isToday ? ACCENT : 'transparent',
                    color: isToday ? '#000' : isSel ? ACCENT : TEXT2,
                    fontWeight: isToday ? 700 : 400, marginBottom: 4,
                  }}>{day}</span>
                  {evs.slice(0, 2).map(ev => (
                    <div key={ev.id} style={{ height: 5, borderRadius: 99, background: ACCENT, opacity: .7, marginBottom: 2 }} />
                  ))}
                  {evs.length > 2 && <span style={{ color: TEXT3, fontSize: 10 }}>+{evs.length - 2}</span>}
                </div>
              );
            })}
          </div>
        </div>

        {/* Side panel */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 16, padding: 20 }}>
            <div style={{ color: '#fff', fontWeight: 600, fontSize: 15, marginBottom: 16 }}>
              {selected
                ? new Date(selected + 'T00:00:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'long' })
                : 'Gün Seçin'}
            </div>
            {selEvents.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {selEvents.map(ev => (
                  <div key={ev.id} style={{ background: ITEM, borderRadius: 12, padding: 12, cursor: 'pointer' }}
                    onClick={() => setSelEvent(ev)}
                    onMouseEnter={e => (e.currentTarget.style.background = `${ACCENT}10`)}
                    onMouseLeave={e => (e.currentTarget.style.background = ITEM)}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                      <span style={{ background: `${ACCENT}15`, color: ACCENT, fontSize: 11, padding: '2px 8px', borderRadius: 999 }}>{typeLabels[ev.type]}</span>
                      <span style={{ fontSize: 12, color: ev.enrolled >= ev.capacity ? '#f87171' : TEXT3 }}>{ev.enrolled}/{ev.capacity}</span>
                    </div>
                    <div style={{ color: '#fff', fontWeight: 600, fontSize: 14 }}>{ev.title}</div>
                    {[
                      { Icon: Clock, t: `${ev.startTime} – ${ev.endTime}` },
                      { Icon: MapPin, t: ev.room || '-' },
                      { Icon: Users, t: ev.trainer || 'Antrenör yok' },
                    ].map(({ Icon, t }) => (
                      <div key={t} style={{ display: 'flex', alignItems: 'center', gap: 6, color: TEXT3, fontSize: 12, marginTop: 5 }}>
                        <Icon size={11} />{t}
                      </div>
                    ))}
                    <div style={{ marginTop: 8, background: BORDER, borderRadius: 999, height: 5 }}>
                      <div style={{ width: `${Math.min((ev.enrolled / ev.capacity) * 100, 100)}%`, height: 5, borderRadius: 999, background: ACCENT, boxShadow: `0 0 6px ${ACCENT}50` }} />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ color: TEXT3, fontSize: 13, textAlign: 'center', padding: '24px 0' }}>Bu gün için ders yok</p>
            )}
          </div>

          <div style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 16, padding: 20 }}>
            <div style={{ color: '#fff', fontWeight: 600, fontSize: 15, marginBottom: 16 }}>Yaklaşan Dersler</div>
            {upcoming.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {upcoming.map(ev => (
                  <div key={ev.id} style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', borderRadius: 8, padding: '4px 0' }}
                    onClick={() => { setSelEvent(ev); setSelected(ev.date); setYear(parseInt(ev.date.slice(0, 4))); setMonth(parseInt(ev.date.slice(5, 7)) - 1); }}
                    onMouseEnter={e => (e.currentTarget.style.opacity = '0.75')}
                    onMouseLeave={e => (e.currentTarget.style.opacity = '1')}>
                    <div style={{ width: 3, height: 32, borderRadius: 99, background: ACCENT, flexShrink: 0 }} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ color: '#fff', fontSize: 12, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{ev.title}</div>
                      <div style={{ color: TEXT3, fontSize: 11 }}>
                        {new Date(ev.date + 'T00:00:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })} · {ev.startTime}
                      </div>
                    </div>
                    <span style={{ color: TEXT3, fontSize: 12 }}>{ev.enrolled}/{ev.capacity}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ color: TEXT3, fontSize: 13, textAlign: 'center', padding: '16px 0' }}>Yaklaşan ders yok</p>
            )}
          </div>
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
