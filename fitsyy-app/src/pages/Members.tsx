import { useState, useEffect } from 'react';
import { Search, UserPlus, Award, X, ChevronRight, Trash2, Upload, ChevronDown } from 'lucide-react';
import * as XLSX from 'xlsx';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import type { Member } from '../types';
import { ACCENT, CARD, BORDER, ITEM, TEXT2, TEXT3 } from '../theme';

const planLabel = { basic: 'Basic', standard: 'Standard', premium: 'Premium' };
const statusDot = { active: ACCENT, inactive: '#ef4444', frozen: '#f59e0b' };
const statusLabel = { active: 'Aktif', inactive: 'Pasif', frozen: 'Dondurulmuş' };

const avatarGrads = [
  `linear-gradient(135deg, ${ACCENT}, #1ac490)`,
  `linear-gradient(135deg, #1ac490, #0ea58a)`,
  `linear-gradient(135deg, #0d9e78, ${ACCENT})`,
  `linear-gradient(135deg, ${ACCENT}, #0d9e78)`,
  `linear-gradient(135deg, #2dd4a0, #1a8f6a)`,
];

const inp: React.CSSProperties = {
  background: '#080810', border: `1px solid ${BORDER}`, borderRadius: 12,
  padding: '11px 14px', color: '#fff', fontSize: 13, outline: 'none',
  width: '100%', boxSizing: 'border-box',
};
const lbl: React.CSSProperties = { color: TEXT2, fontSize: 12, display: 'block', marginBottom: 6 };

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
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.75)', backdropFilter: 'blur(6px)', zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div style={{ background: '#0c0c18', border: `1px solid ${ACCENT}40`, borderRadius: 20, width: '100%', maxWidth: 680, maxHeight: '90vh', display: 'flex', flexDirection: 'column' }}>

        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px 24px', borderBottom: `1px solid ${BORDER}`, flexShrink: 0 }}>
          <span style={{ color: '#fff', fontWeight: 600, fontSize: 16 }}>CSV / Excel İçe Aktar</span>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: TEXT3, cursor: 'pointer' }}><X size={20} /></button>
        </div>

        {/* Body */}
        <div style={{ padding: 24, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 20, flex: 1 }}>

          {/* Dropzone */}
          {!hasData && !parsing && (
            <label
              style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14, padding: '48px 24px', border: `2px dashed ${BORDER}`, borderRadius: 16, cursor: 'pointer', textAlign: 'center', transition: 'border-color .2s' }}
              onDragOver={e => { e.preventDefault(); e.currentTarget.style.borderColor = ACCENT; }}
              onDragLeave={e => { e.currentTarget.style.borderColor = BORDER; }}
              onDrop={e => { e.preventDefault(); e.currentTarget.style.borderColor = BORDER; const f = e.dataTransfer.files[0]; if (f) loadFile(f); }}
            >
              <Upload size={36} color={TEXT3} />
              <div>
                <div style={{ color: '#fff', fontWeight: 500, fontSize: 15 }}>Dosya seç veya buraya sürükle</div>
                <div style={{ color: TEXT3, fontSize: 13, marginTop: 6 }}>CSV, Excel (.xlsx, .xls)</div>
              </div>
              <div style={{ background: ITEM, border: `1px solid ${BORDER}`, borderRadius: 10, padding: '8px 20px', color: TEXT2, fontSize: 13 }}>Dosya Seç</div>
              <input type="file" accept=".csv,.xlsx,.xls" style={{ display: 'none' }} onChange={handleInput} />
            </label>
          )}

          {parsing && (
            <div style={{ textAlign: 'center', padding: '48px 0', color: TEXT3, fontSize: 14 }}>Dosya okunuyor...</div>
          )}

          {hasData && !parsing && (
            <>
              {/* File badge */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: `${ACCENT}10`, border: `1px solid ${ACCENT}30`, borderRadius: 12, padding: '10px 16px' }}>
                <div style={{ width: 8, height: 8, borderRadius: 999, background: ACCENT, flexShrink: 0 }} />
                <span style={{ color: '#fff', fontSize: 14, flex: 1 }}>{fileName}</span>
                <span style={{ color: TEXT3, fontSize: 13 }}>{rows.length} satır</span>
              </div>

              {/* Column mapping */}
              <div>
                <div style={{ color: TEXT2, fontSize: 13, fontWeight: 500, marginBottom: 10 }}>Sütun Eşleştirme</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {headers.map(h => (
                    <div key={h} style={{ display: 'grid', gridTemplateColumns: '1fr 24px 1fr', alignItems: 'center', gap: 8 }}>
                      <div style={{ background: ITEM, borderRadius: 8, padding: '9px 12px', color: TEXT2, fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{h}</div>
                      <span style={{ color: TEXT3, fontSize: 12, textAlign: 'center' }}>→</span>
                      <select
                        value={colMap[h] ?? ''}
                        onChange={e => setColMap(m => ({ ...m, [h]: e.target.value }))}
                        style={{ background: '#080810', border: `1px solid ${colMap[h] ? ACCENT + '60' : BORDER}`, borderRadius: 8, padding: '9px 12px', color: colMap[h] ? '#fff' : TEXT3, fontSize: 13, outline: 'none', cursor: 'pointer' }}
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
                <div style={{ color: TEXT2, fontSize: 13, fontWeight: 500, marginBottom: 8 }}>Önizleme (ilk {previewRows.length} satır)</div>
                <div style={{ overflowX: 'auto', borderRadius: 12, border: `1px solid ${BORDER}` }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                    <thead>
                      <tr>
                        {headers.map(h => (
                          <th key={h} style={{ padding: '8px 12px', textAlign: 'left', color: TEXT3, background: ITEM, borderBottom: `1px solid ${BORDER}`, whiteSpace: 'nowrap' }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {previewRows.map((r, i) => (
                        <tr key={i}>
                          {headers.map(h => (
                            <td key={h} style={{ padding: '8px 12px', color: TEXT2, borderBottom: i < previewRows.length - 1 ? `1px solid ${BORDER}` : 'none', whiteSpace: 'nowrap' }}>{r[h]}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Result */}
              {result && (
                <div style={{ background: result.fail === 0 ? `${ACCENT}10` : '#f59e0b10', border: `1px solid ${result.fail === 0 ? ACCENT + '40' : '#f59e0b40'}`, borderRadius: 12, padding: '14px 18px', color: result.fail === 0 ? ACCENT : '#f59e0b', fontSize: 14, fontWeight: 500 }}>
                  {result.ok} üye başarıyla eklendi{result.fail > 0 ? `, ${result.fail} satır atlandı` : ''}.
                </div>
              )}
            </>
          )}

          {error && (
            <div style={{ background: '#ff444420', border: '1px solid #ff444440', borderRadius: 10, padding: '10px 14px', color: '#ff8888', fontSize: 13 }}>{error}</div>
          )}
        </div>

        {/* Footer */}
        <div style={{ padding: '16px 24px', borderTop: `1px solid ${BORDER}`, flexShrink: 0, display: 'flex', gap: 10 }}>
          <button onClick={onClose} style={{ flex: 1, background: ITEM, color: TEXT2, border: `1px solid ${BORDER}`, borderRadius: 12, padding: '12px 0', fontSize: 14, cursor: 'pointer' }}>
            {result ? 'Kapat' : 'İptal'}
          </button>
          {hasData && !result && (
            <button onClick={handleImport} disabled={importing} style={{ flex: 2, background: ACCENT, color: '#000', border: 'none', borderRadius: 12, padding: '12px 0', fontWeight: 700, fontSize: 14, cursor: importing ? 'not-allowed' : 'pointer', opacity: importing ? 0.7 : 1, boxShadow: `0 0 16px ${ACCENT}30` }}>
              {importing ? 'Aktarılıyor...' : `${rows.length} Üyeyi Aktar`}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// --- MemberCard ---

function MemberCard({ m, onSelect }: { m: Member; onSelect: (m: Member) => void }) {
  const initials = m.name.split(' ').map(n => n[0]).join('').slice(0, 2);
  const grad = avatarGrads[m.name.charCodeAt(0) % avatarGrads.length];
  return (
    <div onClick={() => onSelect(m)}
      style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 16, padding: 20, cursor: 'pointer' }}
      onMouseEnter={e => (e.currentTarget.style.borderColor = `${ACCENT}60`)}
      onMouseLeave={e => (e.currentTarget.style.borderColor = BORDER)}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 44, height: 44, borderRadius: 999, background: grad, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#000', fontWeight: 700, fontSize: 13 }}>{initials}</div>
          <div>
            <div style={{ color: '#fff', fontWeight: 600, fontSize: 14 }}>{m.name}</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 3 }}>
              <span style={{ width: 7, height: 7, borderRadius: 999, background: statusDot[m.status], display: 'inline-block' }} />
              <span style={{ color: TEXT3, fontSize: 12 }}>{statusLabel[m.status]}</span>
            </div>
          </div>
        </div>
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ background: `${ACCENT}15`, color: ACCENT, border: `1px solid ${ACCENT}30`, borderRadius: 999, padding: '3px 10px', fontSize: 12, fontWeight: 500 }}>{planLabel[m.plan]}</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: 5, color: TEXT3, fontSize: 12 }}><Award size={12} />{m.attendanceThisMonth} gün</span>
          <ChevronRight size={14} style={{ color: TEXT3 }} />
        </div>
      </div>
    </div>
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

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.75)', backdropFilter: 'blur(6px)', zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div style={{ background: '#0c0c18', border: `1px solid ${ACCENT}40`, borderRadius: 20, width: '100%', maxWidth: 440 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px 24px', borderBottom: `1px solid ${BORDER}` }}>
          <span style={{ color: '#fff', fontWeight: 600, fontSize: 16 }}>
            {mode === 'edit' ? 'Üye Düzenle' : mode === 'delete' ? 'Üyeyi Sil' : 'Üye Detayı'}
          </span>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: TEXT3, cursor: 'pointer' }}><X size={20} /></button>
        </div>

        {mode === 'view' && (
          <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <div style={{ width: 64, height: 64, borderRadius: 16, background: grad, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#000', fontWeight: 700, fontSize: 20 }}>{initials}</div>
              <div>
                <div style={{ color: '#fff', fontWeight: 700, fontSize: 18 }}>{m.name}</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 6 }}>
                  <span style={{ width: 8, height: 8, borderRadius: 999, background: statusDot[m.status], display: 'inline-block' }} />
                  <span style={{ color: TEXT2, fontSize: 13 }}>{statusLabel[m.status]}</span>
                  <span style={{ background: `${ACCENT}15`, color: ACCENT, border: `1px solid ${ACCENT}30`, borderRadius: 999, padding: '2px 8px', fontSize: 12 }}>{planLabel[m.plan]}</span>
                </div>
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              {[
                ['E-posta', m.email || '-'],
                ['Telefon', m.phone || '-'],
                ['Yaş', m.age ? `${m.age} yaşında` : '-'],
                ['Cinsiyet', m.gender === 'male' ? 'Erkek' : 'Kadın'],
                ['Kayıt', m.joinDate ? new Date(m.joinDate).toLocaleDateString('tr-TR') : '-'],
                ['Yenileme', m.renewalDate ? new Date(m.renewalDate).toLocaleDateString('tr-TR') : '-'],
              ].map(([l, v]) => (
                <div key={l} style={{ background: ITEM, borderRadius: 12, padding: 12 }}>
                  <div style={{ color: TEXT3, fontSize: 11, marginBottom: 4 }}>{l}</div>
                  <div style={{ color: '#fff', fontSize: 13, fontWeight: 500 }}>{v}</div>
                </div>
              ))}
            </div>
            <div style={{ background: ITEM, borderRadius: 12, padding: 16 }}>
              <div style={{ color: TEXT3, fontSize: 12, marginBottom: 8 }}>Bu Ayki Katılım</div>
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8 }}>
                <span style={{ color: '#fff', fontSize: 32, fontWeight: 700 }}>{m.attendanceThisMonth}</span>
                <span style={{ color: TEXT3, fontSize: 14, marginBottom: 4 }}>/ 30 gün</span>
              </div>
              <div style={{ marginTop: 10, background: BORDER, borderRadius: 999, height: 6 }}>
                <div style={{ width: `${Math.min(100, (m.attendanceThisMonth / 30) * 100)}%`, height: 6, borderRadius: 999, background: ACCENT, boxShadow: `0 0 8px ${ACCENT}60` }} />
              </div>
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={() => setMode('edit')} style={{ flex: 1, background: ACCENT, color: '#000', border: 'none', borderRadius: 12, padding: '11px 0', fontWeight: 700, fontSize: 14, cursor: 'pointer', boxShadow: `0 0 16px ${ACCENT}30` }}>Düzenle</button>
              <button onClick={() => setMode('delete')} style={{ flex: 1, background: '#ef444415', color: '#ef4444', border: '1px solid #ef444430', borderRadius: 12, padding: '11px 0', fontSize: 14, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
                <Trash2 size={14} /> Sil
              </button>
            </div>
          </div>
        )}

        {mode === 'edit' && (
          <form onSubmit={handleSave} style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={lbl}>Ad Soyad *</label>
                <input style={inp} required value={form.name} onChange={e => set('name', e.target.value)} />
              </div>
              <div>
                <label style={lbl}>E-posta</label>
                <input style={inp} type="email" value={form.email} onChange={e => set('email', e.target.value)} />
              </div>
              <div>
                <label style={lbl}>Telefon</label>
                <input style={inp} value={form.phone} onChange={e => set('phone', e.target.value)} />
              </div>
              <div>
                <label style={lbl}>Paket</label>
                <select style={{ ...inp, cursor: 'pointer' }} value={form.plan} onChange={e => set('plan', e.target.value)}>
                  <option value="basic">Basic</option>
                  <option value="standard">Standard</option>
                  <option value="premium">Premium</option>
                </select>
              </div>
              <div>
                <label style={lbl}>Durum</label>
                <select style={{ ...inp, cursor: 'pointer' }} value={form.status} onChange={e => set('status', e.target.value)}>
                  <option value="active">Aktif</option>
                  <option value="inactive">Pasif</option>
                  <option value="frozen">Dondurulmuş</option>
                </select>
              </div>
              <div>
                <label style={lbl}>Cinsiyet</label>
                <select style={{ ...inp, cursor: 'pointer' }} value={form.gender} onChange={e => set('gender', e.target.value)}>
                  <option value="male">Erkek</option>
                  <option value="female">Kadın</option>
                </select>
              </div>
              <div>
                <label style={lbl}>Yaş</label>
                <input style={inp} type="number" min="1" max="100" value={form.age} onChange={e => set('age', e.target.value)} />
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={lbl}>Yenileme Tarihi</label>
                <input style={inp} type="date" value={form.renewal_date} onChange={e => set('renewal_date', e.target.value)} />
              </div>
            </div>
            {error && <div style={{ background: '#ff444420', border: '1px solid #ff444440', borderRadius: 10, padding: '10px 14px', color: '#ff8888', fontSize: 13 }}>{error}</div>}
            <div style={{ display: 'flex', gap: 10, marginTop: 4 }}>
              <button type="button" onClick={() => setMode('view')} style={{ flex: 1, background: ITEM, color: TEXT2, border: `1px solid ${BORDER}`, borderRadius: 12, padding: '12px 0', fontSize: 14, cursor: 'pointer' }}>İptal</button>
              <button type="submit" disabled={saving} style={{ flex: 2, background: ACCENT, color: '#000', border: 'none', borderRadius: 12, padding: '12px 0', fontWeight: 700, fontSize: 14, cursor: saving ? 'not-allowed' : 'pointer', opacity: saving ? 0.7 : 1 }}>
                {saving ? 'Kaydediliyor...' : 'Kaydet'}
              </button>
            </div>
          </form>
        )}

        {mode === 'delete' && (
          <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div style={{ textAlign: 'center', padding: '8px 0' }}>
              <div style={{ width: 56, height: 56, borderRadius: 999, background: '#ef444420', border: '1px solid #ef444440', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
                <Trash2 size={24} color="#ef4444" />
              </div>
              <div style={{ color: '#fff', fontWeight: 600, fontSize: 16, marginBottom: 8 }}>{m.name} silinsin mi?</div>
              <div style={{ color: TEXT3, fontSize: 13 }}>Bu işlem geri alınamaz. Üyeye ait tüm veriler kalıcı olarak silinir.</div>
            </div>
            {error && <div style={{ background: '#ff444420', border: '1px solid #ff444440', borderRadius: 10, padding: '10px 14px', color: '#ff8888', fontSize: 13 }}>{error}</div>}
            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={() => setMode('view')} style={{ flex: 1, background: ITEM, color: TEXT2, border: `1px solid ${BORDER}`, borderRadius: 12, padding: '12px 0', fontSize: 14, cursor: 'pointer' }}>İptal</button>
              <button onClick={handleDelete} disabled={saving} style={{ flex: 1, background: '#ef4444', color: '#fff', border: 'none', borderRadius: 12, padding: '12px 0', fontWeight: 700, fontSize: 14, cursor: saving ? 'not-allowed' : 'pointer', opacity: saving ? 0.7 : 1 }}>
                {saving ? 'Siliniyor...' : 'Evet, Sil'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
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
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.75)', backdropFilter: 'blur(6px)', zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div style={{ background: '#0c0c18', border: `1px solid ${ACCENT}40`, borderRadius: 20, width: '100%', maxWidth: 460 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px 24px', borderBottom: `1px solid ${BORDER}` }}>
          <span style={{ color: '#fff', fontWeight: 600, fontSize: 16 }}>Üye Ekle</span>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: TEXT3, cursor: 'pointer' }}><X size={20} /></button>
        </div>
        <form onSubmit={handleSave} style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div style={{ gridColumn: '1 / -1' }}>
              <label style={lbl}>Ad Soyad *</label>
              <input style={inp} required value={form.name} onChange={e => set('name', e.target.value)} placeholder="Ayşe Kaya" />
            </div>
            <div>
              <label style={lbl}>E-posta</label>
              <input style={inp} type="email" value={form.email} onChange={e => set('email', e.target.value)} placeholder="ornek@mail.com" />
            </div>
            <div>
              <label style={lbl}>Telefon</label>
              <input style={inp} value={form.phone} onChange={e => set('phone', e.target.value)} placeholder="0532 000 0000" />
            </div>
            <div>
              <label style={lbl}>Paket</label>
              <select style={{ ...inp, cursor: 'pointer' }} value={form.plan} onChange={e => set('plan', e.target.value)}>
                <option value="basic">Basic</option>
                <option value="standard">Standard</option>
                <option value="premium">Premium</option>
              </select>
            </div>
            <div>
              <label style={lbl}>Cinsiyet</label>
              <select style={{ ...inp, cursor: 'pointer' }} value={form.gender} onChange={e => set('gender', e.target.value)}>
                <option value="male">Erkek</option>
                <option value="female">Kadın</option>
              </select>
            </div>
            <div>
              <label style={lbl}>Yaş</label>
              <input style={inp} type="number" value={form.age} onChange={e => set('age', e.target.value)} placeholder="25" min="1" max="100" />
            </div>
            <div>
              <label style={lbl}>Yenileme Tarihi</label>
              <input style={inp} type="date" value={form.renewal_date} onChange={e => set('renewal_date', e.target.value)} />
            </div>
          </div>
          {error && <div style={{ background: '#ff444420', border: '1px solid #ff444440', borderRadius: 10, padding: '10px 14px', color: '#ff8888', fontSize: 13 }}>{error}</div>}
          <div style={{ display: 'flex', gap: 10, marginTop: 4 }}>
            <button type="button" onClick={onClose} style={{ flex: 1, background: ITEM, color: TEXT2, border: `1px solid ${BORDER}`, borderRadius: 12, padding: '12px 0', fontSize: 14, cursor: 'pointer' }}>İptal</button>
            <button type="submit" disabled={saving} style={{ flex: 2, background: ACCENT, color: '#000', border: 'none', borderRadius: 12, padding: '12px 0', fontWeight: 700, fontSize: 14, cursor: saving ? 'not-allowed' : 'pointer', opacity: saving ? 0.7 : 1, boxShadow: `0 0 16px ${ACCENT}30` }}>
              {saving ? 'Kaydediliyor...' : 'Üye Ekle'}
            </button>
          </div>
        </form>
      </div>
    </div>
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

  const inputStyle: React.CSSProperties = { background: CARD, border: `1px solid ${BORDER}`, color: '#fff', borderRadius: 12, padding: '10px 16px 10px 40px', fontSize: 14, outline: 'none', width: '100%' };
  const selectStyle: React.CSSProperties = { background: CARD, border: `1px solid ${BORDER}`, color: TEXT2, borderRadius: 12, padding: '10px 16px', fontSize: 13, outline: 'none', cursor: 'pointer' };

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 300, color: TEXT3, fontSize: 14 }}>
      Yükleniyor...
    </div>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h2 style={{ color: '#fff', fontSize: 24, fontWeight: 700, margin: 0 }}>Üye Yönetimi</h2>
          <p style={{ color: TEXT2, fontSize: 14, marginTop: 4 }}>{members.length} toplam · {members.filter(m => m.status === 'active').length} aktif</p>
        </div>
        <div style={{ position: 'relative' }}>
          <button
            onClick={() => setAddDropdownOpen(v => !v)}
            style={{ background: ACCENT, color: '#000', border: 'none', padding: '10px 18px', borderRadius: 12, fontWeight: 700, fontSize: 14, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8, boxShadow: `0 0 24px ${ACCENT}40` }}
          >
            <UserPlus size={16} /> Üye Ekle <ChevronDown size={14} />
          </button>
          {addDropdownOpen && (
            <>
              <div onClick={() => setAddDropdownOpen(false)} style={{ position: 'fixed', inset: 0, zIndex: 9 }} />
              <div style={{ position: 'absolute', top: 'calc(100% + 6px)', right: 0, background: '#0c0c18', border: `1px solid ${BORDER}`, borderRadius: 12, overflow: 'hidden', zIndex: 10, minWidth: 170, boxShadow: '0 8px 24px rgba(0,0,0,.5)' }}>
                <button
                  onClick={() => { setAddOpen(true); setAddDropdownOpen(false); }}
                  style={{ width: '100%', background: 'none', border: 'none', color: '#fff', fontSize: 14, padding: '12px 16px', cursor: 'pointer', textAlign: 'left', display: 'flex', alignItems: 'center', gap: 10 }}
                  onMouseEnter={e => (e.currentTarget.style.background = ITEM)}
                  onMouseLeave={e => (e.currentTarget.style.background = 'none')}
                >
                  <UserPlus size={14} color={ACCENT} /> Manuel Ekle
                </button>
                <button
                  onClick={() => { setImportOpen(true); setAddDropdownOpen(false); }}
                  style={{ width: '100%', background: 'none', border: 'none', color: '#fff', fontSize: 14, padding: '12px 16px', cursor: 'pointer', textAlign: 'left', display: 'flex', alignItems: 'center', gap: 10, borderTop: `1px solid ${BORDER}` }}
                  onMouseEnter={e => (e.currentTarget.style.background = ITEM)}
                  onMouseLeave={e => (e.currentTarget.style.background = 'none')}
                >
                  <Upload size={14} color={ACCENT} /> İçe Aktar
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        <div style={{ flex: 1, minWidth: 200, position: 'relative' }}>
          <Search size={15} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: TEXT3 }} />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Üye ara..." style={inputStyle} />
        </div>
        <select value={fStatus} onChange={e => setFStatus(e.target.value)} style={selectStyle}>
          <option value="all">Tüm Durum</option>
          <option value="active">Aktif</option>
          <option value="inactive">Pasif</option>
          <option value="frozen">Dondurulmuş</option>
        </select>
        <select value={fPlan} onChange={e => setFPlan(e.target.value)} style={selectStyle}>
          <option value="all">Tüm Paketler</option>
          <option value="basic">Basic</option>
          <option value="standard">Standard</option>
          <option value="premium">Premium</option>
        </select>
      </div>

      <div style={{ display: 'flex', gap: 12, overflowX: 'auto' }}>
        {[
          { label: 'Aktif', count: members.filter(m => m.status === 'active').length, color: ACCENT },
          { label: 'Pasif', count: members.filter(m => m.status === 'inactive').length, color: '#ef4444' },
          { label: 'Dondurulmuş', count: members.filter(m => m.status === 'frozen').length, color: '#f59e0b' },
          { label: 'Premium', count: members.filter(m => m.plan === 'premium').length, color: ACCENT },
          { label: 'Standard', count: members.filter(m => m.plan === 'standard').length, color: '#1ac490' },
          { label: 'Basic', count: members.filter(m => m.plan === 'basic').length, color: '#0d9e78' },
        ].map(({ label, count, color }) => (
          <div key={label} style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 12, padding: '12px 16px', textAlign: 'center', minWidth: 90, flexShrink: 0 }}>
            <div style={{ color, fontSize: 22, fontWeight: 700 }}>{count}</div>
            <div style={{ color: TEXT3, fontSize: 12, marginTop: 2 }}>{label}</div>
          </div>
        ))}
      </div>

      {filtered.length > 0 ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 16 }}>
          {filtered.map(m => <MemberCard key={m.id} m={m} onSelect={setSel} />)}
        </div>
      ) : (
        <div style={{ textAlign: 'center', padding: '80px 0', color: TEXT3 }}>
          <Search size={40} style={{ margin: '0 auto 12px', opacity: .3 }} />
          <p style={{ fontSize: 16 }}>Üye bulunamadı</p>
        </div>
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
