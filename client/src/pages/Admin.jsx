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
    <div className="page">
      <header className="page-head"><h1>Developers</h1></header>
      <div className="tabs">
        {[['pending', 'Waiting for approval'], ['approved', 'Approved'], ['suspended', 'Suspended'], ['rejected', 'Rejected'], ['all', 'Everyone'], ['audit', 'Activity log']].map(([k, label]) => (
          <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{label}</button>
        ))}
      </div>
      {err && <p className="msg err">{err}</p>}

      {tab === 'audit' ? (
        <div className="scroll"><table className="grid">
          <thead><tr><th>Time</th><th>Who</th><th>Action</th><th>Target</th><th>IP</th></tr></thead>
          <tbody>{logs.map((l) => (
            <tr key={l._id}><td>{when(l.createdAt)}</td><td>{l.actorEmail || '-'}</td><td><code>{l.action}</code></td><td>{l.target || '-'}</td><td>{l.ip}</td></tr>
          ))}</tbody>
        </table></div>
      ) : users.length === 0 ? <p className="empty">Nobody here.</p> : (
        <div className="scroll"><table className="grid">
          <thead><tr><th>Developer</th><th>Status</th><th>2FA</th><th>Projects</th><th>Registered</th><th></th></tr></thead>
          <tbody>{users.map((u) => (
            <tr key={u.id}>
              <td><strong>{u.name}</strong><br /><small>{u.email}</small></td>
              <td><span className={`tag ${u.status}`}>{u.status}</span></td>
              <td>{u.twoFA ? 'On' : 'Off'}</td>
              <td>{u.projects}</td>
              <td>{when(u.createdAt)}</td>
              <td className="acts">
                {u.status !== 'approved' && <button className="primary" onClick={() => setStatus(u.id, 'approved')}>Approve</button>}
                {u.status === 'pending' && <button className="danger" onClick={() => setStatus(u.id, 'rejected')}>Reject</button>}
                {u.status === 'approved' && <button className="danger" onClick={() => setStatus(u.id, 'suspended')}>Suspend</button>}
              </td>
            </tr>
          ))}</tbody>
        </table></div>
      )}
      <p className="muted note">You can approve and suspend developers, but the vault has no way to show you anyone else's env files.</p>
    </div>
  );
}
