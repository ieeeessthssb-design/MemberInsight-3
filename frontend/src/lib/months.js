// src/lib/months.js

const MONTH_NAMES = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

// "2025-03" -> "Mar 2025". Parsed by splitting rather than with `new Date()`,
// which interprets a bare "YYYY-MM" as UTC midnight and can shift the month
// backwards for anyone west of Greenwich.
export function formatMonth(month) {
  const [year, monthNumber] = month.split("-");
  const index = Number(monthNumber) - 1;
  if (!MONTH_NAMES[index]) return month; // unexpected format: show it as-is
  return `${MONTH_NAMES[index]} ${year}`;
}

// Converts "2025-03" into a count of months since year 0, so two months can be
// compared and subtracted without date arithmetic.
function monthIndex(month) {
  const [year, monthNumber] = month.split("-").map(Number);
  return year * 12 + (monthNumber - 1);
}

// Returns the months missing from an otherwise-continuous series.
// An empty array means the series has no gaps.
export function findMissingMonths(points) {
  if (points.length < 2) return [];

  const missing = [];
  for (let i = 1; i < points.length; i += 1) {
    const gap = monthIndex(points[i].month) - monthIndex(points[i - 1].month);
    for (let step = 1; step < gap; step += 1) {
      const absolute = monthIndex(points[i - 1].month) + step;
      const year = Math.floor(absolute / 12);
      const monthNumber = String((absolute % 12) + 1).padStart(2, "0");
      missing.push(`${year}-${monthNumber}`);
    }
  }
  return missing;
}
