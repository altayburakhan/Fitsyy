import { useState, useEffect } from 'react';
import type { ComponentType } from 'react';
import { UserPlus, CreditCard, Dumbbell, CheckCircle2, Clock, Filter } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { Badge } from '../components/ui/Badge';
import { Card } from '../components/ui/Card';
import { LoadingState } from '../components/ui/LoadingState';
import { EmptyState } from '../components/ui/EmptyState';
import { cn } from '../lib/utils';

type ActivityType = 'all' | 'join' | 'payment' | 'class' | 'staff';
type Tone = 'mint' | 'info' | 'warning' | 'lime';

const toneText: Record<Tone, string> = {
  mint: 'text-mint-500', info: 'text-info', warning: 'text-warning', lime: 'text-lime',
};
const toneIcon: Record<Tone, string> = {
  mint: 'bg-mint-500/15 text-mint-500', info: 'bg-info/15 text-info', warning: 'bg-warning/15 text-warning', lime: 'bg-lime/15 text-lime',
};
const toneChipActive: Record<Tone, string> = {
  mint: 'border-mint-500/40 bg-mint-500/15', info: 'border-info/40 bg-info/15', warning: 'border-warning/40 bg-warning/15', lime: 'border-lime/40 bg-lime/15',
};

interface ActivityItem {
  id: string;
  type: Exclude<ActivityType, 'all'>;
  icon: ComponentType<{ size?: number; className?: string }>;
  tone: Tone;
  title: string;
  detail: string;
  createdAt: string;
}

const filterLabels: Record<ActivityType, string> = {
  all: 'Tümü', join: 'Üyelik', payment: 'Ödeme', class: 'Ders', staff: 'Personel',
};
const filterTone: Record<ActivityType, Tone> = {
  all: 'mint', join: 'mint', payment: 'mint', class: 'warning', staff: 'lime',
};
const planLabel: Record<string, string> = { basic: 'Basic', standard: 'Standard', premium: 'Premium' };
const roleLabel: Record<string, string> = { trainer: 'Antrenör', manager: 'Yönetici', receptionist: 'Resepsiyon', cleaner: 'Temizlik' };

