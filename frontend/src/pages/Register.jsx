import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, UserRoundPlus } from 'lucide-react';
import api from '../api';
import CaptchaField from '../components/CaptchaField';

export default function Register() {
  const navigate = useNavigate();
  const [captcha, setCaptcha] = useState({});
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    setSuccess('');
    const form = new FormData(event.currentTarget);
    try {
      const { data } = await api.post('/auth/register', {
        nama_lengkap: form.get('nama_lengkap'),
        email: form.get('email'),
        password: form.get('password'),
        role: form.get('role'),
        ...captcha
      });
      setSuccess(data.message);
      window.setTimeout(() => navigate('/login'), 900);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Akun belum dapat dibuat. Coba kembali.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-card auth-card-wide">
        <div className="auth-mark"><UserRoundPlus size={23} /></div>
        <span className="eyebrow">JOIN THE FLUFFY SIDE</span>
        <h1>Buat akun<br />favoritmu.</h1>
        <p className="muted">Akun admin hanya bisa didaftarkan untuk setup admin pertama.</p>
        <form className="form-stack" onSubmit={submit}>
          <label>Nama lengkap
            <input name="nama_lengkap" maxLength="100" autoComplete="name" required />
          </label>
          <label>Email
            <input type="email" name="email" maxLength="100" autoComplete="email" required />
          </label>
          <label>Password
            <input type="password" name="password" minLength="8" autoComplete="new-password" required />
          </label>
          <label>Jenis akun
            <select name="role" defaultValue="user"><option value="user">Pengguna</option><option value="admin">Admin pertama (setup)</option></select>
          </label>
          <CaptchaField onChange={setCaptcha} />
          {error && <p className="form-error">{error}</p>}
          {success && <p className="form-success">{success}</p>}
          <button className="button button-full" disabled={busy}>{busy ? 'Membuat akun...' : <>Daftar <ArrowRight size={17} /></>}</button>
        </form>
        <p className="auth-switch">Sudah punya akun? <Link to="/login">Masuk</Link></p>
      </section>
    </main>
  );
}
