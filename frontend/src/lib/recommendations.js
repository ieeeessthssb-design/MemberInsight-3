// src/lib/recommendations.js
// Rule-based suggestions derived from a member profile the page already has.
// No network calls: everything here is a pure function of its arguments.

// Counts a field that may arrive as an array, as a number, or as null.
// The CSV pipeline emits null (from pandas NaN) where an empty list was meant.
export function countOf(value) {
  if (Array.isArray(value)) return value.length;
  if (typeof value === "number" && Number.isFinite(value)) return value;
  return 0;
}

// Reads a field that may arrive as an array, a null, or something unusable.
// Always returns an array of trimmed, non-empty strings.
export function listOf(value) {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item) => typeof item === "string")
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

// Whole-month gap between an ISO date string and a Date, computed from the
// string parts. Parsing "YYYY-MM-DD" with new Date() treats it as UTC, which
// shifts the day backwards in negative-offset timezones -- the same trap
// src/lib/months.js avoids for "YYYY-MM".
export function monthsSince(isoDate, now) {
  if (typeof isoDate !== "string") return null;
  const parts = isoDate.slice(0, 10).split("-");
  if (parts.length !== 3) return null;
  const [year, month, day] = parts.map(Number);
  if (!Number.isFinite(year) || !Number.isFinite(month) || !Number.isFinite(day)) {
    return null;
  }
  let months = (now.getFullYear() - year) * 12 + (now.getMonth() + 1 - month);
  if (now.getDate() < day) months -= 1;
  return months;
}

// Turns a raw API member payload into the exact shape the rules read.
// This is the single place to edit if the API contract's field names change.
export function normalizeProfile(member, now) {
  const certifications = listOf(member?.certifications);
  const lastActivity = member?.last_activity_date ?? member?.join_date ?? null;
  const idleMonths = monthsSince(lastActivity, now);
  return {
    eventCount: countOf(member?.events_attended),
    committeeCount: countOf(member?.committee_roles),
    grantCount: countOf(member?.travel_grant_applications),
    certifications,
    certificationCount: certifications.length,
    skills: listOf(member?.skills).map((skill) => skill.toLowerCase()),
    idleMonths,
  };
}

// Maps a lowercase skill to a training suggestion. `certKeyword` is checked
// against the member's existing certifications so we never suggest training
// for something they are already certified in. Extend this table as the
// branch's training offer grows.
export const SKILL_TRAINING = {
  python: {
    title: "IEEE Python for Engineering Applications",
    certKeyword: "python",
  },
  "machine learning": {
    title: "IEEE Machine Learning Fundamentals",
    certKeyword: "machine learning",
  },
  embedded: {
    title: "IEEE Embedded Systems Design",
    certKeyword: "embedded",
  },
  networking: {
    title: "IEEE Network Engineering Essentials",
    certKeyword: "network",
  },
};

function matchingTraining(profile) {
  for (const skill of profile.skills) {
    const training = SKILL_TRAINING[skill];
    if (!training) continue;
    const alreadyCertified = profile.certifications.some((cert) =>
      cert.toLowerCase().includes(training.certKeyword)
    );
    if (!alreadyCertified) return training;
  }
  return null;
}

const INACTIVITY_THRESHOLD_MONTHS = 3;

function isInactive(profile) {
  return profile.idleMonths !== null && profile.idleMonths > INACTIVITY_THRESHOLD_MONTHS;
}

// `points` is the engagement-score movement the action produces, read straight
// off the CDC's scale. Reactivation is worth 2 because attending an event
// scores +1 AND clears the -1 inactivity penalty.
export const RULES = [
  {
    id: "reactivate",
    kind: "activity",
    points: 2,
    title: "Attend the next branch activity",
    applies: (profile) => isInactive(profile),
    reason: (profile) =>
      `No recorded activity for ${profile.idleMonths} months. One event clears the inactivity penalty and adds a participation point.`,
  },
  {
    id: "join-committee",
    kind: "involvement",
    points: 2,
    title: "Join an organising committee",
    applies: (profile) => profile.committeeCount === 0,
    reason: () =>
      "Not currently on a committee. This is the single largest score contributor per the branch's scale.",
  },
  {
    id: "earn-certification",
    kind: "certification",
    points: 1.5,
    title: "Complete a first IEEE certification",
    applies: (profile) => profile.certificationCount === 0,
    reason: () =>
      "No certifications recorded yet. Any validated IEEE certification counts.",
  },
  {
    id: "skill-training",
    kind: "training",
    points: 1.5,
    title: null, // filled from the matched training below
    applies: (profile) => matchingTraining(profile) !== null,
    reason: () =>
      "Listed skills point to this track, and no matching certification is on file yet.",
    resolveTitle: (profile) => matchingTraining(profile).title,
  },
  {
    id: "apply-travel-grant",
    kind: "opportunity",
    points: 1,
    title: "Submit a Travel Grant application",
    applies: (profile) => profile.grantCount === 0,
    reason: () =>
      "No application on file. The score counts a submission regardless of the outcome.",
  },
  {
    id: "attend-first-event",
    kind: "activity",
    points: 1,
    title: "Attend a first branch event",
    applies: (profile) => profile.eventCount === 0 && !isInactive(profile),
    reason: () =>
      "Recently joined with no event attendance yet. Attendance is the easiest first point to earn.",
  },
];

export function getRecommendations(member, options = {}) {
  const { now = new Date(), limit = 3 } = options;
  if (!member) return [];
  const profile = normalizeProfile(member, now);
  return RULES.filter((rule) => rule.applies(profile))
    .map((rule) => ({
      id: rule.id,
      kind: rule.kind,
      points: rule.points,
      title: rule.resolveTitle ? rule.resolveTitle(profile) : rule.title,
      reason: rule.reason(profile),
    }))
    .sort((a, b) => b.points - a.points)
    .slice(0, limit);
}