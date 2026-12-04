# Decision Records

One record per constant, threshold, or design choice found in the repository
(see [constants.md](../constants.md)) that is not fully specified by the
CDC. Every record states the value found, where it lives, what depends on
it, whether the repository records a rationale, and its sign-off status.

**No record here is marked "accepted" on this documentation's own
authority.** A record is only marked accepted if the repository itself
contains evidence of approval (a comment, a commit message, or similar) —
none were found for ADR-0001 to ADR-0006 as originally written. Two records
have since been decided as part of adding officer write access (ADR-0001 and
ADR-0007); the rest remain **pending sign-off**.

| ADR | Decision | Status |
|---|---|---|
| [ADR-0001](ADR-0001-delimited-list-columns.md) | Store `certifications`/`skills` as `";"`-delimited text columns | **Decided — option (a)**: separator and parsing centralised in `backend/app/lists.py` when officer write access was added |
| [ADR-0002](ADR-0002-collaboration-graph-weighting.md) | Newman weighting + `PROJECT_GROUP_WEIGHT=3.0` + `DEFAULT_MIN_WEIGHT=0.25` for the collaboration graph | Pending sign-off (weighting scheme itself has a recorded rationale; the two numeric constants do not) |
| [ADR-0003](ADR-0003-no-score-ceiling.md) | Engagement score has a floor (0) but no ceiling, despite the CDC stating "0–10" | Pending sign-off — this is a divergence to resolve, not merely a value to bless |
| [ADR-0004](ADR-0004-hardcoded-cluster-count.md) | Hardcode `K=4` for k-means clustering, unused `choose_k()` helper notwithstanding | Pending sign-off |
| [ADR-0005](ADR-0005-time-window-constants.md) | `SEMESTER_LENGTH_DAYS=182`, `INACTIVITY_THRESHOLD_DAYS=90` (duplicated as `INACTIVITY_WINDOW_DAYS` in `reports.py`) | Pending sign-off |
| [ADR-0006](ADR-0006-duplicated-engagement-bands.md) | Engagement band thresholds (low/medium/high) defined independently in backend and frontend | Pending sign-off |
| [ADR-0007](ADR-0007-soft-delete-members.md) | Removing a member archives the row (`is_archived`) instead of deleting it | **Decided** — taken deliberately with the member-CRUD feature |
