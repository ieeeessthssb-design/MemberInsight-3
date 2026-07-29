
import { semestersBetween, monthsSince } from './dateUtils';

export function calculateEngagementScore(member, referenceDate = new Date()) {
  let score = 0;

  score += member.eventsAttended * 1;
  score += member.committeeRoles * 2;
  score += member.certifications.length * 1.5;
  score += member.travelGrantApplications * 1;
  score += semestersBetween(member.joinDate, referenceDate) * 0.5;

  const inactiveMonths = monthsSince(member.lastActivityDate, referenceDate);
  if (inactiveMonths > 3) {
    score -= 1;
  }

  
  return Math.max(0, Math.min(10, Math.round(score * 10) / 10));
}