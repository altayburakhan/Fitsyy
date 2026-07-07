import { useState } from 'react';
import type { ComponentType } from 'react';
import { CheckCircle2, AlertCircle, Clock, UserPlus, CreditCard, Snowflake, Dumbbell, Filter } from 'lucide-react';
import { Badge } from '../components/ui/Badge';
import { Card } from '../components/ui/Card';
import { cn } from '../lib/utils';

type ActivityType = 'all' | 'join' | 'payment' | 'freeze' | 'class' | 'staff';
type Tone = 'mint' | 'info' | 'warning' | 'lime';

const toneText: Record<Tone, string> = {
  mint: 'text-mint-500',
  info: 'text-info',
  warning: 'text-warning',
  lime: 'text-lime',
};

const toneIcon: Record<Tone, string> = {
  mint: 'bg-mint-500/15 text-mint-500',
  info: 'bg-info/15 text-info',
  warning: 'bg-warning/15 text-warning',
  lime: 'bg-lime/15 text-lime',
};

const toneChipActive: Record<Tone, string> = {
  mint: 'border-mint-500/40 bg-mint-500/15',
  info: 'border-info/40 bg-info/15',
  warning: 'border-warning/40 bg-warning/15',
  lime: 'border-lime/40 bg-lime/15',
};

interface ActivityItem {
  id: number;
  type: Exclude<ActivityType, 'all'>;
  icon: ComponentType<{ size?: number; className?: string }>;
  tone: Tone;
  title: string;
  detail: string;
  time: string;
  date: string;
}

const allActivities: ActivityItem[] = [
  { id: 1,  type: 'join',    icon: UserPlus,     tone: 'mint',    title: 'Burak Güler yeni üye oldu',              detail: 'Basic paket · Kayıt tamamlandı',               time: '2 saat önce',   date: '13 Nisan 2026' },
  { id: 2,  type: 'class',   icon: AlertCircle,  tone: 'warning', title: 'Sabah Yoga dersi doldu',                  detail: '15/15 katılımcı · Elif Korkmaz',               time: '3 saat önce',   date: '13 Nisan 2026' },
  { id: 3,  type: 'freeze',  icon: Snowflake,    tone: 'info',    title: 'Ali Yılmaz üyeliğini dondurdu',           detail: 'Premium paket · 30 gün donduruldu',            time: '5 saat önce',   date: '13 Nisan 2026' },
  { id: 4,  type: 'payment', icon: CreditCard,   tone: 'mint',    title: 'Selin Özkan ödeme yaptı',                 detail: '₺1.500 · Premium paket yenileme',              time: '6 saat önce',   date: '13 Nisan 2026' },
  { id: 5,  type: 'class',   icon: Dumbbell,     tone: 'mint',    title: 'HIIT Cardio dersi eklendi',               detail: 'Serkan Doğan · Ana Salon · 10:00',             time: '1 gün önce',    date: '12 Nisan 2026' },
  { id: 6,  type: 'join',    icon: UserPlus,     tone: 'mint',    title: 'Nur Aydın yeni üye oldu',                 detail: 'Premium paket · Kayıt tamamlandı',             time: '1 gün önce',    date: '12 Nisan 2026' },
  { id: 7,  type: 'payment', icon: CreditCard,   tone: 'mint',    title: 'Fatma Çelik ödeme yaptı',                 detail: '₺900 · Standard paket yenileme',               time: '1 gün önce',    date: '12 Nisan 2026' },
  { id: 8,  type: 'staff',   icon: CheckCircle2, tone: 'lime',    title: 'Murat Bal vardiyaya başladı',             detail: 'Antrenör · 09:00 girişi',                      time: '2 gün önce',    date: '11 Nisan 2026' },
  { id: 9,  type: 'class',   icon: AlertCircle,  tone: 'warning', title: 'Spinning dersi iptal edildi',             detail: 'Serkan Doğan hastalık izni · 11:00',           time: '2 gün önce',    date: '11 Nisan 2026' },
  { id: 10, type: 'payment', icon: CreditCard,   tone: 'mint',    title: 'Can Koçak ödeme yaptı',                   detail: '₺900 · Standard paket yenileme',               time: '2 gün önce',    date: '11 Nisan 2026' },
  { id: 11, type: 'join',    icon: UserPlus,     tone: 'mint',    title: 'Emre Şahin üyeliğini yeniledi',           detail: 'Basic → Standard paket geçişi',                time: '3 gün önce',    date: '10 Nisan 2026' },
  { id: 12, type: 'freeze',  icon: Snowflake,    tone: 'info',    title: 'Zeynep Arslan üyeliğini dondurdu',        detail: 'Basic paket · 15 gün donduruldu',              time: '3 gün önce',    date: '10 Nisan 2026' },
  { id: 13, type: 'staff',   icon: CheckCircle2, tone: 'lime',    title: 'Elif Korkmaz yeni ders programı ekledi',  detail: 'Akşam Yoga · Stüdyo A · 19:00',               time: '4 gün önce',    date: '9 Nisan 2026'  },
  { id: 14, type: 'payment', icon: CreditCard,   tone: 'mint',    title: 'Toplu üyelik ödemesi alındı',             detail: '₺32.000 · 28 üye',                             time: '4 gün önce',    date: '9 Nisan 2026'  },
  { id: 15, type: 'class',   icon: Dumbbell,     tone: 'mint',    title: 'Zumba dersi kapasitesi artırıldı',        detail: '20 → 25 kişi · Elif Korkmaz',                 time: '5 gün önce',    date: '8 Nisan 2026'  },
];

