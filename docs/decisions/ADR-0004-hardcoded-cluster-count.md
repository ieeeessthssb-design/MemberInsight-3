# ADR-0004: Hardcoded cluster count `K = 4`

**Status:** Pending sign-off.

**Value found:** `K = 4` as a module-level constant in
`backend/app/routers/clusters.py`, passed to `fit_kmeans(X, k=K)`
unconditionally.

**Where it lives:** `backend/app/routers/clusters.py`.

**What depends on it:** `/analytics/clusters` and
`/analytics/clusters/summary`, and every cluster label/profile they return.

**Rationale recorded in the repository:** none. Notably,
`backend/app/clustering.py` defines `choose_k(X, k_range=range(2,8))`,
which computes inertia and silhouette score for k = 2 through 7 — exactly
the kind of data-driven selection that would justify a specific `K` — but
this function is **never called** from the router. Its presence in the
module without being wired up suggests a data-driven selection may have
been intended, or tried, but the router still hardcodes `4` regardless.

**Recommendation for sign-off:** either call `choose_k()` (or an equivalent
check) periodically against the real dataset and update `K` accordingly, or
record an explicit reason for fixing it at 4 (e.g. matching the CDC's
implicit expectation of a small, interpretable number of segments — the CDC
itself does not specify a count).
