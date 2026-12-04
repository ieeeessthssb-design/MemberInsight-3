# ADR-0002: Collaboration graph weighting scheme and its two constants

**Status:** Pending sign-off (the weighting scheme's own rationale is
recorded; the two numeric constants below are not).

**Value found:**
- Weighting scheme: **Newman weighting** — a shared event/group of `n`
  people contributes `1/(n-1)` to every pair within it, rather than a flat
  `1.0` per pair regardless of size ("naive" weighting, the rejected
  alternative).
- `PROJECT_GROUP_WEIGHT = 3.0` — a shared project group's contribution is
  multiplied by 3 relative to an event of the same size.
- `DEFAULT_MIN_WEIGHT = 0.25` — edges below this weight are pruned by
  default (overridable via the `min_weight` query parameter).

**Where it lives:** `backend/app/collaboration_graph.py`.

**What depends on it:** every edge, and therefore every centrality and
community-detection result, produced by `/analytics/collaboration-graph`,
which is reachable in the running app and drives the frontend's
Collaboration page. Exercised directly by
`tests/test_collaboration_graph.py`.

**Rationale recorded in the repository:**
- **The choice of Newman over naive weighting**: yes, unusually well
  recorded — `data/count_pairs.py` and `data/build_naive_graph.py` are
  throwaway scripts, still committed, that walk through why naive
  (unweighted) projection produces an unusably dense "everyone is connected
  to everyone" graph. This is evidence-based, even if recorded in scratch
  scripts rather than a formal document.
- **`PROJECT_GROUP_WEIGHT = 3.0`**: no. The module's own docstring asserts
  a project group is "the strongest available evidence of real
  collaboration," which motivates weighting it *more* than an event, but
  does not derive or justify the specific factor of 3 (rather than 2, or
  5). The module explicitly lists this constant as one to bring to the
  supervisor for sign-off.
- **`DEFAULT_MIN_WEIGHT = 0.25`**: no, same self-flagged status.

**Recommendation for sign-off:** confirm whether `3.0` and `0.25` reflect a
deliberate calibration against real branch data (none exists yet — the
input is synthetic, seeded random data) or should be revisited once real
event/group data is available.
