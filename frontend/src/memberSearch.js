// Engagement-level buckets, derived from the 0-10 scale in the
// "Engagement Score Formula" doc. There was no existing bucket
// definition in the project docs, so these thresholds are a new
// design decision made for this ticket — flag it in the PFE report.
export const ENGAGEMENT_LEVELS = [
  { id: "low", label: "Low (0–3.9)", min: 0 },
  { id: "medium", label: "Medium (4–6.9)", min: 4 },
  { id: "high", label: "High (7–10)", min: 7 },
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

export function searchMembers(members, query = {}) {
  if (!Array.isArray(members)) return [];
  const terms = tokenize(query.text ?? "");
  const engagementLevel = query.engagementLevel ?? null;

  return members.filter((member) => {
    const tokens = memberSearchTokens(member);
    const matchesText = terms.every((term) =>
      tokens.some((token) => token.startsWith(term))
    );
    const matchesLevel =
      engagementLevel === null ||
      getEngagementLevel(member?.engagement_score) === engagementLevel;
    return matchesText && matchesLevel;
  });
}