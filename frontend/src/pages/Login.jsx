import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, LockKeyhole } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import CaptchaField from '../components/CaptchaField';

export default function Login() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const [captcha, setCaptcha] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    const form = new FormData(event.currentTarget);
    try {
      const user = await signIn({
        email: form.get('email'),
        password: form.get('password'),
        ...captcha
      });
      navigate(user.role === 'admin' ? '/admin' : '/');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Tidak dapat masuk. Periksa koneksi API.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-card">
        <div className="auth-mark"><LockKeyhole size={22} /></div>
        <span className="eyebrow">WELCOME BACK</span>
        <h1>Senang melihatmu<br />lagi.</h1>
        <p className="muted">Masuk dan lanjutkan petualangan pancake-mu.</p>
        <form className="form-stack" onSubmit={submit}>
          <label>Email
            <input type="email" name="email" autoComplete="email" placeholder="nama@email.com" required />
          </label>
          <label>Password
            <input type="password" name="password" autoComplete="current-password" placeholder="Minimal 8 karakter" required />
          </label>
          <CaptchaField onChange={setCaptcha} />
          {error && <p className="form-error">{error}</p>}
          <button className="button button-full" disabled={busy}>{busy ? 'Memeriksa...' : <>Masuk <ArrowRight size={17} /></>}</button>
        </form>
        <p className="auth-switch">Belum punya akun? <Link to="/register">Daftar sekarang</Link></p>
      </section>
    </main>
  );
}
