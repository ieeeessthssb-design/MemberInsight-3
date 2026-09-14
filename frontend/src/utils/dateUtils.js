const MS_PER_DAY = 24 * 60 * 60 * 1000;

// Whole days from `startDate` to `endDate`. Dates are compared on their
// calendar day in UTC so a "YYYY-MM-DD" string and a local Date don't drift.
export function daysBetween(startDate, endDate) {
  const start = new Date(startDate);
  const end = new Date(endDate);
  const startDay = Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate());
  const endDay = Date.UTC(end.getFullYear(), end.getMonth(), end.getDate());
  return Math.floor((endDay - startDay) / MS_PER_DAY);
}
