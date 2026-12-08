import { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import api from '../api';

export default function CaptchaField({ onChange }) {
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [captchaToken, setCaptchaToken] = useState('');
  const [error, setError] = useState('');

  const refresh = async () => {
    setError('');
    setAnswer('');
    try {
      const { data } = await api.get('/auth/captcha');
      setQuestion(data.question);
      setCaptchaToken(data.captchaToken);
      onChange({ captchaToken: data.captchaToken, captchaAnswer: '' });
    } catch {
      setError('Captcha tidak dapat dimuat.');
    }
  };

  useEffect(() => { refresh(); }, []);

  const changeAnswer = (value) => {
    setAnswer(value);
    onChange({ captchaToken, captchaAnswer: value });
  };

  return (
    <div className="captcha-box">
      <div className="captcha-prompt"><span>Verifikasi manusia</span><strong>{question || '... ?'}</strong>
        <button type="button" className="icon-button" onClick={refresh} aria-label="Muat ulang captcha"><RefreshCw size={17} /></button>
      </div>
      <label>Jawaban
        <input type="number" value={answer} onChange={(event) => changeAnswer(event.target.value)} placeholder="Hasil penjumlahan" required />
      </label>
      {error && <small className="form-error">{error}</small>}
    </div>
  );
}
