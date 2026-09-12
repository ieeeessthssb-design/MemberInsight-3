import { apiFetch } from './client';

export async function fetchMembers() {
  return apiFetch('/members/');
}
