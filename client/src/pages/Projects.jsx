import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';

export default function Projects() {
  const [list, setList] = useState(null);
  const [f, setF] = useState({ name: '', description: '' });
  const [err, setErr] = useState('');
  const [open, setOpen] = useState(false);

  const load = () => api('/projects').then((d) => setList(d.projects)).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, []);

  const create = async (e) => {
    e.preventDefault(); setErr('');
    try { await api('/projects', { method: 'POST', body: f }); setF({ name: '', description: '' }); setOpen(false); load(); }
    catch (ex) { setErr(ex.message); }
  };

  return (
    <div className="w-full max-w-[70rem] px-[clamp(1rem,4vw,3rem)] py-8">
      <header className="mb-6 flex items-start justify-between gap-4">
        <h1 className="m-0 text-[1.9rem] leading-[1.15] tracking-tight">Projects</h1>
        <button className="rounded-md border border-ink bg-ink px-3.5 py-2 text-white hover:border-brass hover:bg-brass focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass" onClick={() => setOpen(!open)}>{open ? 'Cancel' : 'New project'}</button>
      </header>

      {open && (
        <form className="mb-5 flex flex-wrap items-end gap-4 rounded-lg border border-line bg-panel p-5" onSubmit={create}>
          <label className="mb-0 min-w-[12rem] flex-1 font-medium">Project name<input className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2 focus:border-brass focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass" required maxLength={80} autoFocus value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
          <label className="mb-0 min-w-[12rem] flex-1 font-medium">Description<input className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2 focus:border-brass focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass" maxLength={300} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></label>
          <button className="rounded-md border border-ink bg-ink px-3.5 py-2 text-white hover:border-brass hover:bg-brass focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass">Create project</button>
        </form>
      )}
      {err && <p className="my-3 rounded-md border-l-4 border-danger bg-[#F6E3E1] px-3 py-2 text-[#6d1f1a]">{err}</p>}

      {list === null ? <p className="text-muted">Loading…</p> : list.length === 0 ? (
        <p className="rounded-lg border border-dashed border-line p-10 text-center text-muted">No projects yet. Create one, then add its .env files per environment.</p>
      ) : (
        <ul className="m-0 list-none border-t border-line p-0">
          {list.map((p) => (
            <li key={p.id}>
              <Link className="grid grid-cols-1 gap-4 border-b border-line px-2 py-4 text-inherit no-underline hover:bg-brass-soft md:grid-cols-[minmax(8rem,1fr)_2fr_1.2fr]" to={`/projects/${p.id}`}>
                <span className="font-bold">{p.name}</span>
                <span className="text-muted">{p.description}</span>
                <span className="break-words font-mono text-sm text-muted">{p.envs.length ? p.envs.map((e) => e.name).join(', ') : 'no env files'}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
