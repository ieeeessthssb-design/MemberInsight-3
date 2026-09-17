# ADR-0006: Engagement band thresholds defined independently, twice

**Status:** Pending sign-off.

**Value found:** three bands — `low` (score ≥ 0), `medium` (score ≥ 4),
`high` (score ≥ 7) — with matching label text (`"Low (0-3.9)"`,
`"Medium (4-6.9)"`, `"High (7-10)"`), defined **independently** in:
- `backend/app/engagement_bands.py` (`ENGAGEMENT_BANDS`), used by
  `backend/app/reports.py` for the monthly PDF report.
- `frontend/src/memberSearch.js` (`ENGAGEMENT_LEVELS`), used by the
  member-search engagement-level filter.

**Confirmed:** the two definitions currently agree exactly (thresholds and
label text both checked verbatim, 2026-09-15). Nothing in the repository —
no shared constants file, no generated code, no test — enforces that they
continue to agree if one is edited.

**Where they live:** see above. The frontend file's own comment
acknowledges this is a new, independent design decision: *"There was no
existing bucket definition in the project docs, so these thresholds are a
new design decision made for this ticket — flag it in the PFE report."*

**What depends on it:** the monthly PDF report's engagement-level table, and
the frontend's engagement-level search filter and CSV export label.

**Rationale recorded in the repository:** none for why these specific
thresholds (0/4/7) were chosen, on either side. The band boundaries also
have no stated relationship to the CDC's own score formula weights (e.g.
why 4 and 7 rather than any other split of a scale that, per
[ADR-0003](ADR-0003-no-score-ceiling.md), is not even bounded at 10 in
practice).

**Recommendation for sign-off:** confirm the three thresholds, then extract
them to one location both the backend and frontend can read from (or
accept the duplication explicitly and add a test that fails if the two
drift apart).
