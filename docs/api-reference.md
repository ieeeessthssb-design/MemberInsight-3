# API Reference

Every endpoint enumerated from the running application's own OpenAPI schema
(`GET /openapi.json`) on 2026-09-15, plus one endpoint that exists in the
source but is not reachable — flagged as such. Authorization status for
every route was **tested directly**, not inferred from its name or file
location (see the request/response captures below). Terms: see
[glossary.md](glossary.md).

Audience: frontend developers integrating against this API; no other source
is needed to call it.

> **Environment note confirmed while producing this documentation:** a fresh
> `pip install -r requirements.txt` at the repository root does **not**
> install `scikit-learn` or `networkx`, both of which `backend/app/main.py`
> imports transitively (via the `clusters` router → `clustering.py`, and via
> `collaboration_graph.py`). The backend **fails to start** on the
> documented install path until these are installed manually. See
> [operations/troubleshooting.md](operations/troubleshooting.md) and
> [DOCS_STATUS.md](../DOCS_STATUS.md). The endpoints below were verified
> after installing both packages by hand into the project's `.venv`.

Base URL in local development: `http://127.0.0.1:8000` (or `:8001` in the
verification session that produced the captures below — the port is not
significant to the API itself).

## Authorization summary

| Route | Auth required | Confirmed by |
|---|---|---|
| `GET /` | None | Direct call, 200 |
| `GET /health` | None | Direct call, 200 |
| `GET /health/db` | None | Direct call, 200 (DB reachable) / 503 (DB down) |
| `POST /auth/signup` | None (but gated by allowlist + shared code) | Direct call |
| `POST /auth/login` | None | Direct call |
| `GET /members`, `GET /members/{id}`, `GET /members/{id}/score` | **Officer JWT** (`require_officer`) | 401 with no token; 200 with a valid officer token |
| `GET /stats/*` (all five) | **Officer JWT**, enforced once at the router level (`dependencies=[Depends(require_officer)]`) | 401 with no token |
| `GET /analytics/clusters`, `GET /analytics/clusters/summary` | **Officer JWT** | 401 with no token (via `require_officer` dependency); 200 with a valid token |
| `GET /reports/monthly`, `/reports/post-event`, `/reports/travel-grant` | **Officer JWT** | 200 with a valid token, verified PDF returned |
| `GET /analytics/collaboration-graph` | **Coded as officer-only, but unreachable** — see below | 404 regardless of token, because the router is never registered in `main.py` |

## `GET /`

Root landing route.

**Response 200:**
```json
{"message": "MemberInsight API is running.", "docs": "/docs"}
```

## `GET /health`

**Response 200:**
```json
{"status": "ok"}
```

## `GET /health/db`

Executes `SELECT 1` against the database.

**Response 200:** `{"status": "ok"}` — **Response 503** (captured shape):
`{"status": "error"}` if the connection raises `OperationalError`.

## `POST /auth/signup`

No auth required to call, but three gates apply in order:

1. `OFFICER_SIGNUP_CODE` must be set server-side, or the request is refused
   before checking anything else.
2. The submitted `signup_code` must match it (constant-time compare).
3. The email must appear in `backend/app/data/officers_seed.json`.

**Request body** (`UserCreate`):
```json
{"email": "chair@ieee-essths-fake.tn", "password": "a-valid-8-72-byte-password", "signup_code": "<shared code>"}
```

**Captured 503** (signup code unset — this is the live default state, since
`OFFICER_SIGNUP_CODE` is empty in the current `.env`):
```json
{"detail": "Account creation is disabled. Ask an officer to set the signup code."}
```

**Captured 422** (password under 8 characters):
```json
{"detail":[{"type":"string_too_short","loc":["body","password"],"msg":"String should have at least 8 characters","input":"short","ctx":{"min_length":8}}]}
```

**403** (wrong code, or code correct but email not allowlisted) — response
shape: `{"detail": "Invalid signup code."}` or `{"detail": "Only IEEE ESSTHS
officers can create a MemberInsight account."}` (not re-captured live because
the code is currently disabled server-side; read directly from
`backend/app/routers/auth.py`, lines 58–68).

**200** (`UserOut`): `{"id": 2, "email": "...", "role": "officer", "position": "chair"}`.

## `POST /auth/login`

**Request body** (`UserLogin`): `{"email": "...", "password": "..."}`

**Captured 200:**
```json
{"access_token": "<175-char JWT>", "token_type": "bearer"}
```
Token payload: `{"sub": "<email>", "role": "officer", "exp": <now+3600s>}`,
signed HS256 with `SECRET_KEY`.

**Captured 401** (wrong password): `{"detail": "Incorrect email or password"}`

