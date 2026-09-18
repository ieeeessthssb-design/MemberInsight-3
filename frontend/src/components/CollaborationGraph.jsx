import { useMemo, useState } from "react";
import { computeLayout } from "../lib/forceLayout.js";
import { communityColor, ISOLATED_COLOR } from "../lib/graphColors.js";

const WIDTH = 900;
const HEIGHT = 560;
const MIN_RADIUS = 5;
const MAX_RADIUS = 18;
// How many of the best-connected members get a permanent label. Labelling all
// 40-odd would be unreadable; the rest label on hover.
const LABELLED_COUNT = 8;

// Area, not radius, carries the value: radius grows with the square root of
// strength so a member twice as strongly connected draws twice the ink.
function radiusScale(strength, maxStrength) {
  if (!maxStrength) return MIN_RADIUS;
  const t = Math.sqrt(Math.max(strength, 0) / maxStrength);
  return MIN_RADIUS + t * (MAX_RADIUS - MIN_RADIUS);
}

export default function CollaborationGraph({ nodes, edges, onSelectMember }) {
  const [hoveredId, setHoveredId] = useState(null);

  // The layout is the expensive part (a few hundred iterations over every
  // pair), so it is recomputed only when the payload itself changes — not on
  // every hover.
  const laidOut = useMemo(
    () => computeLayout(nodes, edges, { width: WIDTH, height: HEIGHT }),
    [nodes, edges]
  );

  const positionById = useMemo(
    () => new Map(laidOut.map((n) => [n.id, n])),
    [laidOut]
  );

  const maxStrength = useMemo(
    () => Math.max(0, ...nodes.map((n) => n.strength)),
    [nodes]
  );
  const maxWeight = useMemo(
    () => Math.max(0, ...edges.map((e) => e.weight)),
    [edges]
  );

  // Which communities are actually present, for the legend. Sorted so the
  // legend order is stable rather than dependent on node order.
  const communities = useMemo(() => {
    const present = new Set(
      nodes.map((n) => n.community).filter((c) => c !== null && c !== undefined)
    );
    return [...present].sort((a, b) => a - b);
  }, [nodes]);

  const labelledIds = useMemo(() => {
    const byStrength = [...nodes].sort((a, b) => b.strength - a.strength);
    return new Set(byStrength.slice(0, LABELLED_COUNT).map((n) => n.id));
  }, [nodes]);

  const hasIsolated = nodes.some((n) => n.community === null);

  // When a node is hovered, its neighbours stay fully lit and everything else
  // recedes — that is how a reader traces one member's ties out of a hairball.
  const neighbourIds = useMemo(() => {
    if (hoveredId === null) return null;
    const ids = new Set([hoveredId]);
    for (const edge of edges) {
      if (edge.source === hoveredId) ids.add(edge.target);
      if (edge.target === hoveredId) ids.add(edge.source);
    }
    return ids;
  }, [hoveredId, edges]);

  const hovered = hoveredId === null ? null : positionById.get(hoveredId);

  function isDimmed(id) {
    return neighbourIds !== null && !neighbourIds.has(id);
  }

  return (
    <div>
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="h-auto w-full touch-none select-none"
        role="img"
        aria-label={
          `Collaboration graph: ${nodes.length} members, ${edges.length} ties, ` +
          `${communities.length} communities.`
        }
      >
        <g>
          {edges.map((edge) => {
            const a = positionById.get(edge.source);
            const b = positionById.get(edge.target);
            if (!a || !b) return null;
            const touchesHover =
              hoveredId === null ||
              edge.source === hoveredId ||
              edge.target === hoveredId;
            // Both communities agreeing colours the tie; a tie that crosses
            // communities stays neutral, so bridges read as bridges.
            const stroke =
              a.community !== null && a.community === b.community
                ? communityColor(a.community)
                : ISOLATED_COLOR;
            return (
              <line
                key={`${edge.source}-${edge.target}`}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                stroke={stroke}
                strokeWidth={0.6 + (edge.weight / (maxWeight || 1)) * 2.6}
                strokeOpacity={touchesHover ? 0.5 : 0.07}
                strokeLinecap="round"
              />
            );
          })}
        </g>

        <g>
          {laidOut.map((node) => {
            const r = radiusScale(node.strength, maxStrength);
            const dimmed = isDimmed(node.id);
            const showLabel =
              node.id === hoveredId || (labelledIds.has(node.id) && !dimmed);
            return (
              <g
                key={node.id}
                className="cursor-pointer outline-none"
                tabIndex={0}
                role="button"
                aria-label={`${node.name}: ${node.degree} collaborators`}
                onMouseEnter={() => setHoveredId(node.id)}
                onMouseLeave={() => setHoveredId(null)}
                onFocus={() => setHoveredId(node.id)}
                onBlur={() => setHoveredId(null)}
                onClick={() => onSelectMember?.(node.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelectMember?.(node.id);
                  }
                }}
              >
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={r}
                  fill={communityColor(node.community)}
                  fillOpacity={dimmed ? 0.18 : 0.85}
                  stroke="#ffffff"
                  strokeWidth={node.id === hoveredId ? 2.5 : 1.25}
                  // An isolated member is drawn hollow as well as grey, so the
                  // distinction survives greyscale printing and colour-blind
                  // vision — colour is never the only channel.
                  strokeDasharray={node.community === null ? "3 2" : undefined}
                />
                {showLabel && (
                  <text
                    x={node.x}
                    y={node.y - r - 5}
                    textAnchor="middle"
                    className="pointer-events-none fill-foreground text-[11px] font-medium"
                  >
                    {node.name}
                  </text>
                )}
              </g>
            );
          })}
        </g>
      </svg>

      {/* The readout sits below the canvas rather than in a floating tooltip:
          it never covers the graph, and it holds still long enough to read. */}
      <div className="mt-2 min-h-[42px] rounded-md border bg-muted/40 px-3 py-2 text-xs">
        {hovered ? (
          <span>
            <span className="font-semibold text-foreground">{hovered.name}</span>
            <span className="text-muted-foreground">
              {" — "}
              {hovered.specialty}
              {hovered.year ? `, ${hovered.year}` : ""} · {hovered.degree}{" "}
              collaborator{hovered.degree === 1 ? "" : "s"} · strength{" "}
              {hovered.strength} · betweenness {hovered.betweenness} ·{" "}
              {hovered.community === null
                ? "no community"
                : `community ${hovered.community + 1}`}
            </span>
          </span>
        ) : (
          <span className="text-muted-foreground">
            Hover or focus a member to see their ties. Click to open their profile.
          </span>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
        {communities.map((community) => (
          <span key={community} className="flex items-center gap-1.5">
            <span
              className="inline-block size-2.5 rounded-full"
              style={{ backgroundColor: communityColor(community) }}
            />
            Community {community + 1}
          </span>
        ))}
        {hasIsolated && (
          <span className="flex items-center gap-1.5">
            <span
              className="inline-block size-2.5 rounded-full border border-dashed"
              style={{ borderColor: ISOLATED_COLOR }}
            />
            No community
          </span>
        )}
        <span className="ml-auto">
          Circle size = collaboration strength · line thickness = tie strength
        </span>
      </div>
    </div>
  );
}
