# ADR-0005: Semester length and inactivity window constants

**Status:** Pending sign-off.

**Values found:**
- `SEMESTER_LENGTH_DAYS = 182` (`backend/app/scoring.py`) — used to compute
  whole semesters elapsed since `join_date` for the seniority score
  component.
- `INACTIVITY_THRESHOLD_DAYS = 90` (`backend/app/scoring.py`) — used for the
  scoring inactivity penalty and, imported from the same module, for the
  `/stats/overview` active/inactive split.
- `INACTIVITY_WINDOW_DAYS = 90` (`backend/app/reports.py`) — a **separately
  defined** literal, not imported from `scoring.py`, used for the monthly
  PDF report's "active members (last 90 days)" line. Currently equal to the
  value above, but nothing enforces they stay equal.

**Where they live:** `backend/app/scoring.py` (both original constants);
`backend/app/reports.py` (the duplicated literal).

**What depends on them:** the engagement score, the overview statistics,
clustering's engagement-score feature (indirectly, via `scoring.py`), and
the monthly PDF report.

**Rationale recorded in the repository:**
- `SEMESTER_LENGTH_DAYS = 182`: comment says "confirmé par le notebook" —
  this only states that the notebook and the API agree with each other, not
  why 182 (rather than, say, a calendar-based ~180/183-day half-year) was
  chosen in the first place. **Unjustified — no rationale found.**
- `INACTIVITY_THRESHOLD_DAYS = 90`: comment says the same ("confirmé par le
  notebook"). The CDC's own barème says "Inactivité > 3 mois," which 90
  days approximates but is not identical to (a calendar 3-month span varies
  from 89 to 92 days) — the choice of exactly 90 as the implementation of
  "3 months" is not explained.

**Recommendation for sign-off:** confirm 182 and 90 are the intended,
final values (they are internally consistent across the codebase except for
the `reports.py` duplication), and replace `reports.py`'s separate literal
with an import from `scoring.py` so the two cannot silently diverge.
