// Minimal JWT payload reader. The signature is verified server-side; this only
// reads `exp` so the UI can log out instead of firing doomed requests.
export function decodeJwt(token) {
  try {
    const payload = token.split('.')[1];
    if (!payload) return null;
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(base64));
  } catch {
    return null;
  }
}

export function isTokenExpired(token) {
  const payload = decodeJwt(token);
  if (!payload || typeof payload.exp !== 'number') return true;
  return payload.exp * 1000 <= Date.now();
}

/** Milliseconds until the token expires; 0 if already expired or unreadable. */
export function msUntilExpiry(token) {
  const payload = decodeJwt(token);
  if (!payload || typeof payload.exp !== 'number') return 0;
  return Math.max(0, payload.exp * 1000 - Date.now());
}
