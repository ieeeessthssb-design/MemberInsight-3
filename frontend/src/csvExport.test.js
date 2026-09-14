import { describe, it, expect } from "vitest";
import {
  escapeCsvField,
  formatCsvValue,
  neutralizeFormulaInjection,
  buildCsvContent,
  buildExportFilename,
} from "./csvExport.js";
import { mockMembers } from "./mockMembers.js";

describe("formatCsvValue", () => {
  it("keeps a real zero as '0', not empty", () => {
    expect(formatCsvValue(0)).toBe("0");
  });

  it("turns null and undefined into an empty string, not the word 'null'", () => {
    expect(formatCsvValue(null)).toBe("");
    expect(formatCsvValue(undefined)).toBe("");
  });

  it("turns NaN into an empty string, not the word 'NaN'", () => {
    expect(formatCsvValue(NaN)).toBe("");
  });

  it("passes finite numbers through as plain strings", () => {
    expect(formatCsvValue(8.5)).toBe("8.5");
  });
});

describe("neutralizeFormulaInjection", () => {
  it("prefixes a value starting with =, +, -, or @", () => {
    expect(neutralizeFormulaInjection("=SUM(A1:A9)")).toBe("'=SUM(A1:A9)");
    expect(neutralizeFormulaInjection("+1234")).toBe("'+1234");
    expect(neutralizeFormulaInjection("-not-a-number")).toBe("'-not-a-number");
    expect(neutralizeFormulaInjection("@mention")).toBe("'@mention");
  });

  it("leaves an ordinary value untouched", () => {
    expect(neutralizeFormulaInjection("Amine")).toBe("Amine");
  });
});

describe("escapeCsvField", () => {
  it("returns a plain value unquoted", () => {
    expect(escapeCsvField("CS")).toBe("CS");
  });

  it("quotes a value containing a comma", () => {
    expect(escapeCsvField("Trabelsi, Yassine")).toBe('"Trabelsi, Yassine"');
  });

  it("quotes AND doubles internal double quotes", () => {
    expect(escapeCsvField('Says "hello"')).toBe('"Says ""hello"""');
  });

  it("quotes a value containing a newline", () => {
    expect(escapeCsvField("line1\nline2")).toBe('"line1\nline2"');
  });

  it("neutralizes a formula-like TEXT value", () => {
    expect(escapeCsvField("=cmd")).toBe("'=cmd");
  });

  it("does NOT neutralize a genuine negative NUMBER", () => {
    expect(escapeCsvField(-1)).toBe("-1");
  });

  it("does not quote a value just for containing a single quote", () => {
    expect(escapeCsvField("O'Brien")).toBe("O'Brien");
  });
});

describe("buildCsvContent", () => {
  it("produces a header-only CSV for an empty list", () => {
    expect(buildCsvContent([])).toBe(
      "Name,Specialty,Year,Engagement Score,Engagement Level,Skills"
    );
  });

  it("does not throw and falls back to header-only for a non-array input", () => {
    expect(() => buildCsvContent(undefined)).not.toThrow();
    expect(buildCsvContent(undefined)).toBe(buildCsvContent([]));
  });

  it("renders one row per member, joined skills, and a derived engagement level", () => {
    const csv = buildCsvContent([
      {
        name: "Yassine Trabelsi",
        specialty: "CS",
        year: "2nd year",
        engagement_score: 8.5,
        skills: ["React", "Node.js"],
      },
    ]);
    expect(csv).toBe(
      "Name,Specialty,Year,Engagement Score,Engagement Level,Skills\r\n" +
      "Yassine Trabelsi,CS,2nd year,8.5,high,React; Node.js"
    );
  });

  it("leaves the score and level columns empty for a member with no score", () => {
    const csv = buildCsvContent([
      { name: "New Member", specialty: "CS", year: "1st year" },
    ]);
    expect(csv).toBe(
      "Name,Specialty,Year,Engagement Score,Engagement Level,Skills\r\n" +
      "New Member,CS,1st year,,,"
    );
  });

  it("uses CRLF between rows, not a bare newline", () => {
    const csv = buildCsvContent(mockMembers.slice(0, 2));
    expect(csv.split("\r\n")).toHaveLength(3);
  });

  it("matches the full mock dataset end to end", () => {
    const csv = buildCsvContent(mockMembers);
    const lines = csv.split("\r\n");
    expect(lines).toHaveLength(mockMembers.length + 1);
    expect(lines[0]).toBe("Name,Specialty,Year,Engagement Score,Engagement Level,Skills");
    expect(lines[1]).toContain("Yassine Trabelsi");
  });
});

describe("buildExportFilename", () => {
  it("formats a fixed local date as YYYY-MM-DD", () => {
    expect(buildExportFilename(new Date(2026, 6, 21))).toBe(
      "memberinsight-members-2026-07-21.csv"
    );
  });

  it("zero-pads single-digit months and days", () => {
    expect(buildExportFilename(new Date(2026, 0, 5))).toBe(
      "memberinsight-members-2026-01-05.csv"
    );
  });
});
