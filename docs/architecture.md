# Architecture

What each component in the running system is responsible for, how requests
flow between them, and every scaling limit that can be demonstrated from the
code rather than assumed. Diagram:
[docs/diagrams/architecture.mmd](diagrams/architecture.mmd) (embedded below).

Audience: a developer deciding which component to change for a given task.

> Diagram source files render as images when rendered by a Mermaid-aware
> viewer of the repository; standalone `.svg` exports could not be produced
> in this environment (headless Chromium's system libraries were missing
> and this environment has no permission to install them) — see
> [DOCS_STATUS.md](../DOCS_STATUS.md). The `.mmd` source is committed and
> also embedded inline below.

```mermaid
%% System architecture — AS BUILT, verified against the repository and the
%% running application on 2026-09-15. Not a proposal.
%% Caption: what components exist, how they talk to each other, and every
%% path by which data can leave the application's control.
flowchart TB
    subgraph client["Browser (officer's machine)"]
        FE["React SPA (Vite dev server)\nfrontend/src\nlocalStorage: JWT"]
    end

    subgraph server["Local host / Docker (docker-compose.yml)"]
        API["FastAPI backend\nbackend/app/main.py\n:8000"]
        DB[("PostgreSQL 16\nmemberinsight_db\n:5432 container / host port from DB_PORT")]
    end

    subgraph offline["Offline pipeline (not part of the running app)"]
        NB1["notebooks/01_load_and_clean.ipynb"]
        NB2["notebooks/scoring_pipeline.ipynb"]
        CSV1["data/member_synthetic.csv"]
        CSV2["data/members_cleaned.csv"]
        CSV3["data/members_scored.csv"]
    end

    CSV1 --> NB1 --> CSV2 --> NB2 --> CSV3

    FE -- "HTTPS/HTTP JSON, Bearer JWT\nfetch()" --> API
    API -- "SQLAlchemy / psycopg2" --> DB
    CSV3 -- "seed_members() on backend startup\n(idempotent: skipped if members has rows)" --> DB

    API -- "GET /members, /stats/*, /members/{id}/score" --> FE
    API -- "POST /auth/login, /auth/signup" --> FE

    FE -- "CSV file (Blob + <a download>)\nclient-side, browser Save dialog" --> EXIT1["Member data leaves the app:\nlocal file on officer's machine"]
    API -- "PDF file (Content-Disposition: attachment)\nGET /reports/monthly|post-event|travel-grant" --> EXIT2["Report data leaves the app:\ndownloaded PDF\n(built from hardcoded mock_members.py,\nNOT the Postgres members table — see api-reference.md)"]

    classDef exit fill:#fee2e2,stroke:#b91c1c,color:#7f1d1d;
    class EXIT1,EXIT2 exit;

    classDef offline fill:#f3f4f6,stroke:#9ca3af,color:#374151;
    class NB1,NB2,CSV1,CSV2,CSV3 offline;
```
(source: [docs/diagrams/architecture.mmd](diagrams/architecture.mmd))

## Components

| Component | Responsibility | Confirmed by |
|---|---|---|
| **React SPA** (`frontend/`, Vite + React 19 + Recharts + Tailwind) | All rendering, all client-side search/filter/CSV-export logic, JWT storage and expiry handling. Talks to the backend exclusively over HTTP/JSON. Served either by the host's `npm run dev` (live-reload) or, since `frontend/Dockerfile` was added, by a containerized `nginx` serving the built `dist/` — see [operations/deploy.md](operations/deploy.md). | `frontend/src/App.jsx`, `pages/*.jsx`; 91/91 frontend tests pass (`npm test`, 2026-09-15). |
| **FastAPI backend** (`backend/app/`) | Authentication/authorization, the engagement-score formula, all statistics aggregation, clustering, PDF report generation. Stateless per-request except the in-process login-throttle dict. | `backend/app/main.py`; live `GET /openapi.json`, 17 route operations confirmed reachable. |
| **PostgreSQL 16** (Docker, `db/init/01_schema.sql` + SQLAlchemy `create_all()`) | Sole persistent store: `members`, `users`, `activity_log` (unused — see [data-model.md](data-model.md)). | `docker ps` (container `memberinsight_db`, healthy); live schema inspection. |
| **Jupyter notebooks** (`notebooks/`) | Offline data-cleaning and scoring pipeline that *produces* the CSV the backend seeds from. **Not part of the running application** — no notebook is invoked by the API at request time. | `backend/app/seed.py` reads a static CSV, not a notebook; confirmed by the notebooks' own "Input/Output" markdown headers. |
| **`data/` generation scripts** (`generate_branch_activity.py`, `count_pairs.py`, `build_naive_graph.py`, `generate_activity_log.py`) | One-off, developer-run generators for synthetic fixtures. Not invoked by the running app. | Read directly; none imported by `backend/app` or `frontend/src`. |

