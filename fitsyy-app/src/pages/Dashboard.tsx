import { useState, useEffect } from 'react';
import { Users, TrendingUp, Calendar, UserCheck } from 'lucide-react';
import { AreaChart, Area, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import StatCard from '../components/StatCard';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { ACCENT, CARD, BORDER, ITEM, TEXT2, TEXT3 } from '../theme';

const MONTH_LABELS = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];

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
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];

    const [membersRes, staffRes, classesRes, transactionsRes] = await Promise.all([
      supabase.from('members').select('status, plan').eq('gym_id', gymId),
      supabase.from('staff').select('role, status').eq('gym_id', gymId),
      supabase.from('class_events').select('*').eq('gym_id', gymId).eq('date', todayStr),
      supabase.from('transactions').select('type, amount, date').eq('gym_id', gymId),
    ]);

    const members = membersRes.data ?? [];
    const staff = staffRes.data ?? [];
    const todayClasses = (classesRes.data ?? []) as TodayClass[];
    const transactions = transactionsRes.data ?? [];

    const totalMembers = members.length;
    const activeMembers = members.filter(m => m.status === 'active').length;

    const premiumCount = members.filter(m => m.plan === 'premium').length;
    const standardCount = members.filter(m => m.plan === 'standard').length;
    const basicCount = members.filter(m => m.plan === 'basic').length;
    const toPercent = (n: number) => totalMembers > 0 ? Math.round((n / totalMembers) * 100) : 0;
    const memberDist: DistItem[] = [
      { name: 'Premium', value: toPercent(premiumCount), color: ACCENT },
      { name: 'Standard', value: toPercent(standardCount), color: '#1a8f6a' },
      { name: 'Basic', value: toPercent(basicCount), color: '#0d4535' },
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
    });
    setLoading(false);
  }

  const today = new Date();
  const dateLabel = today.toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  if (loading || !stats) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 300, color: TEXT3, fontSize: 14 }}>
      Yükleniyor...
    </div>
  );

  const hasMemberDist = stats.totalMembers > 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h2 style={{ color: '#fff', fontSize: 24, fontWeight: 700, margin: 0 }}>Genel Bakış</h2>
          <p style={{ color: TEXT2, marginTop: 4, fontSize: 14 }}>{dateLabel}</p>
        </div>
        <button style={{ background: ACCENT, color: '#000', padding: '10px 18px', borderRadius: 12, border: 'none', fontWeight: 700, fontSize: 14, cursor: 'pointer', boxShadow: `0 0 24px ${ACCENT}40` }}>
          + Yeni Üye Ekle
        </button>
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16 }}>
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
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 16 }}>
        {/* Area chart */}
        <div style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 16, padding: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
            <div>
              <div style={{ color: '#fff', fontWeight: 600, fontSize: 15 }}>Gelir / Gider Analizi</div>
              <div style={{ color: TEXT3, fontSize: 13, marginTop: 2 }}>Son 7 ay</div>
            </div>
            <div style={{ display: 'flex', gap: 16, fontSize: 12, color: TEXT2 }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ width: 10, height: 10, borderRadius: 999, background: ACCENT, display: 'inline-block' }} />
                Gelir
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ width: 10, height: 10, borderRadius: 999, background: '#2a4a3a', display: 'inline-block' }} />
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
                  <stop offset="5%" stopColor="#2a4a3a" stopOpacity={0.5} />
                  <stop offset="95%" stopColor="#2a4a3a" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#16162a" vertical={false} />
              <XAxis dataKey="month" tick={{ fill: TEXT3, fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: TEXT3, fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={v => `${(v / 1000).toFixed(0)}K`} />
              <Tooltip
                contentStyle={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 12, color: '#f1f5f9' }}
                formatter={v => `${Number(v).toLocaleString('tr-TR')} TL`}
              />
              <Area type="monotone" dataKey="gelir" stroke={ACCENT} strokeWidth={2} fill="url(#g1)" />
              <Area type="monotone" dataKey="gider" stroke="#2a6a50" strokeWidth={2} fill="url(#g2)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Pie */}
        <div style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 16, padding: 20 }}>
          <div style={{ color: '#fff', fontWeight: 600, fontSize: 15 }}>Üyelik Dağılımı</div>
          <div style={{ color: TEXT3, fontSize: 13, marginTop: 2, marginBottom: 16 }}>Paket bazlı</div>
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
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 8 }}>
                {stats.memberDist.map(item => (
                  <div key={item.name} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13 }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 8, color: TEXT2 }}>
                      <span style={{ width: 10, height: 10, borderRadius: 999, background: item.color, display: 'inline-block' }} />
                      {item.name}
                    </span>
                    <span style={{ color: '#fff', fontWeight: 500 }}>%{item.value}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 180, color: TEXT3, fontSize: 13 }}>
              Henüz üye yok
            </div>
          )}
        </div>
      </div>

      {/* Today's classes */}
      <div style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 16, padding: 20 }}>
        <div style={{ color: '#fff', fontWeight: 600, fontSize: 15, marginBottom: 16 }}>Bugünkü Dersler</div>
        {stats.todayClasses.length > 0 ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 10 }}>
            {stats.todayClasses.map(cls => (
              <div key={cls.id} style={{ display: 'flex', alignItems: 'center', gap: 14, background: ITEM, borderRadius: 12, padding: 12 }}>
                <div style={{ width: 3, height: 44, borderRadius: 99, background: ACCENT, flexShrink: 0 }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ color: '#fff', fontSize: 13, fontWeight: 500 }}>{cls.title}</div>
                  <div style={{ color: TEXT3, fontSize: 12, marginTop: 2 }}>
                    {cls.trainer ?? 'Antrenör yok'} · {cls.room ?? '-'}
                  </div>
                </div>
                <div style={{ textAlign: 'right', flexShrink: 0 }}>
                  <div style={{ color: TEXT2, fontSize: 13, fontWeight: 500 }}>{cls.start_time}–{cls.end_time}</div>
                  <div style={{ fontSize: 12, marginTop: 2, color: cls.enrolled >= cls.capacity ? '#f87171' : TEXT3 }}>
                    {cls.enrolled}/{cls.capacity}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div style={{ textAlign: 'center', padding: '40px 0', color: TEXT3, fontSize: 13 }}>
            Bugün planlanmış ders yok
          </div>
        )}
      </div>

    </div>
  );
}
