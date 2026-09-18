# API Reference

Every endpoint enumerated from the running application's own OpenAPI schema
(`GET /openapi.json`) on 2026-09-15, plus one endpoint that exists in the
source but is not reachable — flagged as such. Authorization status for
every route was **tested directly**, not inferred from its name or file
location (see the request/response captures below). Terms: see
[glossary.md](glossary.md).

Audience: frontend developers integrating against this API; no other source
is needed to call it.

> **Environment note (resolved 2026-09-18):** the root `requirements.txt` used to
> omit `scikit-learn` and `networkx`, both of which `backend/app/main.py`
> imports transitively (via the `clusters` router → `clustering.py`, and via
> `collaboration_graph.py`), so the backend failed to start on the documented
> install path. Both are now pinned in `requirements.txt`, and a fresh
> `pip install -r requirements.txt` is sufficient. The earlier state is
> recorded in [DOCS_STATUS.md](../DOCS_STATUS.md).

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
| `GET /members`, `GET /members/{id}`, `GET /members/{id}/score`, `GET /members/{id}/attrition-risk` | **Officer JWT** (`require_officer`) | 401 with no token; 200 with a valid officer token |
| `POST /members`, `PATCH /members/{id}`, `DELETE /members/{id}`, `POST /members/{id}/restore` | **Officer JWT** | 401 with no token, 403 with a non-officer token — both asserted in `tests/test_members_crud.py` |
| `POST`/`DELETE` on `/members/{id}/skills`, `/members/{id}/certifications` | **Officer JWT** | Same |
| `GET`/`POST` `/members/{id}/activities`, `DELETE /members/{id}/activities/{activity_id}` | **Officer JWT** | Same |
| `GET /auth/me`, `POST /auth/change-password` | **Officer JWT**, resolved to the officer's own `users` row (`get_current_officer`) | 401 with no token or an orphaned token; 403 with a non-officer token |
| `GET /stats/*` (all five) | **Officer JWT**, enforced once at the router level (`dependencies=[Depends(require_officer)]`) | 401 with no token |
| `GET /analytics/clusters`, `GET /analytics/clusters/summary` | **Officer JWT** | 401 with no token (via `require_officer` dependency); 200 with a valid token |
| `GET /reports/monthly`, `/reports/post-event`, `/reports/travel-grant` | **Officer JWT** | 200 with a valid token, verified PDF returned |
| `GET /analytics/collaboration-graph` | **Officer JWT** (`require_officer`) | 401 with no token; 200 with a valid officer token |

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
Plain JSON array, no pagination, no envelope. One query parameter:
`include_archived` (bool, default `false`) — when true, soft-deleted members are
included as well, each carrying `"is_archived": true`. Otherwise the entire
non-archived `members` table is returned on every call. Filtering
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

## `GET /members/{member_id}/attrition-risk`

How closely an active member's profile resembles members who went inactive.
This is a similarity indicator, not a forecast. See
[analytics/attrition.md](analytics/attrition.md). `status` is one of
`predicted`, `already_inactive`, `insufficient_history` or `insufficient_data`.
Only `predicted` fills `risk_probability`, `risk_level`, `top_factors` and `model`.

**Captured 200** (`member_id=1`, 2026-09-18):
```json
{"member_id":1,"status":"predicted","risk_probability":0.739,"risk_level":"high","top_factors":[{"feature":"year=3rd year","contribution":0.816,"direction":null},{"feature":"n_certifications","contribution":0.503,"direction":"above_average"},{"feature":"committee_roles","contribution":0.406,"direction":"above_average"}],"model":{"n_train":44,"n_inactive":34,"cv_roc_auc":0.644,"cv_accuracy":0.659,"majority_baseline_accuracy":0.773},"reference_date":"2026-07-22","warning":null}
```
401 without a token, 404 for an unknown or archived member.

## Officer write access to the roster

