import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";

// Every function the pages import must be mocked: an unmocked one comes back
// undefined and throws inside useApi rather than failing with a clear message.
vi.mock("../lib/api.js", () => ({
  getMembers: vi.fn(),
  getMember: vi.fn(),
  getMemberScore: vi.fn(),
  getMemberAttritionRisk: vi.fn(),
  createMember: vi.fn(),
  updateMember: vi.fn(),
  archiveMember: vi.fn(),
  restoreMember: vi.fn(),
  addMemberSkills: vi.fn(),
  removeMemberSkill: vi.fn(),
  addMemberCertifications: vi.fn(),
  removeMemberCertification: vi.fn(),
  getMemberActivities: vi.fn(),
  addMemberActivity: vi.fn(),
  deleteMemberActivity: vi.fn(),
}));

import {
  getMembers,
  getMember,
  getMemberScore,
  getMemberAttritionRisk,
  createMember,
  archiveMember,
  getMemberActivities,
} from "../lib/api.js";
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
    getMemberActivities.mockResolvedValue([]);
    getMemberAttritionRisk.mockResolvedValue({
      member_id: 7,
      status: "already_inactive",
      risk_probability: null,
      risk_level: null,
      top_factors: [],
      model: null,
      reference_date: "2026-07-22",
      warning: null,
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

describe("MembersPage — officer write actions", () => {
  it("opens the add-member dialog and creates a member", async () => {
    getMembers.mockResolvedValue([]);
    createMember.mockResolvedValue(apiMember(9, "New Member"));
    render(<MembersPage />);

    fireEvent.click(await screen.findByRole("button", { name: "Add member" }));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByRole("heading", { name: "Add member" })).toBeInTheDocument();

    fireEvent.change(within(dialog).getByLabelText("Name"), {
      target: { value: "New Member" },
    });
    fireEvent.change(within(dialog).getByLabelText("Join date"), {
      target: { value: "2025-03-01" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "Add member" }));

    await vi.waitFor(() => expect(createMember).toHaveBeenCalled());
    expect(createMember.mock.calls[0][0]).toMatchObject({
      name: "New Member",
      join_date: "2025-03-01",
    });
    // The roster reloads rather than patching local state.
    await vi.waitFor(() => expect(getMembers).toHaveBeenCalledTimes(2));
  });

  it("empty optional fields are sent as null, not as blank strings", async () => {
    getMembers.mockResolvedValue([]);
    createMember.mockResolvedValue(apiMember(9, "New Member"));
    render(<MembersPage />);

    fireEvent.click(await screen.findByRole("button", { name: "Add member" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.change(within(dialog).getByLabelText("Name"), {
      target: { value: "New Member" },
    });
    fireEvent.change(within(dialog).getByLabelText("Join date"), {
      target: { value: "2025-03-01" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "Add member" }));

    await vi.waitFor(() => expect(createMember).toHaveBeenCalled());
    const payload = createMember.mock.calls[0][0];
    // A blank specialty would otherwise become its own /stats/by-specialty bucket.
    expect(payload.specialty).toBeNull();
    expect(payload.year).toBeNull();
    expect(payload.last_activity_date).toBeNull();
  });

  it("asks for confirmation before removing a member, then archives them", async () => {
    getMembers.mockResolvedValue([apiMember(7, "Amira Ben Ali")]);
    archiveMember.mockResolvedValue(null);
    render(<MembersPage />);

    fireEvent.click(await screen.findByRole("button", { name: "Remove" }));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText(/Remove Amira Ben Ali\?/)).toBeInTheDocument();
    // The wording must not promise deletion: this is reversible.
    expect(within(dialog).getByText(/archived, not deleted/)).toBeInTheDocument();
    expect(archiveMember).not.toHaveBeenCalled();

    fireEvent.click(within(dialog).getByRole("button", { name: "Remove" }));
    await vi.waitFor(() => expect(archiveMember).toHaveBeenCalledWith(7));
  });

  it("requests archived members only when asked", async () => {
    getMembers.mockResolvedValue([]);
    render(<MembersPage />);

    await screen.findByRole("button", { name: "Show archived" });
    expect(getMembers.mock.calls[0][0].params).toEqual({ include_archived: false });

    fireEvent.click(screen.getByRole("button", { name: "Show archived" }));
    await vi.waitFor(() =>
      expect(getMembers.mock.calls[1][0].params).toEqual({ include_archived: true })
    );
  });
});
