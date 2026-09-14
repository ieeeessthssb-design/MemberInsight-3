const API_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000';

/** Fired when the API rejects our token, so AuthContext can drop it. */
export const UNAUTHORIZED_EVENT = 'auth:unauthorized';

/** FastAPI returns `detail` as a string, or as a list of objects for 422s. */
function detailToMessage(detail) {
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail)) {
    return detail.map((d) => d?.msg).filter(Boolean).join('; ');
  }
  return '';
}

/**
 * fetch wrapper that attaches the bearer token.
 *
 * Pass { authenticated: false } for login/signup: those legitimately return 401
 * for a bad password, which must surface as "Incorrect email or password"
 * rather than being mistaken for an expired session.
 */
export async function apiFetch(path, { authenticated = true, headers, ...options } = {}) {
  const requestHeaders = { 'Content-Type': 'application/json', ...headers };

  if (authenticated) {
    const token = localStorage.getItem('token');
    if (token) requestHeaders.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_URL}${path}`, { ...options, headers: requestHeaders });

  if (res.status === 401 && authenticated) {
    window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
    throw new Error('Your session has expired. Please sign in again.');
  }

  if (!res.ok) {
    let detail = '';
    try {
      detail = detailToMessage((await res.json()).detail);
    } catch {
      // non-JSON error body; fall through to the status-code message
    }
    throw new Error(detail || `Request failed (${res.status})`);
  }

  return res.json();
}
