// The access token lives only in memory (never localStorage), so XSS cannot read it from storage.
// The refresh token is an httpOnly cookie that JavaScript cannot see.
let accessToken = null;
let refreshing = null;

export const setToken = (t) => { accessToken = t; };

async function raw(path, { method = 'GET', body } = {}) {
  const res = await fetch('/api' + path, {
    method,
    credentials: 'include',
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try { data = await res.json(); } catch { /* empty body */ }
  return { res, data };
}

// One refresh at a time, so parallel requests never replay the same rotating token.
export function refresh() {
  if (!refreshing) {
    refreshing = raw('/auth/refresh', { method: 'POST' })
      .then(({ res, data }) => {
        if (!res.ok) { accessToken = null; return null; }
        accessToken = data.accessToken;
        return data.user;
      })
      .finally(() => { refreshing = null; });
  }
  return refreshing;
}

export async function api(path, opts) {
  let { res, data } = await raw(path, opts);
  if (res.status === 401 && !path.startsWith('/auth/login') && !path.startsWith('/auth/refresh')) {
    if (await refresh()) ({ res, data } = await raw(path, opts));
  }
  if (!res.ok) {
    const err = new Error(data?.error || 'Request failed');
    err.status = res.status; err.data = data;
    throw err;
  }
  return data;
}
