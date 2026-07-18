import { useState } from 'react';
import { Building2, User as UserIcon, Bell, Check } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { Label } from '../components/ui/Label';
import { Button } from '../components/ui/Button';
import { ErrorBanner } from '../components/ui/ErrorBanner';
import { cn } from '../lib/utils';

const gymTypeLabel: Record<string, string> = { fitness: 'Fitness Merkezi', pilates: 'Pilates Stüdyosu', sports: 'Spor Salonu' };
const roleLabel: Record<string, string> = { owner: 'Salon Sahibi', manager: 'Yönetici', employee: 'Çalışan' };

function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative h-6 w-11 shrink-0 rounded-pill transition-colors',
        checked ? 'bg-mint-500' : 'bg-surface-item'
      )}
    >
      <span
        className={cn(
          'absolute top-0.5 size-5 rounded-pill bg-white transition-transform',
          checked ? 'translate-x-[22px]' : 'translate-x-0.5'
        )}
      />
    </button>
  );
}

function SavedTick({ show }: { show: boolean }) {
  if (!show) return null;
  return <span className="flex items-center gap-1 text-xs text-mint-500"><Check size={13} /> Kaydedildi</span>;
}

export default function Settings() {
  const { profile, user, refreshProfile } = useAuth();
  const canEditGym = profile?.role === 'owner' || profile?.role === 'manager';

  const [gymName, setGymName] = useState(profile?.gymName ?? '');
  const [gymType, setGymType] = useState(profile?.gymType ?? 'fitness');
  const [gymSaving, setGymSaving] = useState(false);
  const [gymSaved, setGymSaved] = useState(false);
  const [gymError, setGymError] = useState('');

  const [fullName, setFullName] = useState(profile?.full_name ?? '');
  const [nameSaving, setNameSaving] = useState(false);
  const [nameSaved, setNameSaved] = useState(false);
  const [nameError, setNameError] = useState('');

  const [notifSaving, setNotifSaving] = useState(false);

  async function saveGym(e: React.FormEvent) {
    e.preventDefault();
    if (!profile?.gym_id) return;
    setGymSaving(true);
    setGymError('');
    setGymSaved(false);
    const { error } = await supabase.from('gyms').update({ name: gymName, type: gymType }).eq('id', profile.gym_id);
    setGymSaving(false);
    if (error) { setGymError('Kaydedilemedi.'); return; }
    await refreshProfile();
    setGymSaved(true);
    setTimeout(() => setGymSaved(false), 2500);
  }

  async function saveName(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    setNameSaving(true);
    setNameError('');
    setNameSaved(false);
    const { error } = await supabase.from('profiles').update({ full_name: fullName }).eq('id', user.id);
    setNameSaving(false);
    if (error) { setNameError('Kaydedilemedi.'); return; }
    await refreshProfile();
    setNameSaved(true);
    setTimeout(() => setNameSaved(false), 2500);
  }

  async function toggleNotifPref(key: 'notify_member_join' | 'notify_payment', value: boolean) {
    if (!user) return;
    setNotifSaving(true);
    await supabase.from('profiles').update({ [key]: value }).eq('id', user.id);
    await refreshProfile();
    setNotifSaving(false);
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-2xl font-bold text-white">Ayarlar</h2>
        <p className="mt-1 text-sm text-ink-muted">Salon ve hesap ayarları</p>
      </div>

      {/* Salon Profili */}
      <Card>
        <div className="mb-5 flex items-center gap-2">
          <div className="flex size-9 items-center justify-center rounded-md bg-mint-500/10 text-mint-500">
            <Building2 size={17} />
          </div>
          <div className="text-[15px] font-semibold text-white">Salon Profili</div>
        </div>
        <form onSubmit={saveGym} className="flex flex-col gap-3.5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <Label>Salon Adı</Label>
              <Input value={gymName} onChange={e => setGymName(e.target.value)} disabled={!canEditGym} required />
            </div>
            <div>
              <Label>Salon Tipi</Label>
              <Select value={gymType} onChange={e => setGymType(e.target.value as typeof gymType)} disabled={!canEditGym}>
                <option value="fitness">{gymTypeLabel.fitness}</option>
                <option value="pilates">{gymTypeLabel.pilates}</option>
                <option value="sports">{gymTypeLabel.sports}</option>
              </Select>
            </div>
          </div>
          {!canEditGym && <p className="text-xs text-ink-faint">Salon profilini sadece salon sahibi veya yönetici düzenleyebilir.</p>}
          {gymError && <ErrorBanner>{gymError}</ErrorBanner>}
          {canEditGym && (
            <div className="flex items-center gap-3">
              <Button type="submit" disabled={gymSaving} className="shadow-glow-sm">
                {gymSaving ? 'Kaydediliyor...' : 'Kaydet'}
              </Button>
              <SavedTick show={gymSaved} />
            </div>
          )}
        </form>
      </Card>

      {/* Hesap Bilgileri */}
      <Card>
        <div className="mb-5 flex items-center gap-2">
          <div className="flex size-9 items-center justify-center rounded-md bg-mint-500/10 text-mint-500">
            <UserIcon size={17} />
          </div>
          <div className="text-[15px] font-semibold text-white">Hesap Bilgileri</div>
        </div>
        <form onSubmit={saveName} className="flex flex-col gap-3.5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <Label>Ad Soyad</Label>
              <Input value={fullName} onChange={e => setFullName(e.target.value)} required />
            </div>
            <div>
              <Label>E-posta</Label>
              <Input value={user?.email ?? ''} disabled />
            </div>
            <div>
              <Label>Rol</Label>
              <Input value={roleLabel[profile?.role ?? ''] ?? ''} disabled />
            </div>
          </div>
          {nameError && <ErrorBanner>{nameError}</ErrorBanner>}
          <div className="flex items-center gap-3">
            <Button type="submit" disabled={nameSaving} className="shadow-glow-sm">
              {nameSaving ? 'Kaydediliyor...' : 'Kaydet'}
            </Button>
            <SavedTick show={nameSaved} />
          </div>
        </form>
      </Card>

      {/* Bildirim Tercihleri */}
      <Card>
        <div className="mb-5 flex items-center gap-2">
          <div className="flex size-9 items-center justify-center rounded-md bg-mint-500/10 text-mint-500">
            <Bell size={17} />
          </div>
          <div className="text-[15px] font-semibold text-white">Bildirim Tercihleri</div>
        </div>
        <div className="flex flex-col divide-y divide-line">
          <div className="flex items-center justify-between py-3.5 first:pt-0">
            <div>
              <div className="text-sm font-medium text-white">Yeni üye bildirimleri</div>
              <div className="mt-0.5 text-xs text-ink-faint">Bir üye kaydolduğunda bildirim al</div>
            </div>
            <Toggle
              checked={profile?.notifyMemberJoin ?? true}
              onChange={v => toggleNotifPref('notify_member_join', v)}
            />
          </div>
          <div className="flex items-center justify-between py-3.5 last:pb-0">
            <div>
              <div className="text-sm font-medium text-white">Ödeme bildirimleri</div>
              <div className="mt-0.5 text-xs text-ink-faint">Bir ödeme alındığında bildirim al</div>
            </div>
            <Toggle
              checked={profile?.notifyPayment ?? true}
              onChange={v => toggleNotifPref('notify_payment', v)}
            />
          </div>
        </div>
        {notifSaving && <div className="mt-2 text-xs text-ink-faint">Kaydediliyor...</div>}
      </Card>
    </div>
  );
}
