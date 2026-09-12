import { describe, it, expect } from "vitest";
import {
  searchMembers,
  getUniqueFieldValues,
  toFiniteNumberOrNull,
} from "./memberSearch.js";
import { mockMembers } from "./mockMembers.js";

const names = (results) => results.map((m) => m.name);

describe("searchMembers — year filter", () => {
  it("matches an exact year", () => {
    expect(searchMembers(mockMembers, { year: "1st year" })).toHaveLength(2);
  });

  it("does not partial-match a year", () => {
    // Guards against a future edit that swaps exact match for tokenize().
    expect(searchMembers(mockMembers, { year: "2nd" })).toEqual([]);
  });

  it("null means no year filter", () => {
    expect(searchMembers(mockMembers, { year: null })).toHaveLength(mockMembers.length);
  });
});

describe("searchMembers — specialty filter", () => {
  it("matches an exact specialty", () => {
    expect(searchMembers(mockMembers, { specialty: "Telecom" })).toHaveLength(1);
  });

  it("is case-sensitive on purpose (values come from a closed <select>, not free text)", () => {
    expect(searchMembers(mockMembers, { specialty: "cs" })).toEqual([]);
  });
});

describe("searchMembers — score range", () => {
  it("applies an inclusive lower bound", () => {
    expect(names(searchMembers(mockMembers, { scoreMin: 7 }))).toEqual([
      "Yassine Trabelsi",
      "Nour Chaabane",
      "Amine Rezgui",
    ]);
  });

  it("applies an inclusive upper bound", () => {
    expect(names(searchMembers(mockMembers, { scoreMax: 2.5 }))).toEqual([
      "Ahmed Sassi",
      "Salma Yahyaoui",
    ]);
  });

  it("combines min and max into a closed range", () => {
    expect(names(searchMembers(mockMembers, { scoreMin: 4, scoreMax: 7 }))).toEqual([
      "Mariem Gharbi",
      "Youssef Meddeb",
      "Amine Rezgui",
    ]);
  });

  it("treats an empty-string bound as unset, not as zero", () => {
    const allWithEmptyMin = searchMembers(mockMembers, { scoreMin: "" });
    expect(allWithEmptyMin).toHaveLength(mockMembers.length);
    // A member scoring exactly 0 must still be included.
    expect(allWithEmptyMin.some((m) => m.engagement_score === 0)).toBe(true);
  });

  it("excludes a member with no numeric score from a range filter", () => {
    const withMissingScore = [
      ...mockMembers,
      { member_id: "x", name: "NoScore", year: "1st year", specialty: "CS" },
    ];
    const results = searchMembers(withMissingScore, { scoreMin: 0, scoreMax: 10 });
    expect(results.some((m) => m.name === "NoScore")).toBe(false);
  });

  it("returns nothing for an inverted range, without throwing", () => {
    expect(() => searchMembers(mockMembers, { scoreMin: 9, scoreMax: 2 })).not.toThrow();
    expect(searchMembers(mockMembers, { scoreMin: 9, scoreMax: 2 })).toEqual([]);
  });
});

describe("searchMembers — combined filters (CDC example)", () => {
  it("finds 2nd-year CS members scoring 7 or above", () => {
    const results = searchMembers(mockMembers, {
      year: "2nd year",
      specialty: "CS",
      scoreMin: 7,
    });
    expect(names(results)).toEqual(["Yassine Trabelsi", "Nour Chaabane", "Amine Rezgui"]);
  });

  it("AND-combines a filter with the free-text search from the previous ticket", () => {
    const results = searchMembers(mockMembers, {
      text: "figma",
      year: "2nd year",
    });
    expect(names(results)).toEqual(["Yassine Trabelsi"]);
  });

  it("every active filter narrows the result — adding one never adds members back", () => {
    const yearOnly = searchMembers(mockMembers, { year: "2nd year" });
    const yearAndSpecialty = searchMembers(mockMembers, {
      year: "2nd year",
      specialty: "CS",
    });
    expect(yearAndSpecialty.length).toBeLessThanOrEqual(yearOnly.length);
  });
});

describe("getUniqueFieldValues", () => {
  it("derives specialty options from the data, including a value not in any fixed enum", () => {
    expect(getUniqueFieldValues(mockMembers, "specialty")).toEqual(["CS", "EE", "Telecom"]);
  });

  it("sorts year options naturally (1st before 2nd before 3rd)", () => {
    expect(getUniqueFieldValues(mockMembers, "year")).toEqual([
      "1st year",
      "2nd year",
      "3rd year",
    ]);
  });

  it("ignores members missing the field and returns no duplicates", () => {
    const rows = [
      { specialty: "CS" },
      { specialty: "CS" },
      { specialty: undefined },
      {},
    ];
    expect(getUniqueFieldValues(rows, "specialty")).toEqual(["CS"]);
  });

  it("returns an empty array for a non-array input", () => {
    expect(getUniqueFieldValues(undefined, "specialty")).toEqual([]);
  });
});

describe("toFiniteNumberOrNull", () => {
  it("treats an empty string as null, not zero", () => {
    expect(toFiniteNumberOrNull("")).toBeNull();
  });

  it("treats a real zero as zero", () => {
    expect(toFiniteNumberOrNull(0)).toBe(0);
    expect(toFiniteNumberOrNull("0")).toBe(0);
  });

  it("parses numeric strings from a number input", () => {
    expect(toFiniteNumberOrNull("7.5")).toBe(7.5);
  });

  it("rejects non-numeric input", () => {
    expect(toFiniteNumberOrNull("abc")).toBeNull();
    expect(toFiniteNumberOrNull(NaN)).toBeNull();
  });

  it("treats null and undefined as null", () => {
    expect(toFiniteNumberOrNull(null)).toBeNull();
    expect(toFiniteNumberOrNull(undefined)).toBeNull();
  });
});
