import { describe, it, expect } from "vitest";
import { computeLayout } from "./forceLayout.js";

const NODES = [
  { id: 1, name: "A" },
  { id: 2, name: "B" },
  { id: 3, name: "C" },
  { id: 4, name: "D" },
];

const BOX = { width: 400, height: 300 };

describe("computeLayout", () => {
  it("returns a position for every node and keeps it inside the box", () => {
    const laidOut = computeLayout(NODES, [{ source: 1, target: 2, weight: 1 }], BOX);

    expect(laidOut).toHaveLength(NODES.length);
    for (const node of laidOut) {
      expect(node.x).toBeGreaterThanOrEqual(0);
      expect(node.x).toBeLessThanOrEqual(BOX.width);
      expect(node.y).toBeGreaterThanOrEqual(0);
      expect(node.y).toBeLessThanOrEqual(BOX.height);
      expect(Number.isFinite(node.x) && Number.isFinite(node.y)).toBe(true);
    }
  });

  it("is deterministic, so a re-render does not reshuffle the graph", () => {
    const edges = [{ source: 1, target: 2, weight: 1 }];
    expect(computeLayout(NODES, edges, BOX)).toEqual(computeLayout(NODES, edges, BOX));
  });

  it("does not mutate the nodes it is given", () => {
    const nodes = [{ id: 1, name: "A" }];
    computeLayout(nodes, [], BOX);
    expect(nodes[0]).toEqual({ id: 1, name: "A" });
  });

  it("carries the original node fields through alongside x and y", () => {
    const [node] = computeLayout([{ id: 7, name: "G", community: 2 }], [], BOX);
    expect(node).toMatchObject({ id: 7, name: "G", community: 2 });
    expect(node).toHaveProperty("x");
    expect(node).toHaveProperty("y");
  });

  it("places connected nodes closer than unconnected ones", () => {
    const edges = [{ source: 1, target: 2, weight: 5 }];
    const byId = new Map(
      computeLayout(NODES, edges, BOX).map((n) => [n.id, n])
    );
    const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

    // 1 and 2 share a strong tie; 3 and 4 share none with anyone.
    expect(distance(byId.get(1), byId.get(2))).toBeLessThan(
      distance(byId.get(3), byId.get(4))
    );
  });

  it("ignores edges that reference a node not in the node list", () => {
    const edges = [{ source: 1, target: 999, weight: 1 }];
    const laidOut = computeLayout(NODES, edges, BOX);
    expect(laidOut).toHaveLength(NODES.length);
    expect(laidOut.every((n) => Number.isFinite(n.x))).toBe(true);
  });

  it("returns an empty array for an empty graph", () => {
    expect(computeLayout([], [], BOX)).toEqual([]);
  });
});
