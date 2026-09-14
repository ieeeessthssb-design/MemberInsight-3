// src/lib/api.js
// One place that knows how to talk to the FastAPI backend.
import { UNAUTHORIZED_EVENT } from "../api/client.js";

const BASE_URL = import.meta.env.VITE_API_BASE_URL;

if (!BASE_URL) {
  throw new Error(
    "VITE_API_BASE_URL is not set. Create a .env file at the frontend root " +
      "with VITE_API_BASE_URL=http://localhost:8000 and restart `npm run dev`."
  );
}


// Error handling
export class ApiError extends Error {
  constructor({ message, kind, status = null, path }) {
    super(message);
    this.name = "ApiError";
    this.kind = kind; // "network" | "http" | "parse"
    this.status = status; // HTTP status, or null when the request never landed
    this.path = path;
  }
}

// Turn FastAPI's error body into one readable sentence.
function describeHttpError(status, body, path) {
  if (status === 404) return `Not found: ${path}`;
  if (status === 422) return `The server rejected the request as malformed: ${path}`;
  if (typeof body?.detail === "string") return body.detail;
  if (status >= 500) return `The server failed while handling ${path} (${status}).`;
  return `Request to ${path} failed with status ${status}.`;
}

export async function request(path, { signal, params } = {}) {
  const url = new URL(path, BASE_URL);
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null) {
        url.searchParams.set(key, String(value));
      }
    }
  }

  // Every /members and /stats endpoint is officer-only.
  const headers = { Accept: "application/json" };
  const token = localStorage.getItem("token");
  if (token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(url, { signal, headers });
  } catch (error) {
    if (error.name === "AbortError") throw error; // not a failure; the caller cancelled
    throw new ApiError({
      kind: "network",
      message: "Could not reach the API. Is the backend running?",
      path,
    });
  }

  // Same contract as api/client.js: a rejected token ends the session.
  if (response.status === 401) {
    window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
  }

  if (!response.ok) {
    let body = null;
    try {
      body = await response.json();
    } catch {
      body = null;
    }
    throw new ApiError({
      kind: "http",
      status: response.status,
      message: describeHttpError(response.status, body, path),
      path,
    });
  }

  try {
    return await response.json();
  } catch {
    throw new ApiError({
      kind: "parse",
      status: response.status,
      message: `The API returned a body that is not valid JSON: ${path}`,
      path,
    });
  }
}

// One named function per endpoint in the contract.
export const getHealth = (opts) => request("/health", opts);
export const getDbHealth = (opts) => request("/health/db", opts);

export const getMembers = (opts) => request("/members", opts);
export const getMember = (id, opts) => request(`/members/${id}`, opts);
export const getMemberScore = (id, opts) => request(`/members/${id}/score`, opts);

export const getOverview = (opts) => request("/stats/overview", opts);
export const getByYear = (opts) => request("/stats/by-year", opts);
export const getBySpecialty = (opts) => request("/stats/by-specialty", opts);
export const getSkills = (limit, opts) =>
  request("/stats/skills", { ...opts, params: { limit } });
export const getMonthlyTrend = (opts) => request("/stats/monthly-trend", opts);