Added so officers can maintain the roster rather than only read it. Every route
below requires an officer JWT. Captured live on 2026-09-18 against the synthetic
seeded dataset.

### `POST /members`

Creates a member. **`member_id` is never accepted from the client** — it comes
from the Postgres sequence, which `app/migrations.py` re-syncs at startup
(`seed.py` inserts explicit ids without advancing it, so without that fix the
first create would collide on the primary key).

**Request body** (`MemberCreate`) — only `name` and `join_date` are required:
```json
{"name":"Test Member","join_date":"2025-01-15","year":"2nd year","specialty":"CS","skills":["Python","python"],"certifications":["IEEE-101"]}
```

**Captured 201** — note `"python"` was dropped: entries are de-duplicated
case-insensitively on write.
```json
{"member_id":51,"name":"Test Member","join_date":"2025-01-15","year":"2nd year","specialty":"CS","events_attended":0,"committee_roles":0,"certifications":["IEEE-101"],"travel_grant_applications":0,"last_activity_date":null,"skills":["Python"],"engagement_score":3.0,"is_archived":false}
```

**422** if `name` is empty or over 100 characters, a counter is negative, or any
skill/certification contains `";"` (the list separator — see
[ADR-0001](decisions/ADR-0001-delimited-list-columns.md)):
```json
{"detail":[{"type":"value_error","loc":["body","items"],"msg":"Value error, ';' separates entries and cannot appear inside one","input":["C++; Python"]}]}
```

### `PATCH /members/{member_id}`

Partial update; returns the full `MemberOut`. **Only the fields present in the
body are touched** — a field left out is unchanged, which is not the same as
sending it as `null`, which clears it. 404 if the member does not exist or is
archived.

### `DELETE /members/{member_id}` and `POST /members/{member_id}/restore`

**Soft delete** — see [ADR-0007](decisions/ADR-0007-soft-delete-members.md).
`DELETE` sets `is_archived = true` and returns **204**; the row and its activity
history survive. It is idempotent. The member then 404s on every read route and
disappears from `/stats/*`, `/analytics/clusters*` and `/reports/*`, but is
still returned by `GET /members?include_archived=true`. `POST .../restore`
reverses it and returns the member.

Captured: `/stats/overview` `total_members` went 45 → 46 on create, back to 45
on archive, and 46 again on restore.

### `POST|DELETE /members/{member_id}/skills` and `.../certifications`

```
POST   /members/{id}/skills                 body: {"items": ["React", "SQL"]}
DELETE /members/{id}/skills/{skill}
POST   /members/{id}/certifications         body: {"items": ["PMP"]}
DELETE /members/{id}/certifications/{name}
```
All four return the updated `MemberOut`. Adding an entry the member already has
is a no-op whatever the casing; removing is case-insensitive. Certifications
feed the engagement score, so adding one changes `engagement_score` in the same
response.

### `GET|POST /members/{member_id}/activities`, `DELETE .../activities/{activity_id}`

The first endpoints in the application to read or write `activity_log` — a table
that previously had a model and a generator script but no consumer.

**Request body** (`ActivityCreate`):
```json
{"activity_type":"event","name":"Robotics Workshop","date":"2026-07-01"}
```
`activity_type` is validated against `"event"`, `"certification"` and
`"grant_application"`; anything else is a 422. (The column itself is still free
text — the constraint is in the schema, not the database.)

**Captured 201:**
```json
{"id":1,"member_id":51,"activity_type":"event","name":"Robotics Workshop","date":"2026-07-01","status":null}
```

Logging an activity also updates the member, which is the point of the endpoint:

| `activity_type` | Effect on the member |
|---|---|
| `event` | `events_attended += 1` |
| `grant_application` | `travel_grant_applications += 1` |
| `certification` | the activity's `name` is appended to `certifications` |
| *all three* | `last_activity_date` advances to the activity's date, if later |

This is the **only write path to `last_activity_date` in the application** —
the field that drives the inactivity penalty, previously frozen at seed time.