**Captured 429** (after 5 failed attempts for the same email within 15
minutes): status 429, no body captured beyond the status code in this pass;
the source (`backend/app/routers/auth.py`) sets
`{"detail": "Too many failed login attempts. Try again later."}`. The
counter is **in-process** (a plain dict) — it resets on backend restart and
is not shared across multiple worker processes, per the code's own comment.

## `GET /members`

**Requires:** officer JWT. **Captured 401** with no `Authorization` header.

**Captured 200** (truncated; live synthetic data, 2026-09-15):
```json
[{"member_id":1,"name":"Nour Bel Haj","join_date":"2024-10-13","year":"3rd year","specialty":"Mechatronics","events_attended":0,"committee_roles":2,"certifications":["IEEE Leadership Cert","Cisco NetAcad Networking"],"travel_grant_applications":3,"last_activity_date":"2026-06-27","skills":["C++"],"engagement_score":11.5}, ...]
```
Plain JSON array, no pagination, no envelope, no query/filter parameters of
any kind — the entire `members` table is returned on every call. Filtering
and searching happen **entirely client-side** afterward — see
[docs/diagrams/search-filter-export-sequence.mmd](diagrams/search-filter-export-sequence.mmd)
and [security.md](security.md).

Note the returned `engagement_score` (`11.5`) exceeds the CDC's stated 0–10
scale — see [docs/analytics/engagement-score.md](analytics/engagement-score.md).

## `GET /members/{member_id}`

Same shape as one element of the list above. **Captured 404**
(`member_id=9999`): `{"detail": "Member not found"}`.

## `GET /members/{member_id}/score`

**Captured 200** (`member_id=1`):
```json
{"member_id":1,"score":11.5,"breakdown":{"events_points":0.0,"committee_points":4.0,"certification_points":3.0,"travel_grant_points":3.0,"seniority_points":1.5,"inactivity_penalty":0.0,"raw_total":11.5,"final_score":11.5}}
```

## `GET /stats/overview`

**Captured 200:**
```json
{"total_members":45,"active_members":11,"inactive_members":34,"active_rate":24.4,"reference_date":"2026-07-22"}
```
`total_members = 45` here, while the checked-in `data/members_scored.csv`
has 50 rows — see [datasets.md](datasets.md) for the confirmed cause.

## `GET /stats/by-year`, `GET /stats/by-specialty`

Both return `list[CategoryCount]`: `[{"label": "...", "count": N,
"percentage": P}, ...]`, grouped and percentaged server-side over the whole
table (SQL `GROUP BY`).

## `GET /stats/skills`

Query parameter: `limit` (int, `1..50`, default `10`). Response:
`list[CategoryCount]` of the most common individual skills, aggregated in
Python (`Counter`) because `skills` is a delimited text column, not a
relational one.

## `GET /stats/monthly-trend`

No parameters. Returns `list[MonthlyTrendPoint]`:
`[{"month": "YYYY-MM-01", "joined": N, "cumulative": N}, ...]`, one row per
calendar month between the earliest and latest `join_date` in the table
(gap months included with `joined: 0`), computed via one SQL query using
`generate_series`. Returns `[]` if the table is empty.

## `GET /analytics/clusters` and `GET /analytics/clusters/summary`

**Requires:** officer JWT. `K = 4` (hardcoded — see
[constants.md](constants.md)). If fewer than `K` members exist, both return
`{"...": [], "note": "Need at least 4 members to cluster; found N."}`
instead of erroring.

**Captured 200** (`/analytics/clusters/summary`, truncated, 2026-09-15, real
live data — cluster statistics only, no individual member identities):
```json
{"clusters":[
  {"cluster_id":0,"label":"Active officers-in-training","size":10,"dominant_specialty":"Industrial","n_events":3.5,"committee_role":1.0,"n_certifications":1.9,"n_grants":1.2,"n_skills":2.4,"engagement_score":12.15},
  {"cluster_id":1,"label":"Veteran / highly engaged","size":10,"dominant_specialty":"EE","n_events":11.2,"committee_role":1.0,"n_certifications":1.0,"n_grants":1.8,"n_skills":2.3,"engagement_score":18.0},
  {"cluster_id":2,"label":"Steady / moderate engagement","size":14,"dominant_specialty":"EE","n_events":6.36,"committee_role":0.0,"n_certifications":1.57,"n_grants":2.14,"n_skills":2.36,"engagement_score":11.25},
  {"cluster_id":3,"label":"Steady / moderate engagement","size":11,"dominant_specialty":"Telecom", "...": "..."}
]}
```
See [docs/analytics/clustering.md](analytics/clustering.md) for the method
and its limits.

