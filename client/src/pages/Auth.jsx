import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import { api } from '../api.js';

function Dial() {
  return (
    <svg viewBox="-100 -100 200 200" className="dial" aria-hidden="true">
      <circle r="96" className="d-ring" />
      {Array.from({ length: 60 }, (_, i) => (
        <line key={i} y1="-96" y2={i % 5 === 0 ? -82 : -90} transform={`rotate(${i * 6})`} />
      ))}
      <circle r="60" className="d-ring" />
      <circle r="8" className="d-hub" />
      <path d="M0 -60 L7 -42 L-7 -42Z" className="d-mark" />
    </svg>
  );
}

function Frame({ title, sub, children, foot }) {
  return (
    <div className="auth">
      <section className="auth-art">
        <Dial />
        <p>Your project secrets, encrypted and kept where only you can read them.</p>
      </section>
      <section className="auth-form">
        <h1>{title}</h1>
        <p className="sub">{sub}</p>
        {children}
        <p className="foot">{foot}</p>
      </section>
    </div>
  );
}

export function Login() {
  const { login } = useAuth();
  const nav = useNavigate();
  const [f, setF] = useState({ email: '', password: '', totp: '' });
  const [step, setStep] = useState('creds');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault(); setErr(''); setBusy(true);
    try {
      const r = await login(f.email, f.password, step === 'totp' ? f.totp : undefined);
      if (r.twoFARequired) setStep('totp'); else nav('/');
    } catch (ex) { setErr(ex.message); }
    setBusy(false);
  };

  return (
    <Frame title="Sign in" sub="Developers only. New accounts are verified by the superadmin."
      foot={<>No account yet? <Link to="/register">Request access</Link></>}>
      <form onSubmit={submit}>
        {step === 'creds' ? (<>
          <label>Email<input type="email" autoComplete="username" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></label>
          <label>Password<input type="password" autoComplete="current-password" required value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></label>
        </>) : (
          <label>6-digit code from your authenticator app
            <input inputMode="numeric" autoComplete="one-time-code" maxLength={6} autoFocus required value={f.totp} onChange={(e) => setF({ ...f, totp: e.target.value.replace(/\D/g, '') })} />
          </label>
        )}
        {err && <p className="msg err" role="alert">{err}</p>}
        <button className="primary" disabled={busy}>{step === 'creds' ? 'Sign in' : 'Verify and sign in'}</button>
      </form>
    </Frame>
  );
}

export function Register() {
  const [f, setF] = useState({ name: '', email: '', password: '' });
  const [err, setErr] = useState('');
  const [done, setDone] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault(); setErr(''); setBusy(true);
    try { setDone((await api('/auth/register', { method: 'POST', body: f })).message); }
    catch (ex) { setErr(ex.message); }
    setBusy(false);
  };

  return (
    <Frame title="Request access" sub="A superadmin reviews every account before it can store anything."
      foot={<>Already approved? <Link to="/login">Sign in</Link></>}>
      {done ? <p className="msg ok">{done}</p> : (
        <form onSubmit={submit}>
          <label>Full name<input required minLength={2} autoComplete="name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
          <label>Email<input type="email" required autoComplete="username" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></label>
          <label>Password
            <input type="password" required minLength={12} autoComplete="new-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
            <small>12+ characters with upper and lower case, a number and a symbol.</small>
          </label>
          {err && <p className="msg err" role="alert">{err}</p>}
          <button className="primary" disabled={busy}>Request access</button>
        </form>
      )}
    </Frame>
  );
}
