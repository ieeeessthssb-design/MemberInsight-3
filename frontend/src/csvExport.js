import { getEngagementLevel } from "./memberSearch.js";

export const EXPORT_COLUMNS = [
  { header: "Name", get: (member) => member?.name },
  { header: "Specialty", get: (member) => member?.specialty },
  { header: "Year", get: (member) => member?.year },
  { header: "Engagement Score", get: (member) => member?.engagement_score },
  {
    header: "Engagement Level",
    get: (member) => getEngagementLevel(member?.engagement_score),
  },
  {
    header: "Skills",
    get: (member) => (Array.isArray(member?.skills) ? member.skills.join("; ") : ""),
  },
];

export function formatCsvValue(value) {
  if (value === null || value === undefined) return "";
  if (typeof value === "number") return Number.isFinite(value) ? String(value) : "";
  return String(value);
}

export function neutralizeFormulaInjection(stringValue) {
  return /^[=+\-@]/.test(stringValue) ? `'${stringValue}` : stringValue;
}

export function escapeCsvField(value) {
  const isNumeric = typeof value === "number";
  let stringValue = formatCsvValue(value);
  if (!isNumeric) {
    stringValue = neutralizeFormulaInjection(stringValue);
  }
  const needsQuoting = /[",\n\r]/.test(stringValue);
  if (!needsQuoting) return stringValue;
  return `"${stringValue.replace(/"/g, '""')}"`;
}

export function buildCsvContent(members, columns = EXPORT_COLUMNS) {
  const rows = Array.isArray(members) ? members : [];
  const headerRow = columns.map((column) => escapeCsvField(column.header)).join(",");
  const dataRows = rows.map((member) =>
    columns.map((column) => escapeCsvField(column.get(member))).join(",")
  );
  return [headerRow, ...dataRows].join("\r\n");
}

function pad2(n) {
  return String(n).padStart(2, "0");
}

export function buildExportFilename(date = new Date()) {
  const y = date.getFullYear();
  const m = pad2(date.getMonth() + 1);
  const d = pad2(date.getDate());
  return `memberinsight-members-${y}-${m}-${d}.csv`;
}

export function downloadCsv(filename, csvContent) {
  const BOM = "\uFEFF";
  const blob = new Blob([BOM + csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
