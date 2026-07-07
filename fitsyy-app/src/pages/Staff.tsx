import { useState, useEffect } from 'react';
import { UserPlus, Mail, Phone, Calendar, DollarSign, Trash2, Send, Clock, Pencil } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import type { Staff as StaffType } from '../types';
import { ACCENT } from '../theme';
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

const roleLabel: Record<StaffType['role'], string> = { manager: 'Yönetici', trainer: 'Antrenör', receptionist: 'Resepsiyon', cleaner: 'Temizlik' };

interface Invite {
  id: string;
  email: string;
  role: 'manager' | 'employee';
  created_at: string;
}

const inviteRoleLabel: Record<Invite['role'], string> = { manager: 'Yönetici', employee: 'Çalışan' };

const avatarGrads = [
  `linear-gradient(135deg, ${ACCENT}, #1ac490)`,
  `linear-gradient(135deg, #1ac490, #0ea58a)`,
  `linear-gradient(135deg, #0d9e78, ${ACCENT})`,
  `linear-gradient(135deg, ${ACCENT}, #0d9e78)`,
  `linear-gradient(135deg, #2dd4a0, #1a8f6a)`,
  `linear-gradient(135deg, #0ea58a, ${ACCENT})`,
];

function StaffModal({
  m, onClose, onUpdated, onDeleted,
}: {
  m: StaffType;
  onClose: () => void;
  onUpdated: (updated: StaffType) => void;
  onDeleted: (id: string) => void;
}) {
  const initials = m.name.split(' ').map(n => n[0]).join('').slice(0, 2);
  const grad = avatarGrads[m.name.charCodeAt(0) % avatarGrads.length];

  const [mode, setMode] = useState<'view' | 'edit' | 'delete'>('view');
  const [form, setForm] = useState({
    name: m.name,
    email: m.email,
    phone: m.phone,
    role: m.role,
    salary: m.salary ? String(m.salary) : '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }));

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');
    const { error: err } = await supabase.from('staff').update({
      name: form.name,
      email: form.email || null,
      phone: form.phone || null,
      role: form.role,
      salary: form.salary ? parseFloat(form.salary) : null,
    }).eq('id', m.id);

    if (err) { setError('Kaydedilemedi.'); setSaving(false); return; }

    onUpdated({
      ...m,
      name: form.name,
      email: form.email,
      phone: form.phone,
      role: form.role as StaffType['role'],
      salary: parseFloat(form.salary) || 0,
    });
    onClose();
  }

  async function handleDelete() {
    setSaving(true);
    const { error: err } = await supabase.from('staff').delete().eq('id', m.id);
    if (err) { setError('Silinemedi.'); setSaving(false); return; }
    onDeleted(m.id);
    onClose();
  }

  const title = mode === 'edit' ? 'Çalışan Düzenle' : mode === 'delete' ? 'Çalışanı Sil' : 'Çalışan Detayı';

  return (
    <Modal isOpen onClose={onClose} title={title} className="max-w-[440px]">
      {/* VIEW */}
      {mode === 'view' && (
        <div className="mt-2 flex flex-col gap-[18px]">
          <div className="flex items-start gap-4">
            <div className="flex size-16 items-center justify-center rounded-lg text-xl font-bold text-black" style={{ background: grad }}>{initials}</div>
            <div>
              <div className="text-lg font-bold text-white">{m.name}</div>
              <Badge tone="mint">{roleLabel[m.role]}</Badge>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {[
              { Icon: Mail, l: 'E-posta', v: m.email || '-' },
              { Icon: Phone, l: 'Telefon', v: m.phone || '-' },
              { Icon: DollarSign, l: 'Maaş', v: m.salary ? `₺${m.salary.toLocaleString('tr-TR')}` : '-' },
              { Icon: Calendar, l: 'İşe Giriş', v: m.joinDate ? new Date(m.joinDate).toLocaleDateString('tr-TR') : '-' },
            ].map(({ Icon, l, v }) => (
              <div key={l} className="rounded-md bg-surface-item p-3">
                <div className="mb-1 flex items-center gap-1.5">
                  <Icon size={14} className="text-ink-faint" />
                  <span className="text-xs text-ink-faint">{l}</span>
                </div>
                <div className="text-sm font-medium text-white">{v}</div>
              </div>
            ))}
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
              <Label>Ad Soyad *</Label>
              <Input required value={form.name} onChange={e => set('name', e.target.value)} />
            </div>
            <div>
              <Label>Rol</Label>
              <Select value={form.role} onChange={e => set('role', e.target.value)}>
                <option value="trainer">Antrenör</option>
                <option value="manager">Yönetici</option>
                <option value="receptionist">Resepsiyon</option>
                <option value="cleaner">Temizlik</option>
              </Select>
            </div>
            <div>
              <Label>Maaş (₺)</Label>
              <Input type="number" value={form.salary} onChange={e => set('salary', e.target.value)} />
            </div>
            <div>
              <Label>E-posta</Label>
              <Input type="email" value={form.email} onChange={e => set('email', e.target.value)} />
            </div>
            <div>
              <Label>Telefon</Label>
              <Input value={form.phone} onChange={e => set('phone', e.target.value)} />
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

      {/* DELETE CONFIRM */}
      {mode === 'delete' && (
        <DeleteConfirmPanel
          title={`${m.name} silinsin mi?`}
          description="Bu işlem geri alınamaz. Çalışana ait tüm veriler kalıcı olarak silinir."
          onCancel={() => setMode('view')}
          onConfirm={handleDelete}
          saving={saving}
          error={error}
        />
      )}
    </Modal>
  );
}

function AddStaffModal({ gymId, onClose, onAdded }: { gymId: string; onClose: () => void; onAdded: (s: StaffType) => void }) {
  const [form, setForm] = useState({ name: '', email: '', phone: '', role: 'trainer' as StaffType['role'], salary: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }));

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');
    const { data, error: err } = await supabase.from('staff').insert({
      gym_id: gymId,
      name: form.name,
      email: form.email || null,
      phone: form.phone || null,
      role: form.role,
      salary: form.salary ? parseFloat(form.salary) : null,
      status: 'active',
    }).select('*').single();

    if (err) { setError('Çalışan eklenemedi.'); setSaving(false); return; }

    onAdded({
      id: data.id, name: data.name, email: data.email ?? '',
      phone: data.phone ?? '', role: data.role,
      salary: data.salary ?? 0, joinDate: data.join_date,
      status: data.status, schedule: [],
    });
    onClose();
  }

  return (
    <Modal isOpen onClose={onClose} title="Çalışan Ekle" className="max-w-[440px]">
      <form onSubmit={handleSave} className="mt-2 flex flex-col gap-3.5">
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2">
            <Label>Ad Soyad *</Label>
            <Input required value={form.name} onChange={e => set('name', e.target.value)} placeholder="Ahmet Yılmaz" />
          </div>
          <div>
            <Label>Rol</Label>
            <Select value={form.role} onChange={e => set('role', e.target.value)}>
              <option value="trainer">Antrenör</option>
              <option value="manager">Yönetici</option>
              <option value="receptionist">Resepsiyon</option>
              <option value="cleaner">Temizlik</option>
            </Select>
          </div>
          <div>
            <Label>Maaş (₺)</Label>
            <Input type="number" value={form.salary} onChange={e => set('salary', e.target.value)} placeholder="15000" />
          </div>
          <div>
            <Label>E-posta</Label>
            <Input type="email" value={form.email} onChange={e => set('email', e.target.value)} placeholder="ornek@mail.com" />
          </div>
          <div>
            <Label>Telefon</Label>
            <Input value={form.phone} onChange={e => set('phone', e.target.value)} placeholder="0532 000 0000" />
          </div>
        </div>
        {error && <ErrorBanner>{error}</ErrorBanner>}
        <div className="mt-1 flex gap-2.5">
          <Button type="button" variant="secondary" onClick={onClose} className="flex-1">İptal</Button>
          <Button type="submit" disabled={saving} className="flex-[2] shadow-glow-sm">
            {saving ? 'Kaydediliyor...' : 'Çalışan Ekle'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function InviteModal({ onClose, onInvited }: { onClose: () => void; onInvited: (i: Invite) => void }) {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<Invite['role']>('employee');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');

    const { data, error: err } = await supabase.functions.invoke('send-invite', {
      body: { email: email.trim(), role },
    });

    if (err || data?.error) { setError(data?.error ?? 'Davet gönderilemedi.'); setSaving(false); return; }

    onInvited(data.invite as Invite);
    setSaving(false);

    if (data.emailSent) {
      onClose();
      return;
    }

    setNotice(`Davet oluşturuldu. Otomatik email henüz gönderilemiyor (domain doğrulaması bekleniyor) — bu adrese kayıt linkini kendin ilet: ${window.location.origin}/login`);
  }

  return (
    <Modal isOpen onClose={onClose} title="Ekibe Davet Gönder" className="max-w-[440px]">
      <form onSubmit={handleSave} className="mt-2 flex flex-col gap-3.5">
        <p className="text-sm text-ink-faint">
          Davet edilen kişi bu e-posta ile "Kayıt Ol" sayfasından hesap oluşturduğunda otomatik olarak salonuna, seçtiğin rolle eklenir.
        </p>
        <div>
          <Label>E-posta *</Label>
          <Input type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="ornek@mail.com" />
        </div>
        <div>
          <Label>Rol</Label>
          <Select value={role} onChange={e => setRole(e.target.value as Invite['role'])}>
            <option value="employee">Çalışan</option>
            <option value="manager">Yönetici</option>
          </Select>
        </div>
        {error && <ErrorBanner>{error}</ErrorBanner>}
        {notice && <div className="rounded-sm border border-mint-500/40 bg-mint-500/15 px-3.5 py-2.5 text-sm text-mint-500">{notice}</div>}
        <div className="mt-1 flex gap-2.5">
          <Button type="button" variant="secondary" onClick={onClose} className="flex-1">İptal</Button>
          <Button type="submit" disabled={saving} className="flex-[2] shadow-glow-sm">
            {saving ? 'Gönderiliyor...' : 'Davet Gönder'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export default function Staff() {
  const { user, profile } = useAuth();
  const [staff, setStaff] = useState<StaffType[]>([]);
  const [loading, setLoading] = useState(true);
  const [sel, setSel] = useState<StaffType | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [fRole, setFRole] = useState('all');
  const [invites, setInvites] = useState<Invite[]>([]);
  const [inviteOpen, setInviteOpen] = useState(false);

  useEffect(() => {
    if (!profile?.gym_id) return;
    supabase
      .from('staff')
      .select('*')
      .eq('gym_id', profile.gym_id)
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        setStaff((data ?? []).map(r => ({
          id: r.id, name: r.name, email: r.email ?? '',
          phone: r.phone ?? '', role: r.role,
          salary: r.salary ?? 0, joinDate: r.join_date,
          status: r.status, schedule: [],
        })));
        setLoading(false);
      });

    supabase
      .from('invites')
      .select('id, email, role, created_at')
      .eq('gym_id', profile.gym_id)
      .is('accepted_at', null)
      .order('created_at', { ascending: false })
      .then(({ data }) => setInvites((data ?? []) as Invite[]));
  }, [profile?.gym_id]);

  async function revokeInvite(id: string) {
    await supabase.from('invites').delete().eq('id', id);
    setInvites(prev => prev.filter(i => i.id !== id));
  }

  const filtered = fRole === 'all' ? staff : staff.filter(s => s.role === fRole);
  const totalSalary = staff.reduce((s, m) => s + m.salary, 0);

  if (loading) return <LoadingState label="Çalışanlar yükleniyor..." />;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-white">Çalışan Yönetimi</h2>
          <p className="mt-1 text-sm text-ink-muted">{staff.length} çalışan · ₺{totalSalary.toLocaleString('tr-TR')} maaş</p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Button variant="secondary" onClick={() => setInviteOpen(true)}>
            <Send size={16} /> Ekibe Davet Gönder
          </Button>
          <Button onClick={() => setAddOpen(true)} className="shadow-glow-md">
            <UserPlus size={16} /> Çalışan Ekle
          </Button>
        </div>
      </div>

      {invites.length > 0 && (
        <Card className="flex flex-col gap-2.5 p-4">
          <div className="flex items-center gap-1.5 text-sm font-semibold text-ink-muted">
            <Clock size={14} /> Bekleyen Davetler ({invites.length})
          </div>
          {invites.map(i => (
            <div key={i.id} className="flex items-center justify-between rounded-md bg-surface-item px-3.5 py-2.5">
              <div className="flex items-center gap-2.5">
                <span className="text-sm text-white">{i.email}</span>
                <Badge tone="mint">{inviteRoleLabel[i.role]}</Badge>
              </div>
              <button onClick={() => revokeInvite(i.id)} className="p-1 text-ink-faint hover:text-error">
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </Card>
      )}

      <div className="flex flex-wrap gap-2">
        {([['all', 'Tümü'], ['manager', 'Yönetici'], ['trainer', 'Antrenör'], ['receptionist', 'Resepsiyon'], ['cleaner', 'Temizlik']] as const).map(([v, l]) => (
          <button
            key={v}
            onClick={() => setFRole(v)}
            className={cn(
              'rounded-sm border px-4 py-2 text-sm transition-colors',
              fRole === v ? 'border-mint-500 bg-mint-500 font-bold text-black' : 'border-line bg-surface-card text-ink-muted'
            )}
          >
            {l} <span className="text-xs opacity-60">{v === 'all' ? staff.length : staff.filter(s => s.role === v).length}</span>
          </button>
        ))}
      </div>

      {filtered.length > 0 ? (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-4">
          {filtered.map(m => {
            const initials = m.name.split(' ').map(n => n[0]).join('').slice(0, 2);
            const grad = avatarGrads[m.name.charCodeAt(0) % avatarGrads.length];
            return (
              <Card key={m.id} interactive onClick={() => setSel(m)}>
                <div className="mb-4 flex items-start gap-3.5">
                  <div className="flex size-14 items-center justify-center rounded-lg text-lg font-bold text-black" style={{ background: grad }}>{initials}</div>
                  <div className="flex-1">
                    <div className="text-[15px] font-semibold text-white">{m.name}</div>
                    <Badge tone="mint">{roleLabel[m.role]}</Badge>
                  </div>
                </div>
                <div className="mt-1 flex justify-between">
                  <span className="text-xs text-ink-faint">{m.email || '-'}</span>
                  <span className="text-xs font-semibold text-mint-500">{m.salary ? `₺${m.salary.toLocaleString('tr-TR')}` : '-'}</span>
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        <EmptyState icon={<UserPlus size={40} className="opacity-30" />} title="Henüz çalışan yok" />
      )}

      {sel && (
        <StaffModal
          m={sel}
          onClose={() => setSel(null)}
          onUpdated={updated => setStaff(prev => prev.map(s => s.id === updated.id ? updated : s))}
          onDeleted={id => setStaff(prev => prev.filter(s => s.id !== id))}
        />
      )}
      {addOpen && profile?.gym_id && (
        <AddStaffModal
          gymId={profile.gym_id}
          onClose={() => setAddOpen(false)}
          onAdded={s => setStaff(prev => [s, ...prev])}
        />
      )}
      {inviteOpen && profile?.gym_id && user && (
        <InviteModal
          onClose={() => setInviteOpen(false)}
          onInvited={i => setInvites(prev => [i, ...prev])}
        />
      )}
    </div>
  );
}
