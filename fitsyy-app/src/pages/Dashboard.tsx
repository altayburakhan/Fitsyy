import { useState, useEffect } from 'react';
import { Users, TrendingUp, Calendar, UserCheck, Wrench, LandPlot, PieChart as PieChartIcon, Clock, User } from 'lucide-react';
import { AreaChart, Area, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import StatCard from '../components/StatCard';
import { Card } from '../components/ui/Card';
import { LoadingState } from '../components/ui/LoadingState';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { ACCENT, CARD, BORDER } from '../theme';

const MONTH_LABELS = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
const EXPENSE_COLOR = '#2a4a3a';
const DIST_COLORS = [ACCENT, '#0d9e78', '#074d3b'];

interface TodayClass {
  id: string;
  title: string;
  trainer: string | null;
  room: string | null;
  start_time: string;
  end_time: string;
  enrolled: number;
  capacity: number;
}

interface ChartPoint { month: string; gelir: number; gider: number; }
interface DistItem { name: string; value: number; color: string; }

interface TodayBooking {
  id: string;
  courtName: string;
  customerName: string;
  startTime: string;
  endTime: string;
}

interface Stats {
  totalMembers: number;
  activeMembers: number;
  monthlyRevenue: number;
  activeStaff: number;
  trainerCount: number;
  receptionCount: number;
  todayClasses: TodayClass[];
  todayEnrolled: number;
  memberDist: DistItem[];
  revenueChart: ChartPoint[];
  // gym_type'a özel
  classFillRate: number;
  equipmentActive: number;
  equipmentMaintenance: number;
  equipmentBroken: number;
  todayBookings: TodayBooking[];
}

export default function Dashboard() {
  const { profile } = useAuth();
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!profile?.gym_id) return;
    loadStats();
  }, [profile?.gym_id]);

  async function loadStats() {
    const gymId = profile!.gym_id;
    const gymType = profile!.gymType;
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];

    const [membersRes, staffRes, classesRes, transactionsRes, equipmentRes, bookingsRes] = await Promise.all([
      supabase.from('members').select('status, plan').eq('gym_id', gymId),
      supabase.from('staff').select('role, status').eq('gym_id', gymId),
      supabase.from('class_events').select('*').eq('gym_id', gymId).eq('date', todayStr),
      supabase.from('transactions').select('type, amount, date').eq('gym_id', gymId),
      gymType === 'fitness'
        ? supabase.from('equipment').select('status').eq('gym_id', gymId)
        : Promise.resolve({ data: [] as { status: string }[] }),
      gymType === 'sports'
        ? supabase.from('court_bookings').select('id, customer_name, start_time, end_time, court_id, courts(name)').eq('gym_id', gymId).eq('date', todayStr).eq('status', 'confirmed').order('start_time', { ascending: true })
        : Promise.resolve({ data: [] as Record<string, unknown>[] }),
    ]);

    const allClassesRes = gymType === 'pilates'
      ? await supabase.from('class_events').select('capacity, enrolled').eq('gym_id', gymId)
      : { data: [] as { capacity: number; enrolled: number }[] };
    const allClasses = allClassesRes.data ?? [];
    const totalCapacity = allClasses.reduce((s, c) => s + (c.capacity ?? 0), 0);
    const totalEnrolled = allClasses.reduce((s, c) => s + (c.enrolled ?? 0), 0);
    const classFillRate = totalCapacity > 0 ? Math.round((totalEnrolled / totalCapacity) * 100) : 0;

    const members = membersRes.data ?? [];
    const staff = staffRes.data ?? [];
    const todayClasses = (classesRes.data ?? []) as TodayClass[];
    const transactions = transactionsRes.data ?? [];
    const equipmentRows = equipmentRes.data ?? [];
    const bookingRows = bookingsRes.data ?? [];

    const equipmentActive = equipmentRows.filter(e => e.status === 'active').length;
    const equipmentMaintenance = equipmentRows.filter(e => e.status === 'maintenance').length;
    const equipmentBroken = equipmentRows.filter(e => e.status === 'broken').length;

    const todayBookings: TodayBooking[] = bookingRows.map(r => {
      const courts = r.courts as unknown as { name: string } | { name: string }[] | null;
      const courtName = Array.isArray(courts) ? courts[0]?.name : courts?.name;
      return {
        id: r.id as string,
        courtName: courtName ?? '-',
        customerName: r.customer_name as string,
        startTime: (r.start_time as string).slice(0, 5),
        endTime: (r.end_time as string).slice(0, 5),
      };
    });

    const totalMembers = members.length;
    const activeMembers = members.filter(m => m.status === 'active').length;

    const premiumCount = members.filter(m => m.plan === 'premium').length;
    const standardCount = members.filter(m => m.plan === 'standard').length;
    const basicCount = members.filter(m => m.plan === 'basic').length;
    const toPercent = (n: number) => totalMembers > 0 ? Math.round((n / totalMembers) * 100) : 0;
    const memberDist: DistItem[] = [
      { name: 'Premium', value: toPercent(premiumCount), color: DIST_COLORS[0] },
      { name: 'Standard', value: toPercent(standardCount), color: DIST_COLORS[1] },
      { name: 'Basic', value: toPercent(basicCount), color: DIST_COLORS[2] },
    ];

    const activeStaff = staff.filter(s => s.status === 'active').length;
    const trainerCount = staff.filter(s => s.role === 'trainer' && s.status === 'active').length;
    const receptionCount = staff.filter(s => s.role === 'receptionist' && s.status === 'active').length;

    const todayEnrolled = todayClasses.reduce((a, c) => a + (c.enrolled ?? 0), 0);

    const thisYear = today.getFullYear();
    const thisMonth = today.getMonth();
    const monthlyRevenue = transactions
      .filter(t => {
        const d = new Date(t.date);
        return t.type === 'income' && d.getFullYear() === thisYear && d.getMonth() === thisMonth;
      })
      .reduce((s, t) => s + t.amount, 0);

    const revenueChart: ChartPoint[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
      const y = d.getFullYear();
      const m = d.getMonth();
      const gelir = transactions
        .filter(t => { const td = new Date(t.date); return t.type === 'income' && td.getFullYear() === y && td.getMonth() === m; })
        .reduce((s, t) => s + t.amount, 0);
      const gider = transactions
        .filter(t => { const td = new Date(t.date); return t.type === 'expense' && td.getFullYear() === y && td.getMonth() === m; })
        .reduce((s, t) => s + t.amount, 0);
      revenueChart.push({ month: MONTH_LABELS[m], gelir, gider });
    }

    setStats({
      totalMembers, activeMembers, monthlyRevenue,
      activeStaff, trainerCount, receptionCount,
      todayClasses, todayEnrolled,
      memberDist, revenueChart,
      classFillRate, equipmentActive, equipmentMaintenance, equipmentBroken, todayBookings,
    });
    setLoading(false);
  }

  const today = new Date();
  const dateLabel = today.toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  if (loading || !stats) return <LoadingState label="Genel bakış yükleniyor..." />;

  const hasMemberDist = stats.totalMembers > 0;

  return (
    <div className="flex flex-col gap-6">

      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-white">Genel Bakış</h2>
        <p className="mt-1 text-sm text-ink-muted">{dateLabel}</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          title="Toplam Üye"
          value={stats.totalMembers}
          subtitle={`${stats.activeMembers} aktif üye`}
          icon={<Users size={20} />}
          trend={{ value: 8, positive: true }}
        />
        <StatCard
          title="Aylık Gelir"
          value={`${stats.monthlyRevenue.toLocaleString('tr-TR')} TL`}
          subtitle="Bu ay toplam gelir"
          icon={<TrendingUp size={20} />}
          trend={{ value: 0, positive: true }}
        />
        <StatCard
          title="Bugünkü Dersler"
          value={stats.todayClasses.length}
          subtitle={`${stats.todayEnrolled} katılımcı`}
          icon={<Calendar size={20} />}
        />
        <StatCard
          title="Aktif Çalışan"
          value={stats.activeStaff}
          subtitle={`${stats.trainerCount} antrenör, ${stats.receptionCount} resepsiyon`}
          icon={<UserCheck size={20} />}
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[2fr_1fr]">
        {/* Area chart */}
        <Card>
          <div className="mb-5 flex items-start justify-between">
            <div>
              <div className="text-[15px] font-semibold text-white">Gelir / Gider Analizi</div>
              <div className="mt-0.5 text-sm text-ink-faint">Son 7 ay</div>
            </div>
            <div className="flex gap-4 text-xs text-ink-muted">
              <span className="flex items-center gap-1.5">
                <span className="inline-block size-2.5 rounded-pill bg-mint-500" />
                Gelir
              </span>
              <span className="flex items-center gap-1.5">
                <span className="inline-block size-2.5 rounded-pill" style={{ background: EXPENSE_COLOR }} />
                Gider
              </span>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={stats.revenueChart} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={ACCENT} stopOpacity={0.25} />
                  <stop offset="95%" stopColor={ACCENT} stopOpacity={0} />
                </linearGradient>
                <linearGradient id="g2" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={EXPENSE_COLOR} stopOpacity={0.5} />
                  <stop offset="95%" stopColor={EXPENSE_COLOR} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#161628" vertical={false} />
              <XAxis dataKey="month" tick={{ fill: '#44445a', fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#44445a', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={v => `${(v / 1000).toFixed(0)}K`} />
              <Tooltip
                contentStyle={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 12, color: '#f1f5f9' }}
                formatter={v => `${Number(v).toLocaleString('tr-TR')} TL`}
              />
              <Area type="monotone" dataKey="gelir" stroke={ACCENT} strokeWidth={2} fill="url(#g1)" />
              <Area type="monotone" dataKey="gider" stroke="#2a6a50" strokeWidth={2} fill="url(#g2)" />
            </AreaChart>
          </ResponsiveContainer>
        </Card>

        {/* Pie */}
        <Card>
          <div className="text-[15px] font-semibold text-white">Üyelik Dağılımı</div>
          <div className="mb-4 mt-0.5 text-sm text-ink-faint">Paket bazlı</div>
          {hasMemberDist ? (
            <>
              <ResponsiveContainer width="100%" height={160}>
                <PieChart>
                  <Pie data={stats.memberDist} cx="50%" cy="50%" innerRadius={45} outerRadius={70} paddingAngle={3} dataKey="value">
                    {stats.memberDist.map((e, i) => <Cell key={i} fill={e.color} />)}
                  </Pie>
                  <Tooltip
                    contentStyle={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 12, color: '#f1f5f9' }}
                    formatter={v => `%${Number(v)}`}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="mt-2 flex flex-col gap-2">
                {stats.memberDist.map(item => (
                  <div key={item.name} className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-2 text-ink-muted">
                      <span className="inline-block size-2.5 rounded-pill" style={{ background: item.color }} />
                      {item.name}
                    </span>
                    <span className="font-medium text-white">%{item.value}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="flex h-[180px] items-center justify-center text-sm text-ink-faint">
              Henüz üye yok
            </div>
          )}
        </Card>
      </div>

      {/* gym_type'a özel bölüm */}
      {profile?.gymType === 'fitness' && (
        <Card>
          <div className="mb-4 flex items-center gap-2 text-[15px] font-semibold text-white">
            <Wrench size={16} className="text-mint-500" /> Ekipman Durumu
          </div>
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: 'Aktif', value: stats.equipmentActive, tone: 'text-mint-500' },
              { label: 'Bakımda', value: stats.equipmentMaintenance, tone: 'text-warning' },
              { label: 'Arızalı', value: stats.equipmentBroken, tone: 'text-error' },
            ].map(({ label, value, tone }) => (
              <div key={label} className="rounded-md bg-surface-item p-4 text-center">
                <div className={`text-2xl font-bold ${tone}`}>{value}</div>
                <div className="mt-1 text-xs text-ink-faint">{label}</div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {profile?.gymType === 'pilates' && (
        <Card>
          <div className="mb-4 flex items-center gap-2 text-[15px] font-semibold text-white">
            <PieChartIcon size={16} className="text-mint-500" /> Ders Doluluk Oranı
          </div>
          <div className="flex items-center gap-5">
            <div className="text-4xl font-bold text-mint-500">%{stats.classFillRate}</div>
            <div className="h-2.5 flex-1 overflow-hidden rounded-pill bg-surface-item">
              <div className="h-full rounded-pill bg-mint-500" style={{ width: `${stats.classFillRate}%` }} />
            </div>
          </div>
        </Card>
      )}

      {profile?.gymType === 'sports' && (
        <Card>
          <div className="mb-4 flex items-center gap-2 text-[15px] font-semibold text-white">
            <LandPlot size={16} className="text-mint-500" /> Bugünkü Rezervasyonlar ({stats.todayBookings.length})
          </div>
          {stats.todayBookings.length > 0 ? (
            <div className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-2.5">
              {stats.todayBookings.map(b => (
                <div key={b.id} className="flex items-center gap-3.5 rounded-md bg-surface-item p-3">
                  <div className="h-11 w-[3px] shrink-0 rounded-pill bg-mint-500" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 text-sm font-medium text-white">
                      <User size={12} className="text-ink-faint" /> {b.customerName}
                    </div>
                    <div className="mt-0.5 text-xs text-ink-faint">{b.courtName}</div>
                  </div>
                  <div className="shrink-0 text-right text-sm font-medium text-ink-muted">
                    <span className="flex items-center gap-1"><Clock size={11} /> {b.startTime}–{b.endTime}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-10 text-center text-sm text-ink-faint">Bugün için rezervasyon yok</div>
          )}
        </Card>
      )}

      {/* Today's classes */}
      <Card>
        <div className="mb-4 text-[15px] font-semibold text-white">Bugünkü Dersler</div>
        {stats.todayClasses.length > 0 ? (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-2.5">
            {stats.todayClasses.map(cls => (
              <div key={cls.id} className="flex items-center gap-3.5 rounded-md bg-surface-item p-3">
                <div className="h-11 w-[3px] shrink-0 rounded-pill bg-mint-500" />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium text-white">{cls.title}</div>
                  <div className="mt-0.5 text-xs text-ink-faint">
                    {cls.trainer ?? 'Antrenör yok'} · {cls.room ?? '-'}
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <div className="text-sm font-medium text-ink-muted">{cls.start_time}–{cls.end_time}</div>
                  <div className={`mt-0.5 text-xs ${cls.enrolled >= cls.capacity ? 'text-error' : 'text-ink-faint'}`}>
                    {cls.enrolled}/{cls.capacity}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="py-10 text-center text-sm text-ink-faint">
            Bugün planlanmış ders yok
          </div>
        )}
      </Card>

    </div>
  );
}
