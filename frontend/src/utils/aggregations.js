
import { calculateEngagementScore } from './engagementScore';
export function getMemberTotals(members, referenceDate = new Date()) {
  const total = members.length;
  const active = members.filter((m) => {
    const monthsSinceActivity = (referenceDate.getFullYear() - new Date(m.lastActivityDate).getFullYear()) * 12
      + (referenceDate.getMonth() - new Date(m.lastActivityDate).getMonth());
    return monthsSinceActivity <= 3;
  }).length;
  return { total, active };
}


export function getBreakdownByYear(members) {
  const counts = {};
  members.forEach((m) => {
    counts[m.year] = (counts[m.year] || 0) + 1;
  });
  return Object.entries(counts).map(([name, value]) => ({ name, value }));
}


export function getBreakdownBySpecialty(members) {
  const counts = {};
  members.forEach((m) => {
    counts[m.specialty] = (counts[m.specialty] || 0) + 1;
  });
  return Object.entries(counts).map(([name, value]) => ({ name, value }));
}


export function getTopSkills(members, limit = 10) {
  const counts = {};
  members.forEach((m) => {
    m.skills.forEach((skill) => {
      counts[skill] = (counts[skill] || 0) + 1;
    });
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