Clusters are recomputed from scratch on every call (`date.today()` is used
as the reference date here — **not** the shared `REFERENCE_DATE` used
everywhere else in the codebase; see
[docs/analytics/clustering.md](analytics/clustering.md)). No cluster
assignment is persisted.

## `GET /reports/monthly`, `GET /reports/post-event`, `GET /reports/travel-grant`

**Requires:** officer JWT. All three return `application/pdf` with
`Content-Disposition: attachment`.

- `/reports/monthly?year=YYYY&month=M` — **captured live**: `year=2026`,
  `month=6` → 200, `application/pdf`, 2946-byte file,
  `memberinsight-monthly-2026-06.pdf`.
- `/reports/post-event?event_name=...`
- `/reports/travel-grant?grant_name=...`

**Captured 422** (missing required query params on `/reports/monthly`):
```json
{"detail":[{"type":"missing","loc":["query","year"],"msg":"Field required","input":null},{"type":"missing","loc":["query","month"],"msg":"Field required","input":null}]}
```

**Critical, confirmed defect:** all three endpoints render their PDF from
`backend/app/mock_members.py`'s hardcoded single-member list — **never** from
the real `members` table (45 live rows). Every report, for any month, event,
or grant name, describes the same one fake member or an empty
"no matching members" table. See
[docs/diagrams/report-generation-sequence.mmd](diagrams/report-generation-sequence.mmd)
and [security.md](security.md).

```mermaid
%% Sequence diagram — PDF report generation, AS IMPLEMENTED (verified live:
%% GET /reports/monthly?year=2026&month=6 returned 200, application/pdf,
%% a 2946-byte file, on 2026-09-15).
%% Caption: request through data assembly, rendering and delivery — and the
%% confirmed defect that this path never touches the real member data.
sequenceDiagram
    actor O as Officer
    participant FE as (no UI wired to this — tested via direct HTTP call)
    participant API as FastAPI /reports router
    participant Mock as mock_members.MOCK_MEMBERS
    participant RL as ReportLab (reports.py)

    O->>API: GET /reports/monthly?year=2026&month=6\n(Authorization: Bearer <officer token>)
    API->>API: require_officer dependency
    API->>Mock: _get_members() — "TODO: replace with the real\nmember data source once available"
    Mock-->>API: hardcoded list containing ONE fake member\n("Yassine Trabelsi", id "a1b2c3d4-0001")
    API->>RL: build_monthly_report_pdf(mock_members, year, month)
    RL->>RL: compute_monthly_stats() — counts, by_year,\nby_specialty, engagement_levels, top_skills\nover the mock list only
    RL->>RL: SimpleDocTemplate + Table/Paragraph flowables
    RL-->>API: PDF bytes
    API-->>O: 200 application/pdf\nContent-Disposition: attachment; filename="memberinsight-monthly-2026-06.pdf"
    Note over API,Mock: DEFECT: the real `members` table (45 seeded rows)\nis never read. Every generated report describes the\nsame single mock member regardless of which officer,\nmonth, event or grant is requested. No frontend page\nlinks to these endpoints; they were only reached here\nby calling the API directly. See api-reference.md and\nDOCS_STATUS.md.
```
(source: [docs/diagrams/report-generation-sequence.mmd](diagrams/report-generation-sequence.mmd))
 No frontend page calls any of these three
endpoints — confirmed by a repository-wide search of `frontend/src`.

## `GET /analytics/collaboration-graph` — **coded, tested, unreachable**

Defined in `backend/app/routers/analytics.py`, gated by `require_officer`,
covered by `tests/test_analytics_endpoint.py`. **`backend/app/main.py` never
calls `app.include_router()` for this module** — confirmed by reading
`main.py`'s five `include_router` calls (`members`, `stats`, `auth`,
`reports`, `clusters` — no `analytics`) and by a live call:

**Captured 404** (with a valid officer token): plain FastAPI 404, not a 401
or 403 — the route simply does not exist in the running app.

Running the test suite confirms this independently of the manual check
above:
```
FAILED tests/test_analytics_endpoint.py::test_collaboration_graph_requires_authentication - assert 404 == 401
FAILED tests/test_analytics_endpoint.py::test_collaboration_graph_payload_shape_when_authenticated - assert 404 == 200
2 failed, 71 passed
```
See [docs/analytics/collaboration-graph.md](analytics/collaboration-graph.md)
for what the endpoint would return if it were registered.

## Error response shape

FastAPI's default: `{"detail": "..."}` for a string detail (401, 403, 404,
429, 503), or `{"detail": [{"type", "loc", "msg", "input", ...}, ...]}` for
422 validation errors — captured above for both signup and the reports
endpoint.
