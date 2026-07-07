import { useState, useEffect } from 'react';
import { Search, UserPlus, Award, ChevronRight, Trash2, Upload, ChevronDown, Pencil } from 'lucide-react';
import * as XLSX from 'xlsx';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import type { Member } from '../types';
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

const planLabel = { basic: 'Basic', standard: 'Standard', premium: 'Premium' };
const statusDotClass = { active: 'bg-mint-500', inactive: 'bg-error', frozen: 'bg-warning' };
const statusLabel = { active: 'Aktif', inactive: 'Pasif', frozen: 'Dondurulmuş' };

const avatarGrads = [
  `linear-gradient(135deg, ${ACCENT}, #1ac490)`,
  `linear-gradient(135deg, #1ac490, #0ea58a)`,
  `linear-gradient(135deg, #0d9e78, ${ACCENT})`,
  `linear-gradient(135deg, ${ACCENT}, #0d9e78)`,
  `linear-gradient(135deg, #2dd4a0, #1a8f6a)`,
];

// --- CSV/Excel import helpers ---

const FIELD_LABELS: Record<string, string> = {
  first_name: 'Ad', last_name: 'Soyad', name: 'Ad Soyad (birleşik)',
  email: 'E-posta', phone: 'Telefon',
  plan: 'Paket', gender: 'Cinsiyet', age: 'Yaş', renewal_date: 'Yenileme Tarihi',
};

const COL_ALIASES: Record<string, string> = {
  'ad soyad': 'name', 'isim': 'name', 'name': 'name', 'full name': 'name', 'tam ad': 'name', 'full_name': 'name',
  'ad': 'first_name', 'adı': 'first_name', 'adi': 'first_name', 'first name': 'first_name', 'first_name': 'first_name', 'firstname': 'first_name',
  'soyad': 'last_name', 'soyadı': 'last_name', 'soyadi': 'last_name', 'last name': 'last_name', 'last_name': 'last_name', 'lastname': 'last_name', 'surname': 'last_name',
  'e-posta': 'email', 'eposta': 'email', 'email': 'email', 'mail': 'email', 'e posta': 'email',
  'telefon': 'phone', 'phone': 'phone', 'tel': 'phone', 'cep': 'phone', 'gsm': 'phone',
  'paket': 'plan', 'plan': 'plan', 'üyelik': 'plan', 'uyelik': 'plan', 'membership': 'plan',
  'cinsiyet': 'gender', 'gender': 'gender', 'sex': 'gender', 'cns': 'gender',
  'yaş': 'age', 'yas': 'age', 'age': 'age',
  'yenileme': 'renewal_date', 'yenileme tarihi': 'renewal_date', 'renewal': 'renewal_date', 'bitis': 'renewal_date', 'bitiş': 'renewal_date',
};

function detectCol(h: string): string { return COL_ALIASES[h.toLowerCase().trim()] ?? ''; }

function normalizePlan(v: string): 'basic' | 'standard' | 'premium' {
  const l = v.toLowerCase().trim();
  if (l === 'premium' || l === 'altın' || l === 'altin' || l === 'gold') return 'premium';
  if (l === 'standard' || l === 'standart' || l === 'gümüş' || l === 'gumus' || l === 'silver') return 'standard';
  return 'basic';
}

function normalizeGender(v: string): 'male' | 'female' {
  const l = v.toLowerCase().trim();
  return (l === 'kadın' || l === 'kadin' || l === 'k' || l === 'female' || l === 'f') ? 'female' : 'male';
}

async function parseFile(file: File): Promise<Record<string, string>[]> {
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(new Uint8Array(buf), { type: 'array' });
  const ws = wb.Sheets[wb.SheetNames[0]];
  return XLSX.utils.sheet_to_json<Record<string, string>>(ws, { defval: '' });
}

// --- ImportModal ---

