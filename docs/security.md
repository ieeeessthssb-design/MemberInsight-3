# Security

The authentication and authorization model **as implemented and confirmed by
testing** (not as designed or intended), every path by which data can leave
the system, the CDC's confidentiality obligation, and every gap found
between what the CDC requires and what the code enforces. Diagram:
[docs/diagrams/auth-sequence.mmd](diagrams/auth-sequence.mmd) (embedded below).

```mermaid
%% Sequence diagram — authentication flow AS IMPLEMENTED, verified by
%% actually calling the endpoints (see api-reference.md for the captured
%% requests/responses this diagram is drawn from).
sequenceDiagram
    actor U as Officer (browser)
    participant FE as React SPA
    participant API as FastAPI (require_officer)
    participant DB as PostgreSQL (users)

    U->>FE: enters email + password
    FE->>API: POST /auth/login {email, password}
    alt more than 5 failed attempts in 15 min for this email
        API-->>FE: 429 Too Many Requests
    else
        API->>DB: SELECT * FROM users WHERE email = :email
        DB-->>API: row or none
        alt no row OR bcrypt verify fails
            API-->>FE: 401 {"detail": "Incorrect email or password"}
            FE-->>U: shows error, does not store a token
        else password verifies
            API->>API: create_access_token({sub: email, role: "officer"}), HS256, exp = now+60min
            API-->>FE: 200 {access_token, token_type: "bearer"}
            FE->>FE: localStorage.setItem("token", ...)
        end
    end

    Note over FE,API: every later request attaches Authorization: Bearer <token>
    FE->>API: GET /members (Authorization: Bearer <token>)
    API->>API: get_current_user_payload — jwt.decode, checks signature + exp + sub
    API->>API: require_officer — checks payload.role == "officer"
    alt no Authorization header
        API-->>FE: 401 {"detail": "Could not validate credentials"} + WWW-Authenticate: Bearer
    else token invalid, tampered or expired
        API-->>FE: 401 (same body)
    else payload.role != "officer"
        API-->>FE: 403 {"detail": "Officer access required"}
    else valid officer token
        API->>DB: SELECT * FROM members
        DB-->>API: rows
        API-->>FE: 200 [MemberOut, ...]
    end
    FE->>FE: on any 401, dispatch UNAUTHORIZED_EVENT -> AuthContext drops the token
```
(source: [docs/diagrams/auth-sequence.mmd](diagrams/auth-sequence.mmd))

Audience: anyone assessing the attack surface, or deciding whether this is
safe to expose beyond a local network.

## Authentication

- **Mechanism:** JWT (HS256), issued by `POST /auth/login`, verified on every
  protected request by `backend/app/security.py::get_current_user_payload`.
  Confirmed live: a request with no `Authorization` header returns 401
  (`WWW-Authenticate: Bearer`); a request with a garbage bearer token also
  returns 401.
- **Token contents:** `{"sub": <email>, "role": <role>, "exp": <unix ts>}`.
  Expiry: 60 minutes (`ACCESS_TOKEN_EXPIRE_MINUTES`, see
  [constants.md](constants.md)).
- **Storage (frontend):** the raw JWT in `localStorage` (`frontend/src/lib/api.js`,
  `frontend/src/context/AuthContext.jsx`). No refresh-token flow exists — an
  expired token requires a fresh login. The frontend proactively logs the
  user out client-side at the token's own `exp` (`AuthContext`'s `setTimeout`),
  independent of the server ever rejecting anything.
- **Self-service password change exists; account *recovery* does not.**
  `POST /auth/change-password` lets a signed-in officer change their own
  password (current password required). There is still **no password reset, no
  account recovery and no email verification** — an officer who forgets their
  password has no path back in without direct database access
  (`scripts/create_test_officer.py` resets one locally).
- **A password change does not revoke existing tokens.** They are stateless
  JWTs and there is no denylist, so a token issued before the change stays
  valid for the rest of its 60-minute life. The frontend signs the officer out
  after a successful change, but that is a client-side courtesy, not an
  enforcement: a token already copied elsewhere keeps working until it expires.
  Closing this properly needs a token version/issued-at check against the user
  row, or a denylist.

