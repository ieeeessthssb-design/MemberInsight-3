# Data Model

The database schema as it actually exists, read from `db/init/01_schema.sql`
(the one table Postgres provisions on first container start) and
`backend/app/models.py` (the SQLAlchemy models `Base.metadata.create_all()`
adds for anything the SQL script doesn't cover — confirmed in
`backend/app/main.py`'s comment and by inspecting the live database).
Diagram: [docs/diagrams/er-diagram.mmd](diagrams/er-diagram.mmd) (embedded below) — reflects the
schema as built, not a proposal.

Audience: anyone writing a query, a migration, or a new endpoint against
this database.

```mermaid
%% See docs/diagrams/er-diagram.mmd for the annotated source.
erDiagram
    MEMBERS {
        int member_id PK
        varchar_100 name
        date join_date
        varchar_20 year
        varchar_50 specialty
        int events_attended
        int committee_roles
        varchar certifications
        int cert_count
        int travel_grant_applications
        date last_activity_date
        varchar skills
        int skills_count
        boolean is_inactive
        int days_in_branch
        int semesters_in_branch
        float raw_score
        float engagement_score
    }
    USERS {
        int id PK
        varchar_255 email UK
        varchar hashed_password
        varchar_20 role
        varchar_20 position
    }
    ACTIVITY_LOG {
        int id PK
        int member_id FK
        varchar_30 activity_type
        varchar_200 name
        date date
        varchar_20 status
    }
    MEMBERS ||--o{ ACTIVITY_LOG : "member_id (ORM-only; no endpoint reads this table)"
```

## `members` (provisioned by `db/init/01_schema.sql`)

| Column | Type | Nullable | Default | Meaning (inferred from usage) |
|---|---|---|---|---|
| `member_id` | `SERIAL` / `INTEGER` PK | no | auto | Primary key. Set explicitly on seed/load (not left to the sequence), so `scripts/load_members.py` re-syncs the sequence with `setval()` afterward. |
| `name` | `VARCHAR(100)` | no | — | Display name. |
| `join_date` | `DATE` | no | — | Used for seniority (`semesters_in_branch`, live-computed) and the monthly-trend / by-cohort statistics. |
| `year` | `VARCHAR(20)` | yes | — | Free-text academic year (e.g. `"2nd year"`). **No enumerated/closed value list exists anywhere in the schema or backend** — the frontend derives its filter dropdown options from whatever distinct values are actually present (`frontend/src/memberSearch.js`, `getUniqueFieldValues`), rather than from a fixed list. |
| `specialty` | `VARCHAR(50)` | yes | — | Free-text specialty (e.g. `"CS"`, `"Mechatronics"`). Same "no closed list" caveat as `year`. |
| `events_attended` | `INTEGER` | yes | `0` | Count only — no linkage to which events, despite `activity_log.name` existing for exactly this purpose (see **`activity_log`** below). |
| `committee_roles` | `INTEGER` | yes | `0` | Count only, same caveat. |
| `certifications` | `VARCHAR` (unbounded) | yes | — | **Not a list column.** Stores a `";"`-joined string (e.g. `"IEEE-101; PMP"`), parsed back into a list independently by three different functions (`members.py::_to_list`, `scoring.py::_parse_list`, `clustering.py::_split`) — see [constants.md](constants.md). |
| `cert_count` | `INTEGER` | yes | `0` | **Snapshot only.** Written once by `seed.py` from the CSV's precomputed value; no endpoint reads it back — `MemberOut` derives the certification list length from `certifications` at request time instead. |
| `travel_grant_applications` | `INTEGER` | yes | `0` | Count only, same caveat as `events_attended`. |
| `last_activity_date` | `DATE` | yes | — | Drives the inactivity penalty and the active/inactive counts. No write path exists in the running application to ever update it after seeding — see [datasets.md](datasets.md). |
| `skills` | `VARCHAR` (unbounded) | yes | — | Same `";"`-joined-string pattern as `certifications`. |
| `skills_count` | `INTEGER` | yes | `0` | **Snapshot only** — same caveat as `cert_count`. |
| `is_inactive` | `BOOLEAN` | yes | `false` | **Snapshot only.** Written once at seed time from the notebook's precomputed value; the live API instead recomputes inactivity from `last_activity_date` and the current `REFERENCE_DATE` on every request (`scoring.py`, `stats.py`). This column can silently disagree with the live computation if `REFERENCE_DATE` is ever changed without re-seeding. |
| `days_in_branch` | `INTEGER` | yes | — | **Snapshot only**, same caveat — no endpoint reads it; `semesters_in_branch`-equivalent seniority is recomputed live in `scoring.py`. |
| `semesters_in_branch` | `INTEGER` | yes | — | **Snapshot only**, same caveat. |
| `raw_score` | `FLOAT` | yes | — | **Snapshot only** — the pre-floor score as computed by the notebook at seed time. Never read back; `/members/{id}/score` recomputes `raw_total` live. |
| `engagement_score` | `FLOAT` | yes | — | **Snapshot only** — same caveat as `raw_score`. `MemberOut.engagement_score` in every API response is the *live-recomputed* value from `scoring.py`, not this column. |

**Finding, not resolved here:** seven of `members`'s eighteen columns
(`cert_count`, `skills_count`, `is_inactive`, `days_in_branch`,
`semesters_in_branch`, `raw_score`, `engagement_score`) are populated once by
`seed.py` from the scored CSV and never read back by any endpoint in the
running application, which recomputes the equivalent values live from
`scoring.py` on every request instead. Whether this is intentional
(precomputed columns kept for some future direct-SQL consumer) or leftover
schema from an earlier design is not recorded anywhere in the repository.

## `users` (created by SQLAlchemy `create_all()`, not in `01_schema.sql`)

| Column | Type | Nullable | Default | Meaning |
|---|---|---|---|---|
| `id` | `INTEGER` PK | no | auto | — |
| `email` | `VARCHAR(255)`, unique, indexed | no | — | Login identity. Normalized to lowercase/stripped before storage (`schemas.NormalizedEmail`). |
| `hashed_password` | `VARCHAR` | no | — | bcrypt hash via `passlib`. |
| `role` | `VARCHAR(20)` | no | `"officer"` | **Only value ever assigned anywhere in the code is `"officer"`** — `signup()` hardcodes it; nothing in the schema, the officer seed file, or any script ever creates or checks a different role value. The CDC's "membre simple" role has no corresponding row-level distinction in this table. |
| `position` | `VARCHAR(20)` | yes | — | Copied from `backend/app/data/officers_seed.json` at signup (`chair`, `vice_chair`, `secretary`, `treasurer`, `media`) or set to `"tester"` by `scripts/create_test_officer.py`. Not read by any authorization check — `require_officer` only checks `role`, never `position`. |

## `activity_log` (created by SQLAlchemy `create_all()`, not in `01_schema.sql`)

| Column | Type | Nullable | Default | Meaning |
|---|---|---|---|---|
| `id` | `INTEGER` PK | no | auto | — |
| `member_id` | `INTEGER`, FK → `members.member_id` | no | — | — |
| `activity_type` | `VARCHAR(30)` | no | — | One of `"event"`, `"certification"`, `"grant_application"` per the model's comment — **never validated as an enum**, just a free-text column. |
| `name` | `VARCHAR(200)` | no | — | e.g. an event name. |
| `date` | `DATE` | no | — | — |
| `status` | `VARCHAR(20)` | yes | — | Comment: "only used for grant_application." |

**Finding:** this table has an ORM model, a `relationship("Member",
backref="activity_log")`, and a populate script
(`backend/scripts/generate_activity_log.py`, random synthetic data, seeded
independently of `members`), but **no router, endpoint, or notebook in the
repository ever queries it.** It is schema and tooling for a feature (a
detailed activity timeline per member) that has no consumer anywhere in the
current codebase — confirmed by a repository-wide search for
`ActivityLogEntry` and `activity_log` outside `models.py` and its own
generator script.

## No relationship between `users` and `members`

`users` authenticates officers; `members` is the analyzed roster. There is no
foreign key or other link between them — an officer's account is not tied to
any particular `members` row, and no member ever logs in (the CDC's
member-facing capabilities, where they exist at all, are not gated by a
`members`-linked account).

## Ambiguous / uncertain fields

| Field | What's uncertain |
|---|---|
| `members.year`, `members.specialty` | No closed enumeration exists in the schema, the CDC, or the code. The actual set of values in the live seeded data (`data/members_scored.csv`) includes specialties like `"Industrial"` (seen in a live cluster response) that do not appear in the CDC's own examples ("CS", "EE", etc.) — the true universe of valid values is whatever the synthetic-data generator happened to produce, not a specification. |
| `members.certifications` / `members.skills` as `VARCHAR` | Storing a delimited list in a scalar text column, rather than a normalized child table or a native array/JSON column, is a schema choice with no recorded rationale (flagged in the code itself as "à confirmer"). See [constants.md](constants.md) and [decisions/ADR-0001](decisions/ADR-0001-delimited-list-columns.md). |
| Seven "snapshot" columns on `members` (see above) | Whether they are meant to stay in sync with the live-computed values, or are dead schema, is not recorded anywhere. |