function timeAgo(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const min = Math.floor(diffMs / 60000);
  if (min < 1) return 'az önce';
  if (min < 60) return `${min} dk önce`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr} sa önce`;
  return `${Math.floor(hr / 24)} gün önce`;
}

export default function Activities() {
  const { profile } = useAuth();
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState<ActivityType>('all');

  useEffect(() => {
    if (!profile?.gym_id) return;
    const gymId = profile.gym_id;

    Promise.all([
      supabase.from('members').select('id, name, plan, created_at').eq('gym_id', gymId).order('created_at', { ascending: false }).limit(30),
      supabase.from('transactions').select('id, description, category, amount, created_at').eq('gym_id', gymId).eq('type', 'income').order('created_at', { ascending: false }).limit(30),
      supabase.from('class_events').select('id, title, trainer, room, created_at').eq('gym_id', gymId).order('created_at', { ascending: false }).limit(30),
      supabase.from('staff').select('id, name, role, created_at').eq('gym_id', gymId).order('created_at', { ascending: false }).limit(30),
    ]).then(([membersRes, txRes, classesRes, staffRes]) => {
      const items: ActivityItem[] = [];

      for (const m of membersRes.data ?? []) {
        items.push({
          id: `member-${m.id}`, type: 'join', icon: UserPlus, tone: 'mint',
          title: `${m.name} yeni üye oldu`,
          detail: `${planLabel[m.plan] ?? m.plan} paket · Kayıt tamamlandı`,
          createdAt: m.created_at,
        });
      }
      for (const t of txRes.data ?? []) {
        items.push({
          id: `tx-${t.id}`, type: 'payment', icon: CreditCard, tone: 'mint',
          title: t.description ? t.description : 'Ödeme alındı',
          detail: `₺${Number(t.amount).toLocaleString('tr-TR')}${t.category ? ` · ${t.category}` : ''}`,
          createdAt: t.created_at,
        });
      }
      for (const c of classesRes.data ?? []) {
        items.push({
          id: `class-${c.id}`, type: 'class', icon: Dumbbell, tone: 'warning',
          title: `${c.title} dersi eklendi`,
          detail: `${c.trainer ?? 'Antrenör yok'} · ${c.room ?? '-'}`,
          createdAt: c.created_at,
        });
      }
      for (const s of staffRes.data ?? []) {
        items.push({
          id: `staff-${s.id}`, type: 'staff', icon: CheckCircle2, tone: 'lime',
          title: `${s.name} ekibe katıldı`,
          detail: roleLabel[s.role] ?? s.role,
          createdAt: s.created_at,
        });
      }

      items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      setActivities(items.slice(0, 60));
      setLoading(false);
    });
  }, [profile?.gym_id]);

  const filtered = activeFilter === 'all' ? activities : activities.filter(a => a.type === activeFilter);

  const grouped = filtered.reduce<Record<string, ActivityItem[]>>((acc, a) => {
    const dateLabel = new Date(a.createdAt).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
    if (!acc[dateLabel]) acc[dateLabel] = [];
    acc[dateLabel].push(a);
    return acc;
  }, {});

  const counts = {
    all: activities.length,
    join: activities.filter(a => a.type === 'join').length,
    payment: activities.filter(a => a.type === 'payment').length,
    class: activities.filter(a => a.type === 'class').length,
    staff: activities.filter(a => a.type === 'staff').length,
  };

  if (loading) return <LoadingState label="Aktiviteler yükleniyor..." />;

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-white">Aktiviteler</h2>
          <p className="mt-1 text-sm text-ink-muted">Sistemdeki tüm hareketler</p>
        </div>
        <div className="flex items-center gap-2 rounded-md border border-line bg-surface-card px-3.5 py-2">
          <Filter size={14} className="text-ink-faint" />
          <span className="text-sm text-ink-muted">Son hareketler</span>
        </div>
      </div>

      {activities.length === 0 ? (
        <EmptyState icon={<Clock size={40} className="opacity-30" />} title="Henüz aktivite yok" description="Üye, ödeme, ders veya personel eklendikçe burada görünecek." />
      ) : (
        <>
          {/* Özet kartlar */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {(['join', 'payment', 'class', 'staff'] as ActivityType[]).map(type => (
              <div
                key={type}
                onClick={() => setActiveFilter(activeFilter === type ? 'all' : type)}
                className={cn(
                  'cursor-pointer rounded-lg border px-4 py-3.5',
                  activeFilter === type ? toneChipActive[filterTone[type]] : 'border-line bg-surface-card'
                )}
              >
                <div className={cn('text-[22px] font-bold', toneText[filterTone[type]])}>{counts[type]}</div>
                <div className="mt-1 text-xs text-ink-faint">{filterLabels[type]}</div>
              </div>
            ))}
          </div>

          {/* Filtre butonları */}
          <div className="flex flex-wrap gap-2">
            {(Object.keys(filterLabels) as ActivityType[]).map(type => (
              <button
                key={type}
                onClick={() => setActiveFilter(type)}
                className={cn(
                  'rounded-sm border px-4 py-1.5 text-sm transition-colors',
                  activeFilter === type
                    ? 'border-mint-500 bg-mint-500 font-bold text-black'
                    : 'border-line bg-surface-card text-ink-muted'
                )}
              >
                {filterLabels[type]}
                <span className="ml-1.5 text-xs opacity-60">{counts[type]}</span>
              </button>
            ))}
          </div>

          {/* Aktivite listesi — tarihe göre gruplu */}
          {Object.entries(grouped).map(([date, items]) => (
            <div key={date}>
              <div className="mb-3 flex items-center gap-3">
                <span className="whitespace-nowrap text-xs font-semibold text-ink-faint">{date}</span>
                <div className="h-px flex-1 bg-line" />
                <Badge tone="mint" className="text-xs">{items.length} aktivite</Badge>
              </div>

              <div className="flex flex-col gap-2">
                {items.map(a => {
                  const Icon = a.icon;
                  return (
                    <Card key={a.id} className="flex items-center gap-4 px-[18px] py-3.5">
                      <div className={cn('flex size-[42px] shrink-0 items-center justify-center rounded-md', toneIcon[a.tone])}>
                        <Icon size={18} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-medium text-white">{a.title}</div>
                        <div className="mt-0.5 text-xs text-ink-faint">{a.detail}</div>
                      </div>
                      <div className="shrink-0 text-right">
                        <Badge tone={a.tone} className="mb-1.5">{filterLabels[a.type]}</Badge>
                        <div className="flex items-center justify-end gap-1 text-xs text-ink-faint">
                          <Clock size={14} />
                          {timeAgo(a.createdAt)}
                        </div>
                      </div>
                    </Card>
                  );
                })}
              </div>
            </div>
          ))}
        </>
      )}
    </div>
  );
}
