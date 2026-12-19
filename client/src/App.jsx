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
    <div className="grid min-h-screen grid-cols-1 md:grid-cols-[230px_minmax(0,1fr)]">
      <aside className="flex flex-row flex-wrap items-center gap-4 border-b-4 border-brass bg-rail p-3 text-[#DCE5E2] md:flex-col md:items-stretch md:gap-8 md:border-b-0 md:border-r-4 md:p-6">
        <div className="text-xl font-bold tracking-wide">DevVault</div>
        <nav className="flex flex-row gap-1 md:flex-col">
          <NavLink to="/" end className={({ isActive }) => `rounded-md px-3 py-2 text-[#C9D6D3] no-underline hover:bg-[#22363C] ${isActive ? 'bg-[#22363C] text-white shadow-[inset_3px_0_0_#8F6414]' : ''}`}>Projects</NavLink>
          <NavLink to="/security" className={({ isActive }) => `rounded-md px-3 py-2 text-[#C9D6D3] no-underline hover:bg-[#22363C] ${isActive ? 'bg-[#22363C] text-white shadow-[inset_3px_0_0_#8F6414]' : ''}`}>Security</NavLink>
          {user.role === 'superadmin' && <NavLink to="/admin" className={({ isActive }) => `rounded-md px-3 py-2 text-[#C9D6D3] no-underline hover:bg-[#22363C] ${isActive ? 'bg-[#22363C] text-white shadow-[inset_3px_0_0_#8F6414]' : ''}`}>Developers</NavLink>}
        </nav>
        <div className="ml-auto flex flex-col gap-1 break-words text-right text-sm md:mt-auto md:ml-0 md:text-left">
          <strong>{user.name}</strong>
          <small className="text-[#8FA29E]">{user.email}</small>
          <button className="border-0 bg-transparent p-0 text-left text-[#C9D6D3] underline" onClick={logout}>Sign out</button>
        </div>
      </aside>
      <main className="min-w-0"><Outlet /></main>
    </div>
  );
}

function Guard() {
  const { user, ready } = useAuth();
  if (!ready) return <p className="p-12 text-center text-muted">Unlocking…</p>;
  return user ? <Shell /> : <Navigate to="/login" replace />;
}

function Public({ children }) {
  const { user, ready } = useAuth();
  if (!ready) return <p className="p-12 text-center text-muted">Unlocking…</p>;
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
