import { useState, useEffect } from 'react';
import { LandPlot, Plus, Trash2, Clock, User, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import type { Court, CourtBooking } from '../types';
import { Modal } from '../components/ui/Modal';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { Label } from '../components/ui/Label';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { LoadingState } from '../components/ui/LoadingState';
import { EmptyState } from '../components/ui/EmptyState';
import { ErrorBanner } from '../components/ui/ErrorBanner';
import { DeleteConfirmPanel } from '../components/ui/DeleteConfirmPanel';

const sportLabel: Record<Court['sportType'], string> = {
  tennis: 'Tenis', basketball: 'Basketbol', football: 'Futbol',
  volleyball: 'Voleybol', padel: 'Padel', badminton: 'Badminton', other: 'Diğer',
};
const todayStr = () => new Date().toISOString().split('T')[0];

function mapCourt(r: Record<string, unknown>): Court {
  return {
    id: r.id as string,
    name: r.name as string,
    sportType: (r.sport_type as Court['sportType']) ?? 'other',
    status: (r.status as Court['status']) ?? 'active',
    hourlyRate: (r.hourly_rate as number) ?? 0,
  };
}

function mapBooking(r: Record<string, unknown>): CourtBooking {
  return {
    id: r.id as string,
    courtId: r.court_id as string,
    customerName: r.customer_name as string,
    memberId: (r.member_id as string) ?? null,
    date: r.date as string,
    startTime: (r.start_time as string).slice(0, 5),
    endTime: (r.end_time as string).slice(0, 5),
    status: (r.status as CourtBooking['status']) ?? 'confirmed',
  };
}

function AddCourtModal({ gymId, onClose, onAdded }: { gymId: string; onClose: () => void; onAdded: (c: Court) => void }) {
  const [form, setForm] = useState({ name: '', sportType: 'tennis' as Court['sportType'], hourlyRate: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');
    const { data, error: err } = await supabase.from('courts').insert({
      gym_id: gymId,
      name: form.name,
      sport_type: form.sportType,
      hourly_rate: form.hourlyRate ? parseFloat(form.hourlyRate) : null,
      status: 'active',
    }).select('*').single();

    if (err) { setError('Kort eklenemedi.'); setSaving(false); return; }
    onAdded(mapCourt(data));
    onClose();
  }

  return (
    <Modal isOpen onClose={onClose} title="Kort Ekle" className="max-w-[400px]">
      <form onSubmit={handleSave} className="mt-2 flex flex-col gap-3.5">
        <div>
          <Label>Kort Adı *</Label>
          <Input required value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Kort 1" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label>Spor Türü</Label>
            <Select value={form.sportType} onChange={e => setForm(f => ({ ...f, sportType: e.target.value as Court['sportType'] }))}>
              {Object.entries(sportLabel).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </Select>
          </div>
          <div>
            <Label>Saatlik Ücret (₺)</Label>
            <Input type="number" value={form.hourlyRate} onChange={e => setForm(f => ({ ...f, hourlyRate: e.target.value }))} placeholder="200" />
          </div>
        </div>
        {error && <ErrorBanner>{error}</ErrorBanner>}
        <div className="mt-1 flex gap-2.5">
          <Button type="button" variant="secondary" onClick={onClose} className="flex-1">İptal</Button>
          <Button type="submit" disabled={saving} className="flex-[2] shadow-glow-sm">
            {saving ? 'Kaydediliyor...' : 'Kort Ekle'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function AddBookingModal({
  gymId, courts, onClose, onAdded,
}: {
  gymId: string;
  courts: Court[];
  onClose: () => void;
  onAdded: (b: CourtBooking) => void;
}) {
  const [form, setForm] = useState({
    courtId: courts[0]?.id ?? '', customerName: '', date: todayStr(), startTime: '10:00', endTime: '11:00',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');
    const { data, error: err } = await supabase.from('court_bookings').insert({
      gym_id: gymId,
      court_id: form.courtId,
      customer_name: form.customerName,
      date: form.date,
      start_time: form.startTime,
      end_time: form.endTime,
      status: 'confirmed',
    }).select('*').single();

    if (err) { setError('Rezervasyon oluşturulamadı.'); setSaving(false); return; }
    onAdded(mapBooking(data));
    onClose();
  }

  return (
    <Modal isOpen onClose={onClose} title="Rezervasyon Ekle" className="max-w-[420px]">
      <form onSubmit={handleSave} className="mt-2 flex flex-col gap-3.5">
        <div>
          <Label>Kort *</Label>
          <Select required value={form.courtId} onChange={e => setForm(f => ({ ...f, courtId: e.target.value }))}>
            {courts.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
        </div>
        <div>
          <Label>Müşteri Adı *</Label>
          <Input required value={form.customerName} onChange={e => setForm(f => ({ ...f, customerName: e.target.value }))} placeholder="Ahmet Yılmaz" />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <div>
            <Label>Tarih</Label>
            <Input type="date" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} />
          </div>
          <div>
            <Label>Başlangıç</Label>
            <Input type="time" value={form.startTime} onChange={e => setForm(f => ({ ...f, startTime: e.target.value }))} />
          </div>
          <div>
            <Label>Bitiş</Label>
            <Input type="time" value={form.endTime} onChange={e => setForm(f => ({ ...f, endTime: e.target.value }))} />
          </div>
        </div>
        {error && <ErrorBanner>{error}</ErrorBanner>}
        <div className="mt-1 flex gap-2.5">
          <Button type="button" variant="secondary" onClick={onClose} className="flex-1">İptal</Button>
          <Button type="submit" disabled={saving} className="flex-[2] shadow-glow-sm">
            {saving ? 'Kaydediliyor...' : 'Rezervasyon Oluştur'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function DeleteCourtPanel({ court, onClose, onDeleted }: { court: Court; onClose: () => void; onDeleted: (id: string) => void }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function handleDelete() {
    setSaving(true);
    const { error: err } = await supabase.from('courts').delete().eq('id', court.id);
    if (err) { setError('Silinemedi.'); setSaving(false); return; }
    onDeleted(court.id);
    onClose();
  }

  return (
    <Modal isOpen onClose={onClose} title="Kortu Sil" className="max-w-[400px]">
      <DeleteConfirmPanel
        title={`${court.name} silinsin mi?`}
        description="Bu işlem geri alınamaz. Korta bağlı rezervasyonlar etkilenebilir."
        onCancel={onClose}
        onConfirm={handleDelete}
        saving={saving}
        error={error}
      />
    </Modal>
  );
}

export default function Courts() {
  const { profile } = useAuth();
  const [courts, setCourts] = useState<Court[]>([]);
  const [bookings, setBookings] = useState<CourtBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [addCourtOpen, setAddCourtOpen] = useState(false);
  const [addBookingOpen, setAddBookingOpen] = useState(false);
  const [deleteCourt, setDeleteCourt] = useState<Court | null>(null);

  useEffect(() => {
    if (!profile?.gym_id) return;
    Promise.all([
      supabase.from('courts').select('*').eq('gym_id', profile.gym_id).order('created_at', { ascending: false }),
      supabase.from('court_bookings').select('*').eq('gym_id', profile.gym_id).eq('date', todayStr()).order('start_time', { ascending: true }),
    ]).then(([courtsRes, bookingsRes]) => {
      setCourts((courtsRes.data ?? []).map(mapCourt));
      setBookings((bookingsRes.data ?? []).map(mapBooking));
      setLoading(false);
    });
  }, [profile?.gym_id]);

  async function cancelBooking(id: string) {
    await supabase.from('court_bookings').update({ status: 'cancelled' }).eq('id', id);
    setBookings(prev => prev.map(b => b.id === id ? { ...b, status: 'cancelled' } : b));
  }

  const courtName = (id: string) => courts.find(c => c.id === id)?.name ?? '-';

  if (loading) return <LoadingState label="Kortlar yükleniyor..." />;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-white">Kort Yönetimi</h2>
          <p className="mt-1 text-sm text-ink-muted">{courts.length} kort · bugün {bookings.filter(b => b.status === 'confirmed').length} rezervasyon</p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Button variant="secondary" onClick={() => setAddBookingOpen(true)} disabled={courts.length === 0}>
            <Clock size={16} /> Rezervasyon Ekle
          </Button>
          <Button onClick={() => setAddCourtOpen(true)} className="shadow-glow-md">
            <Plus size={16} /> Kort Ekle
          </Button>
        </div>
      </div>

      {courts.length > 0 ? (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-4">
          {courts.map(c => (
            <Card key={c.id}>
              <div className="mb-3 flex items-start justify-between">
                <div className="flex size-11 items-center justify-center rounded-md bg-mint-500/10 text-mint-500">
                  <LandPlot size={18} />
                </div>
                <Badge tone={c.status === 'active' ? 'mint' : 'warning'}>{c.status === 'active' ? 'Aktif' : 'Bakımda'}</Badge>
              </div>
              <div className="text-[15px] font-semibold text-white">{c.name}</div>
              <div className="mt-0.5 text-xs text-ink-faint">{sportLabel[c.sportType]}{c.hourlyRate ? ` · ₺${c.hourlyRate.toLocaleString('tr-TR')}/saat` : ''}</div>
              <button onClick={() => setDeleteCourt(c)} className="mt-3 flex items-center gap-1.5 text-xs text-error hover:underline">
                <Trash2 size={12} /> Sil
              </button>
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState icon={<LandPlot size={40} className="opacity-30" />} title="Henüz kort yok" />
      )}

      <Card>
        <div className="mb-4 text-[15px] font-semibold text-white">Bugünkü Rezervasyonlar</div>
        {bookings.length > 0 ? (
          <div className="flex flex-col gap-2.5">
            {bookings.map(b => (
              <div key={b.id} className="flex items-center gap-3.5 rounded-md bg-surface-item p-3">
                <div className={`h-11 w-[3px] shrink-0 rounded-pill ${b.status === 'cancelled' ? 'bg-error/50' : 'bg-mint-500'}`} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-sm font-medium text-white">
                    <User size={12} className="text-ink-faint" /> {b.customerName}
                  </div>
                  <div className="mt-0.5 text-xs text-ink-faint">{courtName(b.courtId)}</div>
                </div>
                <div className="shrink-0 text-right">
                  <div className="text-sm font-medium text-ink-muted">{b.startTime}–{b.endTime}</div>
                  {b.status === 'cancelled' ? (
                    <div className="mt-0.5 text-xs text-error">İptal edildi</div>
                  ) : (
                    <button onClick={() => cancelBooking(b.id)} className="mt-0.5 flex items-center gap-1 text-xs text-ink-faint hover:text-error">
                      <X size={11} /> İptal et
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="py-10 text-center text-sm text-ink-faint">Bugün için rezervasyon yok</div>
        )}
      </Card>

      {addCourtOpen && profile?.gym_id && (
        <AddCourtModal gymId={profile.gym_id} onClose={() => setAddCourtOpen(false)} onAdded={c => setCourts(prev => [c, ...prev])} />
      )}
      {addBookingOpen && profile?.gym_id && (
        <AddBookingModal
          gymId={profile.gym_id}
          courts={courts}
          onClose={() => setAddBookingOpen(false)}
          onAdded={b => setBookings(prev => [...prev, b].sort((x, y) => x.startTime.localeCompare(y.startTime)))}
        />
      )}
      {deleteCourt && (
        <DeleteCourtPanel
          court={deleteCourt}
          onClose={() => setDeleteCourt(null)}
          onDeleted={id => { setCourts(prev => prev.filter(c => c.id !== id)); }}
        />
      )}
    </div>
  );
}
