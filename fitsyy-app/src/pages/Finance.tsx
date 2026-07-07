import { useState, useEffect } from 'react';
import { TrendingUp, TrendingDown, DollarSign, PlusCircle, ArrowUpRight, ArrowDownRight, Trash2 } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import type { Transaction } from '../types';
import { ACCENT, CARD, BORDER } from '../theme';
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
import { cn } from '../lib/utils';

const MONTH_LABELS = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];

const catIcons: Record<string, string> = {
  'Üyelik': '👥', 'Kurs': '🎯', 'Market': '🛒', 'Kira': '🏠',
  'Maaş': '💼', 'Ekipman': '🏋️', 'Elektrik/Su': '⚡', 'Temizlik': '🧹',
  'Pazarlama': '📣', 'Diğer': '💰',
};

const EXP_COLORS = [ACCENT, '#1ac490', '#0d9e78', '#0a6e54', '#074d3b', '#2a2a3a', '#3a2a4a'];

const INCOME_CATS = ['Üyelik', 'Kurs', 'Market', 'Diğer'];
const EXPENSE_CATS = ['Kira', 'Maaş', 'Ekipman', 'Elektrik/Su', 'Temizlik', 'Pazarlama', 'Diğer'];

interface ChartPoint { month: string; gelir: number; gider: number; }
interface ExpDist { category: string; amount: number; color: string; }

