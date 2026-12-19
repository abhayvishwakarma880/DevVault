import { useCallback, useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import { api } from '../api.js';

const when = (d) => new Date(d).toLocaleString();

export default function Admin() {
  const { user } = useAuth();
  const [tab, setTab] = useState('pending');
  const [users, setUsers] = useState([]);
  const [logs, setLogs] = useState([]);
  const [err, setErr] = useState('');

  const load = useCallback(async () => {
    setErr('');
    try {
      if (tab === 'audit') setLogs((await api('/admin/audit')).logs);
      else setUsers((await api(`/admin/users${tab === 'all' ? '' : `?status=${tab}`}`)).users);
    } catch (e) { setErr(e.message); }
  }, [tab]);
  useEffect(() => { load(); }, [load]);

  if (user.role !== 'superadmin') return <Navigate to="/" replace />;

  const setStatus = async (id, status) => {
    try { await api(`/admin/users/${id}/status`, { method: 'PATCH', body: { status } }); load(); }
    catch (e) { setErr(e.message); }
  };

  return (
    <div className="w-full max-w-[70rem] px-[clamp(1rem,4vw,3rem)] py-8">
      <header className="mb-6 flex items-start justify-between gap-4"><h1 className="m-0 text-[1.9rem] leading-[1.15] tracking-tight">Developers</h1></header>
      <div className="mb-4 flex flex-wrap items-center gap-1">
        {[['pending', 'Waiting for approval'], ['approved', 'Approved'], ['suspended', 'Suspended'], ['rejected', 'Rejected'], ['all', 'Everyone'], ['audit', 'Activity log']].map(([k, label]) => (
          <button key={k} className={`rounded-t-md border px-3.5 py-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass ${tab === k ? 'border-ink bg-ink text-white' : 'border-line bg-panel text-ink'}`} onClick={() => setTab(k)}>{label}</button>
        ))}
      </div>
      {err && <p className="my-3 rounded-md border-l-4 border-danger bg-[#F6E3E1] px-3 py-2 text-[#6d1f1a]">{err}</p>}

      {tab === 'audit' ? (
        <div className="overflow-x-auto"><table className="w-full border-collapse">
          <thead><tr>{['Time', 'Who', 'Action', 'Target', 'IP'].map((head) => <th key={head} className="whitespace-nowrap border-b-2 border-ink px-2 py-2 text-left font-bold">{head}</th>)}</tr></thead>
          <tbody>{logs.map((l) => (
            <tr key={l._id}><td className="border-b border-line px-2 py-2 align-top">{when(l.createdAt)}</td><td className="border-b border-line px-2 py-2 align-top">{l.actorEmail || '-'}</td><td className="border-b border-line px-2 py-2 align-top"><code className="font-mono text-[.9em]">{l.action}</code></td><td className="border-b border-line px-2 py-2 align-top">{l.target || '-'}</td><td className="border-b border-line px-2 py-2 align-top">{l.ip}</td></tr>
          ))}</tbody>
        </table></div>
      ) : users.length === 0 ? <p className="rounded-lg border border-dashed border-line p-10 text-center text-muted">Nobody here.</p> : (
        <div className="overflow-x-auto"><table className="w-full border-collapse">
          <thead><tr>{['Developer', 'Status', '2FA', 'Projects', 'Registered', ''].map((head, i) => <th key={`${head}-${i}`} className="whitespace-nowrap border-b-2 border-ink px-2 py-2 text-left font-bold">{head}</th>)}</tr></thead>
          <tbody>{users.map((u) => (
            <tr key={u.id}>
              <td className="border-b border-line px-2 py-2 align-top"><strong>{u.name}</strong><br /><small>{u.email}</small></td>
              <td className="border-b border-line px-2 py-2 align-top"><span className={`rounded-full px-2 py-1 text-[.82rem] ${u.status === 'approved' ? 'bg-[#CFE6D9] text-[#1c4631]' : u.status === 'pending' ? 'bg-brass-soft text-[#5c4010]' : 'bg-[#EBCFCC] text-[#6d1f1a]'}`}>{u.status}</span></td>
              <td className="border-b border-line px-2 py-2 align-top">{u.twoFA ? 'On' : 'Off'}</td>
              <td className="border-b border-line px-2 py-2 align-top">{u.projects}</td>
              <td className="border-b border-line px-2 py-2 align-top">{when(u.createdAt)}</td>
              <td className="whitespace-nowrap border-b border-line px-2 py-2 text-right align-top [&>button+button]:ml-1">
                {u.status !== 'approved' && <button className="rounded-md border border-ink bg-ink px-3 py-1.5 text-white hover:border-brass hover:bg-brass focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass" onClick={() => setStatus(u.id, 'approved')}>Approve</button>}
                {u.status === 'pending' && <button className="rounded-md border border-[#dcb7b3] bg-panel px-3 py-1.5 text-danger hover:border-danger hover:bg-danger hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass" onClick={() => setStatus(u.id, 'rejected')}>Reject</button>}
                {u.status === 'approved' && <button className="rounded-md border border-[#dcb7b3] bg-panel px-3 py-1.5 text-danger hover:border-danger hover:bg-danger hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass" onClick={() => setStatus(u.id, 'suspended')}>Suspend</button>}
              </td>
            </tr>
          ))}</tbody>
        </table></div>
      )}
      <p className="mt-6 text-muted">You can approve and suspend developers, but the vault has no way to show you anyone else's env files.</p>
    </div>
  );
}
