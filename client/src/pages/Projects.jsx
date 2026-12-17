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
    <div className="page">
      <header className="page-head">
        <h1>Projects</h1>
        <button className="primary" onClick={() => setOpen(!open)}>{open ? 'Cancel' : 'New project'}</button>
      </header>

      {open && (
        <form className="panel inline" onSubmit={create}>
          <label>Project name<input required maxLength={80} autoFocus value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
          <label>Description<input maxLength={300} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></label>
          <button className="primary">Create project</button>
        </form>
      )}
      {err && <p className="msg err">{err}</p>}

      {list === null ? <p className="muted">Loading…</p> : list.length === 0 ? (
        <p className="empty">No projects yet. Create one, then add its .env files per environment.</p>
      ) : (
        <ul className="rows">
          {list.map((p) => (
            <li key={p.id}>
              <Link to={`/projects/${p.id}`}>
                <span className="r-name">{p.name}</span>
                <span className="r-desc">{p.description}</span>
                <span className="r-meta">{p.envs.length ? p.envs.map((e) => e.name).join(', ') : 'no env files'}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
