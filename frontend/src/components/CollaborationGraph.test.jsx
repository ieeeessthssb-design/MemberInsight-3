import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import CollaborationGraph from "./CollaborationGraph.jsx";

const NODES = [
  { id: 1, name: "Amal Ben Ali", specialty: "CS", year: "2nd year", strength: 3.2, betweenness: 0.4, degree: 2, community: 0 },
  { id: 2, name: "Youssef Kacem", specialty: "Industrial", year: "1st year", strength: 1.8, betweenness: 0, degree: 1, community: 0 },
  { id: 3, name: "Rahma Gharbi", specialty: "Telecom", year: "3rd year", strength: 1.1, betweenness: 0, degree: 1, community: 1 },
  // No community: the isolated case the backend deliberately keeps in the payload.
  { id: 4, name: "Salma Feki", specialty: "Mechatronics", year: "1st year", strength: 0, betweenness: 0, degree: 0, community: null },
];

const EDGES = [
  { source: 1, target: 2, weight: 1.2, shared: 2 },
  { source: 1, target: 3, weight: 0.5, shared: 1 },
];

function renderGraph(props = {}) {
  return render(
    <CollaborationGraph nodes={NODES} edges={EDGES} {...props} />
  );
}

describe("CollaborationGraph", () => {
  it("renders one interactive target per member", () => {
    renderGraph();
    expect(screen.getAllByRole("button")).toHaveLength(NODES.length);
  });

  it("describes the graph for screen readers", () => {
    renderGraph();
    expect(screen.getByRole("img")).toHaveAccessibleName(
      "Collaboration graph: 4 members, 2 ties, 2 communities."
    );
  });

  it("keeps a member with no community in the graph rather than dropping them", () => {
    renderGraph();
    expect(
      screen.getByRole("button", { name: "Salma Feki: 0 collaborators" })
    ).toBeInTheDocument();
  });

  it("legends every community present, plus the unattached case", () => {
    renderGraph();
    expect(screen.getByText("Community 1")).toBeInTheDocument();
    expect(screen.getByText("Community 2")).toBeInTheDocument();
    expect(screen.getByText("No community")).toBeInTheDocument();
  });

  it("reports the focused member's figures in the readout", () => {
    renderGraph();

    fireEvent.focus(
      screen.getByRole("button", { name: "Amal Ben Ali: 2 collaborators" })
    );

    // The name is on the canvas as well as in the readout, so the figures —
    // which only the readout carries — are what identifies it here.
    expect(
      screen.getByText(/2 collaborators .* strength 3\.2 .* betweenness 0\.4/)
    ).toBeInTheDocument();
    expect(screen.getByText(/community 1$/)).toBeInTheDocument();
  });

  it("selects a member on click", () => {
    const onSelectMember = vi.fn();
    renderGraph({ onSelectMember });

    fireEvent.click(
      screen.getByRole("button", { name: "Youssef Kacem: 1 collaborators" })
    );

    expect(onSelectMember).toHaveBeenCalledWith(2);
  });

  it("selects a member from the keyboard", () => {
    const onSelectMember = vi.fn();
    renderGraph({ onSelectMember });

    fireEvent.keyDown(
      screen.getByRole("button", { name: "Amal Ben Ali: 2 collaborators" }),
      { key: "Enter" }
    );

    expect(onSelectMember).toHaveBeenCalledWith(1);
  });

  it("renders without crashing when the graph has no ties at all", () => {
    render(<CollaborationGraph nodes={NODES} edges={[]} />);
    expect(screen.getAllByRole("button")).toHaveLength(NODES.length);
  });
});
