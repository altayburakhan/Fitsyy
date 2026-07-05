import { useState, useEffect } from 'react';
import { TrendingUp, TrendingDown, DollarSign, PlusCircle, ArrowUpRight, ArrowDownRight, X, Trash2 } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import type { Transaction } from '../types';
import { ACCENT, CARD, BORDER, ITEM, TEXT2, TEXT3 } from '../theme';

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

  const inp: React.CSSProperties = {
    background: '#080810', border: `1px solid ${BORDER}`, borderRadius: 12,
    padding: '11px 14px', color: '#fff', fontSize: 13, outline: 'none',
    width: '100%', boxSizing: 'border-box',
  };
  const lbl: React.CSSProperties = { color: TEXT2, fontSize: 12, display: 'block', marginBottom: 6 };

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.75)', backdropFilter: 'blur(6px)', zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div style={{ background: '#0c0c18', border: `1px solid ${ACCENT}40`, borderRadius: 20, width: '100%', maxWidth: 460 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px 24px', borderBottom: `1px solid ${BORDER}` }}>
          <span style={{ color: '#fff', fontWeight: 600, fontSize: 16 }}>İşlem Ekle</span>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: TEXT3, cursor: 'pointer' }}><X size={20} /></button>
        </div>
        <form onSubmit={handleSave} style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 14 }}>
          {/* Gelir / Gider toggle */}
          <div style={{ display: 'flex', gap: 8 }}>
            {([['income', 'Gelir'], ['expense', 'Gider']] as const).map(([v, l]) => (
              <button key={v} type="button" onClick={() => handleTypeChange(v)}
                style={{
                  flex: 1, padding: '10px 0', borderRadius: 12, fontSize: 13, fontWeight: 600, cursor: 'pointer', border: 'none',
                  background: form.type === v ? (v === 'income' ? `${ACCENT}20` : '#ef444420') : ITEM,
                  color: form.type === v ? (v === 'income' ? ACCENT : '#f87171') : TEXT2,
                  outline: form.type === v ? `1px solid ${v === 'income' ? ACCENT : '#ef4444'}` : 'none',
                }}>
                {v === 'income' ? '↑' : '↓'} {l}
              </button>
            ))}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div style={{ gridColumn: '1 / -1' }}>
              <label style={lbl}>Açıklama</label>
              <input style={inp} value={form.description} onChange={e => set('description', e.target.value)} placeholder="Aylık üyelik geliri..." />
            </div>
            <div>
              <label style={lbl}>Tutar (₺) *</label>
              <input style={inp} type="number" required min="0.01" step="0.01" value={form.amount} onChange={e => set('amount', e.target.value)} placeholder="5000" />
            </div>
            <div>
              <label style={lbl}>Tarih</label>
              <input style={inp} type="date" value={form.date} onChange={e => set('date', e.target.value)} />
            </div>
            <div>
              <label style={lbl}>Kategori</label>
              <select style={{ ...inp, cursor: 'pointer' }} value={form.category} onChange={e => set('category', e.target.value)}>
                {cats.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label style={lbl}>Ödeme Yöntemi</label>
              <select style={{ ...inp, cursor: 'pointer' }} value={form.payment_method} onChange={e => set('payment_method', e.target.value)}>
                <option value="">Seç</option>
                <option value="Nakit">Nakit</option>
                <option value="Kredi Kartı">Kredi Kartı</option>
                <option value="Havale/EFT">Havale/EFT</option>
              </select>
            </div>
          </div>

          {error && (
            <div style={{ background: '#ff444420', border: '1px solid #ff444440', borderRadius: 10, padding: '10px 14px', color: '#ff8888', fontSize: 13 }}>
              {error}
            </div>
          )}

          <div style={{ display: 'flex', gap: 10, marginTop: 4 }}>
            <button type="button" onClick={onClose} style={{ flex: 1, background: ITEM, color: TEXT2, border: `1px solid ${BORDER}`, borderRadius: 12, padding: '12px 0', fontSize: 14, cursor: 'pointer' }}>İptal</button>
            <button type="submit" disabled={saving} style={{ flex: 2, background: ACCENT, color: '#000', border: 'none', borderRadius: 12, padding: '12px 0', fontWeight: 700, fontSize: 14, cursor: saving ? 'not-allowed' : 'pointer', opacity: saving ? 0.7 : 1, boxShadow: `0 0 16px ${ACCENT}30` }}>
              {saving ? 'Kaydediliyor...' : 'Kaydet'}
            </button>
          </div>
        </form>
      </div>
    </div>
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

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 300, color: TEXT3, fontSize: 14 }}>
      Yükleniyor...
    </div>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h2 style={{ color: '#fff', fontSize: 24, fontWeight: 700, margin: 0 }}>Finans & Raporlar</h2>
          <p style={{ color: TEXT2, fontSize: 14, marginTop: 4 }}>{monthLabel} finansal özeti</p>
        </div>
        <button onClick={() => setAddOpen(true)} style={{ background: ACCENT, color: '#000', border: 'none', padding: '10px 18px', borderRadius: 12, fontWeight: 700, fontSize: 14, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8, boxShadow: `0 0 24px ${ACCENT}40` }}>
          <PlusCircle size={16} /> İşlem Ekle
        </button>
      </div>

      {/* Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
        {[
          { icon: <ArrowUpRight size={18} style={{ color: ACCENT }} />, iconBg: `${ACCENT}15`, badge: 'Gelir', badgeColor: ACCENT, label: 'Toplam Gelir', value: `₺${totalIncome.toLocaleString('tr-TR')}`, vColor: ACCENT, border: `${ACCENT}30` },
          { icon: <ArrowDownRight size={18} color="#f87171" />, iconBg: '#ef444415', badge: 'Gider', badgeColor: '#f87171', label: 'Toplam Gider', value: `₺${totalExpense.toLocaleString('tr-TR')}`, vColor: '#fff', border: BORDER },
          { icon: <DollarSign size={18} style={{ color: net >= 0 ? ACCENT : '#f87171' }} />, iconBg: net >= 0 ? `${ACCENT}15` : '#ef444415', badge: 'Net', badgeColor: net >= 0 ? ACCENT : '#f87171', label: 'Net Kazanç', value: `₺${net.toLocaleString('tr-TR')}`, vColor: net >= 0 ? ACCENT : '#f87171', border: net >= 0 ? `${ACCENT}30` : '#ef444430' },
        ].map((c, i) => (
          <div key={i} style={{ background: CARD, border: `1px solid ${c.border}`, borderRadius: 16, padding: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
              <div style={{ width: 40, height: 40, borderRadius: 12, background: c.iconBg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{c.icon}</div>
              <span style={{ background: `${c.badgeColor}15`, color: c.badgeColor, fontSize: 12, padding: '4px 8px', borderRadius: 999 }}>{c.badge}</span>
            </div>
            <div style={{ color: TEXT2, fontSize: 13 }}>{c.label}</div>
            <div style={{ color: c.vColor, fontSize: 26, fontWeight: 700, marginTop: 4 }}>{c.value}</div>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div style={{ display: 'grid', gridTemplateColumns: expDist.length > 0 ? '2fr 1fr' : '1fr', gap: 16 }}>
        <div style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 16, padding: 20 }}>
          <div style={{ color: '#fff', fontWeight: 600, fontSize: 15, marginBottom: 4 }}>Aylık Karşılaştırma</div>
          <div style={{ color: TEXT3, fontSize: 13, marginBottom: 20 }}>Gelir & Gider Analizi (Son 7 Ay)</div>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={revenueChart} margin={{ top: 5, right: 5, left: -20, bottom: 0 }} barGap={4}>
              <CartesianGrid strokeDasharray="3 3" stroke="#16162a" vertical={false} />
              <XAxis dataKey="month" tick={{ fill: TEXT3, fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: TEXT3, fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={v => `₺${(v / 1000).toFixed(0)}K`} />
              <Tooltip contentStyle={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 12, color: '#f1f5f9' }} formatter={v => `₺${Number(v).toLocaleString('tr-TR')}`} />
              <Legend wrapperStyle={{ paddingTop: 16 }} formatter={v => <span style={{ color: TEXT2, fontSize: 12 }}>{v === 'gelir' ? 'Gelir' : 'Gider'}</span>} />
              <Bar dataKey="gelir" fill={ACCENT} radius={[6, 6, 0, 0]} name="gelir" />
              <Bar dataKey="gider" fill="#1a4a3a" radius={[6, 6, 0, 0]} name="gider" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {expDist.length > 0 && (
          <div style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 16, padding: 20 }}>
            <div style={{ color: '#fff', fontWeight: 600, fontSize: 15, marginBottom: 4 }}>Gider Dağılımı</div>
            <div style={{ color: TEXT3, fontSize: 13, marginBottom: 16 }}>Kategori bazlı</div>
            <ResponsiveContainer width="100%" height={160}>
              <PieChart>
                <Pie data={expDist} cx="50%" cy="50%" innerRadius={40} outerRadius={65} paddingAngle={2} dataKey="amount">
                  {expDist.map((e, i) => <Cell key={i} fill={e.color} />)}
                </Pie>
                <Tooltip contentStyle={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 12, color: '#f1f5f9' }} formatter={v => `₺${Number(v).toLocaleString('tr-TR')}`} />
              </PieChart>
            </ResponsiveContainer>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 8 }}>
              {expDist.map(item => (
                <div key={item.category} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 8, color: TEXT2, fontSize: 12 }}>
                    <span style={{ width: 10, height: 10, borderRadius: 999, background: item.color, display: 'inline-block' }} />
                    {item.category}
                  </span>
                  <span style={{ color: '#fff', fontSize: 12, fontWeight: 500 }}>₺{item.amount.toLocaleString('tr-TR')}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Transactions */}
      <div style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 16, padding: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <div style={{ color: '#fff', fontWeight: 600, fontSize: 15 }}>İşlem Geçmişi</div>
          <div style={{ background: ITEM, borderRadius: 10, padding: 4, display: 'flex', gap: 2 }}>
            {([['all', 'Tümü'], ['income', 'Gelir'], ['expense', 'Gider']] as const).map(([v, l]) => (
              <button key={v} onClick={() => setTab(v)}
                style={{ background: tab === v ? BORDER : 'transparent', color: tab === v ? '#fff' : TEXT3, border: 'none', padding: '6px 12px', borderRadius: 8, fontSize: 12, cursor: 'pointer', fontWeight: tab === v ? 600 : 400 }}>
                {l}
              </button>
            ))}
          </div>
        </div>

        {filtered.length > 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 380, overflowY: 'auto' }}>
            {filtered.map(t => (
              <div key={t.id} style={{ display: 'flex', alignItems: 'center', gap: 14, background: confirmDeleteId === t.id ? '#1a0a0a' : ITEM, borderRadius: 12, padding: '12px 14px', border: `1px solid ${confirmDeleteId === t.id ? '#ef444430' : 'transparent'}`, transition: 'all .2s' }}>
                <div style={{ width: 40, height: 40, borderRadius: 12, background: t.type === 'income' ? `${ACCENT}15` : '#1a1a2a', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, flexShrink: 0 }}>
                  {catIcons[t.category] ?? '💰'}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ color: '#fff', fontSize: 13, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {t.description || t.category}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 3 }}>
                    <span style={{ color: TEXT3, fontSize: 12 }}>{new Date(t.date).toLocaleDateString('tr-TR')}</span>
                    <span style={{ color: BORDER }}>·</span>
                    <span style={{ color: TEXT3, fontSize: 12 }}>{t.category}</span>
                    {t.paymentMethod && (
                      <><span style={{ color: BORDER }}>·</span><span style={{ color: TEXT3, fontSize: 12 }}>{t.paymentMethod}</span></>
                    )}
                  </div>
                </div>
                {confirmDeleteId === t.id ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                    <span style={{ color: '#f87171', fontSize: 12 }}>Silinsin mi?</span>
                    <button onClick={() => setConfirmDeleteId(null)} style={{ background: ITEM, border: `1px solid ${BORDER}`, color: TEXT2, borderRadius: 8, padding: '4px 10px', fontSize: 12, cursor: 'pointer' }}>İptal</button>
                    <button
                      disabled={deleting}
                      onClick={async () => {
                        setDeleting(true);
                        await supabase.from('transactions').delete().eq('id', t.id);
                        setTransactions(prev => prev.filter(x => x.id !== t.id));
                        setConfirmDeleteId(null);
                        setDeleting(false);
                      }}
                      style={{ background: '#ef4444', border: 'none', color: '#fff', borderRadius: 8, padding: '4px 10px', fontSize: 12, fontWeight: 700, cursor: deleting ? 'not-allowed' : 'pointer', opacity: deleting ? 0.6 : 1 }}>
                      Sil
                    </button>
                  </div>
                ) : (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                    <span style={{ color: t.type === 'income' ? ACCENT : '#f87171', fontSize: 14, fontWeight: 700 }}>
                      {t.type === 'income' ? '+' : '-'}₺{t.amount.toLocaleString('tr-TR')}
                    </span>
                    {t.type === 'income'
                      ? <TrendingUp size={14} style={{ color: ACCENT }} />
                      : <TrendingDown size={14} color="#f87171" />}
                    <button
                      onClick={() => setConfirmDeleteId(t.id)}
                      style={{ background: 'none', border: 'none', color: TEXT3, cursor: 'pointer', padding: 4, borderRadius: 6, display: 'flex', alignItems: 'center' }}
                      onMouseEnter={e => (e.currentTarget.style.color = '#f87171')}
                      onMouseLeave={e => (e.currentTarget.style.color = TEXT3)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div style={{ textAlign: 'center', padding: '48px 0', color: TEXT3, fontSize: 13 }}>
            Henüz işlem yok
          </div>
        )}
      </div>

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
