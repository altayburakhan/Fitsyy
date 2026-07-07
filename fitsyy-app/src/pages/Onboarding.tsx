import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Dumbbell, Activity, Heart, LogOut } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { AuthLayout } from '../components/AuthLayout';
import { Label } from '../components/ui/Label';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { cn } from '../lib/utils';

type GymType = 'fitness' | 'pilates' | 'sports';

const GYM_TYPES: { value: GymType; label: string; desc: string; icon: React.ReactNode }[] = [
  {
    value: 'fitness',
    label: 'Fitness Merkezi',
    desc: 'Ekipman, üyelik planları, antrenman takibi',
    icon: <Dumbbell size={22} />,
  },
  {
    value: 'pilates',
    label: 'Pilates Stüdyosu',
    desc: 'Ders takvimi, doluluk oranı, eğitmen yönetimi',
    icon: <Heart size={22} />,
  },
  {
    value: 'sports',
    label: 'Spor Salonu',
    desc: 'Kort/alan rezervasyonu, takım ve etkinlik yönetimi',
    icon: <Activity size={22} />,
  },
];

export default function Onboarding() {
  const { refreshProfile, signOut } = useAuth();
  const navigate = useNavigate();

  async function handleSignOut() {
    await signOut();
    navigate('/login');
  }
  const [gymName, setGymName] = useState('');
  const [gymType, setGymType] = useState<GymType>('fitness');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!gymName.trim()) return;
    setError('');
    setLoading(true);

    const slug = gymName.trim().toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');

    const { error: rpcError } = await supabase.rpc('setup_gym', {
      gym_name: gymName.trim(),
      gym_slug: `${slug}-${Date.now()}`,
      gym_type: gymType,
    });

    if (rpcError) {
      setError('Salon oluşturulamadı. Lütfen tekrar dene.');
      setLoading(false);
      return;
    }

    await refreshProfile();
    navigate('/');
  }

  return (
    <AuthLayout
      title="Salonunu Kur"
      subtitle="Birkaç adımda salonunu oluştur, hemen kullanmaya başla."
      maxWidth={480}
      headerRight={
        <Button type="button" variant="secondary" size="sm" onClick={handleSignOut} className="text-ink-muted hover:border-error/60 hover:text-error">
          <LogOut size={14} />
          Çıkış Yap
        </Button>
      }
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        <div>
          <Label>Salon Adı</Label>
          <Input
            type="text"
            value={gymName}
            onChange={e => setGymName(e.target.value)}
            required
            placeholder="Örn: Atlas Fitness"
          />
        </div>

        <div>
          <Label className="mb-3">Salon Tipi</Label>
          <div className="flex flex-col gap-2">
            {GYM_TYPES.map(t => (
              <button
                key={t.value}
                type="button"
                onClick={() => setGymType(t.value)}
                className={cn(
                  'flex items-center gap-3.5 rounded-md border px-4 py-3.5 text-left transition-colors',
                  gymType === t.value
                    ? 'border-mint-500 bg-mint-500/15'
                    : 'border-line-strong bg-surface-item'
                )}
              >
                <div className={gymType === t.value ? 'text-mint-500' : 'text-ink-muted'}>{t.icon}</div>
                <div>
                  <div className={cn('text-sm font-semibold', gymType === t.value ? 'text-white' : 'text-ink-muted')}>
                    {t.label}
                  </div>
                  <div className="mt-0.5 text-xs text-ink-faint">{t.desc}</div>
                </div>
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="rounded-sm border border-error/40 bg-error/15 px-3.5 py-2.5 text-sm text-error">
            {error}
          </div>
        )}

        <Button type="submit" size="lg" disabled={loading || !gymName.trim()} className="mt-1 w-full shadow-glow-md">
          {loading ? 'Oluşturuluyor...' : 'Salonu Oluştur'}
        </Button>
      </form>
    </AuthLayout>
  );
}