## Startup sequence

`backend/app/main.py` runs five steps in a fixed order at import time, before
any request is served:

```
Base.metadata.create_all(bind=engine)   # adds `users` if missing; never alters an existing table
run_startup_migrations(engine)          # backend/app/migrations.py — DDL for columns create_all() can't add
seed_members()                          # backend/app/seed.py — idempotent, skipped if `members` has rows
sync_member_id_sequence(engine)         # re-syncs the PK sequence after seed's explicit member_ids
backfill_engagement_scores(SessionLocal)# fills engagement_score/raw_score for any pre-existing NULL rows
```

This project has no Alembic (or other migration tool). The schema instead
comes from two places that never overlap: `db/init/01_schema.sql`, which
Postgres only plays on a *volume with no existing data*, and
`Base.metadata.create_all()`, which creates missing tables but never alters
an existing one. `backend/app/migrations.py` exists to close the resulting
gap — adding a column to `members` on an already-seeded database goes
through neither of those paths otherwise. It is a short, hand-maintained
list of idempotent DDL statements (`ADD COLUMN IF NOT EXISTS`, currently just
`members.is_archived` — see [ADR-0007](decisions/ADR-0007-soft-delete-members.md))
replayed on every startup, in the same idempotent-work-at-import spirit as
`seed_members()`, rather than a full migration framework for what is so far
one statement. A failed statement is logged and swallowed rather than
raised, so the backend can still serve read routes even if a DDL is rejected
(for example, insufficient privileges on a managed Postgres instance).

`migrations.py` also owns two related startup fixups that aren't schema
changes: `sync_member_id_sequence` (because `seed.py` inserts explicit
`member_id`s without advancing the sequence behind them, so the first
`POST /members` on a freshly seeded database would otherwise collide on the
primary key) and `backfill_engagement_scores` (a one-time catch-up for rows
written before scores were persisted on write, per `routers/members.py`;
its `IS NULL` filter makes every later restart a no-op).

## Request flow (typical: officer views the dashboard)

1. Officer authenticates (`POST /auth/login`) → JWT stored in `localStorage`.
2. `OverviewPage` fires five parallel `GET` requests
   (`/stats/overview`, `/members`, `/stats/by-year`, `/stats/by-specialty`,
   `/stats/skills`) via `useApi`, each independently loading/erroring.
3. `/members`'s full response is held in browser state; every subsequent
   search, filter, or CSV export is a pure client-side operation over that
   already-fetched array — **no additional network round-trip per
   keystroke**. See
   [docs/diagrams/search-filter-export-sequence.mmd](diagrams/search-filter-export-sequence.mmd)
   (embedded below).
4. Selecting a member navigates to `MemberProfilePage`, which fires two more
   requests (`GET /members/{id}`, `GET /members/{id}/score`).

