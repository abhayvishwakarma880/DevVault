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
    <div className="mb-5 rounded-lg border border-line bg-panel p-5">
      <textarea className="min-h-80 w-full resize-y rounded-md border border-line bg-white px-3 py-2 font-mono text-sm leading-relaxed focus:border-brass focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass" spellCheck={false} autoFocus value={draft} placeholder={'MONGO_URI=...\nJWT_SECRET=...'} onChange={(e) => setDraft(e.target.value)} />
      {err && <p className="my-3 rounded-md border-l-4 border-danger bg-[#F6E3E1] px-3 py-2 text-[#6d1f1a]">{err}</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        <button className="rounded-md border border-ink bg-ink px-3.5 py-2 text-white hover:border-brass hover:bg-brass focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass disabled:cursor-default disabled:opacity-55" disabled={busy} onClick={save}>Save encrypted</button>
        <button className="rounded-md border border-line bg-panel px-3.5 py-2 hover:border-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass" onClick={() => (isNew && plain === '' ? onGone() : setEditing(false))}>Cancel</button>
      </div>
    </div>
  );

  if (plain === null) return (
    <div className="mb-5 rounded-lg border border-line border-l-[5px] border-l-ink bg-panel p-5">
      <p>This file is encrypted. Revealing it is recorded in your activity log.</p>
      {err && <p className="my-3 rounded-md border-l-4 border-danger bg-[#F6E3E1] px-3 py-2 text-[#6d1f1a]">{err}</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        <button className="rounded-md border border-ink bg-ink px-3.5 py-2 text-white hover:border-brass hover:bg-brass focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass disabled:cursor-default disabled:opacity-55" disabled={busy} onClick={reveal}>Reveal {env}</button>
        <button className="rounded-md border border-[#dcb7b3] bg-panel px-3.5 py-2 text-danger hover:border-danger hover:bg-danger hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass" onClick={remove}>Delete file</button>
      </div>
    </div>
  );

  const rows = parse(plain);
  return (
    <div className="mb-5 rounded-lg border border-line border-l-[5px] border-l-brass bg-panel p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-4">
        <span className="text-muted">{rows.length} variables · hides in {left}s</span>
        <span className="mt-3 flex flex-wrap gap-2">
          <button className="rounded-md border border-line bg-panel px-3.5 py-2 hover:border-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass" onClick={() => navigator.clipboard.writeText(plain)}>Copy all</button>
          <button className="rounded-md border border-line bg-panel px-3.5 py-2 hover:border-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass" onClick={() => { setDraft(plain); setEditing(true); }}>Edit</button>
          <button className="rounded-md border border-line bg-panel px-3.5 py-2 hover:border-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass" onClick={hide}>Hide now</button>
        </span>
      </div>
      <div className="overflow-x-auto"><table className="w-full border-collapse"><tbody>
        {rows.map(([k, v], i) => (
          <tr key={i}>
            <th className="whitespace-nowrap border-b border-line px-2 py-2 text-left align-top font-mono font-medium">{k}</th>
            <td className="break-all border-b border-line px-2 py-2 align-top"><code className="font-mono text-[.9em] tracking-wide">{shown[i] ? v : '•'.repeat(Math.min(Math.max(v.length, 8), 24))}</code></td>
            <td className="whitespace-nowrap border-b border-line px-2 py-2 text-right align-top [&>button+button]:ml-1">
              <button className="rounded-md border border-line bg-panel px-2.5 py-1.5 text-sm hover:border-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass" onClick={() => setShown((s) => ({ ...s, [i]: !s[i] }))}>{shown[i] ? 'Hide' : 'Show'}</button>
              <button className="rounded-md border border-line bg-panel px-2.5 py-1.5 text-sm hover:border-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass" onClick={() => navigator.clipboard.writeText(v)}>Copy</button>
            </td>
          </tr>
        ))}
      </tbody></table></div>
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

  if (err && !p) return <div className="w-full max-w-[70rem] px-[clamp(1rem,4vw,3rem)] py-8"><p className="my-3 rounded-md border-l-4 border-danger bg-[#F6E3E1] px-3 py-2 text-[#6d1f1a]">{err}</p><Link className="text-brass" to="/">Back to projects</Link></div>;
  if (!p) return <div className="w-full max-w-[70rem] px-[clamp(1rem,4vw,3rem)] py-8"><p className="text-muted">Loading…</p></div>;

  const tabs = [...p.envs.map((e) => e.name), ...(draftEnv && !p.envs.some((e) => e.name === draftEnv) ? [draftEnv] : [])];
  const gone = () => { setDraftEnv(null); setActive(null); load().then(() => setActive(null)); };

  return (
    <div className="w-full max-w-[70rem] px-[clamp(1rem,4vw,3rem)] py-8">
      <Link to="/" className="mb-4 inline-block text-muted">All projects</Link>
      <header className="mb-6 flex items-start justify-between gap-4">
        <div><h1 className="m-0 text-[1.9rem] leading-[1.15] tracking-tight">{p.name}</h1>{p.description && <p className="mt-1 text-muted">{p.description}</p>}</div>
        <button className="rounded-md border border-[#dcb7b3] bg-panel px-3.5 py-2 text-danger hover:border-danger hover:bg-danger hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass" onClick={dropProject}>Delete project</button>
      </header>

      <div className="mb-4 flex flex-wrap items-center gap-1" role="tablist">
        {tabs.map((t) => (
          <button key={t} role="tab" aria-selected={active === t} className={`rounded-t-md border px-3.5 py-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass ${active === t ? 'border-ink bg-ink text-white' : 'border-line bg-panel text-ink'}`} onClick={() => setActive(t)}>{t}</button>
        ))}
        <form onSubmit={addEnv} className="ml-auto flex gap-1">
          <input className="my-0 w-44 rounded-md border border-line bg-white px-2.5 py-1.5 focus:border-brass focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass" placeholder="new environment" value={name} onChange={(e) => setName(e.target.value)} aria-label="New environment name" />
          <button className="rounded-md border border-line bg-panel px-3.5 py-2 hover:border-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass">Add</button>
        </form>
      </div>
      {err && <p className="my-3 rounded-md border-l-4 border-danger bg-[#F6E3E1] px-3 py-2 text-[#6d1f1a]">{err}</p>}

      {active
        ? <EnvViewer key={active} project={p} env={active} isNew={!p.envs.some((e) => e.name === active)} onChanged={load} onGone={gone} />
        : <p className="rounded-lg border border-dashed border-line p-10 text-center text-muted">Add an environment such as development or production, then paste your .env file.</p>}
    </div>
  );
}
