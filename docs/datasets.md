# Datasets

Every dataset, fixture, and seed/generation script found in the repository,
what each produces, and which code path consumes it. Diagram:
[docs/diagrams/data-pipeline-flow.mmd](diagrams/data-pipeline-flow.mmd) (embedded below).

```mermaid
%% Data flow diagram — the multi-step transformation pipeline, AS BUILT.
%% Caption: each stage as it actually exists in the repo, the file/module
%% that owns it, and the TWO DIVERGENT paths that load Postgres — only one
%% of which produces scored data, confirmed by comparing seed.py and
%% scripts/load_members.py, and by the live DB holding 45 rows while the
%% checked-in members_scored.csv has 50 (see datasets.md).
flowchart LR
    A["data/member_synthetic.csv\n(raw synthetic input)"] -->|"notebooks/01_load_and_clean.ipynb\nparses dates, splits ';' lists,\nderives cert_count/skills_count"| B["data/members_cleaned.csv"]
    B -->|"notebooks/scoring_pipeline.ipynb\napplies backend.app.scoring formula,\nREFERENCE_DATE = 2026-07-22"| C["data/members_scored.csv\n(50 rows, incl. raw_score/engagement_score\n/is_inactive/days_in_branch/semesters_in_branch)"]

    C -->|"backend/app/seed.py: seed_members()\nruns on every backend startup;\nidempotent — SKIPPED once `members` has rows"| DB[("Postgres `members` table")]
    B -->|"scripts/load_members.py\nmanual, run by a developer;\nTRUNCATEs and reloads — NO scores,\nNO cert_count/skills_count/is_inactive columns set"| DB

    DB2["data/local-45row-backup/*.csv\n(unlabelled backup snapshot;\nno script or doc references it)"] -.->|"no consumer found in the repo"| X["? unknown"]

    subgraph confirmed["Confirmed live, 2026-09-15"]
        direction TB
        NOTE["GET /stats/overview -> total_members = 45\nmembers_scored.csv has 50 data rows\n=> the live DB was seeded from an EARLIER csv\n(45 rows, matching local-45row-backup), before\nmembers_scored.csv was updated to 50. seed_members()\nis a no-op on a non-empty table, so re-seeding never\nself-corrects this — see datasets.md."]
    end

    style confirmed fill:#fee2e2,stroke:#b91c1c
```
(source: [docs/diagrams/data-pipeline-flow.mmd](diagrams/data-pipeline-flow.mmd))

**All data below is synthetic.** Real member data is confidential per the
CDC and must never be committed to this repository, used in a demo, or
included in any deliverable — see [security.md](security.md).

## The member-scoring pipeline (two stages, two notebooks)

| File | Produced by | Consumed by |
|---|---|---|
| `data/member_synthetic.csv` | External generator (not in this repo; no script produces this specific file) | `notebooks/01_load_and_clean.ipynb` |
| `data/members_cleaned.csv` | `notebooks/01_load_and_clean.ipynb` — parses `join_date`/`last_activity_date`, splits `;`-separated `certifications`/`skills` into lists, derives `cert_count`/`skills_count` | `notebooks/scoring_pipeline.ipynb`, and separately `scripts/load_members.py` (see divergent path below) |
| `data/members_scored.csv` | `notebooks/scoring_pipeline.ipynb` — applies `backend/app/scoring.py`'s formula against `REFERENCE_DATE = 2026-07-22`, adds `raw_score`, `engagement_score`, `is_inactive`, `days_in_branch`, `semesters_in_branch` | `backend/app/seed.py` (`seed_members()`, automatic on backend startup) |

**Regenerating:** run `notebooks/01_load_and_clean.ipynb` end to end from the
`notebooks/` folder (it inserts `../backend` onto `sys.path` to import the
shared `REFERENCE_DATE`), then `notebooks/scoring_pipeline.ipynb`. Confirmed:
`jupyter nbconvert --to script --stdout` was used in this documentation pass
to read both notebooks without a GUI; full re-execution was not additionally
run end-to-end as part of this pass — see [DOCS_STATUS.md](../DOCS_STATUS.md).

## Two divergent paths into Postgres — confirmed to disagree

Two separate scripts load the `members` table, and they are **not**
interchangeable:

1. **`backend/app/seed.py` (`seed_members()`)** — runs automatically on every
   backend startup. Reads `data/members_scored.csv` (the *scored* CSV, with
   `raw_score`/`engagement_score`/etc. already computed). **Idempotent**: it
   is a no-op if the `members` table already has any rows — it never
   updates or re-syncs existing data.
2. **`scripts/load_members.py`** — run manually by a developer. Reads
   `data/members_cleaned.csv` (the *unscored* intermediate file — no
   `raw_score`, `engagement_score`, `is_inactive`, `cert_count`,
   `skills_count`, `days_in_branch`, `semesters_in_branch` columns are set;
   they are left at their column defaults). **Not idempotent in the same
   way**: it `TRUNCATE`s the table first, so re-running it always replaces
   whatever was there.

