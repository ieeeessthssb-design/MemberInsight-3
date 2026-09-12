import { describe, it, expect } from "vitest";
import { searchMembers, getEngagementLevel } from "./memberSearch.js";

const PROBE = [
  {
    member_id: "p-1",
    name: "Aïcha Gharbi",
    year: "2nd year",
    specialty: "CS",
    skills: ["React"],
    engagement_score: 8,
  },
  {
    member_id: "p-2",
    name: "Rayen Khelifi",
    year: "1st year",
    specialty: "Mechatronics",
    skills: ["Arduino"],
    engagement_score: 5,
  },
];

const names = (results) => results.map((member) => member.name);

describe("accent folding", () => {
  it("finds an accented name typed without accents", () => {
    expect(names(searchMembers(PROBE, { text: "aicha" }))).toEqual(["Aïcha Gharbi"]);
  });

  it("still finds it when typed with accents", () => {
    expect(names(searchMembers(PROBE, { text: "Aïcha" }))).toEqual(["Aïcha Gharbi"]);
  });
});

describe("prefix matching instead of substring", () => {
  it("does not match 'cs' inside 'Mechatronics'", () => {
    expect(names(searchMembers(PROBE, { text: "cs" }))).toEqual(["Aïcha Gharbi"]);
  });

  it("still matches a word by its beginning", () => {
    expect(names(searchMembers(PROBE, { text: "mecha" }))).toEqual(["Rayen Khelifi"]);
  });

  it("ANDs every typed term", () => {
    expect(names(searchMembers(PROBE, { text: "cs react" }))).toEqual(["Aïcha Gharbi"]);
    expect(searchMembers(PROBE, { text: "cs arduino" })).toEqual([]);
  });
});

describe("engagement band gaps", () => {
  it("classifies a score between the old bucket edges", () => {
    expect(getEngagementLevel(3.95)).toBe("low");
    expect(getEngagementLevel(6.95)).toBe("medium");
  });

  it("rejects non-numeric scores", () => {
    expect(getEngagementLevel("8")).toBeNull();
    expect(getEngagementLevel(NaN)).toBeNull();
  });
});

describe("malformed member records", () => {
  it("does not throw on a null name when nothing matches", () => {
    const rows = [{ member_id: "x", name: null, year: "1st year", specialty: "CS" }];
    expect(() => searchMembers(rows, { text: "zzz" })).not.toThrow();
  });

  it("does not throw when skills is missing", () => {
    const rows = [{ member_id: "x", name: "Nour", year: "1st year", specialty: "CS" }];
    expect(() => searchMembers(rows, { text: "zzz" })).not.toThrow();
    expect(names(searchMembers(rows, { text: "nour" }))).toEqual(["Nour"]);
  });

  it("returns an empty array when members is not an array", () => {
    expect(searchMembers(undefined, { text: "cs" })).toEqual([]);
  });
});