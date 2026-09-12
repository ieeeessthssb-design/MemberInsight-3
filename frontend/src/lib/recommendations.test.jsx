import { describe, it, expect } from "vitest";
import { render, within } from "@testing-library/react";
import {
  countOf, listOf, monthsSince, normalizeProfile, getRecommendations,
} from "./recommendations.js";
import RecommendationsList from "../components/RecommendationsList.jsx";

const NOW = new Date(2026, 8, 8); // 8 septembre 2026, heure locale

const emptyMember = {
  name: "Test Member",
  join_date: "2026-09-01",
  last_activity_date: "2026-09-01",
  events_attended: [],
  committee_roles: [],
  certifications: [],
  travel_grant_applications: [],
  skills: [],
};

it("measures whole months from the date string, not from new Date()", () => {
  expect(monthsSince("2026-03-08", NOW)).toBe(6);
  expect(monthsSince("2026-03-09", NOW)).toBe(5);
  expect(monthsSince(null, NOW)).toBe(null);
});

it("falls back to join_date when last_activity_date is null", () => {
  const profile = normalizeProfile(
    { ...emptyMember, last_activity_date: null, join_date: "2026-01-01" },
    NOW
  );
  expect(profile.idleMonths).toBe(8);
});

it("suggests a first event for a new member, instead of reactivation", () => {
  const recs = getRecommendations(emptyMember, { now: NOW, limit: 10 });
  const ids = recs.map((r) => r.id);
  expect(ids).toContain("attend-first-event");
  expect(ids).not.toContain("reactivate");
});

it("skips training the member is already certified in", () => {
  const recs = getRecommendations(
    { ...emptyMember, skills: ["Python"], certifications: ["IEEE Certified Python Developer"] },
    { now: NOW, limit: 10 }
  );
  expect(recs.map((r) => r.id)).not.toContain("skill-training");
});

it("orders by score impact, highest first", () => {
  const recs = getRecommendations(emptyMember, { now: NOW, limit: 10 });
  const points = recs.map((r) => r.points);
  expect(points).toEqual([...points].sort((a, b) => b - a));
  expect(recs[0].id).toBe("join-committee");
});

it("does not mutate the member it was given", () => {
  const member = { ...emptyMember };
  const snapshot = JSON.stringify(member);
  getRecommendations(member, { now: NOW });
  expect(JSON.stringify(member)).toBe(snapshot);
});

it("shows the empty state instead of a bare list", () => {
  const { container } = render(<RecommendationsList recommendations={[]} />);
  expect(within(container).queryByRole("list")).not.toBeInTheDocument();
  expect(within(container).getByText(/no suggestions right now/i)).toBeInTheDocument();
});