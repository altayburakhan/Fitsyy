import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { AuthLayout } from '../components/AuthLayout';
import { Label } from '../components/ui/Label';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';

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
    <AuthLayout
      title={mode === 'signin' ? 'Giriş Yap' : 'Kayıt Ol'}
      subtitle={mode === 'signin' ? 'Hesabınıza giriş yapın' : 'Yeni bir hesap oluşturun'}
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {mode === 'signup' && (
          <div>
            <Label>Ad Soyad</Label>
            <Input
              type="text"
              value={fullName}
              onChange={e => setFullName(e.target.value)}
              required
              placeholder="Ahmet Yılmaz"
            />
          </div>
        )}
        <div>
          <Label>E-posta</Label>
          <Input
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            required
            placeholder="ornek@email.com"
          />
        </div>

        <div>
          <Label>Şifre</Label>
          <Input
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            required
            placeholder="••••••••"
          />
        </div>

        {error && (
          <div className="rounded-sm border border-error/40 bg-error/15 px-3.5 py-2.5 text-sm text-error">
            {error}
          </div>
        )}

        {info && (
          <div className="rounded-sm border border-mint-500/40 bg-mint-500/15 px-3.5 py-2.5 text-sm text-mint-500">
            {info}
          </div>
        )}

        <Button type="submit" size="lg" disabled={loading} className="mt-1 w-full shadow-glow-md">
          {loading ? 'İşleniyor...' : mode === 'signin' ? 'Giriş Yap' : 'Kayıt Ol'}
        </Button>
      </form>

      <p className="mt-5 text-center text-sm text-ink-faint">
        {mode === 'signin' ? 'Hesabın yok mu?' : 'Zaten hesabın var mı?'}{' '}
        <button
          type="button"
          onClick={() => { setMode(mode === 'signin' ? 'signup' : 'signin'); setError(''); setInfo(''); }}
          className="font-semibold text-mint-500"
        >
          {mode === 'signin' ? 'Kayıt ol' : 'Giriş yap'}
        </button>
      </p>
    </AuthLayout>
  );
}
