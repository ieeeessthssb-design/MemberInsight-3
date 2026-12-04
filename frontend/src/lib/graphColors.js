// src/lib/graphColors.js
// Colour encoding for the collaboration graph, shared between the SVG canvas
// and the ranked tables beside it so the same member is the same colour in
// both. It lives outside the component file because a module that exports
// components should export only components (React Fast Refresh).

// The same categorical ramp the other charts use, so a colour means "a
// category" consistently across the dashboard. Community indexes are arbitrary
// and unordered, so a categorical — not sequential — palette is correct here.
export const COMMUNITY_COLORS = [
  "#4c6ef5",
  "#12b886",
  "#f59f00",
  "#e64980",
  "#7048e8",
  "#15aabf",
];

// Members with no tie strong enough to survive pruning get grey, not a colour
// of their own: they are not one more community, they are unattached.
export const ISOLATED_COLOR = "#98a2b3";

export function communityColor(community) {
  return community === null || community === undefined
    ? ISOLATED_COLOR
    : COMMUNITY_COLORS[community % COMMUNITY_COLORS.length];
}