```mermaid
%% Sequence diagram — member search, filtering and CSV export, AS IMPLEMENTED.
%% Caption: confirms filtering/search is entirely CLIENT-SIDE (the backend
%% has no query/filter parameters on GET /members at all — read from
%% backend/app/routers/members.py, which takes no query params), and shows
%% exactly where data leaves the application (a file written to the
%% officer's own machine via a browser download, never a network call).
sequenceDiagram
    actor O as Officer
    participant UI as OverviewPage / MemberSearch.jsx
    participant API as FastAPI GET /members
    participant DB as PostgreSQL

    O->>UI: opens Overview page
    UI->>API: GET /members (Bearer token, no query params)
    API->>DB: SELECT * FROM members
    DB-->>API: all rows
    API-->>UI: 200 [MemberOut, ...]  (full roster, every field)
    Note over UI: entire roster now held in browser memory/state

    loop every keystroke / filter change (text, engagement level, year,\nspecialty, min/max score)
        O->>UI: types or picks a filter
        UI->>UI: memberSearch.js searchMembers(members, query)\n(pure in-memory Array.filter — no network call)
        UI-->>O: re-renders the filtered list
    end

    O->>UI: clicks "Export CSV"
    UI->>UI: csvExport.js buildCsvContent(filteredResults)\n(client-side string building, formula-injection guarded)
    UI->>UI: downloadCsv() creates a Blob + <a download> + click()
    UI-->>O: browser Save dialog — file written to local disk
    Note over UI,O: DATA EXIT POINT: filtered member data leaves the\napplication's control as a local CSV file. No server\nendpoint is involved in the export itself.
```
(source: [docs/diagrams/search-filter-export-sequence.mmd](diagrams/search-filter-export-sequence.mmd))

## Demonstrated scaling limit

`GET /members` has **no pagination, no filtering, and no field
projection** — confirmed by reading `backend/app/routers/members.py` (the
route takes no query parameters at all) and by the live capture in
[api-reference.md](api-reference.md). Every call:

- Loads every row of `members` into memory (`db.query(models.Member).all()`).
- Recomputes the full engagement-score breakdown for every member, on every
  call, via `compute_engagement_score()` — a pure-Python function over
  in-memory fields, not a cached or precomputed value (confirmed: the
  `engagement_score` column on `members` is written once at seed time and
  never read back — see [data-model.md](data-model.md)).

At the current, synthetic scale (45–50 rows) this is unmeasurable. The cost
is **linear in member count per request**, with no caching layer anywhere in
the stack (no Redis, no HTTP cache headers set on any response — confirmed
by inspecting every router). At an officer-branch scale in the low
thousands of members this would still likely be sub-second per request on
commodity hardware, since the score formula itself is O(1) arithmetic per
row; the more consequential limit is architectural, not computational:
**every filter/search operation ships the entire roster to the browser on
every page load**, so response payload size (and the time to first
interactive filter) grows linearly with total member count, with no way to
avoid it short of a source change.

The clustering endpoints (`/analytics/clusters*`) similarly refit a k-means
model from scratch on every request (`db.query(Member).all()` then
`fit_kmeans()`) — no persisted cluster assignment exists anywhere.

## Why the collaboration graph is architecturally isolated

`backend/app/routers/analytics.py` (the collaboration-graph endpoint) reads
`data/branch_activity.json` directly from disk on every call — it does
**not** query Postgres at all, unlike every other analytics endpoint. The
router is now registered and the endpoint is reachable, but this data-source
split remains: the member names shown on the Collaboration page come from
that flat file, so a member edited in the database will not change there.
Reconciling the two sources is outstanding work.

## Deployment topology

See [operations/deploy.md](operations/deploy.md) and
[docs/diagrams/deployment.mmd](diagrams/deployment.mmd). Summary: the
repository contains a Docker Compose setup for the database and backend,
and a plain Vite dev server for the frontend — no hosting/CI configuration
of any kind was found (no `Dockerfile` for the frontend, no
`vercel.json`/`render.yaml`/`Procfile`/`fly.toml`, no `.github/` directory).
The system as built is a **local development/demo deployment**, not a hosted
one.

## Backend domain classes

Request/response models (Pydantic), persistence models (SQLAlchemy), and
the distinct analytical service modules, and how they relate:

