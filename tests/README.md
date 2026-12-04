# MemberInsight test suite

This is the test suite required by the project's Test Suite Plan (Sprint 4
"Tests fonctionnels" / Roadmap Phase 7). It follows that plan's four-layer
model (unit / scenario / integration / e2e) and its operating rules — most
importantly: **write tests to what the CDC requires, not to whatever the
code currently does**, and record every disagreement as a finding rather
than softening the test.

## Structure

Backend tests live flat in `tests/` (`test_*.py`), matching the convention
already established before this pass — they are **not** split into
`unit/`/`scenario/`/`integration/` subdirectories, because the existing
suite (9 files, 156 passing tests) already used a flat layout and rule 4 of
the plan's Section 8 says to match an existing convention rather than
impose a new one. Each file's layer is documented in the coverage map
below instead. Frontend tests are colocated with the source they test
(`*.test.jsx` / `*.test.js`), which was already the frontend's convention.

There is no `tests/e2e/` — **no end-to-end layer exists in this suite.**
See "What this suite does not cover" below; this was a scope decision made
with the team, not an oversight.

## How to run it

**Backend** (unit + scenario + integration, all in one pytest run — layer
boundaries are conventions enforced by review, not directory structure):

```
cd /home/seddi/MemberInsight-3
.venv/bin/python -m pytest tests/ -v
```