function ImportModal({ gymId, onClose, onImported }: {
  gymId: string;
  onClose: () => void;
  onImported: () => void;
}) {
  const [rows, setRows] = useState<Record<string, string>[]>([]);
  const [headers, setHeaders] = useState<string[]>([]);
  const [colMap, setColMap] = useState<Record<string, string>>({});
  const [fileName, setFileName] = useState('');
  const [parsing, setParsing] = useState(false);
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState<{ ok: number; fail: number } | null>(null);
  const [error, setError] = useState('');
  const [dragActive, setDragActive] = useState(false);

  async function loadFile(file: File) {
    setFileName(file.name);
    setParsing(true);
    setError('');
    setResult(null);
    try {
      const parsed = await parseFile(file);
      if (!parsed.length) { setError('Dosyada veri bulunamadı.'); setParsing(false); return; }
      const hdrs = Object.keys(parsed[0]);
      setHeaders(hdrs);
      setRows(parsed);
      const detected: Record<string, string> = {};
      for (const h of hdrs) { const f = detectCol(h); if (f) detected[h] = f; }
      setColMap(detected);
    } catch {
      setError('Dosya okunamadı. Geçerli bir CSV veya Excel dosyası seçin.');
    }
    setParsing(false);
  }

  function handleInput(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) loadFile(file);
  }

  async function handleImport() {
    const nameCol = Object.entries(colMap).find(([, v]) => v === 'name')?.[0];
    const firstNameCol = Object.entries(colMap).find(([, v]) => v === 'first_name')?.[0];
    const lastNameCol = Object.entries(colMap).find(([, v]) => v === 'last_name')?.[0];

    if (!nameCol && !firstNameCol) { setError('En az "Ad" veya "Ad Soyad" alanını bir sütunla eşleştirin.'); return; }

    setImporting(true);
    setError('');

    const buildName = (r: Record<string, string>): string => {
      if (nameCol && r[nameCol]?.trim()) return r[nameCol].trim();
      const first = firstNameCol ? (r[firstNameCol]?.trim() ?? '') : '';
      const last = lastNameCol ? (r[lastNameCol]?.trim() ?? '') : '';
      return [first, last].filter(Boolean).join(' ');
    };

    const members = rows
      .filter(r => buildName(r))
      .map(r => {
        const get = (field: string) => {
          const col = Object.entries(colMap).find(([, v]) => v === field)?.[0];
          return col ? (r[col]?.trim() ?? '') : '';
        };
        return {
          gym_id: gymId,
          name: buildName(r),
          email: get('email') || null,
          phone: get('phone') || null,
          plan: normalizePlan(get('plan')),
          status: 'active' as const,
          gender: normalizeGender(get('gender')),
          age: parseInt(get('age')) || null,
          renewal_date: get('renewal_date') || null,
        };
      });

    if (!members.length) { setError('Geçerli satır bulunamadı.'); setImporting(false); return; }

    let ok = 0, fail = 0;
    for (let i = 0; i < members.length; i += 50) {
      const { data, error: err } = await supabase.from('members').insert(members.slice(i, i + 50)).select('id');
      if (err) fail += Math.min(50, members.length - i);
      else ok += data?.length ?? 0;
    }

    setResult({ ok, fail });
    setImporting(false);
    if (ok > 0) onImported();
  }

  const hasData = rows.length > 0;
  const previewRows = rows.slice(0, 5);

  return (
    <Modal
      isOpen
      onClose={onClose}
      title="CSV / Excel İçe Aktar"
      className="max-w-[680px]"
      footer={
        <div className="flex gap-2.5">
          <Button variant="secondary" onClick={onClose} className="flex-1">
            {result ? 'Kapat' : 'İptal'}
          </Button>
          {hasData && !result && (
            <Button onClick={handleImport} disabled={importing} className="flex-[2] shadow-glow-sm">
              {importing ? 'Aktarılıyor...' : `${rows.length} Üyeyi Aktar`}
            </Button>
          )}
        </div>
      }
    >
      <div className="mt-2 flex flex-col gap-5">

        {/* Dropzone */}
        {!hasData && !parsing && (
          <label
            className={cn(
              'flex flex-col items-center gap-3.5 rounded-xl border-2 border-dashed px-6 py-12 text-center transition-colors',
              dragActive ? 'border-mint-500' : 'border-line'
            )}
            onDragOver={e => { e.preventDefault(); setDragActive(true); }}
            onDragLeave={() => setDragActive(false)}
            onDrop={e => { e.preventDefault(); setDragActive(false); const f = e.dataTransfer.files[0]; if (f) loadFile(f); }}
          >
            <Upload size={36} className="text-ink-faint" />
            <div>
              <div className="text-[15px] font-medium text-white">Dosya seç veya buraya sürükle</div>
              <div className="mt-1.5 text-sm text-ink-faint">CSV, Excel (.xlsx, .xls)</div>
            </div>
            <div className="rounded-sm border border-line bg-surface-item px-5 py-2 text-sm text-ink-muted">Dosya Seç</div>
            <input type="file" accept=".csv,.xlsx,.xls" className="hidden" onChange={handleInput} />
          </label>
        )}

        {parsing && (
          <div className="py-12 text-center text-sm text-ink-faint">Dosya okunuyor...</div>
        )}

        {hasData && !parsing && (
          <>
            {/* File badge */}
            <div className="flex items-center gap-2.5 rounded-md border border-mint-500/30 bg-mint-500/10 px-4 py-2.5">
              <div className="size-2 shrink-0 rounded-pill bg-mint-500" />
              <span className="flex-1 text-sm text-white">{fileName}</span>
              <span className="text-sm text-ink-faint">{rows.length} satır</span>
            </div>

            {/* Column mapping */}
            <div>
              <div className="mb-2.5 text-sm font-medium text-ink-muted">Sütun Eşleştirme</div>
              <div className="flex flex-col gap-2">
                {headers.map(h => (
                  <div key={h} className="grid grid-cols-[1fr_24px_1fr] items-center gap-2">
                    <div className="truncate rounded-sm bg-surface-item px-3 py-2 text-sm text-ink-muted">{h}</div>
                    <span className="text-center text-xs text-ink-faint">→</span>
                    <select
                      value={colMap[h] ?? ''}
                      onChange={e => setColMap(m => ({ ...m, [h]: e.target.value }))}
                      className={cn(
                        'cursor-pointer rounded-sm border bg-surface-inset px-3 py-2 text-sm outline-none',
                        colMap[h] ? 'border-mint-500/60 text-white' : 'border-line text-ink-faint'
                      )}
                    >
                      <option value="">— yoksay —</option>
                      {Object.entries(FIELD_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                    </select>
                  </div>
                ))}
              </div>
            </div>

            {/* Preview table */}
            <div>
              <div className="mb-2 text-sm font-medium text-ink-muted">Önizleme (ilk {previewRows.length} satır)</div>
              <div className="overflow-x-auto rounded-md border border-line">
                <table className="w-full border-collapse text-xs">
                  <thead>
                    <tr>
                      {headers.map(h => (
                        <th key={h} className="whitespace-nowrap border-b border-line bg-surface-item px-3 py-2 text-left text-ink-faint">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {previewRows.map((r, i) => (
                      <tr key={i}>
                        {headers.map(h => (
                          <td key={h} className={cn('whitespace-nowrap px-3 py-2 text-ink-muted', i < previewRows.length - 1 && 'border-b border-line')}>{r[h]}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Result */}
            {result && (
              <div className={cn(
                'rounded-md border px-[18px] py-3.5 text-sm font-medium',
                result.fail === 0 ? 'border-mint-500/40 bg-mint-500/10 text-mint-500' : 'border-warning/40 bg-warning/10 text-warning'
              )}>
                {result.ok} üye başarıyla eklendi{result.fail > 0 ? `, ${result.fail} satır atlandı` : ''}.
              </div>
            )}
          </>
        )}

        {error && <ErrorBanner>{error}</ErrorBanner>}
      </div>
    </Modal>
  );
}

// --- MemberCard ---

function MemberCard({ m, onSelect }: { m: Member; onSelect: (m: Member) => void }) {
  const initials = m.name.split(' ').map(n => n[0]).join('').slice(0, 2);
  const grad = avatarGrads[m.name.charCodeAt(0) % avatarGrads.length];
  return (
    <Card interactive onClick={() => onSelect(m)}>
      <div className="mb-3.5 flex items-start justify-between">
        <div className="flex items-center gap-2.5">
          <div className="flex size-11 items-center justify-center rounded-pill text-sm font-bold text-black" style={{ background: grad }}>{initials}</div>
          <div>
            <div className="text-sm font-semibold text-white">{m.name}</div>
            <div className="mt-1 flex items-center gap-1.5">
              <span className={cn('inline-block size-1.5 rounded-pill', statusDotClass[m.status])} />
              <span className="text-xs text-ink-faint">{statusLabel[m.status]}</span>
            </div>
          </div>
        </div>
      </div>
      <div className="flex items-center justify-between">
        <Badge tone="mint">{planLabel[m.plan]}</Badge>
        <div className="flex items-center gap-2.5">
          <span className="flex items-center gap-1 text-xs text-ink-faint"><Award size={14} />{m.attendanceThisMonth} gün</span>
          <ChevronRight size={14} className="text-ink-faint" />
        </div>
      </div>
    </Card>
  );
}

// --- MemberModal ---

function MemberModal({
  m, onClose, onUpdated, onDeleted,
}: {
  m: Member;
  onClose: () => void;
  onUpdated: (updated: Member) => void;
  onDeleted: (id: string) => void;
}) {
  const initials = m.name.split(' ').map(n => n[0]).join('').slice(0, 2);
  const grad = avatarGrads[m.name.charCodeAt(0) % avatarGrads.length];

  const [mode, setMode] = useState<'view' | 'edit' | 'delete'>('view');
  const [form, setForm] = useState({
    name: m.name, email: m.email, phone: m.phone, plan: m.plan,
    status: m.status, gender: m.gender, age: m.age ? String(m.age) : '',
    renewal_date: m.renewalDate ?? '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }));

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');
    const { error: err } = await supabase.from('members').update({
      name: form.name, email: form.email || null, phone: form.phone || null,
      plan: form.plan, status: form.status, gender: form.gender,
      age: form.age ? parseInt(form.age) : null,
      renewal_date: form.renewal_date || null,
    }).eq('id', m.id);

    if (err) { setError('Kaydedilemedi.'); setSaving(false); return; }
    onUpdated({ ...m, name: form.name, email: form.email, phone: form.phone, plan: form.plan as Member['plan'], status: form.status as Member['status'], gender: form.gender as Member['gender'], age: parseInt(form.age) || 0, renewalDate: form.renewal_date });
    onClose();
  }

  async function handleDelete() {
    setSaving(true);
    const { error: err } = await supabase.from('members').delete().eq('id', m.id);
    if (err) { setError('Silinemedi.'); setSaving(false); return; }
    onDeleted(m.id);
    onClose();
  }

  const title = mode === 'edit' ? 'Üye Düzenle' : mode === 'delete' ? 'Üyeyi Sil' : 'Üye Detayı';

  return (
    <Modal isOpen onClose={onClose} title={title} className="max-w-[440px]">
      {mode === 'view' && (
        <div className="mt-2 flex flex-col gap-[18px]">
          <div className="flex items-center gap-4">
            <div className="flex size-16 items-center justify-center rounded-lg text-xl font-bold text-black" style={{ background: grad }}>{initials}</div>
            <div>
              <div className="text-lg font-bold text-white">{m.name}</div>
              <div className="mt-1.5 flex items-center gap-2">
                <span className={cn('inline-block size-2 rounded-pill', statusDotClass[m.status])} />
                <span className="text-sm text-ink-muted">{statusLabel[m.status]}</span>
                <Badge tone="mint">{planLabel[m.plan]}</Badge>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {[
              ['E-posta', m.email || '-'],
              ['Telefon', m.phone || '-'],
              ['Yaş', m.age ? `${m.age} yaşında` : '-'],
              ['Cinsiyet', m.gender === 'male' ? 'Erkek' : 'Kadın'],
              ['Kayıt', m.joinDate ? new Date(m.joinDate).toLocaleDateString('tr-TR') : '-'],
              ['Yenileme', m.renewalDate ? new Date(m.renewalDate).toLocaleDateString('tr-TR') : '-'],
            ].map(([l, v]) => (
              <div key={l} className="rounded-md bg-surface-item p-3">
                <div className="mb-1 text-xs text-ink-faint">{l}</div>
                <div className="text-sm font-medium text-white">{v}</div>
              </div>
            ))}
          </div>
          <div className="rounded-md bg-surface-item p-4">
            <div className="mb-2 text-xs text-ink-faint">Bu Ayki Katılım</div>
            <div className="flex items-end gap-2">
              <span className="text-[32px] font-bold text-white">{m.attendanceThisMonth}</span>
              <span className="mb-1 text-sm text-ink-faint">/ 30 gün</span>
            </div>
            <div className="mt-2.5 h-1.5 rounded-pill bg-line">
              <div
                className="h-1.5 rounded-pill bg-mint-500 shadow-glow-md"
                style={{ width: `${Math.min(100, (m.attendanceThisMonth / 30) * 100)}%` }}
              />
            </div>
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

      {mode === 'edit' && (
        <form onSubmit={handleSave} className="mt-2 flex flex-col gap-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <Label>Ad Soyad *</Label>
              <Input required value={form.name} onChange={e => set('name', e.target.value)} />
            </div>
            <div>
              <Label>E-posta</Label>
              <Input type="email" value={form.email} onChange={e => set('email', e.target.value)} />
            </div>
            <div>
              <Label>Telefon</Label>
              <Input value={form.phone} onChange={e => set('phone', e.target.value)} />
            </div>
            <div>
              <Label>Paket</Label>
              <Select value={form.plan} onChange={e => set('plan', e.target.value)}>
                <option value="basic">Basic</option>
                <option value="standard">Standard</option>
                <option value="premium">Premium</option>
              </Select>
            </div>
            <div>
              <Label>Durum</Label>
              <Select value={form.status} onChange={e => set('status', e.target.value)}>
                <option value="active">Aktif</option>
                <option value="inactive">Pasif</option>
                <option value="frozen">Dondurulmuş</option>
              </Select>
            </div>
            <div>
              <Label>Cinsiyet</Label>
              <Select value={form.gender} onChange={e => set('gender', e.target.value)}>
                <option value="male">Erkek</option>
                <option value="female">Kadın</option>
              </Select>
            </div>
            <div>
              <Label>Yaş</Label>
              <Input type="number" min="1" max="100" value={form.age} onChange={e => set('age', e.target.value)} />
            </div>
            <div className="col-span-2">
              <Label>Yenileme Tarihi</Label>
              <Input type="date" value={form.renewal_date} onChange={e => set('renewal_date', e.target.value)} />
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

      {mode === 'delete' && (
        <DeleteConfirmPanel
          title={`${m.name} silinsin mi?`}
          description="Bu işlem geri alınamaz. Üyeye ait tüm veriler kalıcı olarak silinir."
          onCancel={() => setMode('view')}
          onConfirm={handleDelete}
          saving={saving}
          error={error}
        />
      )}
    </Modal>
  );
}

// --- AddMemberModal ---

function AddMemberModal({ gymId, onClose, onAdded }: { gymId: string; onClose: () => void; onAdded: (m: Member) => void }) {
  const [form, setForm] = useState({ name: '', email: '', phone: '', plan: 'basic' as Member['plan'], gender: 'male' as Member['gender'], age: '', renewal_date: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }));

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');
    const { data, error: err } = await supabase.from('members').insert({
      gym_id: gymId, name: form.name, email: form.email || null,
      phone: form.phone || null, plan: form.plan, status: 'active',
      gender: form.gender, age: form.age ? parseInt(form.age) : null,
      renewal_date: form.renewal_date || null,
    }).select('*').single();

    if (err) { setError('Üye eklenemedi.'); setSaving(false); return; }

    onAdded({ id: data.id, name: data.name, email: data.email ?? '', phone: data.phone ?? '', plan: data.plan, status: data.status, joinDate: data.join_date, renewalDate: data.renewal_date ?? '', age: data.age ?? 0, gender: data.gender ?? 'male', attendanceThisMonth: 0 });
    onClose();
  }

  return (
    <Modal isOpen onClose={onClose} title="Üye Ekle" className="max-w-[460px]">
      <form onSubmit={handleSave} className="mt-2 flex flex-col gap-3.5">
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2">
            <Label>Ad Soyad *</Label>
            <Input required value={form.name} onChange={e => set('name', e.target.value)} placeholder="Ayşe Kaya" />
          </div>
          <div>
            <Label>E-posta</Label>
            <Input type="email" value={form.email} onChange={e => set('email', e.target.value)} placeholder="ornek@mail.com" />
          </div>
          <div>
            <Label>Telefon</Label>
            <Input value={form.phone} onChange={e => set('phone', e.target.value)} placeholder="0532 000 0000" />
          </div>
          <div>
            <Label>Paket</Label>
            <Select value={form.plan} onChange={e => set('plan', e.target.value)}>
              <option value="basic">Basic</option>
              <option value="standard">Standard</option>
              <option value="premium">Premium</option>
            </Select>
          </div>
          <div>
            <Label>Cinsiyet</Label>
            <Select value={form.gender} onChange={e => set('gender', e.target.value)}>
              <option value="male">Erkek</option>
              <option value="female">Kadın</option>
            </Select>
          </div>
          <div>
            <Label>Yaş</Label>
            <Input type="number" value={form.age} onChange={e => set('age', e.target.value)} placeholder="25" min="1" max="100" />
          </div>
          <div>
            <Label>Yenileme Tarihi</Label>
            <Input type="date" value={form.renewal_date} onChange={e => set('renewal_date', e.target.value)} />
          </div>
        </div>
        {error && <ErrorBanner>{error}</ErrorBanner>}
        <div className="mt-1 flex gap-2.5">
          <Button type="button" variant="secondary" onClick={onClose} className="flex-1">İptal</Button>
          <Button type="submit" disabled={saving} className="flex-[2] shadow-glow-sm">
            {saving ? 'Kaydediliyor...' : 'Üye Ekle'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

// --- Main component ---

export default function Members() {
  const { profile } = useAuth();
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [fStatus, setFStatus] = useState('all');
  const [fPlan, setFPlan] = useState('all');
  const [sel, setSel] = useState<Member | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [addDropdownOpen, setAddDropdownOpen] = useState(false);
  const [refetch, setRefetch] = useState(0);

  useEffect(() => {
    if (!profile?.gym_id) return;
    supabase
      .from('members')
      .select('*')
      .eq('gym_id', profile.gym_id)
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        setMembers((data ?? []).map(r => ({
          id: r.id, name: r.name, email: r.email ?? '', phone: r.phone ?? '',
          plan: r.plan, status: r.status, joinDate: r.join_date,
          renewalDate: r.renewal_date ?? '', age: r.age ?? 0,
          gender: r.gender ?? 'male', attendanceThisMonth: r.attendance_this_month ?? 0,
        })));
        setLoading(false);
      });
  }, [profile?.gym_id, refetch]);

  const filtered = members.filter(m => {
    const ms = m.name.toLowerCase().includes(search.toLowerCase()) || m.email.toLowerCase().includes(search.toLowerCase());
    return ms && (fStatus === 'all' || m.status === fStatus) && (fPlan === 'all' || m.plan === fPlan);
  });

  const summary = [
    { label: 'Aktif', count: members.filter(m => m.status === 'active').length, cls: 'text-mint-500' },
    { label: 'Pasif', count: members.filter(m => m.status === 'inactive').length, cls: 'text-error' },
    { label: 'Dondurulmuş', count: members.filter(m => m.status === 'frozen').length, cls: 'text-warning' },
    { label: 'Premium', count: members.filter(m => m.plan === 'premium').length, cls: 'text-mint-500' },
    { label: 'Standard', count: members.filter(m => m.plan === 'standard').length, cls: 'text-mint-700' },
    { label: 'Basic', count: members.filter(m => m.plan === 'basic').length, cls: 'text-mint-800' },
  ];

  if (loading) return <LoadingState label="Üyeler yükleniyor..." />;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-white">Üye Yönetimi</h2>
          <p className="mt-1 text-sm text-ink-muted">{members.length} toplam · {members.filter(m => m.status === 'active').length} aktif</p>
        </div>
        <div className="relative">
          <Button onClick={() => setAddDropdownOpen(v => !v)} className="shadow-glow-md">
            <UserPlus size={16} /> Üye Ekle <ChevronDown size={14} />
          </Button>
          {addDropdownOpen && (
            <>
              <div onClick={() => setAddDropdownOpen(false)} className="fixed inset-0 z-[9]" />
              <div className="absolute right-0 top-[calc(100%+6px)] z-10 min-w-[170px] overflow-hidden rounded-md border border-line bg-surface-card shadow-elevate">
                <button
                  onClick={() => { setAddOpen(true); setAddDropdownOpen(false); }}
                  className="flex w-full items-center gap-2.5 px-4 py-3 text-left text-sm text-white hover:bg-surface-item"
                >
                  <UserPlus size={14} className="text-mint-500" /> Manuel Ekle
                </button>
                <button
                  onClick={() => { setImportOpen(true); setAddDropdownOpen(false); }}
                  className="flex w-full items-center gap-2.5 border-t border-line px-4 py-3 text-left text-sm text-white hover:bg-surface-item"
                >
                  <Upload size={14} className="text-mint-500" /> İçe Aktar
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="relative min-w-[200px] flex-1">
          <Search size={14} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-faint" />
          <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Üye ara..." className="pl-11" />
        </div>
        <Select value={fStatus} onChange={e => setFStatus(e.target.value)} className="w-auto">
          <option value="all">Tüm Durum</option>
          <option value="active">Aktif</option>
          <option value="inactive">Pasif</option>
          <option value="frozen">Dondurulmuş</option>
        </Select>
        <Select value={fPlan} onChange={e => setFPlan(e.target.value)} className="w-auto">
          <option value="all">Tüm Paketler</option>
          <option value="basic">Basic</option>
          <option value="standard">Standard</option>
          <option value="premium">Premium</option>
        </Select>
      </div>

      <div className="flex gap-3 overflow-x-auto">
        {summary.map(({ label, count, cls }) => (
          <div key={label} className="min-w-[90px] shrink-0 rounded-md border border-line bg-surface-card px-4 py-3 text-center">
            <div className={cn('text-[22px] font-bold', cls)}>{count}</div>
            <div className="mt-0.5 text-xs text-ink-faint">{label}</div>
          </div>
        ))}
      </div>

      {filtered.length > 0 ? (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-4">
          {filtered.map(m => <MemberCard key={m.id} m={m} onSelect={setSel} />)}
        </div>
      ) : (
        <EmptyState icon={<Search size={40} className="opacity-30" />} title="Üye bulunamadı" />
      )}

      {sel && (
        <MemberModal
          m={sel}
          onClose={() => setSel(null)}
          onUpdated={updated => setMembers(prev => prev.map(m => m.id === updated.id ? updated : m))}
          onDeleted={id => setMembers(prev => prev.filter(m => m.id !== id))}
        />
      )}
      {addOpen && profile?.gym_id && (
        <AddMemberModal
          gymId={profile.gym_id}
          onClose={() => setAddOpen(false)}
          onAdded={m => setMembers(prev => [m, ...prev])}
        />
      )}
      {importOpen && profile?.gym_id && (
        <ImportModal
          gymId={profile.gym_id}
          onClose={() => setImportOpen(false)}
          onImported={() => setRefetch(n => n + 1)}
        />
      )}
    </div>
  );
}
