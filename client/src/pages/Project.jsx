import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { api } from '../api.js';

const parse = (t) => t.split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'))
  .map((l) => { const i = l.indexOf('='); return i < 0 ? null : [l.slice(0, i).replace(/^export\s+/, ''), l.slice(i + 1)]; })
  .filter(Boolean);

function EnvViewer({ project, env, isNew, onChanged, onGone }) {
  const [plain, setPlain] = useState(isNew ? '' : null);
  const [editing, setEditing] = useState(isNew);
  const [draft, setDraft] = useState('');
  const [shown, setShown] = useState({});
  const [left, setLeft] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const base = `/projects/${project.id}/envs/${env}`;

  const hide = () => { setPlain(null); setShown({}); setLeft(null); };

  // Plain text never stays in memory for long: auto-hide after 60 seconds.
  useEffect(() => {
    if (plain === null || editing) { setLeft(null); return; }
    const end = Date.now() + 60000;
    setLeft(60);
    const t = setInterval(() => {
      const s = Math.ceil((end - Date.now()) / 1000);
      if (s <= 0) hide(); else setLeft(s);
    }, 1000);
    return () => clearInterval(t);
  }, [plain, editing]);

  const reveal = async () => {
    setBusy(true); setErr('');
    try { setPlain((await api(base)).content); } catch (e) { setErr(e.message); }
    setBusy(false);
  };
  const save = async () => {
    setBusy(true); setErr('');
    try { await api(base, { method: 'PUT', body: { content: draft } }); setPlain(draft); setEditing(false); onChanged(); }
    catch (e) { setErr(e.message); }
    setBusy(false);
  };
  const remove = async () => {
    if (!window.confirm(`Delete the "${env}" env file? This cannot be undone.`)) return;
    try { await api(base, { method: 'DELETE' }); onGone(); } catch (e) { setErr(e.message); }
  };

  if (editing) return (
    <div className="panel">
      <textarea className="editor" spellCheck={false} autoFocus value={draft} placeholder={'MONGO_URI=...\nJWT_SECRET=...'} onChange={(e) => setDraft(e.target.value)} />
      {err && <p className="msg err">{err}</p>}
      <div className="btns">
        <button className="primary" disabled={busy} onClick={save}>Save encrypted</button>
        <button onClick={() => (isNew && plain === '' ? onGone() : setEditing(false))}>Cancel</button>
      </div>
    </div>
  );

  if (plain === null) return (
    <div className="panel locked">
      <p>This file is encrypted. Revealing it is recorded in your activity log.</p>
      {err && <p className="msg err">{err}</p>}
      <div className="btns">
        <button className="primary" disabled={busy} onClick={reveal}>Reveal {env}</button>
        <button className="danger" onClick={remove}>Delete file</button>
      </div>
    </div>
  );

  const rows = parse(plain);
  return (
    <div className="panel open">
      <div className="bar">
        <span className="muted">{rows.length} variables · hides in {left}s</span>
        <span className="btns">
          <button onClick={() => navigator.clipboard.writeText(plain)}>Copy all</button>
          <button onClick={() => { setDraft(plain); setEditing(true); }}>Edit</button>
          <button onClick={hide}>Hide now</button>
        </span>
      </div>
      <table className="env"><tbody>
        {rows.map(([k, v], i) => (
          <tr key={i}>
            <th>{k}</th>
            <td><code>{shown[i] ? v : '•'.repeat(Math.min(Math.max(v.length, 8), 24))}</code></td>
            <td className="acts">
              <button onClick={() => setShown((s) => ({ ...s, [i]: !s[i] }))}>{shown[i] ? 'Hide' : 'Show'}</button>
              <button onClick={() => navigator.clipboard.writeText(v)}>Copy</button>
            </td>
          </tr>
        ))}
      </tbody></table>
    </div>
  );
}

export default function Project() {
  const { id } = useParams();
  const nav = useNavigate();
  const [p, setP] = useState(null);
  const [active, setActive] = useState(null);
  const [draftEnv, setDraftEnv] = useState(null);
  const [name, setName] = useState('');
  const [err, setErr] = useState('');

  const load = useCallback(() => api(`/projects/${id}`).then((d) => {
    setP(d.project);
    setActive((a) => a ?? d.project.envs[0]?.name ?? null);
  }).catch((e) => setErr(e.message)), [id]);
  useEffect(() => { load(); }, [load]);

  const addEnv = (e) => {
    e.preventDefault();
    const n = name.trim().toLowerCase();
    if (!/^[a-z0-9_-]{1,30}$/.test(n)) return setErr('Environment name: a-z, 0-9, - or _ (max 30)');
    if (p.envs.some((x) => x.name === n)) return setErr('That environment already exists');
    setErr(''); setDraftEnv(n); setActive(n); setName('');
  };
  const dropProject = async () => {
    if (!window.confirm(`Delete project "${p.name}" and all its env files?`)) return;
    await api(`/projects/${id}`, { method: 'DELETE' }); nav('/');
  };

  if (err && !p) return <div className="page"><p className="msg err">{err}</p><Link to="/">Back to projects</Link></div>;
  if (!p) return <div className="page"><p className="muted">Loading…</p></div>;

  const tabs = [...p.envs.map((e) => e.name), ...(draftEnv && !p.envs.some((e) => e.name === draftEnv) ? [draftEnv] : [])];
  const gone = () => { setDraftEnv(null); setActive(null); load().then(() => setActive(null)); };

  return (
    <div className="page">
      <Link to="/" className="back">All projects</Link>
      <header className="page-head">
        <div><h1>{p.name}</h1>{p.description && <p className="sub">{p.description}</p>}</div>
        <button className="danger" onClick={dropProject}>Delete project</button>
      </header>

      <div className="tabs" role="tablist">
        {tabs.map((t) => (
          <button key={t} role="tab" aria-selected={active === t} className={active === t ? 'on' : ''} onClick={() => setActive(t)}>{t}</button>
        ))}
        <form onSubmit={addEnv} className="addenv">
          <input placeholder="new environment" value={name} onChange={(e) => setName(e.target.value)} aria-label="New environment name" />
          <button>Add</button>
        </form>
      </div>
      {err && <p className="msg err">{err}</p>}

      {active
        ? <EnvViewer key={active} project={p} env={active} isNew={!p.envs.some((e) => e.name === active)} onChanged={load} onGone={gone} />
        : <p className="empty">Add an environment such as development or production, then paste your .env file.</p>}
    </div>
  );
}
