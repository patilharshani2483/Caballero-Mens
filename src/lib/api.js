// Single source of truth for the backend location. A production build talks to
// /api on its own domain (Vercel); development uses the local server on :5000.
const DEFAULT_API = import.meta.env.PROD ? '/api' : 'http://localhost:5000/api';
export const API_URL = (import.meta.env.VITE_API_URL || DEFAULT_API).replace(/\/$/, '');
export const API_ORIGIN = API_URL.replace(/\/api$/, '');

// Uploaded images are stored with an absolute localhost URL; re-point them at
// the configured backend so they also work once deployed.
export const assetUrl = (url) => {
  if (!url) return '';
  if (url.startsWith('http://localhost:5000')) return url.replace('http://localhost:5000', API_ORIGIN);
  if (url.startsWith('/uploads')) return `${API_ORIGIN}${url}`;
  return url;
};

// Sign-in tokens issued by the server; sent with every API request.
export const TOKEN_KEYS = { admin: 'caballero_admin_token', user: 'caballero_user_token' };
export const authHeaders = () => {
  const out = {};
  const admin = localStorage.getItem(TOKEN_KEYS.admin);
  const user = localStorage.getItem(TOKEN_KEYS.user);
  if (admin) out['X-Admin-Token'] = admin;
  if (user) out['X-User-Token'] = user;
  return out;
};

// Admin-panel requests: send the admin token; an expired sign-in ends the session.
export const ADMIN_EXPIRED_EVENT = 'caballero:admin-expired';
export async function adminFetch(path, init = {}) {
  const res = await fetch(`${API_URL}${path}`, { ...init, headers: { ...authHeaders(), ...(init.headers || {}) } });
  if (res.status === 401) window.dispatchEvent(new Event(ADMIN_EXPIRED_EVENT));
  return res;
}

export async function apiFetch(path, { method = 'GET', body, headers } = {}) {
  const isForm = typeof FormData !== 'undefined' && body instanceof FormData;
  const auth = authHeaders();
  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers: isForm || !body ? { ...auth, ...headers } : { 'Content-Type': 'application/json', ...auth, ...headers },
    body: isForm ? body : body ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try { data = await res.json(); } catch { data = null; }
  if (!res.ok && data && data.success === undefined) data.success = false;
  return data ?? { success: false, message: `Request failed (${res.status})` };
}