function AddTransactionModal({
  gymId, onClose, onAdded,
}: {
  gymId: string;
  onClose: () => void;
  onAdded: (t: Transaction) => void;
}) {
  const [form, setForm] = useState({
    type: 'income' as 'income' | 'expense',
    category: 'Üyelik',
    description: '',
    amount: '',
    date: new Date().toISOString().split('T')[0],
    payment_method: '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }));

  const cats = form.type === 'income' ? INCOME_CATS : EXPENSE_CATS;

  function handleTypeChange(t: 'income' | 'expense') {
    const defaultCat = t === 'income' ? 'Üyelik' : 'Kira';
    setForm(f => ({ ...f, type: t, category: defaultCat }));
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!form.amount || parseFloat(form.amount) <= 0) { setError('Tutar giriniz.'); return; }
    setSaving(true);
    setError('');

    const { data, error: err } = await supabase.from('transactions').insert({
      gym_id: gymId,
      type: form.type,
      category: form.category,
      description: form.description || null,
      amount: parseFloat(form.amount),
      date: form.date,
      payment_method: form.payment_method || null,
    }).select('*').single();

    if (err) { setError('İşlem eklenemedi.'); setSaving(false); return; }

    onAdded({
      id: data.id,
      type: data.type,
      category: data.category ?? '',
      description: data.description ?? '',
      amount: data.amount,
      date: data.date,
      paymentMethod: data.payment_method ?? undefined,
    });
    onClose();
  }

  return (
    <Modal isOpen onClose={onClose} title="İşlem Ekle" className="max-w-[460px]">
      <form onSubmit={handleSave} className="mt-2 flex flex-col gap-3.5">
        {/* Gelir / Gider toggle */}
        <div className="flex gap-2">
          {([['income', 'Gelir'], ['expense', 'Gider']] as const).map(([v, l]) => (
            <button
              key={v}
              type="button"
              onClick={() => handleTypeChange(v)}
              className={cn(
                'flex-1 rounded-md border py-2.5 text-sm font-semibold transition-colors',
                form.type === v
                  ? v === 'income'
                    ? 'border-mint-500 bg-mint-500/20 text-mint-500'
                    : 'border-error bg-error/20 text-error'
                  : 'border-transparent bg-surface-item text-ink-muted'
              )}
            >
              {v === 'income' ? '↑' : '↓'} {l}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2">
            <Label>Açıklama</Label>
            <Input value={form.description} onChange={e => set('description', e.target.value)} placeholder="Aylık üyelik geliri..." />
          </div>
          <div>
            <Label>Tutar (₺) *</Label>
            <Input type="number" required min="0.01" step="0.01" value={form.amount} onChange={e => set('amount', e.target.value)} placeholder="5000" />
          </div>
          <div>
            <Label>Tarih</Label>
            <Input type="date" value={form.date} onChange={e => set('date', e.target.value)} />
          </div>
          <div>
            <Label>Kategori</Label>
            <Select value={form.category} onChange={e => set('category', e.target.value)}>
              {cats.map(c => <option key={c} value={c}>{c}</option>)}
            </Select>
          </div>
          <div>
            <Label>Ödeme Yöntemi</Label>
            <Select value={form.payment_method} onChange={e => set('payment_method', e.target.value)}>
              <option value="">Seç</option>
              <option value="Nakit">Nakit</option>
              <option value="Kredi Kartı">Kredi Kartı</option>
              <option value="Havale/EFT">Havale/EFT</option>
            </Select>
          </div>
        </div>

        {error && <ErrorBanner>{error}</ErrorBanner>}

        <div className="mt-1 flex gap-2.5">
          <Button type="button" variant="secondary" onClick={onClose} className="flex-1">İptal</Button>
          <Button type="submit" disabled={saving} className="flex-[2] shadow-glow-sm">
            {saving ? 'Kaydediliyor...' : 'Kaydet'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export default function Finance() {
  const { profile } = useAuth();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'all' | 'income' | 'expense'>('all');
  const [addOpen, setAddOpen] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!profile?.gym_id) return;
    supabase
      .from('transactions')
      .select('*')
      .eq('gym_id', profile.gym_id)
      .order('date', { ascending: false })
      .then(({ data }) => {
        setTransactions((data ?? []).map(r => ({
          id: r.id,
          type: r.type,
          category: r.category ?? '',
          description: r.description ?? '',
          amount: r.amount,
          date: r.date,
          paymentMethod: r.payment_method ?? undefined,
        })));
        setLoading(false);
      });
  }, [profile?.gym_id]);

  const totalIncome = transactions.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const totalExpense = transactions.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  const net = totalIncome - totalExpense;
  const filtered = tab === 'all' ? transactions : transactions.filter(t => t.type === tab);

  // Bar chart: last 7 months
  const today = new Date();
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

  // Expense pie: group by category
  const expMap: Record<string, number> = {};
  transactions.filter(t => t.type === 'expense').forEach(t => {
    expMap[t.category] = (expMap[t.category] ?? 0) + t.amount;
  });
  const expDist: ExpDist[] = Object.entries(expMap)
    .sort((a, b) => b[1] - a[1])
    .map(([category, amount], i) => ({ category, amount, color: EXP_COLORS[i % EXP_COLORS.length] }));

  const monthLabel = today.toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' });

  if (loading) return <LoadingState label="Finans verileri yükleniyor..." />;

  const summaryCards = [
    { icon: <ArrowUpRight size={18} className="text-mint-500" />, tone: 'mint' as const, badge: 'Gelir', label: 'Toplam Gelir', value: `₺${totalIncome.toLocaleString('tr-TR')}`, valueClass: 'text-mint-500' },
    { icon: <ArrowDownRight size={18} className="text-error" />, tone: 'error' as const, badge: 'Gider', label: 'Toplam Gider', value: `₺${totalExpense.toLocaleString('tr-TR')}`, valueClass: 'text-white' },
    { icon: <DollarSign size={18} className={net >= 0 ? 'text-mint-500' : 'text-error'} />, tone: net >= 0 ? 'mint' as const : 'error' as const, badge: 'Net', label: 'Net Kazanç', value: `₺${net.toLocaleString('tr-TR')}`, valueClass: net >= 0 ? 'text-mint-500' : 'text-error' },
  ];

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-white">Finans & Raporlar</h2>
          <p className="mt-1 text-sm text-ink-muted">{monthLabel} finansal özeti</p>
        </div>
        <Button onClick={() => setAddOpen(true)} className="shadow-glow-md">
          <PlusCircle size={16} /> İşlem Ekle
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {summaryCards.map((c, i) => (
          <Card key={i}>
            <div className="mb-3 flex justify-between">
              <div className={cn('flex size-10 items-center justify-center rounded-md', c.tone === 'mint' ? 'bg-mint-500/15' : 'bg-error/15')}>
                {c.icon}
              </div>
              <Badge tone={c.tone}>{c.badge}</Badge>
            </div>
            <div className="text-sm text-ink-muted">{c.label}</div>
            <div className={cn('mt-1 text-[26px] font-bold', c.valueClass)}>{c.value}</div>
          </Card>
        ))}
      </div>

      {/* Charts */}
      <div className={cn('grid gap-4', expDist.length > 0 ? 'grid-cols-1 lg:grid-cols-[2fr_1fr]' : 'grid-cols-1')}>
        <Card>
          <div className="mb-1 text-[15px] font-semibold text-white">Aylık Karşılaştırma</div>
          <div className="mb-5 text-sm text-ink-faint">Gelir & Gider Analizi (Son 7 Ay)</div>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={revenueChart} margin={{ top: 5, right: 5, left: -20, bottom: 0 }} barGap={4}>
              <CartesianGrid strokeDasharray="3 3" stroke="#161628" vertical={false} />
              <XAxis dataKey="month" tick={{ fill: '#44445a', fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#44445a', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={v => `₺${(v / 1000).toFixed(0)}K`} />
              <Tooltip contentStyle={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 12, color: '#f1f5f9' }} formatter={v => `₺${Number(v).toLocaleString('tr-TR')}`} />
              <Legend wrapperStyle={{ paddingTop: 16 }} formatter={v => <span style={{ color: '#8888aa', fontSize: 12 }}>{v === 'gelir' ? 'Gelir' : 'Gider'}</span>} />
              <Bar dataKey="gelir" fill={ACCENT} radius={[6, 6, 0, 0]} name="gelir" />
              <Bar dataKey="gider" fill="#1a4a3a" radius={[6, 6, 0, 0]} name="gider" />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        {expDist.length > 0 && (
          <Card>
            <div className="mb-1 text-[15px] font-semibold text-white">Gider Dağılımı</div>
            <div className="mb-4 text-sm text-ink-faint">Kategori bazlı</div>
            <ResponsiveContainer width="100%" height={160}>
              <PieChart>
                <Pie data={expDist} cx="50%" cy="50%" innerRadius={40} outerRadius={65} paddingAngle={2} dataKey="amount">
                  {expDist.map((e, i) => <Cell key={i} fill={e.color} />)}
                </Pie>
                <Tooltip contentStyle={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 12, color: '#f1f5f9' }} formatter={v => `₺${Number(v).toLocaleString('tr-TR')}`} />
              </PieChart>
            </ResponsiveContainer>
            <div className="mt-2 flex flex-col gap-2">
              {expDist.map(item => (
                <div key={item.category} className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-xs text-ink-muted">
                    <span className="inline-block size-2.5 rounded-pill" style={{ background: item.color }} />
                    {item.category}
                  </span>
                  <span className="text-xs font-medium text-white">₺{item.amount.toLocaleString('tr-TR')}</span>
                </div>
              ))}
            </div>
          </Card>
        )}
      </div>

      {/* Transactions */}
      <Card>
        <div className="mb-4 flex items-center justify-between">
          <div className="text-[15px] font-semibold text-white">İşlem Geçmişi</div>
          <div className="flex gap-0.5 rounded-md bg-surface-item p-1">
            {([['all', 'Tümü'], ['income', 'Gelir'], ['expense', 'Gider']] as const).map(([v, l]) => (
              <button
                key={v}
                onClick={() => setTab(v)}
                className={cn(
                  'rounded-sm px-3 py-1.5 text-xs transition-colors',
                  tab === v ? 'bg-line font-semibold text-white' : 'font-normal text-ink-faint'
                )}
              >
                {l}
              </button>
            ))}
          </div>
        </div>

        {filtered.length > 0 ? (
          <div className="flex max-h-[380px] flex-col gap-2 overflow-y-auto">
            {filtered.map(t => (
              <div
                key={t.id}
                className={cn(
                  'flex items-center gap-3.5 rounded-md border p-3 transition-colors',
                  confirmDeleteId === t.id ? 'border-error/30 bg-[#1a0a0a]' : 'border-transparent bg-surface-item'
                )}
              >
                <div className={cn('flex size-10 shrink-0 items-center justify-center rounded-md text-lg', t.type === 'income' ? 'bg-mint-500/15' : 'bg-[#1a1a2a]')}>
                  {catIcons[t.category] ?? '💰'}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium text-white">
                    {t.description || t.category}
                  </div>
                  <div className="mt-0.5 flex items-center gap-2 text-xs text-ink-faint">
                    <span>{new Date(t.date).toLocaleDateString('tr-TR')}</span>
                    <span>·</span>
                    <span>{t.category}</span>
                    {t.paymentMethod && (
                      <>
                        <span>·</span>
                        <span>{t.paymentMethod}</span>
                      </>
                    )}
                  </div>
                </div>
                {confirmDeleteId === t.id ? (
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="text-xs text-error">Silinsin mi?</span>
                    <Button variant="secondary" size="sm" onClick={() => setConfirmDeleteId(null)} className="h-7 px-2.5 text-xs">İptal</Button>
                    <button
                      disabled={deleting}
                      onClick={async () => {
                        setDeleting(true);
                        await supabase.from('transactions').delete().eq('id', t.id);
                        setTransactions(prev => prev.filter(x => x.id !== t.id));
                        setConfirmDeleteId(null);
                        setDeleting(false);
                      }}
                      className="rounded-sm bg-error px-2.5 py-1 text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      Sil
                    </button>
                  </div>
                ) : (
                  <div className="flex shrink-0 items-center gap-2">
                    <span className={cn('text-sm font-bold', t.type === 'income' ? 'text-mint-500' : 'text-error')}>
                      {t.type === 'income' ? '+' : '-'}₺{t.amount.toLocaleString('tr-TR')}
                    </span>
                    {t.type === 'income'
                      ? <TrendingUp size={14} className="text-mint-500" />
                      : <TrendingDown size={14} className="text-error" />}
                    <button
                      onClick={() => setConfirmDeleteId(t.id)}
                      className="flex items-center rounded-sm p-1 text-ink-faint hover:text-error"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <EmptyState title="Henüz işlem yok" />
        )}
      </Card>

      {addOpen && profile?.gym_id && (
        <AddTransactionModal
          gymId={profile.gym_id}
          onClose={() => setAddOpen(false)}
          onAdded={t => setTransactions(prev => [t, ...prev])}
        />
      )}
    </div>
  );
}
