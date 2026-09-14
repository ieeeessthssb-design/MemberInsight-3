import { daysBetween } from './dateUtils';

// Mirrors backend/app/scoring.py so the dashboard and the API agree.
export const INACTIVITY_THRESHOLD_DAYS = 90;
const SEMESTER_LENGTH_DAYS = 182;

export function calculateEngagementScore(member, referenceDate = new Date()) {
  let score = 0;

  score += member.eventsAttended * 1;
  score += member.committeeRoles * 2;
  score += member.certifications.length * 1.5;
  score += member.travelGrantApplications * 1;
  score += Math.max(0, Math.floor(daysBetween(member.joinDate, referenceDate) / SEMESTER_LENGTH_DAYS)) * 0.5;

  if (member.lastActivityDate && daysBetween(member.lastActivityDate, referenceDate) > INACTIVITY_THRESHOLD_DAYS) {
    score -= 1;
  }

  // Floored at 0, no ceiling — same as the API.
  return Math.max(0, score);
}
