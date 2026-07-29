

export function semestersBetween(startDate, endDate) {
  const start = new Date(startDate);
  const end = new Date(endDate);
  const months = (end.getFullYear() - start.getFullYear()) * 12 + (end.getMonth() - start.getMonth());
  return Math.floor(months / 6);
}


export function monthsSince(date, referenceDate) {
  const d = new Date(date);
  const ref = new Date(referenceDate);
  return (ref.getFullYear() - d.getFullYear()) * 12 + (ref.getMonth() - d.getMonth());
}