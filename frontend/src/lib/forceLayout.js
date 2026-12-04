// src/lib/forceLayout.js
// A small force-directed layout for the collaboration graph.
//
// Why hand-rolled rather than d3-force: the graph is branch-sized (tens of
// nodes, low hundreds of edges), so the whole simulation runs to a stable
// state in a few milliseconds. Settling it synchronously and rendering the
// final positions avoids both a new dependency and an animation loop, and —
// because the seed is fixed — the same payload always lays out the same way.
// A layout that reshuffles on every re-render would read as new information
// when nothing changed.

// Deterministic PRNG (mulberry32) so positions are reproducible.
function makeRandom(seed) {
  let a = seed >>> 0;
  return function random() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const DEFAULT_LAYOUT_OPTIONS = {
  width: 900,
  height: 560,
  iterations: 400,
  // Repulsion between every pair of nodes; keeps labels from colliding.
  repulsion: 5200,
  // Pull along an edge, scaled by that edge's collaboration weight.
  attraction: 0.012,
  // Pull toward the centre, so disconnected members don't drift off-canvas.
  gravity: 0.015,
  seed: 20240517,
};

/**
 * Lays out `nodes` (objects with an `id`) connected by `edges`
 * ({ source, target, weight }) inside a width x height box.
 *
 * Returns a NEW array of { ...node, x, y } — the inputs are never mutated,
 * so the API payload held in state stays pristine.
 */
export function computeLayout(nodes, edges, options = {}) {
  const { width, height, iterations, repulsion, attraction, gravity, seed } = {
    ...DEFAULT_LAYOUT_OPTIONS,
    ...options,
  };

  if (nodes.length === 0) return [];

  const random = makeRandom(seed);
  const cx = width / 2;
  const cy = height / 2;

  // Start on a circle rather than at random: a ring has no initial clumps for
  // the repulsion step to fight its way out of, so it settles faster and more
  // evenly. The jitter breaks the perfect symmetry that would otherwise leave
  // opposing forces exactly cancelling.
  const radius = Math.min(width, height) * 0.38;
  const points = nodes.map((node, i) => {
    const angle = (2 * Math.PI * i) / nodes.length;
    return {
      node,
      x: cx + radius * Math.cos(angle) + (random() - 0.5) * 24,
      y: cy + radius * Math.sin(angle) + (random() - 0.5) * 24,
      dx: 0,
      dy: 0,
    };
  });

  const indexById = new Map(points.map((p, i) => [p.node.id, i]));
  // Edges referencing an unknown node would corrupt the simulation, so they
  // are dropped here rather than guarded for inside the hot loop.
  const links = edges
    .map((e) => ({
      a: indexById.get(e.source),
      b: indexById.get(e.target),
      weight: e.weight,
    }))
    .filter((l) => l.a !== undefined && l.b !== undefined);

  for (let step = 0; step < iterations; step++) {
    // Cooling: large corrections early, fine ones late, so the layout
    // converges instead of oscillating around a solution.
    const temperature = 1 - step / iterations;

    for (const p of points) {
      p.dx = 0;
      p.dy = 0;
    }

    // Repulsion: every pair pushes apart, inverse-square.
    for (let i = 0; i < points.length; i++) {
      for (let j = i + 1; j < points.length; j++) {
        const p = points[i];
        const q = points[j];
        let dx = p.x - q.x;
        let dy = p.y - q.y;
        let distSq = dx * dx + dy * dy;
        // Two nodes at the same coordinates give a zero-length vector with no
        // direction to push along; nudge them apart deterministically.
        if (distSq < 0.01) {
          dx = (random() - 0.5) * 0.1;
          dy = (random() - 0.5) * 0.1;
          distSq = dx * dx + dy * dy;
        }
        const dist = Math.sqrt(distSq);
        const force = repulsion / distSq;
        const fx = (dx / dist) * force;
        const fy = (dy / dist) * force;
        p.dx += fx;
        p.dy += fy;
        q.dx -= fx;
        q.dy -= fy;
      }
    }

    // Attraction along edges, proportional to collaboration weight: members
    // who work together more closely are drawn closer together, which is the
    // one thing a reader is entitled to infer from distance in this chart.
    for (const link of links) {
      const p = points[link.a];
      const q = points[link.b];
      const dx = q.x - p.x;
      const dy = q.y - p.y;
      const dist = Math.sqrt(dx * dx + dy * dy) || 0.01;
      const force = attraction * dist * link.weight;
      const fx = (dx / dist) * force;
      const fy = (dy / dist) * force;
      p.dx += fx;
      p.dy += fy;
      q.dx -= fx;
      q.dy -= fy;
    }

    // Gravity toward the centre. Isolated members feel only this and the
    // repulsion, so they settle in a loose outer ring — visibly apart from
    // the clusters, which is the point: an isolated member is a finding.
    for (const p of points) {
      p.dx += (cx - p.x) * gravity;
      p.dy += (cy - p.y) * gravity;
    }

    // Apply, capped per step so a large force can't fling a node across the
    // canvas, and clamped to the box so nothing lands outside the viewBox.
    const maxStep = 24 * temperature + 1;
    for (const p of points) {
      const mag = Math.sqrt(p.dx * p.dx + p.dy * p.dy);
      if (mag > maxStep) {
        p.dx = (p.dx / mag) * maxStep;
        p.dy = (p.dy / mag) * maxStep;
      }
      p.x = Math.min(width, Math.max(0, p.x + p.dx));
      p.y = Math.min(height, Math.max(0, p.y + p.dy));
    }
  }

  return points.map((p) => ({ ...p.node, x: p.x, y: p.y }));
}