Requires a running Postgres reachable at `DATABASE_URL` (the repo's
`docker-compose.yml` `db` service, published on host port 5433 — see the
project's own memory note on this). No other external service is
required. `tests/test_reports_pdf.py` additionally needs `pypdf`, now
pinned in `requirements.txt`.

Full run: **262 passed, 5 failed, ~13s.** The 5 failures are confirmed,
documented, and expected (see "Known failures" below) — this is not a
flaky number and should not change from run to run.

**Frontend** (unit + scenario, Vitest + jsdom + Testing Library):

```
cd frontend
npx vitest run
```

No external service required (`lib/api.js` is mocked at the module level
in every test). Full run: **141 passed, 0 failed, ~4s.**

**Random order**: pytest-randomly is not installed; no CI configuration
exists in the repository to enforce randomized order. Every backend test
added in this pass uses per-test transactional isolation (the existing
`db_session`/`db_override` fixtures, or a module-scoped equivalent) and
distinctive/delta-based assertions specifically so that order does not
matter — see "Shared database" below for the one caveat on this.

## The layer-decision rule (for adding a new test)

1. Does it touch a database, HTTP, filesystem, or another process? If yes
   → **integration** (or **e2e**, but see below — this suite has none).
2. Does it require more than one real, non-trivial module cooperating
   in-process (e.g. a filter combined with a sort, a score computed then
   banded) to demonstrate the behavior? → **scenario**.
3. Otherwise, if it is a single function/class/component with no I/O →
   **unit**.
4. If you find a unit that *cannot* be tested without I/O, that is a
   finding about the code's design, not permission to pull real I/O into
   a unit test — record it (see the clustering/reports notes below for two
   examples already recorded this way).

## Coverage map

Backend feature area → layer → file. "Existing" = present before this
pass and left untouched or only extended with additive companion tests
(never rewritten, per the plan's rule against rewriting a sound test).
"New" = added in this pass to close a gap the Section 4 inventory found.

| Feature | Unit | Scenario | Integration |
|---|---|---|---|
| Engagement score formula (barème, boundaries) | `test_scoring_formula.py` (existing, exemplary boundary coverage) + `test_cdc_score_ceiling.py` (**new** — CDC 0–10 requirement, deliberately failing, see below) | — | via `test_api_endpoints.py::test_member_score_has_breakdown` (existing, shape-only; values owned by the unit layer) |
| Engagement bands (low/medium/high) | `test_engagement_bands.py` (**new** — exhaustive boundary coverage, previously untested despite the plan requiring it explicitly) | — | — |
| Certifications/skills list parsing | `test_lists.py` (**new**) | — | exercised indirectly by `test_members_crud.py`'s skill/cert endpoints (existing) |
| Auth / JWT / password hashing | `test_security_unit.py` (**new** — pure logic, no HTTP/DB) | — | `test_auth_password.py` (existing, + **new** exact password-length-boundary companion tests) |
| Attrition prediction | `test_attrition_model.py` (existing, exemplary — leakage guard, exact boundaries, determinism) | same file (multi-member training path) | via member-write tests only indirectly; no dedicated correctness-of-endpoint test beyond auth gating |
| Clustering | `test_clustering.py` (**new** — feature-matrix invariants: zero-mean/unit-variance scaling, determinism, unseen-category handling) | same file (full raw-members → named-clusters path) | `test_stats_and_clusters_endpoints.py` (**new** — every visible member assigned exactly once) |
| Collaboration graph | `test_collaboration_graph.py` (existing, exemplary — weighting invariants, distance/weight inverse, isolated nodes; + **new** exact-pruning-threshold companion test) | same file | `test_analytics_endpoint.py` (existing) |
| PDF reports (bonus) | `test_reports_pdf.py` (**new** — escaping boundary: what's escaped, what's deliberately not) | same file (`compute_monthly_stats` assembly) | same file — PDF bytes written to a real temp file, reopened with `pypdf`, every input value confirmed present in the extracted text |
| Dashboard aggregates (`/stats/*`) | — (see finding below) | — | `test_stats_and_clusters_endpoints.py` (**new** — before/after-delta and distinctive-value assertions, not absolute totals) |
| Members CRUD, archive/restore, activity log | `test_members_crud.py` (existing, thorough; + **new** boundary companions for blank-name/negative-counter) | — | same file |
| Auth gating matrix (every endpoint, anon + wrong-role) | — | — | `test_api_endpoints.py` + `test_members_crud.py` (existing, exhaustive) |
| CORS | — | — | `test_cors_and_error_shape.py` (**new** — allowed origin reflected, disallowed origin not, both plain and preflight requests) |
| Error responses don't leak internals | — | — | `test_cors_and_error_shape.py` (**new** — 404, 422, and a deterministically-reproduced 500 all checked for traceback/path/SQL leakage) |
| Duplicated constants | `test_constants_consistency.py` (**new** — `INACTIVITY_THRESHOLD_DAYS` vs `INACTIVITY_WINDOW_DAYS`) | — | — |

Frontend feature area → coverage (Vitest + RTL, all "unit/scenario" per
the plan's terminology — no browser-level layer exists):

| Feature | Coverage |
|---|---|
| Search, combinable filters, CSV export | Existing, exemplary (`memberSearch.js`/`csvExport.js` unit tests + `MemberSearch.jsx`/`MemberFilters`/`MemberExport` scenario tests) |
| Member list, CRUD happy path, profile view | Existing (`MembersPage.test.jsx`) |
| Attrition risk display, collaboration graph rendering, force layout, recommendations | Existing, exemplary |
| Login | **New** (`LoginPage.test.jsx`) — success saves token, failure shows message without saving, error clears on retry |
| Signup | **New** (`SignupPage.test.jsx`) — confirmation screen (not auto-login), error path, both navigation links |
| Dashboard/Overview as an assembled page | **New** (`OverviewPage.test.jsx`) — all independent sub-fetches assemble, one section's failure doesn't block the others, empty state |
| JWT decode/expiry logic | **New** (`lib/jwt.test.js`) — exact-second boundary at token expiry, undecodable-token handling |
| CollaborationPage (assembled), AccountPage, MemberActivitySection, AuthContext (401/expiry auto-logout wiring) | **Not covered** — see "What this suite does not cover" |

## Known failures (expected, not regressions)

Running `pytest tests/` always ends with **5 failed**. Every one is either
a confirmed application defect or a deliberate CDC-vs-implementation
check, not a bug in the test:

1. **`test_api_endpoints.py::test_protected_route_allows_officer[/members]`**
   **and `[/members/999001]`**, plus **`test_members_crud.py`**'s
   **`test_archive_hides_the_member_from_the_roster_and_the_stats`** and
   **`test_archived_member_is_still_listable_on_demand`** — all four are
   the same root cause: `GET /members` (and `GET /members/{id}`) return
   HTTP 500 whenever any visible member has `engagement_score IS NULL`.
   `backend/app/schemas.py`'s `MemberOut.engagement_score` is declared as
   a non-Optional `float`, but the `members.engagement_score` column is
   nullable and rows without a score exist (e.g. a member inserted
   directly via the ORM rather than through `POST /members`, which is the
   only code path that calls `_sync_score`). **This is a real,
   reproducible product defect**, not a test artifact —
   `test_cors_and_error_shape.py::test_a_real_server_error_does_not_leak_a_traceback`
   reproduces it deterministically inside its own rolled-back transaction
   to confirm the 500 doesn't leak a traceback, which is the one thing
   about this bug this suite is allowed to paper over. **Do not fix this
   by loosening `MemberOut`'s type without deciding, with the team,
   whether a scoreless member should ever be visible at all** (a related
   open question already in `DOCS_STATUS.md`).

2. **`test_cdc_score_ceiling.py::test_a_highly_active_veteran_members_score_never_exceeds_ten`**
   — deliberately fails. The CDC states the engagement score is on a
   "0–10" scale; `backend/app/scoring.py` floors at 0 but never caps at
   10 (see `docs/decisions/ADR-0003-no-score-ceiling.md`). The existing
   `test_scoring_formula.py` explicitly asserts the *opposite* as its
   documented "ground truth" ("there is NO upper cap... any divergence is
   genuine drift") — that file is a legitimate drift-detector between the
   backend and notebook implementations and was left untouched, but per
   the plan's Operating Rule 1, a suite must still assert the CDC's actual
   requirement somewhere and let it fail rather than silently agree with
   the code. **Do not "fix" this test to match current behavior** — the
   team must either add a ceiling or formally revise the CDC's stated
   scale via ADR-0003.

## Fixed, not just found

- **`test_officers_fixtures.py`**: two tests (`test_authenticated_client_has_officer_token`,
  `test_admin_client_has_admin_token`) asserted that a plaintext email is a
  *substring* of a signed JWT — an assertion that can never pass regardless
  of correctness, not a defect in the app. Rewritten to decode the token
  and check its claims (what the tests were actually trying to verify).

## Findings recorded, not worked around

- **Cross-language duplicated constant**: the engagement-band thresholds
  (`low`/`medium`/`high` at 0/4/7) are defined independently in
  `backend/app/engagement_bands.py` (Python) and
  `frontend/src/memberSearch.js` (JavaScript). No single test in either
  runtime can assert they agree without one language parsing the other's
  source. Per the plan's own allowance for this exact case, this is
  recorded as a finding (in `test_constants_consistency.py`'s docstring)
  rather than worked around with a fragile cross-language parser.
- **`/stats/monthly-trend`'s bucketing/windowing logic is inline raw SQL**
  (`backend/app/routers/stats.py`'s `MONTHLY_TREND_SQL`), not a separable
  pure function — it cannot be unit-tested without a real Postgres
  connection (`generate_series` is Postgres-specific). This is a design
  finding, not a reason to pull real I/O into a "unit" test; the behavior
  is instead covered at the integration layer only.
- **`/analytics/clusters` and `/analytics/clusters/summary` use
  `date.today()`** instead of the shared `REFERENCE_DATE` every other
  date-relative calculation in the codebase uses (already flagged in
  `docs/constants.md` before this pass). This means cluster assignments
  can drift day-to-day with no underlying data change. The new
  `test_stats_and_clusters_endpoints.py` tests only invariants that hold
  regardless of the reference date (every member assigned exactly once,
  cluster sizes sum to the total) specifically so they aren't coupled to
  this defect.
- **Shared database, not an ephemeral test database**: `tests/conftest.py`
  and several test files connect to the same Postgres database the
  running dev app uses, isolating each test via a rolled-back
  SAVEPOINT-scoped transaction rather than a dedicated test database. Two
  consequences worth knowing before adding a test:
  - Rows never leak *between* test runs (every transaction is rolled
    back), and Postgres's MVCC means one test module's uncommitted rows
    are invisible to another module's separate connection — so tests
    *are* isolated from each other in practice.
  - The database's **already-committed** seed data (from the app's own
    startup seeding) *is* visible to every test. Never assert an absolute
    total against this table — use a before/after delta across a mutation
    your own test makes, or a value distinctive enough that no seed row
    could plausibly match it. Every new integration test in this pass
    follows this discipline (see `test_stats_and_clusters_endpoints.py`).
- **Accessibility gap in `LoginPage`, `SignupPage`, and `AccountPage`**:
  unlike `MemberFormDialog` (which pairs every `<Label htmlFor>` with an
  `<Input id>`), these three components' labels have no programmatic
  association with their inputs. `LoginPage.test.jsx` and
  `SignupPage.test.jsx` had to query inputs by DOM order instead of
  `getByLabelText` as a result — a screen reader would announce these
  fields as unlabelled. Not fixed here (Operating Rule 9: don't change
  source to make a test pass), but worth a real accessibility pass.

## Boundary-rigor gaps closed with companion tests (existing tests left as-is)

The following existing tests were sound but one-sided (would pass under a
plausible incorrect implementation as well as the correct one). Rather
than rewrite them, a companion test was added proving the boundary is
exactly where the code claims:

- `test_auth_password.py::test_new_password_below_the_minimum_length_is_rejected`
  only tried one very-short password → added
  `test_new_password_length_boundary_is_exactly_at_the_minimum`/`_maximum`
  testing exactly `MIN_PASSWORD_LENGTH - 1` / `MIN_PASSWORD_LENGTH` /
  `MAX_PASSWORD_LENGTH` / `MAX_PASSWORD_LENGTH + 1`.
- `test_collaboration_graph.py::test_pruning_removes_only_edges_below_threshold`
  never constructed an edge exactly at the threshold → added
  `test_pruning_keeps_an_edge_exactly_at_the_threshold`.
- `test_members_crud.py::test_create_member_rejects_a_blank_name` /
  `_rejects_a_negative_counter` were one-sided → added
  `test_create_member_accepts_a_single_character_name` /
  `_accepts_a_zero_counter`.

## What this suite does not cover

Stated plainly, per the plan's rule that a passing suite is not proof of
correctness:

- **No end-to-end layer.** The frontend has no browser-test tooling
  (no Playwright/Cypress in `package.json`) and the app itself has no
  routing (`App.jsx` uses manual state, not URLs) — introducing E2E means
  adding a new dependency, a seeded test database, and a way to run
  backend+frontend together, which was scoped out of this pass by explicit
  decision. The 13 candidate user-facing capabilities that would each need
  one E2E test are listed for whoever picks this up next: Login, Signup,
  Dashboard/Overview, Member List, Member CRUD, Member Profile View,
  Search, Combinable Filters, CSV Export, Attrition Risk Display,
  Collaboration Graph, Activity Log, Account/Change Password.
- **Frontend gaps not closed in this pass**: `CollaborationPage` as an
  assembled page (its debounced slider, stat cards, and rank tables — only
  its `CollaborationGraph` sub-component is tested), `AccountPage`,
  `MemberActivitySection`, `AuthContext`'s 401-triggered and
  expiry-triggered auto-logout wiring, and several small presentational
  units (`ScoreDisplay`, `MemberFormDialog`'s edit/validation paths,
  `ConfirmDialog`, `TagInput`, `lib/months.js`, `lib/graphColors.js`).
  None of these are distinct CDC-required capabilities on their own (they
  are sub-pieces of capabilities already covered at least at the happy-path
  level), so they were deprioritized in favor of the zero-coverage gaps
  above; they remain real gaps.
- **No dedicated correctness test for `/members/{id}/attrition-risk`'s
  HTTP response** beyond the auth-gating matrix — the model logic itself
  is covered exhaustively at the unit layer (`test_attrition_model.py`),
  but nothing confirms the endpoint's rounding/serialization matches.
- **Coverage percentages are not reported.** No coverage tool
  (`pytest-cov`, `vitest --coverage`) is configured in either project.
  Per the plan's own rule, a percentage produced without first confirming
  every assertion can fail is worse than no percentage — this suite
  prioritized the inventory-and-falsifiability work in Sections 2 and 4
  over instrumenting a number.
