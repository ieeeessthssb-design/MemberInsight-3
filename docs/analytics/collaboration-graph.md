# Collaboration Graph

**Status:** working end to end. `backend/app/routers/analytics.py` is
registered in `backend/app/main.py`, the endpoint is officer-gated and
reachable, and the frontend's **Collaboration** page
(`frontend/src/pages/CollaborationPage.jsx`) renders it. All of
`tests/test_analytics_endpoint.py` and `tests/test_collaboration_graph.py`
pass. Bonus feature, CDC Section 3 bonus list ("Graphe de réseau : liens
entre membres — collaborations, groupes de projet communs").

**One caveat carried over:** it still reads a flat file, not Postgres (see
below), so member names on this page can drift from the member table.

**What question it answers:** which members collaborate closely, inferred
from shared events and shared project groups, and which members act as
bridges between otherwise-separate parts of the branch.

**Data it consumes:** `data/branch_activity.json` — a flat file with
`members`, `events` (each with an explicit `attendee_ids` list), and
`project_groups` (each with a `member_ids` list). **Not the `members`
Postgres table** — this is the one analytical endpoint that reads a JSON
fixture directly from disk instead of the database.

**Method, as implemented** (`backend/app/collaboration_graph.py`):

1. Every member becomes a graph node, even with zero edges (isolated
   members are treated as a finding to surface, per the module's own
   comments, not noise to hide).
2. For every event, each pair of attendees gets an edge contribution of
   `1/(n_attendees - 1)` ("Newman weighting") — a 4-person working session
   contributes `0.33` per pair; a 34-person plenary contributes only `0.03`
   per pair. **Group size is explicitly accounted for**, contrary to the
   general failure mode this kind of feature can have — see the diagram
   below.
3. Project-group edges get the same per-pair formula, multiplied by
   `PROJECT_GROUP_WEIGHT = 3.0` (unjustified constant beyond an assertion in
   the module docstring — see [constants.md](../constants.md)).
4. Edges below `min_weight` (query parameter, default
   `DEFAULT_MIN_WEIGHT = 0.25`) are pruned.
5. Centrality: **strength** (weighted degree — sum of edge weights) and
   **betweenness** (computed over edge *distance* = `1/weight`, never over
   weight directly — the code explicitly guards against handing a
   "strength" value to an algorithm expecting a "cost").
6. Community detection: `networkx`'s greedy modularity communities, with a
   deliberate correction — isolated single-member "communities" (which the
   underlying algorithm returns by default) are remapped to `None` rather
   than counted as real communities, so an isolated member is reported as
   isolated, not falsely grouped.

Diagram (bipartite → projected graph mechanism):
[docs/diagrams/bipartite-collaboration.mmd](../diagrams/bipartite-collaboration.mmd) (embedded below).

```mermaid
%% Bipartite projection diagram — AS BUILT in backend/app/collaboration_graph.py.
%% Caption: the two underlying node types (members, and events/project groups)
%% and how the code collapses them into a single member-member graph, and
%% concretely how group size affects the resulting edge weight.
%% NOTE: this endpoint is registered in main.py, officer-gated, reachable in
%% the running application, and covered by tests/test_analytics_endpoint.py
%% (all passing). It reads data/branch_activity.json, not Postgres.
flowchart TB
    subgraph bipartite["Bipartite source data (data/branch_activity.json)"]
        M1((member 3)):::m
        M2((member 7)):::m
        M3((member 12)):::m
        M4((member 19)):::m
        E1{{"Plenary event\n34 attendees"}}:::e
        E2{{"Working session\n4 attendees"}}:::e
        G1[["Project group\n5 members"]]:::g
    end

    M1 --- E1
    M2 --- E1
    M1 --- E2
    M2 --- E2
    M3 --- G1
    M4 --- G1
    M1 --- G1

    bipartite -->|"projection: build_graph()"| proj

    subgraph proj["Projected member-member graph"]
        P1((3)):::m
        P2((7)):::m
        P3((12)):::m
        P4((19)):::m
        P1 -- "w = 1/(4-1) = 0.33\n(small working session:\nfew attendees -> high per-pair weight)" --> P2
        P1 -- "w = 1/(34-1) = 0.03\n(large plenary:\nmany attendees -> tiny per-pair weight,\ncorrectly discounted for group size)" --> P2
        P3 -- "w = 1/(5-1) * PROJECT_GROUP_WEIGHT(3.0) = 0.75\n(shared project group counts 3x\na same-size event — unjustified\nconstant, see constants.md)" --> P4
        P1 -- "w = 0.25 (project group)" --> P3
    end

    note1["Finding: group size DOES affect weight here\n(Newman 1/(n-1) weighting) — the plan's\n'if it does not account for group size' failure\nmode does NOT apply to this code. A larger\nshared event contributes less per pair, not the\nsame flat amount, so one large plenary cannot\nmanufacture as many strong inferred ties as\nseveral small working sessions can."]

    classDef m fill:#dbeafe,stroke:#1d4ed8;
    classDef e fill:#fef3c7,stroke:#b45309;
    classDef g fill:#dcfce7,stroke:#15803d;
```
(source: [docs/diagrams/bipartite-collaboration.mmd](../diagrams/bipartite-collaboration.mmd))

## Assumptions identifiable in the code

- `PROJECT_GROUP_WEIGHT = 3.0` and `DEFAULT_MIN_WEIGHT = 0.25` are both
  explicitly self-flagged in the module's own docstring as "for supervisor
  sign-off" — the author recorded that these are judgment calls, not
  derived values. See [decisions/ADR-0002](../decisions/ADR-0002-collaboration-graph-weighting.md).
- The Newman-vs-naive weighting choice **is** empirically justified in the
  repository, unusually — `data/count_pairs.py` and `data/build_naive_graph.py`
  are throwaway scripts demonstrating why an unweighted projection produces
  an unusable "everyone connected to everyone" graph. This is the one
  constant-adjacent decision in the codebase with a recorded rationale,
  even though that rationale lives in scratch scripts rather than a formal
  document.
- Data is a static, seeded-random fixture (`random.seed(7)` in the
  generator) — there is no live event/attendance system feeding this graph;
  it cannot reflect real branch activity as it happens.

## Frontend rendering

`CollaborationPage.jsx` fetches the endpoint and hands its nodes/edges to
`CollaborationGraph.jsx`, which owns two pieces of client-side logic not
present in the backend:

- **Layout** (`frontend/src/lib/forceLayout.js`): a small hand-rolled
  force-directed simulation (repulsion between all node pairs, attraction
  along edges scaled by weight, gravity toward the canvas centre), run
  synchronously to a fixed number of iterations rather than animated —
  the graph is branch-sized (tens of nodes), so it settles in milliseconds.
  The PRNG seed (`DEFAULT_LAYOUT_OPTIONS.seed`) is fixed, so the same
  payload always lays out identically instead of reshuffling on every
  re-render.
- **Colour** (`frontend/src/lib/graphColors.js`): community indexes are
  mapped to a fixed categorical palette (`COMMUNITY_COLORS`), cycling if
  there are more communities than colours; a `null`/`undefined` community
  (an isolated member, per the backend's remapping described above) always
  renders as neutral grey (`ISOLATED_COLOR`), not as its own category. Both
  the SVG canvas and the ranked side tables import this module, so a given
  member is the same colour in both.

Both modules are exported separately from the component file (rather than
inlined) because a module that exports React components should export only
components, for Fast Refresh.

## Limitations this output does not support (would apply if reachable)

- **Consent**: the endpoint's own docstring states this plainly — a
  collaboration graph "reveals who associates with whom, which no member
  consented to have published," and is "more disclosive than the member
  table it's built from." This is a limitation on appropriate use, not a
  technical one, and it is the code's own stated concern, not this
  document's inference.
- **No temporal dimension**: the graph is a single static snapshot of all
  historical events and groups combined — it cannot show whether a
  collaboration tie is recent or long past.
- **Group-size accounting is present, but a data-quality assumption
  remains**: because the weighting is derived entirely from co-attendance,
  two members who happen to share many large plenaries but have never
  actually spoken could still accumulate a nontrivial total edge weight
  across enough shared events — the model cannot distinguish "sat in the
  same room repeatedly" from "worked together."

## How to reproduce

Against the running app, as an officer:

```bash
curl -s -H "Authorization: Bearer $TOKEN" \
  "http://127.0.0.1:8000/analytics/collaboration-graph?min_weight=0.25" | head
```

Or inspect the method directly, without the API:

```bash
cd backend
python -c "
from app.collaboration_graph import build_graph, prune_weak_edges, compute_centrality, detect_communities
import json
data = json.load(open('../data/branch_activity.json'))
G = build_graph(data, weighting='newman')
G = prune_weak_edges(G, min_weight=0.25)
print(compute_centrality(G))
print(detect_communities(G))
"
```
