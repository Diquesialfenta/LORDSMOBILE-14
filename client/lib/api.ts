export async function apiFetch(path: string, opts: RequestInit = {}) {
  const token = localStorage.getItem('admin_token');
  const headers: Record<string,string> = {
    ...(opts.headers as Record<string,string> || {}),
  };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const bases = [
    '', // relative /api
    '/.netlify/functions', // Netlify functions fallback
    typeof window !== 'undefined' ? window.location.origin : '' // absolute origin
  ].filter(Boolean);

  const normalizePath = (p: string) => (p.startsWith('/') ? p : `/${p}`);

  let lastError: any = null;
  for (const base of bases) {
    const p = normalizePath(path);
    const url = base
      ? (() => {
          try {
            return new URL(`/api${p}`, base).toString();
          } catch {
            const b = (base as string).replace(/\/$/, '');
            return `${b}/api${p}`;
          }
        })()
      : `/api${p}`;
    try {
      const res = await fetch(url, { credentials: 'same-origin', ...opts, headers });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        try { console.error('apiFetch non-ok response', { url, status: res.status, body }); } catch(_){}
        throw body;
      }
      return body;
    } catch (err) {
      try { console.error('apiFetch attempt failed', { url, err, lastErrorKeys: Object.getOwnPropertyNames(err || {}) }); } catch (_) { console.error('apiFetch attempt failed', err); }
      lastError = err;
      // try next
    }
  }

  try { console.error('apiFetch final error', lastError); } catch(_){}
  throw lastError || new Error('Network error');
}
