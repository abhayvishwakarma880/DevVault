import { useState } from 'react';
import { useAuth } from '../auth.jsx';
import { api, setToken } from '../api.js';

export default function Security() {
  const { user, reload, setUser } = useAuth();
  const [setup, setSetup] = useState(null);
  const [code, setCode] = useState('');
  const [pw, setPw] = useState({ current: '', next: '' });
  const [off, setOff] = useState({ password: '', code: '' });
  const [msg, setMsg] = useState({});

  const run = async (key, fn) => {
    setMsg((m) => ({ ...m, [key]: '' }));
    try { await fn(); } catch (e) { setMsg((m) => ({ ...m, [key]: e.message })); }
  };

  return (
    <div className="w-full max-w-[46rem] px-[clamp(1rem,4vw,3rem)] py-8">
      <header className="mb-6 flex items-start justify-between gap-4"><h1 className="m-0 text-[1.9rem] leading-[1.15] tracking-tight">Security</h1></header>

      <section className="mb-5 rounded-lg border border-line bg-panel p-5">
        <h2 className="mb-2 text-lg">Two-factor authentication</h2>
        {user.twoFA ? (<>
          <p className="my-3 rounded-md border-l-4 border-ok bg-[#DFEEE6] px-3 py-2 text-[#1c4631]">On. A code from your authenticator app is required at every sign-in.</p>
          <p className="text-muted">To turn it off, confirm your password and a current code.</p>
          <div className="flex flex-wrap items-end gap-4">
            <label className="mb-0 min-w-[12rem] flex-1 font-medium">Password<input className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2 focus:border-brass focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass" type="password" value={off.password} onChange={(e) => setOff({ ...off, password: e.target.value })} /></label>
            <label className="mb-0 min-w-[12rem] flex-1 font-medium">Code<input className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2 focus:border-brass focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass" inputMode="numeric" maxLength={6} value={off.code} onChange={(e) => setOff({ ...off, code: e.target.value })} /></label>
            <button className="rounded-md border border-[#dcb7b3] bg-panel px-3.5 py-2 text-danger hover:border-danger hover:bg-danger hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass" onClick={() => run('off', async () => { setUser((await api('/auth/2fa/disable', { method: 'POST', body: off })).user); setOff({ password: '', code: '' }); })}>Turn off</button>
          </div>
        </>) : setup ? (<>
          <p>Scan this with Google Authenticator, Authy or 1Password, then enter the 6-digit code.</p>
          <img src={setup.qr} alt="QR code for authenticator app" width="180" height="180" />
          <p className="text-muted">Can't scan? Enter this key manually: <code className="font-mono text-[.9em]">{setup.secret}</code></p>
          <div className="flex flex-wrap items-end gap-4">
            <label className="mb-0 min-w-[12rem] flex-1 font-medium">Code<input className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2 focus:border-brass focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass" inputMode="numeric" maxLength={6} value={code} onChange={(e) => setCode(e.target.value)} /></label>
            <button className="rounded-md border border-ink bg-ink px-3.5 py-2 text-white hover:border-brass hover:bg-brass focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass" onClick={() => run('2fa', async () => { setUser((await api('/auth/2fa/enable', { method: 'POST', body: { code } })).user); setSetup(null); setCode(''); })}>Turn on</button>
          </div>
        </>) : (<>
          <p className="text-muted">Off. Strongly recommended, and required for the superadmin panel in production.</p>
          <button className="rounded-md border border-ink bg-ink px-3.5 py-2 text-white hover:border-brass hover:bg-brass focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass" onClick={() => run('2fa', async () => setSetup(await api('/auth/2fa/setup', { method: 'POST' })))}>Set up two-factor</button>
        </>)}
        {(msg['2fa'] || msg.off) && <p className="my-3 rounded-md border-l-4 border-danger bg-[#F6E3E1] px-3 py-2 text-[#6d1f1a]">{msg['2fa'] || msg.off}</p>}
      </section>

      <section className="mb-5 rounded-lg border border-line bg-panel p-5">
        <h2 className="mb-2 text-lg">Change password</h2>
        <p className="text-muted">All other devices are signed out when you change it.</p>
        <div className="flex flex-wrap items-end gap-4">
          <label className="mb-0 min-w-[12rem] flex-1 font-medium">Current password<input className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2 focus:border-brass focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass" type="password" autoComplete="current-password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} /></label>
          <label className="mb-0 min-w-[12rem] flex-1 font-medium">New password<input className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2 focus:border-brass focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass" type="password" autoComplete="new-password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} /></label>
          <button className="rounded-md border border-ink bg-ink px-3.5 py-2 text-white hover:border-brass hover:bg-brass focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass" onClick={() => run('pw', async () => { await api('/auth/password', { method: 'POST', body: pw }); setToken(null); setUser(null); })}>Change password</button>
        </div>
        {msg.pw && <p className="my-3 rounded-md border-l-4 border-danger bg-[#F6E3E1] px-3 py-2 text-[#6d1f1a]">{msg.pw}</p>}
      </section>
    </div>
  );
}
