// Thin API client. All requests include the session cookie (same-origin in
// production; credentials:'include' covers the dev proxy / cross-origin case).
const opts = { credentials: 'include' };

async function json(url, init) {
  const res = await fetch(url, { ...opts, ...init });
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const body = await res.json();
      if (body?.error) message = body.error;
    } catch {
      /* ignore */
    }
    const err = new Error(message);
    err.status = res.status;
    throw err;
  }
  return res.json();
}

export const api = {
  session: () => json('/api/session'),
  info: () => json('/api/info'),
  login: (password) =>
    json('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    }),
  logout: () => json('/api/logout', { method: 'POST' }),
  list: (path = '') => json(`/api/list?path=${encodeURIComponent(path)}`),
  search: (q, path = '') =>
    json(`/api/search?q=${encodeURIComponent(q)}&path=${encodeURIComponent(path)}`),
  meta: (path) => json(`/api/meta?path=${encodeURIComponent(path)}`),
  text: (path) => json(`/api/text?path=${encodeURIComponent(path)}`),
};

// Direct URLs used by <img>/<video>/<audio>/<iframe> elements.
export const fileUrl = (path) => `/api/file?path=${encodeURIComponent(path)}`;
export const downloadUrl = (path) => `/api/file?path=${encodeURIComponent(path)}&download=1`;
export const thumbUrl = (path) => `/api/thumb?path=${encodeURIComponent(path)}`;