```mermaid
%% Backend domain class diagram — AS BUILT.
%% Caption: request/response models (Pydantic), the persistence models
%% (SQLAlchemy), and the analytical service modules, and how they relate.
classDiagram
    class Member {
        <<SQLAlchemy model>>
        +int member_id
        +str name
        +date join_date
        +str year
        +str specialty
        +int events_attended
        +int committee_roles
        +str certifications
        +int cert_count
        +int travel_grant_applications
        +date last_activity_date
        +str skills
        +int skills_count
        +bool is_inactive
        +int days_in_branch
        +int semesters_in_branch
        +float raw_score
        +float engagement_score
    }

    class User {
        <<SQLAlchemy model>>
        +int id
        +str email
        +str hashed_password
        +str role
        +str position
    }

    class ActivityLogEntry {
        <<SQLAlchemy model — orphaned, no reader>>
        +int id
        +int member_id
        +str activity_type
        +str name
        +date date
        +str status
    }
    ActivityLogEntry --> Member : member_id FK

    class MemberOut {
        <<Pydantic response model>>
        +int member_id
        +str name
        +date join_date
        +List~str~ certifications
        +List~str~ skills
        +float engagement_score
    }
    class ScoreBreakdown {
        <<Pydantic response model>>
        +float events_points
        +float committee_points
        +float certification_points
        +float travel_grant_points
        +float seniority_points
        +float inactivity_penalty
        +float raw_total
        +float final_score
    }
    class MemberScoreOut {
        <<Pydantic response model>>
        +int member_id
        +float score
        +ScoreBreakdown breakdown
    }
    MemberScoreOut --> ScoreBreakdown

    class UserCreate {
        <<Pydantic request model>>
        +EmailStr email
        +str password
        +str signup_code
    }
    class UserLogin {
        <<Pydantic request model>>
        +EmailStr email
        +str password
    }
    class UserOut {
        <<Pydantic response model>>
        +int id
        +str email
        +str role
        +str position
    }
    class Token {
        <<Pydantic response model>>
        +str access_token
        +str token_type
    }

    class StatsOverview {
        <<Pydantic response model>>
        +int total_members
        +int active_members
        +int inactive_members
        +float active_rate
        +date reference_date
    }
    class CategoryCount {
        <<Pydantic response model>>
        +str label
        +int count
        +float percentage
    }
    class MonthlyTrendPoint {
        <<Pydantic response model>>
        +date month
        +int joined
        +int cumulative
    }

    class ScoringService {
        <<module: app/scoring.py>>
        +compute_engagement_score(...) ScoreResult
        REFERENCE_DATE
        INACTIVITY_THRESHOLD_DAYS
        SEMESTER_LENGTH_DAYS
    }
    ScoringService ..> Member : reads fields
    MemberOut ..> ScoringService : engagement_score computed live
    MemberScoreOut ..> ScoringService

    class ClusteringService {
        <<module: app/clustering.py>>
        +build_feature_matrix(members, ref_date)
        +fit_kmeans(X, k)
        +describe_clusters(df, labels)
        +name_clusters(profiles, means)
    }
    ClusteringService ..> ScoringService : engagement_score feature
    ClusteringService ..> Member

    class CollaborationGraphService {
        <<module: app/collaboration_graph.py — reads a flat file, not Postgres>>
        +build_graph(data, weighting)
        +prune_weak_edges(G, min_weight)
        +compute_centrality(G)
        +detect_communities(G)
        PROJECT_GROUP_WEIGHT
        DEFAULT_MIN_WEIGHT
    }
    CollaborationGraphService ..> "data/branch_activity.json" : reads flat file, not Postgres

    class ReportsService {
        <<module: app/reports.py>>
        +build_monthly_report_pdf(members, year, month)
        +build_post_event_report_pdf(members, event_name)
        +build_travel_grant_report_pdf(members, grant_name)
    }
    ReportsService ..> "mock_members.MOCK_MEMBERS" : hardcoded single fake member, NOT the Member table
```
(source: [docs/diagrams/class-diagram.mmd](diagrams/class-diagram.mmd))
