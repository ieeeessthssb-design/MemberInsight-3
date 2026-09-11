import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import MemberSearch from "./MemberSearch.jsx";
import { mockMembers } from "./mockMembers.js";

describe("MemberSearch", () => {
  it("shows every member before any input", () => {
    render(<MemberSearch members={mockMembers} />);
    expect(
      screen.getByText(`${mockMembers.length} member(s) found`)
    ).toBeInTheDocument();
  });

  it("filters the list as the user types a name", () => {
    render(<MemberSearch members={mockMembers} />);
    const input = screen.getByLabelText("Member search");
    fireEvent.change(input, { target: { value: "yassine" } });
    expect(screen.getByText("1 member(s) found")).toBeInTheDocument();
    expect(screen.getByText(/Yassine Trabelsi/)).toBeInTheDocument();
    expect(screen.queryByText(/Mariem Gharbi/)).not.toBeInTheDocument();
  });

  it("filters the list when an engagement level is selected", () => {
    render(<MemberSearch members={mockMembers} />);
    const select = screen.getByLabelText("Engagement level");
    fireEvent.change(select, { target: { value: "high" } });
    expect(screen.getByText("3 member(s) found")).toBeInTheDocument();
  });

  it("shows a zero-result state without crashing", () => {
    render(<MemberSearch members={mockMembers} />);
    fireEvent.change(screen.getByLabelText("Member search"), {
      target: { value: "zzzz" },
    });
    expect(screen.getByText("0 member(s) found")).toBeInTheDocument();
  });
});