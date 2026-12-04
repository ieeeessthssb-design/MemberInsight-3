import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";

vi.mock("../lib/api.js", () => ({
  getOverview: vi.fn(),
  getByYear: vi.fn(),
  getBySpecialty: vi.fn(),
  getMembers: vi.fn(),
  getSkills: vi.fn(),
  getMonthlyTrend: vi.fn(),
}));

import {
  getOverview,
  getByYear,
  getBySpecialty,
  getMembers,
  getSkills,
  getMonthlyTrend,
} from "../lib/api.js";
import OverviewPage from "./OverviewPage.jsx";

const OVERVIEW = {
  total_members: 12,
  active_members: 9,
  inactive_members: 3,
  active_rate: 75.0,
  reference_date: "2026-07-22",
};

beforeEach(() => {
  vi.clearAllMocks();
  getOverview.mockResolvedValue(OVERVIEW);
  getByYear.mockResolvedValue([{ label: "2nd year", count: 6, percentage: 50 }]);
  getBySpecialty.mockResolvedValue([{ label: "CS", count: 6, percentage: 50 }]);
  getMembers.mockResolvedValue([
    { member_id: 1, name: "Amira Ben Ali", specialty: "CS", year: "2nd year", skills: [], engagement_score: 8 },
  ]);
  getSkills.mockResolvedValue([{ label: "Python", count: 4, percentage: 33.3 }]);
  getMonthlyTrend.mockResolvedValue([{ month: "2026-06", joined: 2, cumulative: 10 }]);
});

describe("OverviewPage", () => {
  it("assembles all four data sections from independent API calls", async () => {
    render(<OverviewPage onSelectMember={vi.fn()} />);

    expect(await screen.findByText("12")).toBeInTheDocument(); // total members stat
    expect(screen.getByText("9")).toBeInTheDocument(); // active
    expect(screen.getByText("3")).toBeInTheDocument(); // inactive
    expect(screen.getByText("75%")).toBeInTheDocument(); // active rate
    expect(screen.getByText(/as of 2026-07-22/)).toBeInTheDocument();

    // Each section fetches independently -- one failing must not block the others.
    expect(getOverview).toHaveBeenCalledTimes(1);
    expect(getByYear).toHaveBeenCalledTimes(1);
    expect(getBySpecialty).toHaveBeenCalledTimes(1);
    expect(getMembers).toHaveBeenCalledTimes(1);
    expect(getSkills).toHaveBeenCalledTimes(1);
    expect(getMonthlyTrend).toHaveBeenCalledTimes(1);
  });

  it("shows the empty-state message when there are zero total members, not a zero-filled dashboard", async () => {
    getOverview.mockResolvedValue({
      total_members: 0, active_members: 0, inactive_members: 0, active_rate: 0, reference_date: "2026-07-22",
    });
    render(<OverviewPage onSelectMember={vi.fn()} />);
    expect(await screen.findByText("No members recorded yet.")).toBeInTheDocument();
  });

  it("one section's rejected fetch does not prevent the others from rendering", async () => {
    getBySpecialty.mockRejectedValue(new Error("network error"));
    render(<OverviewPage onSelectMember={vi.fn()} />);

    // Totals (independent fetch) still renders successfully.
    expect(await screen.findByText("12")).toBeInTheDocument();
    // The failed section shows its own error rather than crashing the page.
    expect(await screen.findByText(/network error/i)).toBeInTheDocument();
  });

  it("passes the fetched member list through to the embedded search", async () => {
    render(<OverviewPage onSelectMember={vi.fn()} />);
    expect(await screen.findByText("1 member(s) found")).toBeInTheDocument();
  });
});
