# Engagement Score

**Status:** present and working (with a confirmed divergence from the CDC's
stated scale — see below). MVP feature, CDC Section 3.2.

**What question it answers:** how engaged is a given member with the
branch, as a single number derived from a fixed set of weighted rules.

**Data consumed:** one `members` row's `events_attended`, `committee_roles`,
`certifications`, `travel_grant_applications`, `join_date`,
`last_activity_date`, plus the shared `REFERENCE_DATE` constant.

**Method, as implemented** (`backend/app/scoring.py::compute_engagement_score`):

| Rule | Points | Confirmed source |
|---|---|---|
| Event attendance | `+1.0` per event | `events_attended * 1.0` |
| Committee role | `+2.0` per role | `committee_roles * 2.0` |
| IEEE certification | `+1.5` per certification | `len(certifications.split(";")) * 1.5` |
| Travel Grant application submitted | `+1.0` per application, regardless of outcome | `travel_grant_applications * 1.0` |
| Seniority | `+0.5` per whole 182-day semester since `join_date` | `(REFERENCE_DATE - join_date).days // 182 * 0.5` |
| Inactivity | `−1.0` flat, if `REFERENCE_DATE − last_activity_date > 90 days` | binary penalty, not scaled by how inactive |

```mermaid
%% State diagram — the only elapsed-time-based classification found in the
%% repository: active vs. inactive. Verified: backend/app/scoring.py
%% (inactivity penalty) and backend/app/routers/stats.py (active/inactive
%% counts) both import the SAME constants (INACTIVITY_THRESHOLD_DAYS = 90,
%% REFERENCE_DATE) from scoring.py — checked specifically for a
%% two-different-windows split per the documentation plan, and found NONE:
%% both consumers use one shared threshold and one shared reference date.
stateDiagram-v2
    [*] --> Active : last_activity_date within\nINACTIVITY_THRESHOLD_DAYS (90 days)\nof REFERENCE_DATE (2026-07-22,\noverridable via REFERENCE_DATE env var)
    Active --> Inactive : REFERENCE_DATE - last_activity_date > 90 days
    Inactive --> Active : a new last_activity_date within 90 days\nof REFERENCE_DATE is recorded\n(no code path currently updates\nlast_activity_date after seeding — see datasets.md)

    note right of Active
        stats.py /stats/overview:
        active = COUNT(last_activity_date >= REFERENCE_DATE - 90d)
        Same cutoff, independently computed
        with the same imported constants.
    end note

    note right of Inactive
        scoring.py compute_engagement_score:
        inactivity_penalty = -1.0 if
        (REFERENCE_DATE - last_activity_date) > 90
        else 0.0
        Member.is_inactive column exists but is a
        write-once seed snapshot, never read back
        (see data-model.md / er-diagram.mmd).
    end note
```
(source: [docs/diagrams/inactivity-state.mmd](../diagrams/inactivity-state.mmd) — the only
elapsed-time-based state classification found in the repository; both
consumers use the same shared threshold and reference date, checked
specifically for a two-window divergence and none was found.)

`final_score = max(0.0, raw_total)` — **a floor only**. This is computed
**live, on every API call** that returns a member (`GET /members`,
`/members/{id}`, `/members/{id}/score`), never read from the `members`
table's own `engagement_score` column (which is a write-once seed-time
snapshot — see [data-model.md](../data-model.md)).

## Confirmed divergence from the CDC

The CDC states the score is "0–10" (Projet 3, Section 3.2: *"Score 0–10
calculé automatiquement"*). **The implementation enforces no ceiling** —
only `SCORE_FLOOR = 0.0`, no corresponding maximum. Live-verified,
2026-09-15: `GET /members/1/score` returned `"score": 11.5`
(`raw_total: 11.5`, all six components summed with no clamp applied). This
is not a hypothetical edge case; it was the actual score of the first
member in the live seeded dataset. See [constants.md](../constants.md) and
[DOCS_STATUS.md](../../DOCS_STATUS.md) — this divergence is not resolved
here, only recorded.

## Assumptions identifiable in the code

- All six weights, the semester length (182 days), and the inactivity
  window (90 days) are compile-time constants — none are configurable per
  member, per specialty, or per branch policy.
- `certifications` and `travel_grant_applications` counts are trusted as-is
  from the stored data; nothing in the scoring function validates that a
  certification is genuinely IEEE-issued or that a Travel Grant application
  was genuinely submitted (that validation, if any, would have to happen
  upstream of this table).
- The inactivity penalty is binary (`-1` or `0`), not proportional to how
  long a member has been inactive — a member inactive for 91 days and one
  inactive for 900 days receive the identical penalty.
- Certifications and skills are parsed by splitting on `";"` — three
  separate implementations of this same parsing exist across the codebase
  (`scoring.py`, `members.py`, `clustering.py`) — see
  [constants.md](../constants.md).

## Limitations this output does not support

- **Not bounded**, despite being presented (in the CDC, and implicitly to
  any reader expecting "a score out of 10") as a bounded scale — a
  dashboard or report that renders this as a percentage or a progress bar
  out of 10 would silently clip or misrepresent any member scoring above 10.
- **Not comparable across members with very different seniority**, since
  seniority accrues indefinitely (+0.5/semester, no cap) while every other
  component is bounded by countable, typically small activities — a
  long-tenured but otherwise inactive member can outscore a highly active
  new member on seniority points alone.
- **Not adjusted for branch-wide activity levels** — the formula has no
  normalization against, e.g., how many events were even offered in a given
  period.
- **Recomputed fresh on every request**, so any change to `REFERENCE_DATE`
  changes every member's score immediately and retroactively (there is no
  historical record of what a member's score "was" on an earlier date) —
  confirmed: the stored `engagement_score`/`raw_score` columns are seed-time
  snapshots that can silently disagree with the live-recomputed value after
  such a change.

## How to reproduce

1. Run `notebooks/scoring_pipeline.ipynb` end to end (imports
   `REFERENCE_DATE` from `backend/app/scoring.py`) to regenerate
   `data/members_scored.csv` with the same formula.
2. Or call `GET /members/{id}/score` against the running backend for the
   live-recomputed value and its full breakdown — this is the
   authoritative source, not the CSV or the stored columns.
3. `tests/test_scoring_formula.py` (217 lines) exercises the formula
   directly; it passed in full during this documentation pass
   (`pytest tests/ -q`, 2026-09-15).
