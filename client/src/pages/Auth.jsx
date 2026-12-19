import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import { api } from '../api.js';

function Dial() {
  const [shouldAnimate, setShouldAnimate] = useState(false);

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: no-preference)');
    const update = () => setShouldAnimate(preference.matches);
    update();
    preference.addEventListener('change', update);
    return () => preference.removeEventListener('change', update);
  }, []);

  return (
    <svg viewBox="-100 -100 200 200" className="w-[70%] max-w-[340px]" aria-hidden="true">
      <g>
        {shouldAnimate && (
          <animateTransform
            attributeName="transform"
            type="rotate"
            from="0 0 0"
            to="360 0 0"
            dur="20s"
            repeatCount="indefinite"
          />
        )}
        <circle r="96" className="fill-none stroke-[#3C524F] [stroke-width:1.5]" />
        {Array.from({ length: 60 }, (_, i) => (
          <line key={i} y1="-96" y2={i % 5 === 0 ? -82 : -90} transform={`rotate(${i * 6})`} className="stroke-[#6F8580] [stroke-width:1.4]" />
        ))}
        <text x="0" y="-70" textAnchor="middle" dominantBaseline="middle" className="fill-[#DCE5E2] font-mono text-[8px] font-bold">N</text>
        <text x="70" y="0" textAnchor="middle" dominantBaseline="middle" className="fill-[#DCE5E2] font-mono text-[8px] font-bold">E</text>
        <text x="0" y="70" textAnchor="middle" dominantBaseline="middle" className="fill-[#DCE5E2] font-mono text-[8px] font-bold">S</text>
        <text x="-70" y="0" textAnchor="middle" dominantBaseline="middle" className="fill-[#DCE5E2] font-mono text-[8px] font-bold">W</text>
        <circle r="60" className="fill-none stroke-[#3C524F] [stroke-width:1.5]" />
      </g>
      <circle r="8" className="fill-brass" />
      <path d="M0 -60 L7 -42 L-7 -42Z" className="fill-brass" />
    </svg>
  );
}

export function WaterWaveButton({ loading, children, className = '', disabled = false, ...props }) {
  return (
    <button
      {...props}
      disabled={disabled || loading}
      aria-busy={loading}
      className={`relative isolate overflow-hidden rounded-md border border-ink bg-ink px-3 py-3 text-white hover:border-brass hover:bg-brass focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass disabled:cursor-default disabled:opacity-55 ${className}`}
    >
      {loading && (
        <span className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit] motion-reduce:hidden" aria-hidden="true">
          <span className="absolute inset-x-0 bottom-0 animate-water-level bg-[#16828A]/80">
            <svg viewBox="0 0 200 24" preserveAspectRatio="none" className="absolute -top-3 left-0 h-5 w-[200%] animate-water-flow">
              <path d="M0 12 C12 0 25 0 50 12 C75 24 88 24 100 12 V24 H0Z" fill="#35AEB5" />
              <path d="M0 12 C12 0 25 0 50 12 C75 24 88 24 100 12 V24 H0Z" transform="translate(100 0)" fill="#35AEB5" />
            </svg>
            <svg viewBox="0 0 200 24" preserveAspectRatio="none" className="absolute -top-2 left-0 h-5 w-[200%] animate-water-flow-reverse opacity-70">
              <path d="M0 12 C12 1 25 1 50 12 C75 23 88 23 100 12 V24 H0Z" fill="#62D1CE" />
              <path d="M0 12 C12 1 25 1 50 12 C75 23 88 23 100 12 V24 H0Z" transform="translate(100 0)" fill="#62D1CE" />
            </svg>
          </span>
        </span>
      )}
      <span className="relative z-10">{children}</span>
    </button>
  );
}

function Frame({ title, sub, children, foot, animateIn = false }) {
  return (
    <div className="grid min-h-screen grid-cols-1 md:grid-cols-2">
      <section className="hidden flex-col items-center justify-center gap-8 bg-rail p-12 text-[#DCE5E2] md:flex">
        <Dial />
        <p className="m-0 max-w-[22rem] text-center text-[#AFC0BC]">Your project secrets, encrypted and kept where only you can read them.</p>
      </section>
      <section className={`w-full max-w-[34rem] self-center px-6 py-16 md:px-[clamp(1.5rem,6vw,5rem)] ${animateIn ? 'animate-auth-panel-enter motion-reduce:animate-none' : ''}`}>
        <h1 className="m-0 text-[1.9rem] leading-[1.15] tracking-tight">{title}</h1>
        <p className="mt-1 text-muted">{sub}</p>
        {children}
        <p className="mt-6 text-muted [&_a]:text-brass">{foot}</p>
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
    <Frame title="Sign in" sub="Developers only. New accounts are verified by the superadmin." animateIn
      foot={<>No account yet? <Link to="/register">Request access</Link></>}>
      <form className="mt-8" onSubmit={submit}>
        {step === 'creds' ? (<>
          <label className="mb-4 block font-medium">Email<input className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2 text-ink focus:border-brass focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass" type="email" autoComplete="username" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></label>
          <label className="mb-4 block font-medium">Password<input className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2 text-ink focus:border-brass focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass" type="password" autoComplete="current-password" required value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></label>
        </>) : (
          <label className="mb-4 block font-medium">6-digit code from your authenticator app
            <input className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2 text-ink focus:border-brass focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass" inputMode="numeric" autoComplete="one-time-code" maxLength={6} autoFocus required value={f.totp} onChange={(e) => setF({ ...f, totp: e.target.value.replace(/\D/g, '') })} />
          </label>
        )}
        {err && <p className="my-3 rounded-md border-l-4 border-danger bg-[#F6E3E1] px-3 py-2 text-[#6d1f1a]" role="alert">{err}</p>}
        <WaterWaveButton type="submit" className="w-full" loading={busy}>{step === 'creds' ? 'Sign in' : 'Verify and sign in'}</WaterWaveButton>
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
    <Frame title="Request access" sub="A superadmin reviews every account before it can store anything." animateIn
      foot={<>Already approved? <Link to="/login">Sign in</Link></>}>
      {done ? <p className="my-3 rounded-md border-l-4 border-ok bg-[#DFEEE6] px-3 py-2 text-[#1c4631]">{done}</p> : (
        <form className="mt-8" onSubmit={submit}>
          <label className="mb-4 block font-medium">Full name<input className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2 text-ink focus:border-brass focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass" required minLength={2} autoComplete="name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
          <label className="mb-4 block font-medium">Email<input className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2 text-ink focus:border-brass focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass" type="email" required autoComplete="username" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></label>
          <label className="mb-4 block font-medium">Password
            <input className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2 text-ink focus:border-brass focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass" type="password" required minLength={12} autoComplete="new-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
            <small className="mt-1 block font-normal text-muted">12+ characters with upper and lower case, a number and a symbol.</small>
          </label>
          {err && <p className="my-3 rounded-md border-l-4 border-danger bg-[#F6E3E1] px-3 py-2 text-[#6d1f1a]" role="alert">{err}</p>}
          <WaterWaveButton type="submit" className="w-full" loading={busy}>Request access</WaterWaveButton>
        </form>
      )}
    </Frame>
  );
}
