// Helper API: token admin di localStorage
const TOKEN_KEY = 'rt_token';

export function getToken() { return localStorage.getItem(TOKEN_KEY); }
export function setToken(t) { t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY); }

export async function api(path, { method = 'GET', body, form } = {}) {
  const headers = {};
  const t = getToken();
  if (t) headers.Authorization = `Bearer ${t}`;
  let payload;
  if (form) {
    payload = form; // FormData
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }
  const res = await fetch(`/api${path}`, { method, headers, body: payload });
  let data;
  try { data = await res.json(); } catch { data = {}; }
  // Token kedaluwarsa/ditolak -> buang, biar UI balik ke halaman login (bukan muter terus)
  if (res.status === 401 && t) {
    setToken(null);
    if (typeof window !== 'undefined' && window.location.pathname.startsWith('/admin')) {
      window.location.href = '/admin';
    }
  }
  if (!res.ok) throw new Error(data.error || `Error ${res.status}`);
  return data;
}

export function fotoUrl(foto) {
  return foto ? `/uploads/${foto}` : null;
}
