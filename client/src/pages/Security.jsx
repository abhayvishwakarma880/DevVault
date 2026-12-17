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
    <div className="page narrow">
      <header className="page-head"><h1>Security</h1></header>

      <section className="panel">
        <h2>Two-factor authentication</h2>
        {user.twoFA ? (<>
          <p className="msg ok">On. A code from your authenticator app is required at every sign-in.</p>
          <p className="muted">To turn it off, confirm your password and a current code.</p>
          <div className="inline">
            <label>Password<input type="password" value={off.password} onChange={(e) => setOff({ ...off, password: e.target.value })} /></label>
            <label>Code<input inputMode="numeric" maxLength={6} value={off.code} onChange={(e) => setOff({ ...off, code: e.target.value })} /></label>
            <button className="danger" onClick={() => run('off', async () => { setUser((await api('/auth/2fa/disable', { method: 'POST', body: off })).user); setOff({ password: '', code: '' }); })}>Turn off</button>
          </div>
        </>) : setup ? (<>
          <p>Scan this with Google Authenticator, Authy or 1Password, then enter the 6-digit code.</p>
          <img src={setup.qr} alt="QR code for authenticator app" width="180" height="180" />
          <p className="muted">Can't scan? Enter this key manually: <code>{setup.secret}</code></p>
          <div className="inline">
            <label>Code<input inputMode="numeric" maxLength={6} value={code} onChange={(e) => setCode(e.target.value)} /></label>
            <button className="primary" onClick={() => run('2fa', async () => { setUser((await api('/auth/2fa/enable', { method: 'POST', body: { code } })).user); setSetup(null); setCode(''); })}>Turn on</button>
          </div>
        </>) : (<>
          <p className="muted">Off. Strongly recommended, and required for the superadmin panel in production.</p>
          <button className="primary" onClick={() => run('2fa', async () => setSetup(await api('/auth/2fa/setup', { method: 'POST' })))}>Set up two-factor</button>
        </>)}
        {(msg['2fa'] || msg.off) && <p className="msg err">{msg['2fa'] || msg.off}</p>}
      </section>

      <section className="panel">
        <h2>Change password</h2>
        <p className="muted">All other devices are signed out when you change it.</p>
        <div className="inline">
          <label>Current password<input type="password" autoComplete="current-password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} /></label>
          <label>New password<input type="password" autoComplete="new-password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} /></label>
          <button className="primary" onClick={() => run('pw', async () => { await api('/auth/password', { method: 'POST', body: pw }); setToken(null); setUser(null); })}>Change password</button>
        </div>
        {msg.pw && <p className="msg err">{msg.pw}</p>}
      </section>
    </div>
  );
}