Captured after logging the event above: `events_attended` 0 → 1,
`last_activity_date` `null` → `"2026-07-01"`, `engagement_score` 3.0 → 5.5.

`DELETE` returns 204 and reverses the counter (floored at 0). Counters are
incremented and decremented, never recomputed from `activity_log`: the seeded
counters have no rows in that table, so recounting would erase a member's entire
seeded history. `last_activity_date` is deliberately **not** rolled back for the
same reason. `GET` returns the member's activities, newest first.

## `GET /auth/me`

The signed-in officer. Resolved through `get_current_officer`, which loads the
`users` row rather than trusting the token alone — so a token for an account
that no longer exists is rejected immediately instead of staying valid until it
expires.

**Captured 200:**
```json
{"id":1,"email":"tester@ieee-essths-fake.tn","role":"officer","position":"tester"}
```

## `POST /auth/change-password`

**Request body** (`PasswordChange`):
```json
{"current_password":"...","new_password":"..."}
```

Captured status codes, in order of the checks:

| Case | Status |
|---|---|
| Correct current password, valid new one | **204** |
| Wrong current password | **401** `{"detail":"Current password is incorrect"}` |
| New password under 8 or over 72 characters | **422** |
| New password identical to the current one | **400** |
| More than 5 wrong attempts in 15 minutes | **429** |

Wrong attempts feed the *same* in-process counter as `/auth/login`, keyed by
email, so a stolen token cannot be used as an unlimited password-guessing
oracle. Verified live: the old password stops working and the new one logs in.

**Existing JWTs are not revoked** — they are stateless and there is no denylist,
so a token issued before the change remains valid until it expires. The frontend
signs the officer out after a successful change rather than relying on the
server to invalidate anything.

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

## `GET /analytics/collaboration-graph`

Defined in `backend/app/routers/analytics.py`, gated by `require_officer`,
registered in `backend/app/main.py`, and covered by
`tests/test_analytics_endpoint.py` (all passing). The **Collaboration** page
in the frontend is its only consumer.

**Query parameter:** `min_weight` (float, `>= 0`, default `0.25` —
`DEFAULT_MIN_WEIGHT` in `collaboration_graph.py`). Ties weaker than this are
pruned before centrality and community detection run, so the threshold
changes the result, not just the rendering. The value actually applied is
echoed back in `summary.min_weight`.

**Response shape:**

```json
{
  "nodes": [
    {
      "id": 1,
      "name": "Skander Meddeb",
      "specialty": "Mechatronics",
      "year": "3rd year",
      "strength": 3.232,
      "betweenness": 0.0,
      "degree": 3,
      "community": 3
    }
  ],
  "edges": [
    { "source": 1, "target": 22, "weight": 1.1, "shared": 2 }
  ],
  "summary": {
    "member_count": 45,
    "edge_count": 152,
    "isolated_count": 5,
    "min_weight": 0.25,
    "warning": null
  }
}
```

Notes a caller needs:
- `community` is `null` for a member with no tie surviving the threshold.
  Those members are still returned as nodes — they are a finding, not noise
  to hide — and the frontend renders them in grey rather than dropping them.
- `betweenness` is computed on edge *distance* (`1/weight`), not weight, so a
  high value means the member bridges otherwise-separate groups. It can be
  high while `strength` is modest.
- `strength` and `betweenness` are rounded at this API boundary only; the
  graph itself keeps full-precision floats.
- `summary.warning` is a non-null string when more than half the branch is
  isolated at the requested threshold, suggesting `min_weight` is too high.

See [docs/analytics/collaboration-graph.md](analytics/collaboration-graph.md)
for the method behind these numbers.

## Error response shape

FastAPI's default: `{"detail": "..."}` for a string detail (401, 403, 404,
429, 503), or `{"detail": [{"type", "loc", "msg", "input", ...}, ...]}` for
422 validation errors — captured above for both signup and the reports
endpoint.
