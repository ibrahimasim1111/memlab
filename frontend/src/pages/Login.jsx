import { useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { login, register } from '../api';
import { useAuth } from '../auth';
import FrameDemo from '../components/FrameDemo';
import { Logo } from '../components/icons';
import { ErrorBox } from '../components/ui';

export default function Login() {
  const { token, signIn } = useAuth();
  const from = useLocation().state?.from; // the page the user wanted before login
  const [mode, setMode] = useState('login'); // or 'register'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  if (token) return <Navigate to={from ? from.pathname + from.hash : '/'} replace />;

  async function enter(send, mail, pass) {
    setError(null);
    setBusy(true);
    try {
      const { token: t } = await send(mail, pass);
      signIn(t);
    } catch (err) {
      setError(err);
      setBusy(false);
    }
  }
  function submit(e) {
    e.preventDefault();
    if (password.length < 8) return setError(new Error('Password must be at least 8 characters.'));
    return enter(mode === 'login' ? login : register, email, password);
  }

  return (
    <div className="login-page">
      <div className="login-hero">
        <span className="brand"><Logo />MemLab</span>
        <h1>See what memory does at every step</h1>
        <p>Step through memory allocation, paging and page replacement, one step at a time.</p>
        <FrameDemo />
      </div>
      <form className="login" onSubmit={submit}>
        <div className="tabs" role="tablist">
          <button type="button" role="tab" aria-selected={mode === 'login'} className={mode === 'login' ? 'tab active' : 'tab'} onClick={() => setMode('login')}>Log in</button>
          <button type="button" role="tab" aria-selected={mode === 'register'} className={mode === 'register' ? 'tab active' : 'tab'} onClick={() => setMode('register')}>Create account</button>
        </div>
        <label>
          Email
          <input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label>
          Password
          <input type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required
            value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        <ErrorBox error={error} />
        <button disabled={busy}>{busy ? 'Please wait…' : mode === 'login' ? 'Log in' : 'Create account'}</button>
        <button type="button" className="secondary" disabled={busy} onClick={() => enter(login, 'demo@memlab.test', 'demo12345')}>Use the demo account</button>
        <p className="muted small">Demo account: demo@memlab.test / demo12345</p>
      </form>
    </div>
  );
}
