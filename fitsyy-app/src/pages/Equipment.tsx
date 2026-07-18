import { useState, useEffect } from 'react';
import { Wrench, Package, Trash2, MapPin } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import type { Equipment as EquipmentType } from '../types';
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
import { cn } from '../lib/utils';
import type { BadgeTone } from '../components/ui/Badge';

const categoryLabel: Record<EquipmentType['category'], string> = {
  cardio: 'Kardiyo', strength: 'Güç', free_weights: 'Serbest Ağırlık', accessory: 'Aksesuar', other: 'Diğer',
};
const statusLabel: Record<EquipmentType['status'], string> = {
  active: 'Aktif', maintenance: 'Bakımda', broken: 'Arızalı',
};
const statusTone: Record<EquipmentType['status'], BadgeTone> = {
  active: 'mint', maintenance: 'warning', broken: 'error',
};

function mapRow(r: Record<string, unknown>): EquipmentType {
  return {
    id: r.id as string,
    name: r.name as string,
    category: (r.category as EquipmentType['category']) ?? 'other',
    quantity: (r.quantity as number) ?? 1,
    status: (r.status as EquipmentType['status']) ?? 'active',
    location: (r.location as string) ?? '',
    purchaseDate: (r.purchase_date as string) ?? '',
    notes: (r.notes as string) ?? '',
  };
}

function EquipmentForm({
  initial, saving, error, onCancel, onSubmit, submitLabel,
}: {
  initial: { name: string; category: EquipmentType['category']; quantity: string; status: EquipmentType['status']; location: string; notes: string };
  saving: boolean;
  error: string;
  onCancel: () => void;
  onSubmit: (form: typeof initial) => void;
  submitLabel: string;
}) {
  const [form, setForm] = useState(initial);
  const set = <K extends keyof typeof initial>(k: K, v: typeof initial[K]) => setForm(f => ({ ...f, [k]: v }));

  return (
    <form onSubmit={e => { e.preventDefault(); onSubmit(form); }} className="mt-2 flex flex-col gap-3.5">
      <div className="grid grid-cols-2 gap-3">
        <div className="col-span-2">
          <Label>Ekipman Adı *</Label>
          <Input required value={form.name} onChange={e => set('name', e.target.value)} placeholder="Koşu Bandı" />
        </div>
        <div>
          <Label>Kategori</Label>
          <Select value={form.category} onChange={e => set('category', e.target.value as EquipmentType['category'])}>
            <option value="cardio">Kardiyo</option>
            <option value="strength">Güç</option>
            <option value="free_weights">Serbest Ağırlık</option>
            <option value="accessory">Aksesuar</option>
            <option value="other">Diğer</option>
          </Select>
        </div>
        <div>
          <Label>Durum</Label>
          <Select value={form.status} onChange={e => set('status', e.target.value as EquipmentType['status'])}>
            <option value="active">Aktif</option>
            <option value="maintenance">Bakımda</option>
            <option value="broken">Arızalı</option>
          </Select>
        </div>
        <div>
          <Label>Adet</Label>
          <Input type="number" min="1" value={form.quantity} onChange={e => set('quantity', e.target.value)} />
        </div>
        <div>
          <Label>Konum</Label>
          <Input value={form.location} onChange={e => set('location', e.target.value)} placeholder="Ana Salon" />
        </div>
        <div className="col-span-2">
          <Label>Notlar</Label>
          <Input value={form.notes} onChange={e => set('notes', e.target.value)} placeholder="Opsiyonel" />
        </div>
      </div>
      {error && <ErrorBanner>{error}</ErrorBanner>}
      <div className="mt-1 flex gap-2.5">
        <Button type="button" variant="secondary" onClick={onCancel} className="flex-1">İptal</Button>
        <Button type="submit" disabled={saving} className="flex-[2] shadow-glow-sm">
          {saving ? 'Kaydediliyor...' : submitLabel}
        </Button>
      </div>
    </form>
  );
}

function EditDeleteModal({
  eq, onClose, onUpdated, onDeleted,
}: {
  eq: EquipmentType;
  onClose: () => void;
  onUpdated: (updated: EquipmentType) => void;
  onDeleted: (id: string) => void;
}) {
  const [mode, setMode] = useState<'edit' | 'delete'>('edit');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function handleSave(form: { name: string; category: EquipmentType['category']; quantity: string; status: EquipmentType['status']; location: string; notes: string }) {
    setSaving(true);
    setError('');
    const { error: err } = await supabase.from('equipment').update({
      name: form.name,
      category: form.category,
      quantity: parseInt(form.quantity, 10) || 1,
      status: form.status,
      location: form.location || null,
      notes: form.notes || null,
    }).eq('id', eq.id);

    if (err) { setError('Kaydedilemedi.'); setSaving(false); return; }
    onUpdated({ ...eq, name: form.name, category: form.category, quantity: parseInt(form.quantity, 10) || 1, status: form.status, location: form.location, notes: form.notes });
    onClose();
  }

  async function handleDelete() {
    setSaving(true);
    const { error: err } = await supabase.from('equipment').delete().eq('id', eq.id);
    if (err) { setError('Silinemedi.'); setSaving(false); return; }
    onDeleted(eq.id);
    onClose();
  }

  return (
    <Modal isOpen onClose={onClose} title={mode === 'edit' ? 'Ekipmanı Düzenle' : 'Ekipmanı Sil'} className="max-w-[440px]">
      {mode === 'edit' ? (
        <EquipmentForm
          initial={{ name: eq.name, category: eq.category, quantity: String(eq.quantity), status: eq.status, location: eq.location, notes: eq.notes }}
          saving={saving}
          error={error}
          onCancel={onClose}
          onSubmit={handleSave}
          submitLabel="Kaydet"
        />
      ) : (
        <DeleteConfirmPanel
          title={`${eq.name} silinsin mi?`}
          description="Bu işlem geri alınamaz."
          onCancel={() => setMode('edit')}
          onConfirm={handleDelete}
          saving={saving}
          error={error}
        />
      )}
      {mode === 'edit' && (
        <button onClick={() => setMode('delete')} className="mt-3 flex items-center gap-1.5 text-xs text-error hover:underline">
          <Trash2 size={12} /> Ekipmanı sil
        </button>
      )}
    </Modal>
  );
}

