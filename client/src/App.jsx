import { Routes, Route, Navigate, NavLink, Outlet } from 'react-router-dom';
import { useAuth } from './auth.jsx';
import { Login, Register } from './pages/Auth.jsx';
import Projects from './pages/Projects.jsx';
import Project from './pages/Project.jsx';
import Security from './pages/Security.jsx';
import Admin from './pages/Admin.jsx';

function Shell() {
  const { user, logout } = useAuth();
  return (
    <div className="shell">
      <aside className="rail">
        <div className="brand">DevVault</div>
        <nav>
          <NavLink to="/" end>Projects</NavLink>
          <NavLink to="/security">Security</NavLink>
          {user.role === 'superadmin' && <NavLink to="/admin">Developers</NavLink>}
        </nav>
        <div className="who">
          <strong>{user.name}</strong>
          <small>{user.email}</small>
          <button className="link" onClick={logout}>Sign out</button>
        </div>
      </aside>
      <main><Outlet /></main>
    </div>
  );
}

function Guard() {
  const { user, ready } = useAuth();
  if (!ready) return <p className="boot">Unlocking…</p>;
  return user ? <Shell /> : <Navigate to="/login" replace />;
}

function Public({ children }) {
  const { user, ready } = useAuth();
  if (!ready) return <p className="boot">Unlocking…</p>;
  return user ? <Navigate to="/" replace /> : children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Public><Login /></Public>} />
      <Route path="/register" element={<Public><Register /></Public>} />
      <Route element={<Guard />}>
        <Route index element={<Projects />} />
        <Route path="projects/:id" element={<Project />} />
        <Route path="security" element={<Security />} />
        <Route path="admin" element={<Admin />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