const filterLabels: Record<ActivityType, string> = {
  all: 'Tümü', join: 'Üyelik', payment: 'Ödeme', freeze: 'Dondurma', class: 'Ders', staff: 'Personel',
};

const filterTone: Record<ActivityType, Tone> = {
  all: 'mint', join: 'mint', payment: 'mint', freeze: 'info', class: 'warning', staff: 'lime',
};

export default function Activities() {
  const [activeFilter, setActiveFilter] = useState<ActivityType>('all');

  const filtered = activeFilter === 'all' ? allActivities : allActivities.filter(a => a.type === activeFilter);

  // Tarihe göre grupla
  const grouped = filtered.reduce<Record<string, typeof allActivities>>((acc, a) => {
    if (!acc[a.date]) acc[a.date] = [];
    acc[a.date].push(a);
    return acc;
  }, {});

  const counts = {
    all: allActivities.length,
    join: allActivities.filter(a => a.type === 'join').length,
    payment: allActivities.filter(a => a.type === 'payment').length,
    freeze: allActivities.filter(a => a.type === 'freeze').length,
    class: allActivities.filter(a => a.type === 'class').length,
    staff: allActivities.filter(a => a.type === 'staff').length,
  };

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
          <span className="text-sm text-ink-muted">Son 7 gün</span>
        </div>
      </div>

      {/* Özet kartlar */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {(['join', 'payment', 'freeze', 'class', 'staff'] as ActivityType[]).map(type => (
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
      {Object.entries(grouped).map(([date, activities]) => (
        <div key={date}>
          {/* Tarih başlığı */}
          <div className="mb-3 flex items-center gap-3">
            <span className="whitespace-nowrap text-xs font-semibold text-ink-faint">{date}</span>
            <div className="h-px flex-1 bg-line" />
            <Badge tone="mint" className="text-xs">{activities.length} aktivite</Badge>
          </div>

          {/* Aktivite kartları */}
          <div className="flex flex-col gap-2">
            {activities.map(a => {
              const Icon = a.icon;
              return (
                <Card key={a.id} className="flex items-center gap-4 px-[18px] py-3.5">
                  {/* İkon */}
                  <div className={cn('flex size-[42px] shrink-0 items-center justify-center rounded-md', toneIcon[a.tone])}>
                    <Icon size={18} />
                  </div>
                  {/* İçerik */}
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium text-white">{a.title}</div>
                    <div className="mt-0.5 text-xs text-ink-faint">{a.detail}</div>
                  </div>
                  {/* Zaman + Tip */}
                  <div className="shrink-0 text-right">
                    <Badge tone={a.tone} className="mb-1.5">{filterLabels[a.type]}</Badge>
                    <div className="flex items-center justify-end gap-1 text-xs text-ink-faint">
                      <Clock size={14} />
                      {a.time}
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
