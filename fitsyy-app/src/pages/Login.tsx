import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Dumbbell } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { ACCENT, BORDER, CARD, TEXT2, TEXT3 } from '../theme';

export default function Login() {
  const { signIn, signUp } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setInfo('');
    setLoading(true);

    if (mode === 'signin') {
      const { error } = await signIn(email, password);
      setLoading(false);
      if (error) {
        setError('E-posta veya şifre hatalı.');
      } else {
        navigate('/');
      }
      return;
    }

    const { error, needsEmailConfirm } = await signUp(email, password, fullName);
    setLoading(false);
    if (error) {
      setError(error.includes('already registered') ? 'Bu e-posta zaten kayıtlı.' : 'Kayıt oluşturulamadı.');
    } else if (needsEmailConfirm) {
      setInfo('Kayıt oluşturuldu. Devam etmek için e-postana gelen bağlantıya tıkla.');
    } else {
      navigate('/');
    }
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: '#000',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
    }}>
      <div style={{
        width: '100%',
        maxWidth: 400,
        padding: '0 24px',
      }}>
        {/* Logo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 40, justifyContent: 'center' }}>
          <div style={{
            width: 44,
            height: 44,
            background: ACCENT,
            borderRadius: 14,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: `0 0 32px ${ACCENT}50`,
          }}>
            <Dumbbell size={22} color="#000" />
          </div>
          <div>
            <div style={{ color: '#fff', fontWeight: 700, fontSize: 22, lineHeight: 1 }}>FitSyy</div>
            <div style={{ color: TEXT3, fontSize: 12, marginTop: 3 }}>Spor Salonu Yönetimi</div>
          </div>
        </div>

        {/* Card */}
        <div style={{
          background: CARD,
          border: `1px solid ${BORDER}`,
          borderRadius: 20,
          padding: 32,
        }}>
          <h1 style={{ color: '#fff', fontSize: 20, fontWeight: 700, margin: '0 0 6px' }}>{mode === 'signin' ? 'Giriş Yap' : 'Kayıt Ol'}</h1>
          <p style={{ color: TEXT2, fontSize: 14, margin: '0 0 28px' }}>{mode === 'signin' ? 'Hesabınıza giriş yapın' : 'Yeni bir hesap oluşturun'}</p>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {mode === 'signup' && (
              <div>
                <label style={{ color: TEXT2, fontSize: 13, display: 'block', marginBottom: 8 }}>Ad Soyad</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={e => setFullName(e.target.value)}
                  required
                  placeholder="Ahmet Yılmaz"
                  style={{
                    width: '100%',
                    background: '#080810',
                    border: `1px solid ${BORDER}`,
                    borderRadius: 12,
                    padding: '12px 16px',
                    color: '#fff',
                    fontSize: 14,
                    outline: 'none',
                    boxSizing: 'border-box',
                  }}
                  onFocus={e => e.target.style.borderColor = ACCENT}
                  onBlur={e => e.target.style.borderColor = BORDER}
                />
              </div>
            )}
            <div>
              <label style={{ color: TEXT2, fontSize: 13, display: 'block', marginBottom: 8 }}>E-posta</label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                placeholder="ornek@email.com"
                style={{
                  width: '100%',
                  background: '#080810',
                  border: `1px solid ${BORDER}`,
                  borderRadius: 12,
                  padding: '12px 16px',
                  color: '#fff',
                  fontSize: 14,
                  outline: 'none',
                  boxSizing: 'border-box',
                }}
                onFocus={e => e.target.style.borderColor = ACCENT}
                onBlur={e => e.target.style.borderColor = BORDER}
              />
            </div>

            <div>
              <label style={{ color: TEXT2, fontSize: 13, display: 'block', marginBottom: 8 }}>Şifre</label>
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
                placeholder="••••••••"
                style={{
                  width: '100%',
                  background: '#080810',
                  border: `1px solid ${BORDER}`,
                  borderRadius: 12,
                  padding: '12px 16px',
                  color: '#fff',
                  fontSize: 14,
                  outline: 'none',
                  boxSizing: 'border-box',
                }}
                onFocus={e => e.target.style.borderColor = ACCENT}
                onBlur={e => e.target.style.borderColor = BORDER}
              />
            </div>

            {error && (
              <div style={{
                background: '#ff444420',
                border: '1px solid #ff444440',
                borderRadius: 10,
                padding: '10px 14px',
                color: '#ff8888',
                fontSize: 13,
              }}>
                {error}
              </div>
            )}

            {info && (
              <div style={{
                background: `${ACCENT}15`,
                border: `1px solid ${ACCENT}40`,
                borderRadius: 10,
                padding: '10px 14px',
                color: ACCENT,
                fontSize: 13,
              }}>
                {info}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              style={{
                background: ACCENT,
                color: '#000',
                border: 'none',
                borderRadius: 12,
                padding: '13px',
                fontSize: 14,
                fontWeight: 700,
                cursor: loading ? 'not-allowed' : 'pointer',
                opacity: loading ? 0.7 : 1,
                marginTop: 4,
                boxShadow: `0 0 24px ${ACCENT}40`,
              }}
            >
              {loading ? 'İşleniyor...' : mode === 'signin' ? 'Giriş Yap' : 'Kayıt Ol'}
            </button>
          </form>

          <p style={{ color: TEXT3, fontSize: 13, textAlign: 'center', marginTop: 20 }}>
            {mode === 'signin' ? 'Hesabın yok mu?' : 'Zaten hesabın var mı?'}{' '}
            <button
              type="button"
              onClick={() => { setMode(mode === 'signin' ? 'signup' : 'signin'); setError(''); setInfo(''); }}
              style={{ background: 'none', border: 'none', color: ACCENT, fontSize: 13, fontWeight: 600, cursor: 'pointer', padding: 0 }}
            >
              {mode === 'signin' ? 'Kayıt ol' : 'Giriş yap'}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