## Authorization

- **One role in practice: `officer`.** `backend/app/models.py::User.role`
  defaults to `"officer"`, and `signup()` never assigns any other value.
  `require_officer` (`backend/app/security.py`) checks `payload.role ==
  "officer"` and returns 403 (`"Officer access required"`) otherwise — but no
  code path currently produces a non-officer token to trigger that branch.
  **The CDC's "membre simple" read-only role has no implementation** — see
  the coverage table in [overview.md](overview.md).
- **Confirmed by testing, endpoint by endpoint** (not inferred from route
  names): every `/members*`, every `/stats/*`, every `/analytics/clusters*`,
  and every `/reports/*` endpoint returns 401 with no token and 200 with a
  valid officer token.
- **The write surface carries the same guard.** Every route added for officer
  member management — `POST/PATCH/DELETE /members`, `/members/{id}/restore`,
  the skills, certifications and activities routes, plus `GET /auth/me` and
  `POST /auth/change-password` — depends on `require_officer` and was verified
  to return 401 anonymously and 403 for a non-officer token. Asserted in
  `tests/test_members_crud.py` and `tests/test_auth_password.py` so a new route
  added without the guard fails the suite.
- **`get_current_officer` closes a gap the read-only routes still have.** The
  two account endpoints resolve the token to the officer's `users` row, so a
  token for a deleted account stops working at once. Every other protected
  route still trusts the token's claims alone and would accept it until expiry. `/analytics/collaboration-graph` carries the same
  `require_officer` dependency and, now that its router is registered,
  behaves the same way — see [api-reference.md](api-reference.md).
- **Signup gate, layered:** `OFFICER_SIGNUP_CODE` must be set (fail-closed:
  unset disables signup entirely, confirmed live — 503) → submitted code
  must match (`secrets.compare_digest`, timing-safe) → email must be in the
  committed allowlist (`backend/app/data/officers_seed.json`). The code
  comment explicitly reasons that the allowlist alone is not proof of
  identity, since the list itself is committed (public) — the shared code is
  the actual second factor.
- **`position`** (chair/vice-chair/secretary/treasurer/media) is stored on
  `users` but **never read by any authorization check** — it is metadata
  only, confirmed by a repository-wide search for `position` outside its
  assignment and the `UserOut` schema.

## Rate limiting

- Login **and password change**: 5 failed attempts per email per 15-minute
  window → 429. Both feed the same in-process counter, so a stolen token cannot
  be used to brute-force the account's current password through
  `/auth/change-password`. Original measurement, login:
  (confirmed live: 6 consecutive bad-password attempts returned
  `401 401 401 401 401 429`). **In-process state** (a plain Python dict) —
  the code's own comment states this resets on restart and is not shared
  across worker processes; not suitable as-is for a multi-worker deployment.
- **No rate limiting anywhere else** — `/auth/signup`, the member write
  routes, and every other endpoint have no throttling. An authenticated officer
  can create or archive members as fast as they can issue requests.

## CORS

`backend/app/main.py` allows exactly one origin,
`http://localhost:5173` (the Vite dev server default), with
`allow_credentials=True` and `allow_methods=["*"]` /
`allow_headers=["*"]`. Not configurable via environment variable — changing
it requires a source edit and a restart. There is no production origin
configured anywhere in the repository.

## Data exfiltration paths (every way data can leave the application)

