import { apiFetch } from './client';

// authenticated: false — no token exists yet, and a 401 here means bad
// credentials, not an expired session.
export async function signup(email, password, signupCode) {
  return apiFetch('/auth/signup', {
    method: 'POST',
    body: JSON.stringify({ email, password, signup_code: signupCode }),
    authenticated: false,
  });
}

export async function login(email, password) {
  return apiFetch('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
    authenticated: false,
  });
}
