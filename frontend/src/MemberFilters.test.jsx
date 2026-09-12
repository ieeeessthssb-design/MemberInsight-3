import { describe, it, expect } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import MemberSearch from "./MemberSearch.jsx";
import { mockMembers } from "./mockMembers.js";

describe("MemberSearch — combinable filters", () => {
  it("populates the year and specialty dropdowns from the data", () => {
    render(<MemberSearch members={mockMembers} />);
    const yearSelect = screen.getByLabelText("Year");
    const specialtySelect = screen.getByLabelText("Specialty");

    expect(screen.getByRole("option", { name: "1st year" })).toBeInTheDocument();
    expect(within(yearSelect).getAllByRole("option")).toHaveLength(4); // "All years" + 3
    expect(within(specialtySelect).getAllByRole("option")).toHaveLength(4); // "All" + CS/EE/Telecom
  });

  it("filters by year alone", () => {
    render(<MemberSearch members={mockMembers} />);
    fireEvent.change(screen.getByLabelText("Year"), { target: { value: "1st year" } });
    expect(screen.getByText("2 member(s) found")).toBeInTheDocument();
  });

  it("combines year and specialty (AND, not OR)", () => {
    render(<MemberSearch members={mockMembers} />);
    fireEvent.change(screen.getByLabelText("Year"), { target: { value: "2nd year" } });
    fireEvent.change(screen.getByLabelText("Specialty"), { target: { value: "CS" } });
    expect(screen.getByText("3 member(s) found")).toBeInTheDocument();
  });

  it("reproduces the CDC example: 2nd-year CS scoring 7 or above", () => {
    render(<MemberSearch members={mockMembers} />);
    fireEvent.change(screen.getByLabelText("Year"), { target: { value: "2nd year" } });
    fireEvent.change(screen.getByLabelText("Specialty"), { target: { value: "CS" } });
    fireEvent.change(screen.getByLabelText("Minimum score"), { target: { value: "7" } });
    expect(screen.getByText("3 member(s) found")).toBeInTheDocument();
  });

  it("shows a warning instead of a silent zero when min exceeds max", () => {
    render(<MemberSearch members={mockMembers} />);
    fireEvent.change(screen.getByLabelText("Minimum score"), { target: { value: "9" } });
    fireEvent.change(screen.getByLabelText("Maximum score"), { target: { value: "2" } });
    expect(screen.getByRole("alert")).toHaveTextContent(/greater than max/);
    expect(screen.getByText("0 member(s) found")).toBeInTheDocument();
  });

  it("does not show the range warning while a bound is still unset", () => {
    render(<MemberSearch members={mockMembers} />);
    fireEvent.change(screen.getByLabelText("Minimum score"), { target: { value: "9" } });
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("hides the clear-filters button until a filter is active", () => {
    render(<MemberSearch members={mockMembers} />);
    expect(screen.queryByText("Clear filters")).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Year"), { target: { value: "1st year" } });
    expect(screen.getByText("Clear filters")).toBeInTheDocument();
  });

  it("clear filters resets every control, including text search from the previous ticket", () => {
    render(<MemberSearch members={mockMembers} />);

    fireEvent.change(screen.getByLabelText("Member search"), { target: { value: "yassine" } });
    fireEvent.change(screen.getByLabelText("Year"), { target: { value: "2nd year" } });
    fireEvent.change(screen.getByLabelText("Minimum score"), { target: { value: "7" } });

    fireEvent.click(screen.getByText("Clear filters"));

    expect(screen.getByLabelText("Member search")).toHaveValue("");
    expect(screen.getByLabelText("Year")).toHaveValue("");
    expect(screen.getByLabelText("Minimum score")).toHaveValue(null);
    expect(screen.getByText(`${mockMembers.length} member(s) found`)).toBeInTheDocument();
  });
});
