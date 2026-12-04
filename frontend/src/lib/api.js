// src/lib/api.js
// One place that knows how to talk to the FastAPI backend.

import { UNAUTHORIZED_EVENT } from "../api/client";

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

export async function request(path, { signal, params, method = "GET", body } = {}) {
  const url = new URL(path, BASE_URL);
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null) {
        url.searchParams.set(key, String(value));
      }
    }
  }

  const headers = { Accept: "application/json" };
  const token = localStorage.getItem("token");
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers["Content-Type"] = "application/json";

  let response;
  try {
    response = await fetch(url, {
      signal,
      headers,
      method,
      ...(body !== undefined && { body: JSON.stringify(body) }),
    });
  } catch (error) {
    if (error.name === "AbortError") throw error; // not a failure; the caller cancelled
    throw new ApiError({
      kind: "network",
      message: "Could not reach the API. Is the backend running?",
      path,
    });
  }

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

  // 204 is the success shape for deletes and password changes: there is no
  // body to parse, and asking for one would throw.
  if (response.status === 204) return null;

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
export const getMemberAttritionRisk = (id, opts) =>
  request(`/members/${id}/attrition-risk`, opts);

export const getOverview = (opts) => request("/stats/overview", opts);
export const getByYear = (opts) => request("/stats/by-year", opts);
export const getBySpecialty = (opts) => request("/stats/by-specialty", opts);
export const getSkills = (limit, opts) =>
  request("/stats/skills", { ...opts, params: { limit } });
export const getMonthlyTrend = (opts) => request("/stats/monthly-trend", opts);

// Officer write access to the roster. Every one of these needs an officer JWT,
// which `request` attaches from localStorage like it does for the reads above.
const encode = (value) => encodeURIComponent(value);

export const createMember = (member, opts) =>
  request("/members", { ...opts, method: "POST", body: member });
export const updateMember = (id, changes, opts) =>
  request(`/members/${id}`, { ...opts, method: "PATCH", body: changes });
// Soft delete: the member is archived, not erased, and can be restored.
export const archiveMember = (id, opts) =>
  request(`/members/${id}`, { ...opts, method: "DELETE" });
export const restoreMember = (id, opts) =>
  request(`/members/${id}/restore`, { ...opts, method: "POST" });

export const addMemberSkills = (id, items, opts) =>
  request(`/members/${id}/skills`, { ...opts, method: "POST", body: { items } });
export const removeMemberSkill = (id, skill, opts) =>
  request(`/members/${id}/skills/${encode(skill)}`, { ...opts, method: "DELETE" });
export const addMemberCertifications = (id, items, opts) =>
  request(`/members/${id}/certifications`, { ...opts, method: "POST", body: { items } });
export const removeMemberCertification = (id, certification, opts) =>
  request(`/members/${id}/certifications/${encode(certification)}`, {
    ...opts,
    method: "DELETE",
  });

export const getMemberActivities = (id, opts) => request(`/members/${id}/activities`, opts);
export const addMemberActivity = (id, activity, opts) =>
  request(`/members/${id}/activities`, { ...opts, method: "POST", body: activity });
export const deleteMemberActivity = (id, activityId, opts) =>
  request(`/members/${id}/activities/${activityId}`, { ...opts, method: "DELETE" });

export const getMe = (opts) => request("/auth/me", opts);
export const changePassword = (currentPassword, newPassword, opts) =>
  request("/auth/change-password", {
    ...opts,
    method: "POST",
    body: { current_password: currentPassword, new_password: newPassword },
  });

// Officer-only: the member-to-member collaboration graph, as nodes/edges/summary.
// `minWeight` prunes weak ties; omit it to let the backend apply its own default
// (DEFAULT_MIN_WEIGHT in backend/app/collaboration_graph.py) rather than
// duplicating that constant here.
export const getCollaborationGraph = (minWeight, opts) =>
  request("/analytics/collaboration-graph", { ...opts, params: { min_weight: minWeight } });
