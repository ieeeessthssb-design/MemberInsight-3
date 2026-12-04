import { describe, it, expect } from "vitest";
import { searchMembers, getEngagementLevel } from "./memberSearch.js";
import { mockMembers } from "./mockMembers.js";

describe("getEngagementLevel", () => {
  it("classifies a score of 0 as low", () => {
    expect(getEngagementLevel(0)).toBe("low");
  });

  it("classifies a boundary score of 4 as medium (lower edge)", () => {
    expect(getEngagementLevel(4)).toBe("medium");
  });

  it("classifies a boundary score of 7 as high (lower edge)", () => {
    expect(getEngagementLevel(7)).toBe("high");
  });

  it("returns null for a missing score", () => {
    expect(getEngagementLevel(null)).toBeNull();
    expect(getEngagementLevel(undefined)).toBeNull();
  });
});

describe("searchMembers", () => {
  it("returns every member when the query is empty", () => {
    expect(searchMembers(mockMembers, { text: "" })).toHaveLength(mockMembers.length);
  });

  it("matches by partial, case-insensitive name", () => {
    const results = searchMembers(mockMembers, { text: "yass" });
    expect(results.map((m) => m.name)).toEqual(["Yassine Trabelsi"]);
  });

  it("matches a skill inside the skills list", () => {
    const results = searchMembers(mockMembers, { text: "react" });
    expect(results).toHaveLength(3);
  });

  it("AND-combines text and engagement level", () => {
    const results = searchMembers(mockMembers, {
      text: "cs",
      engagementLevel: "high",
    });
    expect(results.map((m) => m.name)).toEqual([
      "Yassine Trabelsi",
      "Nour Chaabane",
      "Amine Rezgui",
    ]);
  });

  it("returns an empty array when nothing matches", () => {
    expect(searchMembers(mockMembers, { text: "zzzz" })).toEqual([]);
  });
});