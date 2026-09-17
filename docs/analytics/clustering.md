# Member Clustering

**Status:** present and working, once the missing `scikit-learn` dependency
is installed (see [operations/troubleshooting.md](../operations/troubleshooting.md)).
Bonus feature, CDC Section 3 bonus list ("Clustering : regroupement des
membres par profil similaire — k-means").

**What question it answers:** which members have broadly similar
engagement profiles, grouped into `K = 4` clusters.

**Data consumed:** every `members` row's `events_attended`,
`committee_roles` (reduced to a 0/1 "has any committee role" flag),
`certifications` count, `travel_grant_applications` count, `skills` count,
a freshly-computed `engagement_score`, and `specialty` (one-hot encoded).

**Method, as implemented** (`backend/app/clustering.py`,
`backend/app/routers/clusters.py`):

1. Build a feature frame per member (`_raw_frame`): numeric features listed
   above, plus one-hot `specialty`.
2. Standardize the six numeric features (`StandardScaler`); one-hot the
   specialty (`OneHotEncoder(handle_unknown="ignore")`).
3. Fit `KMeans(n_clusters=4, random_state=42, n_init=10)` on the combined
   matrix.
4. Describe each cluster (`describe_clusters`): size, dominant specialty
   (mode), and mean of each numeric feature.
5. Name each cluster (`name_clusters`) by simple rule: highest mean
   `engagement_score` → "Veteran / highly engaged"; else high committee
   involvement + above-average engagement → "Active officers-in-training";
   else below-half-average event count → "At-risk / drifting"; else
   "Steady / moderate engagement".
6. Recomputed **from scratch on every API call** — no cluster assignment,
   model, or scaler is persisted anywhere.

**Output visualization:** the code itself produces no chart — only the JSON
shown below. Per this documentation's diagramming rules, the fallback (an
annotated bar summary of the code's own real output) is used instead of
inventing a new visualization:
[docs/diagrams/cluster-summary.mmd](../diagrams/cluster-summary.mmd)
(embedded below), built directly from

```mermaid
%% Clustering output summary — NOT an algorithm diagram (the plan requires
%% using the feature's own output if it produces one, otherwise a simple
%% annotated bar/scatter summary; app/clustering.py and the /analytics/clusters*
%% endpoints produce no chart of their own, so this is that fallback).
%% Data is the REAL captured response from GET /analytics/clusters/summary
%% against the live backend on 2026-09-15 (K=4, live Postgres data — no
%% real member identities appear, only aggregate cluster statistics).
xychart-beta
    title "Cluster size and mean engagement_score, captured 2026-09-15 (K=4)"
    x-axis ["cluster 0: Active officers-in-training", "cluster 1: Veteran / highly engaged", "cluster 2: Steady / moderate engagement", "cluster 3: Steady / moderate engagement"]
    y-axis "members in cluster" 0 --> 16
    bar [10, 10, 14, 11]
```
(source: [docs/diagrams/cluster-summary.mmd](../diagrams/cluster-summary.mmd))

the real `GET /analytics/clusters/summary` response captured on 2026-09-15
(reproduced in full in [api-reference.md](../api-reference.md)).

## Assumptions identifiable in the code

- `K = 4` is hardcoded in the router (`backend/app/routers/clusters.py`),
  not chosen by any data-driven method — even though `clustering.py`
  defines a `choose_k()` function (inertia + silhouette score over
  `k_range=range(2,8)`) that is **never called** from the router. See
  [constants.md](../constants.md).
- The reference date used to compute the `engagement_score` feature is
  `date.today()` (wall-clock), **not** the shared `REFERENCE_DATE` every
  other part of the codebase uses — confirmed by reading
  `backend/app/routers/clusters.py` directly. This means cluster
  assignments can drift day to day even against an unchanged database,
  unlike every score/stat elsewhere in the system.
- `committee_role` is reduced to a binary flag (`int(bool(committee_roles))`)
  for clustering, discarding the actual count that the engagement score
  itself uses in full.
- Cluster **names** are produced by a fixed rule cascade over the cluster
  means, not by inspecting individual members — two clusters can receive
  the same name (confirmed live: clusters 2 and 3 in the captured response
  both landed on "Steady / moderate engagement").

## Limitations this output does not support

- **Small-sample precision**: with 45 live members split across 4 clusters
  (sizes 10/10/14/11 in the captured run), each cluster's mean statistics
  are based on 10–14 points — not large enough to treat any single
  cluster's mean as a stable population estimate.
- **No persistence / no history**: because clustering reruns on every
  request with a wall-clock reference date, the same member's cluster
  assignment is not guaranteed to be stable across two calls made on
  different days, even with no underlying data change.
- **Not validated against ground truth**: no external label (e.g. an
  officer's own judgment of "at risk" members) is compared against the
  cluster names anywhere in the repository — the names are heuristic
  labels chosen by the rule cascade above, not a validated classification.

## How to reproduce

```bash
# from backend/, with the venv active and scikit-learn installed
uvicorn app.main:app --reload
curl -H "Authorization: Bearer <officer token>" http://127.0.0.1:8000/analytics/clusters/summary
```
