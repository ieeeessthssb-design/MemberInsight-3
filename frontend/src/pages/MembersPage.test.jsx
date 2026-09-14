import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";

vi.mock("../lib/api.js", () => ({
  getMembers: vi.fn(),
  getMember: vi.fn(),
  getMemberScore: vi.fn(),
}));

import { getMembers, getMember, getMemberScore } from "../lib/api.js";
import MembersPage from "./MembersPage.jsx";
import MemberProfilePage from "./MemberProfilePage.jsx";

// Same shape as a real GET /members item: a bare array, no { data } envelope.
const apiMember = (id, name) => ({
  member_id: id,
  name,
  join_date: "2025-01-15",
  year: "2nd year",
  specialty: "CS",
  events_attended: 5,
  committee_roles: 1,
  certifications: ["Cert A"],
  travel_grant_applications: 0,
  last_activity_date: "2026-09-01",
  skills: ["Python"],
  engagement_score: 8.5,
});

beforeEach(() => vi.clearAllMocks());

describe("MembersPage", () => {
  it("renders one row per member from the plain-array API response", async () => {
    getMembers.mockResolvedValue([apiMember(1, "Amira Ben Ali"), apiMember(2, "Omar Jlassi")]);
    render(<MembersPage />);

    expect(await screen.findByText("Amira Ben Ali")).toBeInTheDocument();
    expect(screen.getByText("Omar Jlassi")).toBeInTheDocument();
    expect(screen.queryByText("No members to show yet.")).not.toBeInTheDocument();
    // header row + 2 member rows
    expect(screen.getAllByRole("row")).toHaveLength(3);
  });

  it("shows the empty message only when the API returns no members", async () => {
    getMembers.mockResolvedValue([]);
    render(<MembersPage />);
    expect(await screen.findByText("No members to show yet.")).toBeInTheDocument();
  });

  it("reports the selected member id when a name is clicked", async () => {
    getMembers.mockResolvedValue([apiMember(7, "Amira Ben Ali")]);
    const onSelectMember = vi.fn();
    render(<MembersPage onSelectMember={onSelectMember} />);

    fireEvent.click(await screen.findByRole("button", { name: "Amira Ben Ali" }));
    expect(onSelectMember).toHaveBeenCalledWith(7);
  });
});

describe("MemberProfilePage", () => {
  it("shows the profile card and a labelled score breakdown", async () => {
    getMember.mockResolvedValue(apiMember(7, "Amira Ben Ali"));
    getMemberScore.mockResolvedValue({
      member_id: 7,
      score: 8.5,
      breakdown: {
        events_points: 5,
        committee_points: 2,
        certification_points: 1.5,
        travel_grant_points: 0,
        seniority_points: 1,
        inactivity_penalty: -1,
        raw_total: 8.5,
        final_score: 8.5,
      },
    });
    const onBack = vi.fn();
    render(<MemberProfilePage memberId={7} onBack={onBack} />);

    expect(await screen.findByText("Amira Ben Ali")).toBeInTheDocument();
    const breakdown = (await screen.findByText("How this score was reached")).closest("table");
    expect(within(breakdown).getByText("Event participation")).toBeInTheDocument();
    expect(within(breakdown).getByText("Inactivity penalty")).toBeInTheDocument();
    expect(within(breakdown).queryByText("events_points")).not.toBeInTheDocument();
    expect(within(breakdown).queryByText("raw_total")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /back/i }));
    expect(onBack).toHaveBeenCalled();
  });
});
