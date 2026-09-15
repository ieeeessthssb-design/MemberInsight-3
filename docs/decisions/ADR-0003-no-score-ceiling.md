# ADR-0003: Engagement score has no upper ceiling

**Status:** Pending sign-off — this is a confirmed divergence from the CDC
requiring a decision, not merely an unreviewed value.

**Value found:** `backend/app/scoring.py::compute_engagement_score`:
`final_score = max(SCORE_FLOOR, raw_total)` where `SCORE_FLOOR = 0.0`. There
is no corresponding `min(..., ceiling)` anywhere in the function.

**Where it lives:** `backend/app/scoring.py`, consumed by every endpoint
that returns a member (`GET /members`, `/members/{id}`,
`/members/{id}/score`) and by `backend/app/clustering.py`'s feature matrix.

**What depends on it:** any UI or report that presents the score as "out of
10" (a progress bar, a percentage, a fixed-width gauge) would misrepresent
any member scoring above 10.

**Confirmed live impact:** `GET /members/1/score` on the live seeded data
returned `"score": 11.5` on 2026-09-15 — not a constructed edge case, the
actual first member in the dataset.

**Rationale recorded in the repository:** none. The CDC states the score is
"0–10" (Projet 3, Section 3.2). No comment, commit message, or document
explains why the implementation departs from this by omitting a ceiling.

**Recommendation for sign-off:** decide whether to (a) add a ceiling
(`min(10.0, raw_total)`) to match the CDC, (b) formally revise the stated
scale in the CDC-facing materials to be unbounded, or (c) rescale the
formula's weights so realistic inputs cannot exceed 10. Not decided here.