**Confirmed live discrepancy (2026-09-15):** `data/members_scored.csv`
contains 50 data rows. The running database, queried via
`GET /stats/overview`, reports `"total_members": 45`. A third,
unreferenced snapshot, `data/local-45row-backup/members_scored.csv`,
contains exactly 45 data rows — matching the live count. No script or
document in the repository references `data/local-45row-backup/` at all
(confirmed by a repository-wide search). The most likely explanation
supported by the evidence: the running database was seeded once, from a CSV
with 45 rows (consistent with, though not proven identical to, the backup),
before `data/members_scored.csv` was later regenerated with 50 rows —
and because `seed_members()` skips seeding once the table is non-empty, the
live data was never updated to match. **This is recorded as a finding, not
resolved** — see [DOCS_STATUS.md](../DOCS_STATUS.md).

## `backend/app/mock_members.py`

A hardcoded Python list (`MOCK_MEMBERS`) containing exactly **one** fake
member ("Yassine Trabelsi"), with a UUID-style `member_id`
(`"a1b2c3d4-0001"`) that does not match the integer `member_id` scheme used
by the real `members` table. This is what the three `/reports/*` PDF
endpoints actually render from — see [security.md](security.md) and
[docs/diagrams/report-generation-sequence.mmd](diagrams/report-generation-sequence.mmd).
The module's own `_get_members()` caller in `backend/app/routers/reports.py`
carries the comment: `"TODO: replace with the real member data source once
available (Postgres via the members router, or data/members.json)"`.

## `frontend/src/mockMembers.js`, `frontend/src/data/members.js`, `frontend/src/data (experminetal)/members.js`

Three additional hardcoded member arrays exist in the frontend source tree.
`frontend/src/data/members.js` and `frontend/src/data (experminetal)/members.js`
(note the misspelled, space-containing directory name) are **byte-for-byte
identical** (confirmed with `diff`, both 54 lines, zero differences).
**Neither file is imported
by any application or test code** — confirmed by a repository-wide search
for `data/members` and `data (experminetal)` outside their own definitions.
`frontend/src/mockMembers.js` is likewise not imported anywhere. All three
appear to be leftover fixtures from earlier frontend development; no
document in the repository explains why three near-duplicate, unused
datasets exist side by side.

## `data/branch_activity.json`

Generated by `data/generate_branch_activity.py` (`random.seed(7)`, so its
output is deterministic across runs). Produces three top-level collections:
`members` (45 synthetic people with specialty/year/committee role),
`events` (23 events across `working_session`/`workshop`/`plenary` kinds,
each with an explicit `attendee_ids` list, sized so totals are checkable —
see the script's own comments), and `project_groups` (6 groups). Consumed
exclusively by `backend/app/routers/analytics.py`'s
`/analytics/collaboration-graph` endpoint — which, per
[security.md](security.md), is not reachable in the running application.

`data/count_pairs.py` and `data/build_naive_graph.py` are standalone
scratch scripts (not imported by the application) that read the same file to
demonstrate, respectively, how many member pairs a naive (unweighted)
projection would manufacture and why that projection was rejected in favor
of the Newman-weighted approach actually implemented in
`backend/app/collaboration_graph.py`. See
[decisions/ADR-0002](decisions/ADR-0002-collaboration-graph-weighting.md).

## `backend/scripts/generate_activity_log.py`

Populates the `activity_log` table (see [data-model.md](data-model.md)) with
random synthetic events per member (`random.seed(42)`, 0–8 events per
member, from a fixed 5-name event list). **No endpoint or notebook in the
repository reads this table back** — see [data-model.md](data-model.md)'s
finding on `activity_log`.

## `data/local-45row-backup/`

Contains `Book(Fake20).csv`, `members_cleaned.csv`, and `members_scored.csv`
(45 data rows). Undocumented, unreferenced by any script — apparently a
manual backup snapshot a developer made before regenerating the main
`data/` files. See the discrepancy note above.

## Officer allowlist: `backend/app/data/officers_seed.json`

Not member data — a fixture of five fictitious officer identities (`chair`,
`vice_chair`, `secretary`, `treasurer`, `media`, all `@ieee-essths-fake.tn`
addresses) consumed by `/auth/signup` to gate account creation. See
[security.md](security.md).

## Confidentiality

Every dataset listed above is synthetic (generated by a seeded random script,
or a fixture of fictitious identities). **Real member data must never be
committed to this repository, used in a screenshot or demo, or included in
any deliverable** — per the CDC's confidentiality requirement, repeated in
[security.md](security.md) and [overview.md](overview.md).
