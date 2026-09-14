import { apiFetch } from './client';

// No trailing slash: FastAPI would 307-redirect '/members/', and a CORS
// preflight cannot follow a redirect.
export async function fetchMembers() {
  return apiFetch('/members');
}
