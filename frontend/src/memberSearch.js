// Engagement-level buckets. There was no existing bucket definition in the
// project docs, so these thresholds are a new design decision made for this
// ticket — flag it in the PFE report. The backend floors the score at 0 but
// sets no ceiling, so "high" is open-ended.
export const ENGAGEMENT_LEVELS = [
  { id: "low", label: "Low (0–3.9)", min: 0 },
  { id: "medium", label: "Medium (4–6.9)", min: 4 },
  { id: "high", label: "High (7+)", min: 7 },
];

const LEVELS_BY_THRESHOLD_DESC = [...ENGAGEMENT_LEVELS].sort((a, b) => b.min - a.min);

export function getEngagementLevel(score) {
  if (typeof score !== "number" || Number.isNaN(score)) return null;
  const bucket = LEVELS_BY_THRESHOLD_DESC.find((level) => score >= level.min);
  return bucket ? bucket.id : null;
}

export function normalizeText(value) {
  if (value === null || value === undefined) return "";
  return String(value)
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}

export function tokenize(value) {
  return normalizeText(value)
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

export function memberSearchTokens(member) {
  if (!member || typeof member !== "object") return [];
  const skills = Array.isArray(member.skills) ? member.skills : [];
  return [member.name, member.specialty, member.year, ...skills].flatMap(tokenize);
}

// Converts a value that might be a number, an empty string, or a
// half-typed number string (from a controlled <input type="number">)
// into either a finite number or null ("no bound set"). An empty
// string is not the same as 0 here — 0 is a real, meaningful score.
export function toFiniteNumberOrNull(value) {
  if (value === null || value === undefined || value === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

// Reads every distinct, non-empty value of `field` across the member
// list, for populating a filter dropdown. The DB Schema doc lists
// `year` and `specialty` as "select" fields but never gives a closed
// list of options ("1st/2nd/3rd year etc.", "CS, EE, etc.") — so
// dropdown options are derived from whichever members are actually
// loaded, not hardcoded.
export function getUniqueFieldValues(members, field) {
  if (!Array.isArray(members)) return [];
  const values = new Set();
  for (const member of members) {
    const value = member?.[field];
    if (typeof value === "string" && value.trim() !== "") values.add(value);
  }
  return [...values].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
}

export function searchMembers(members, query = {}) {
  if (!Array.isArray(members)) return [];
  const terms = tokenize(query.text ?? "");
  const engagementLevel = query.engagementLevel ?? null;
  const year = query.year || null;
  const specialty = query.specialty || null;
  const scoreMin = toFiniteNumberOrNull(query.scoreMin);
  const scoreMax = toFiniteNumberOrNull(query.scoreMax);

  return members.filter((member) => {
    const tokens = memberSearchTokens(member);
    const matchesText = terms.every((term) =>
      tokens.some((token) => token.startsWith(term))
    );
    const matchesLevel =
      engagementLevel === null ||
      getEngagementLevel(member?.engagement_score) === engagementLevel;

    const matchesYear = year === null || member?.year === year;
    const matchesSpecialty = specialty === null || member?.specialty === specialty;

    const score =
      typeof member?.engagement_score === "number" && !Number.isNaN(member.engagement_score)
        ? member.engagement_score
        : null;
    const matchesMin = scoreMin === null || (score !== null && score >= scoreMin);
    const matchesMax = scoreMax === null || (score !== null && score <= scoreMax);

    return (
      matchesText &&
      matchesLevel &&
      matchesYear &&
      matchesSpecialty &&
      matchesMin &&
      matchesMax
    );
  });
}