| Path | Mechanism | Confirmed |
|---|---|---|
| CSV export | `frontend/src/csvExport.js` builds a CSV string client-side from whatever is currently filtered in the browser, then triggers a browser download via a `Blob` + `<a download>` + synthetic click. No server endpoint is involved — the officer's own browser writes the file to local disk. | Read directly from source; covered by frontend tests (`MemberExport.test.jsx`, `csvExport.test.js`), which pass. |
| PDF report download | `GET /reports/monthly|post-event|travel-grant` returns `Content-Disposition: attachment`. | Captured live: 200, `application/pdf`, real file bytes. **Currently only exposes the one hardcoded mock member**, not real data — see [api-reference.md](api-reference.md). |
| API responses in general | Any authenticated officer can retrieve the **entire** `members` table via `GET /members` in one unfiltered call — there is no per-request limit, and no field-level restriction (every column is always returned). | Captured live. |
| Collaboration graph | **Live exposure.** `/analytics/collaboration-graph` exposes inferred association data between named members — its own docstring calls this "more disclosive than the member table it's built from... reveals who associates with whom, which no member consented to have published" — and the Collaboration page renders it with names attached. It is officer-only (`require_officer`), but that is the only control: there is no member opt-out and no consent record. **This should be put to the branch before the graph is shown outside the officer team.** | Code and its self-assessment read directly from `backend/app/routers/analytics.py`; officer-gating confirmed by `tests/test_analytics_endpoint.py`. |

## Data modification paths (new with officer write access)

Until member CRUD was added, an officer could only ever *read*. The write
surface is worth stating explicitly alongside the read one:

| Path | What it can change | Guard |
|---|---|---|
| `POST/PATCH /members`, `/members/{id}` | Any member field except `member_id` and the live-computed score columns | Officer JWT |
| `DELETE /members/{id}` | Hides a member from every read path (`is_archived`); reversible via `/restore`, no data destroyed — [ADR-0007](decisions/ADR-0007-soft-delete-members.md) | Officer JWT |
| Skills / certifications routes | The `";"`-delimited columns; certifications feed the engagement score | Officer JWT |
| Activities routes | `activity_log` rows, plus the member's counters and `last_activity_date` — so they move the engagement score | Officer JWT |
| `POST /auth/change-password` | The officer's own password hash, nobody else's | Officer JWT + current password + throttle |

**No audit trail exists.** Nothing records *which* officer created, edited or
archived a member: the routes do not write the caller's identity anywhere, and
`users` has no link to `members`. With a handful of trusted officers sharing one
role this is consistent with the rest of the design, but it means an unwanted
change cannot be attributed after the fact. Adding one would mean a new table,
or columns on `members`, fed from `require_officer`'s payload.

**No officer can be stopped from editing anything.** `position`
(chair/vice-chair/…) is still authorization-inert, so every officer has the
same write access as every other.

## Confidentiality obligation (CDC)

The CDC states plainly (Projet 3, Section 8, translated): *"Real member data
is confidential. Access is restricted to officers only. Test data may be
generated synthetically."* Every dataset found in this repository is
synthetic — see [datasets.md](datasets.md). This documentation set,
including every screenshot, sample payload, and fixture, uses only that
synthetic data or clearly-fictitious values (e.g. `chair@ieee-essths-fake.tn`).

## Confirmed gaps against the CDC and general expectation

1. **No "membre simple" role.** The CDC's "IEEE ESSTHS Hub"-style member/officer
   role split does not appear in MemberInsight's own CDC section directly,
   but the CDC frames the whole platform as officer-only — the code matches
   that (single `officer` role), so this is **not** a gap against this
   project's CDC. Flagged here only because `role` as a column implies a
   multi-role design that was never used.
2. **Collaboration graph access control is currently moot** — the endpoint
   the code comment worries about protecting doesn't run at all. Once (if)
   it is registered, its own `require_officer` guard is in place and
   covered by tests.
3. **PDF reports do not currently touch real data at all**, which
   incidentally means they cannot currently leak real member data through
   this path — but only because the feature is broken, not because it was
   designed not to.
4. **In-process login rate limiting** does not survive a restart or scale to
   multiple workers — acceptable for the local/demo deployment this project
   currently is (see [operations/deploy.md](operations/deploy.md)), a real
   gap if ever run with more than one worker process or behind a
   load balancer.
5. **CORS is hardcoded to one localhost origin** — fine for local
   development, a blocker for any other deployment target without a source
   change.
