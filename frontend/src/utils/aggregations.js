
import { daysBetween } from './dateUtils';
import { calculateEngagementScore, INACTIVITY_THRESHOLD_DAYS } from './engagementScore';

// "Active" means activity within the inactivity window — the same rule
// GET /stats/overview uses.
export function getMemberTotals(members, referenceDate = new Date()) {
  if (!members || !Array.isArray(members)) {
    return { total: 0, active: 0, inactive: 0 };
  }
  const total = members.length;
  const active = members.filter(
    (m) => m.lastActivityDate && daysBetween(m.lastActivityDate, referenceDate) <= INACTIVITY_THRESHOLD_DAYS
  ).length;
  const inactive = total - active;
  return { total, active, inactive };
}

export function getBreakdownByYear(members) {
  if (!members || !Array.isArray(members)) {
    return [];
  }
  const counts = {};
  members.forEach((m) => {
    counts[m.year] = (counts[m.year] || 0) + 1;
  });
  return Object.entries(counts).map(([name, value]) => ({ name, value }));
}

export function getBreakdownBySpecialty(members) {
  if (!members || !Array.isArray(members)) {
    return [];
  }
  const counts = {};
  members.forEach((m) => {
    counts[m.specialty] = (counts[m.specialty] || 0) + 1;
  });
  return Object.entries(counts).map(([name, value]) => ({ name, value }));
}
export function getTopSkills(members, limit = 10) {
  // ✅ أضف هذا التحقق
  if (!members || !Array.isArray(members)) {
    return [];
  }

  const counts = {};
  members.forEach((m) => {
    if (m.skills && Array.isArray(m.skills)) {
      m.skills.forEach((skill) => {
        counts[skill] = (counts[skill] || 0) + 1;
      });
    }
  });

  return Object.entries(counts)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, limit);
}

export function getMemberGrowthOverTime(members) {
  const sorted = [...members].sort((a, b) => new Date(a.joinDate) - new Date(b.joinDate));
  const monthCounts = {};
  sorted.forEach((m) => {
    const monthKey = m.joinDate.slice(0, 7); // "YYYY-MM"
    monthCounts[monthKey] = (monthCounts[monthKey] || 0) + 1;
  });

  const months = Object.keys(monthCounts).sort();
  let cumulative = 0;
  return months.map((month) => {
    cumulative += monthCounts[month];
    return { month, members: cumulative };
  });
}


export function getAverageEngagementScore(members) {
  const total = members.reduce((sum, m) => sum + calculateEngagementScore(m), 0);
  return Math.round((total / members.length) * 10) / 10;
}