function AddModal({ gymId, onClose, onAdded }: { gymId: string; onClose: () => void; onAdded: (e: EquipmentType) => void }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function handleAdd(form: { name: string; category: EquipmentType['category']; quantity: string; status: EquipmentType['status']; location: string; notes: string }) {
    setSaving(true);
    setError('');
    const { data, error: err } = await supabase.from('equipment').insert({
      gym_id: gymId,
      name: form.name,
      category: form.category,
      quantity: parseInt(form.quantity, 10) || 1,
      status: form.status,
      location: form.location || null,
      notes: form.notes || null,
    }).select('*').single();

    if (err) { setError('Ekipman eklenemedi.'); setSaving(false); return; }
    onAdded(mapRow(data));
    onClose();
  }

  return (
    <Modal isOpen onClose={onClose} title="Ekipman Ekle" className="max-w-[440px]">
      <EquipmentForm
        initial={{ name: '', category: 'cardio', quantity: '1', status: 'active', location: '', notes: '' }}
        saving={saving}
        error={error}
        onCancel={onClose}
        onSubmit={handleAdd}
        submitLabel="Ekipman Ekle"
      />
    </Modal>
  );
}

export default function Equipment() {
  const { profile } = useAuth();
  const [items, setItems] = useState<EquipmentType[]>([]);
  const [loading, setLoading] = useState(true);
  const [sel, setSel] = useState<EquipmentType | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [fStatus, setFStatus] = useState('all');

  useEffect(() => {
    if (!profile?.gym_id) return;
    supabase
      .from('equipment')
      .select('*')
      .eq('gym_id', profile.gym_id)
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        setItems((data ?? []).map(mapRow));
        setLoading(false);
      });
  }, [profile?.gym_id]);

  const filtered = fStatus === 'all' ? items : items.filter(i => i.status === fStatus);
  const totalUnits = items.reduce((s, i) => s + i.quantity, 0);

  if (loading) return <LoadingState label="Ekipmanlar yükleniyor..." />;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-white">Ekipman Yönetimi</h2>
          <p className="mt-1 text-sm text-ink-muted">{items.length} ekipman türü · {totalUnits} adet</p>
        </div>
        <Button onClick={() => setAddOpen(true)} className="shadow-glow-md">
          <Package size={16} /> Ekipman Ekle
        </Button>
      </div>

      <div className="flex flex-wrap gap-2">
        {([['all', 'Tümü'], ['active', 'Aktif'], ['maintenance', 'Bakımda'], ['broken', 'Arızalı']] as const).map(([v, l]) => (
          <button
            key={v}
            onClick={() => setFStatus(v)}
            className={cn(
              'rounded-sm border px-4 py-2 text-sm transition-colors',
              fStatus === v ? 'border-mint-500 bg-mint-500 font-bold text-black' : 'border-line bg-surface-card text-ink-muted'
            )}
          >
            {l} <span className="text-xs opacity-60">{v === 'all' ? items.length : items.filter(i => i.status === v).length}</span>
          </button>
        ))}
      </div>

      {filtered.length > 0 ? (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-4">
          {filtered.map(eq => (
            <Card key={eq.id} interactive onClick={() => setSel(eq)}>
              <div className="mb-3 flex items-start justify-between">
                <div className="flex size-11 items-center justify-center rounded-md bg-mint-500/10 text-mint-500">
                  <Wrench size={18} />
                </div>
                <Badge tone={statusTone[eq.status]}>{statusLabel[eq.status]}</Badge>
              </div>
              <div className="text-[15px] font-semibold text-white">{eq.name}</div>
              <div className="mt-0.5 text-xs text-ink-faint">{categoryLabel[eq.category]} · {eq.quantity} adet</div>
              {eq.location && (
                <div className="mt-2 flex items-center gap-1 text-xs text-ink-faint">
                  <MapPin size={12} /> {eq.location}
                </div>
              )}
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState icon={<Wrench size={40} className="opacity-30" />} title="Henüz ekipman yok" />
      )}

      {sel && (
        <EditDeleteModal
          eq={sel}
          onClose={() => setSel(null)}
          onUpdated={updated => setItems(prev => prev.map(i => i.id === updated.id ? updated : i))}
          onDeleted={id => setItems(prev => prev.filter(i => i.id !== id))}
        />
      )}
      {addOpen && profile?.gym_id && (
        <AddModal
          gymId={profile.gym_id}
          onClose={() => setAddOpen(false)}
          onAdded={eq => setItems(prev => [eq, ...prev])}
        />
      )}
    </div>
  );
}
