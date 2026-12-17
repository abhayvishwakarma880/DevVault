import { createContext, useContext, useEffect, useState } from 'react';
import { api, refresh, setToken } from './api.js';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => { refresh().then(setUser).finally(() => setReady(true)); }, []);

  const login = async (email, password, totp) => {
    const d = await api('/auth/login', { method: 'POST', body: { email, password, ...(totp ? { totp } : {}) } });
    if (d.twoFARequired) return { twoFARequired: true };
    setToken(d.accessToken);
    setUser(d.user);
    return {};
  };
  const logout = async () => {
    try { await api('/auth/logout', { method: 'POST' }); } catch { /* ignore */ }
    setToken(null); setUser(null);
  };
  const reload = async () => setUser((await api('/auth/me')).user);

  return <Ctx.Provider value={{ user, ready, login, logout, reload, setUser }}>{children}</Ctx.Provider>;
}
