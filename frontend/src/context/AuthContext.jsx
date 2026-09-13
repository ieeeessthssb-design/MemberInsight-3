import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { UNAUTHORIZED_EVENT } from '../api/client';
import { isTokenExpired, msUntilExpiry } from '../lib/jwt';

const AuthContext = createContext(null);

// setTimeout overflows past 2^31-1 ms and fires immediately; tokens are far
// shorter-lived than that, but clamp so a long-lived one can't log out at once.
const MAX_TIMEOUT = 2 ** 31 - 1;

function readStoredToken() {
  const token = localStorage.getItem('token');
  if (!token) return null;
  if (isTokenExpired(token)) {
    localStorage.removeItem('token');
    return null;
  }
  return token;
}

export function AuthProvider({ children }) {
  // Lazy initial state: a stale token from a previous session is discarded on
  // load rather than leaving the UI "signed in" while every request 401s.
  const [token, setToken] = useState(readStoredToken);

  const logout = useCallback(() => {
    localStorage.removeItem('token');
    setToken(null);
  }, []);

  const saveToken = useCallback((newToken) => {
    localStorage.setItem('token', newToken);
    setToken(newToken);
  }, []);

  // Drop the token as soon as the API rejects it.
  useEffect(() => {
    window.addEventListener(UNAUTHORIZED_EVENT, logout);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, logout);
  }, [logout]);

  // Log out the moment the token expires, without waiting for a failed request.
  useEffect(() => {
    if (!token) return undefined;
    const timer = setTimeout(logout, Math.min(msUntilExpiry(token), MAX_TIMEOUT));
    return () => clearTimeout(timer);
  }, [token, logout]);

  const value = useMemo(
    () => ({ token, saveToken, logout, isAuthenticated: !!token }),
    [token, saveToken, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
