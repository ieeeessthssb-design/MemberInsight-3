# MemberInsight — Pre-delivery Review Report

**Scope of this version:** Phase 0 (what actually exists) and Phase 1 (reproducibility) of `REVIEW_PLAN_agent.md`. Phases 2–9 have not been run yet. Sections 6–10 of the required structure are partial until then.
**Commit reviewed:** `main` @ `223ac14` (equal to `origin/main` on 2026-09-14). Other branches were inspected for comparison.
**Review date:** 2026-09-14
**Data used:** synthetic only. That means the committed `data/*.csv` files from commit `8eaaa5a` and the fake officer emails in `backend/app/data/officers_seed.json`. No real member data was touched.
**Nothing in the repository was modified.** Every experiment ran in a separate scratch clone with its own Docker stack (`mireview_db` on port 55432, `mireview_backend` on port 18000). The team's running containers were not touched.

> **Status update (2026-09-14, later the same day):** Blockers F-B1 to F-B5 have been fixed in the working tree (not yet committed), following two team decisions: the committed **50-row** dataset is authoritative, and one **fixed reference date (2026-07-22)** is shared by the backend and both notebooks. The fix was verified from a fresh copy of the tree by following the updated README: the backend starts and seeds 50 members, API scores match `members_scored.csv` (0 of 50 differ, previously 20), 57/57 Python and 91/91 frontend tests pass, and the full-Docker variant also starts. F-M1, F-M2, F-M4 and F-M7 were addressed separately in the same tree and have not been re-reviewed here. The Phase 0–1 findings below describe `223ac14` as reviewed.

> **Phases 3 and 4 (2026-09-14):** run against the *working tree* after the blocker fixes (commit `223ac14` plus uncommitted changes), in an isolated Docker stack built from a fresh copy of that tree. **Verdict for these phases: not deliverable.** Two new Blockers let someone read confidential member data without being an officer: an exposed database (F-B6) and open officer-account claiming (F-B7). See [Phase 3–4 findings](#phase-34-findings).

---

## 1. Verdict

**The project is not deliverable as it stands.** Someone who clones `main` and follows the README cannot get the backend running. The graded reproducibility criterion (20%) currently fails.

| Severity | Phases 0–1 | Phases 3–4 | Phases 5–6 | Phases 2, 7–9 |
|---|---|---|---|---|
| Blocker | 5 (all fixed) | 2 (both fixed) | 0 | 0 |
| Major | 7 | 6 | 3 | 2 |
| Minor | 4 | 5 | 3 | 3 |
| Observation | 6 | 9 | 3 | 3 |

> **Update (2026-09-15, review complete):** all 9 review phases have now been run against `main` @ `c465337`/`39eda30`. No Blockers remain open — the last Blockers were F-B6/F-B7, fixed and verified. Phase 2 (functional correctness) surfaced one real, previously-unflagged defect: a member with **no recorded activity at all** gets **no** inactivity penalty, the opposite of the CDC's "sans participation à aucune activité −1 pt" (F-M17). Phase 7 (performance) found the member list has no pagination and scales linearly with member count — fine at branch scale, documented with a measured threshold (F-M18). Phases 8–9 found no further defects beyond what earlier phases already covered, and confirmed several things work well (below).

> **Update (2026-09-15):** the two Phase 3–4 access-control Blockers (F-B6 database exposure, F-B7 open signup) are now **fixed and pushed** to `origin/main`. Since then the repo also gained a **PDF-reports** feature (a CDC bonus) via merges from `sprint4`; Phases 5–6 below cover it. No new Blockers in Phases 5–6, but the reports feature is not wired to real data (F-M14) and the score now exceeds the CDC's stated 0–10 scale (F-M15).

**Shortest path to a deliverable state.** Each step unblocks the next.

1. Make the database credentials agree everywhere (F-B1).
2. Merge the corrected `db/init/01_schema.sql` from branch `ui-shadcn-rebuild`, commit `24e1969` (F-B2).
3. Put the synthetic datasets on `main` and document how they are regenerated (F-B3).
4. Complete the README install steps with `SECRET_KEY` and `VITE_API_BASE_URL` (F-B4).
5. Pin the scoring reference date so the same data always gives the same scores (F-B5).
6. Fix the Members page, and make the profile page (profile card, score breakdown, recommendations) reachable (F-M1, F-M2).

Once steps 1–4 are done by hand, the backend starts, authentication works, and every member-data route is protected. Those parts are verified in Section 4.

---

## 2. What exists (Phase 0)

### 2.1 Where the code lives

| Branch | Relation to `main` | Notes |
|---|---|---|
| `main` / `origin/main` | — | Reviewed. HEAD `223ac14` was committed directly to `main`. |
| `origin/ui-shadcn-rebuild` | **5 commits ahead, 4 behind** | Holds real fixes that are missing from `main`: schema fix `24e1969`, scored-CSV rebuild `ed3e6ff`, dashboard driven from the database `21fd014`. It also has a *different* shadcn UI rebuild from the one on `main`. |
| `origin/sprint2` | 0 ahead | **The only place the datasets were ever committed** (`8eaaa5a`). They are not reachable from `main`. |
| `dev`, `dev-auth`, `sprint3`, `sprint4` | 0 ahead | Fully merged. `dev` is 55 commits behind `main`. |

No branch, local or remote, contains any code for PDF reports, clustering, attrition prediction or the collaboration graph. The whole history was searched for `reportlab`, `weasyprint`, `KMeans`, `attrition`, `networkx` and `cluster`: none of them appear in code. There is also no `TODO(auth)` marker anywhere in the history.

### 2.2 Feature inventory

**Concept: "verified in a harness" is not "delivered."** A feature can work perfectly on the laptop or in the AI session where it was built. It still fails for everyone else if it relies on something that never reached the repository: a file, a password, a database already in the right shape, or a code branch that was never merged. The jury, the supervisor and future teammates only get the repository. **A feature that only works on one machine, or only exists in a tutorial, cannot be shown at the soutenance.**

The *Fresh clone* column is what anyone gets from `main` by following the README. The *After manual gap-filling* column is what happens once the four Blocker gaps (F-B1 to F-B4) are patched by hand, which a stranger could not do without asking the team.

| # | Feature (README / CDC) | Fresh clone of `main` | After manual gap-filling | Evidence |
|---|---|---|---|---|
| 1 | Overview totals (total / active / inactive / rate) | **In repo, broken** | Endpoint runs. Numbers change daily (F-B5). | Executed `/stats/overview`. UI render not run in a browser. |
| 2 | Pie and bar charts by year and specialty | **In repo, broken** | Endpoints run | Executed `/stats/by-year`, `/stats/by-specialty` |
| 3 | Time evolution | **In repo, broken** | Monthly endpoint runs. **Per-semester view absent.** | Executed `/stats/monthly-trend` |
| 4 | Top-skills histogram | **In repo, broken** | Endpoint runs. **No UI calls it**, so it is not visible anywhere. | Executed `/stats/skills`. `getSkills` is imported nowhere. |
| 5 | Member profile card | **In repo, broken** | **Unreachable.** `MemberProfilePage` is imported nowhere. | Code search (F-M2) |
| 6 | Engagement score (API) | **In repo, broken** | Runs. The value depends on today's date (F-B5). | Executed `/members/{id}/score` |
| 7 | Recommendations | **In repo, broken** | **Unreachable** (only rendered inside `MemberProfilePage`) | Code search (F-M2) |
| 8 | Search | **In repo, broken** | Runs inside the Overview "Member search" card. The header search box is permanently disabled. | Code read. Search logic unit-tested. |
| 9 | Combinable filters | **In repo, broken** | Runs in the same card | As #8 |
| 10 | CSV export | **In repo, broken** | Runs in the same card. Not opened in a spreadsheet application. | As #8 |
| 11 | Members roster page | **In repo, broken** | **Still broken.** Shows "No members to show yet." while the API returns 50 members. | Executed (F-M1) |
| 12 | Officer authentication (signup / login / JWT) | **In repo, broken** | Runs. All 8 member-data routes return 401 without a token and 200 with one. | Executed (§4) |
| 13 | Cleaning and scoring notebooks | **In repo, broken** (input CSV not on `main`) | Runs top to bottom. Output is byte-identical to the committed CSVs. | Executed (§4) |
| 14 | PDF reports (bonus) | **Absent** at the time of this table (2026-09-14) | Now **in repo and running**, added via later merges (Phase 5–6, F-M14) — but wired to one hardcoded mock member, not the database | Searched all branches; re-confirmed by execution in Phase 5 |
| 15 | Clustering (bonus) | **Absent** | — | Searched all branches |
| 16 | Attrition prediction (bonus) | **Absent** | — | Searched all branches |
| 17 | Collaboration graph (bonus) | **Absent** | — | Searched all branches |

> **Status update (2026-09-15):** rows 4, 5, 7, 11 above described the state as of `223ac14`. Later merges (independent of this review) wired the top-skills chart into the Overview page, made `MemberProfilePage` reachable from both Overview search and the Members list, and fixed the Members page to read the plain `/members` array. All four were **re-verified working in this review's Phase 2** (crash-free rendering against real and boundary-case API data). Row 6's date-dependency (F-B5) is fixed. Row 14 is updated in place above.

The review plan says that tutorials exist for features 14–17. No tutorial was found in the repository or in the Notion hub search results, so they are classified **Absent** rather than "tutorial only". If the tutorials exist elsewhere, the classification stays the same: they cannot be demonstrated.

### 2.3 Tests on a clean checkout

| Suite | Result | Real, or vacuous? |
|---|---|---|
| `tests/test_scoring_formula.py` (27 tests) | **27 pass** | **Real.** Eight deliberate bugs were planted in a throwaway copy: `>` changed to `>=`, each weight changed, the 10-point ceiling re-added, the separator changed, the penalty removed. The tests caught all 8. |
| `tests/test_api_endpoints.py` (4 tests) | Without `.env`: **collection error**. With a working database: **3 fail, 1 passes**. | The tests send no login token, so they get `401` instead of the expected `404` / `422` / `200`. Authentication was added after these tests were written and the tests were never updated. No test checks that a route *rejects* unauthenticated requests (F-M4). |
| Frontend `vitest` (8 files, 87 tests) | **87 pass** | Not yet checked for vacuity. Deferred to Phase 2. They run on `mockMembers.js` (string IDs), not on the real API shape (integer IDs). |
| `eslint` | **7 errors** | F-m1 |
| `vite build` | Succeeds | — |

### 2.4 Notion board vs. code

The board was read on 2026-09-14 (Tasks database, 47 rows). Only tickets whose status disagrees with the code are listed.

| Ticket | Board | Code on `main` |
|---|---|---|
| Top-skills histogram | Done | Endpoint only. No chart in the UI. |
| Member profile page/card | Done | Component exists but is unreachable |
| Recommendations component | Done | Component exists but is unreachable |
| Connect frontend to FastAPI endpoints | Done | Members page ignores the API response (F-M1). The API URL is hard-coded in one of the two clients (F-m4). |
| Configure PostgreSQL instance (dev/local) | Done | A fresh `docker compose` stack does not start (F-B1, F-B2) |
| Generate synthetic/test member dataset | Done | No generator script anywhere in history. Data is not on `main` (F-B3). |
| Configure Python environment (Pandas, **Scikit-learn**, Jupyter) | Done | `scikit-learn` is not in `requirements.txt` |
| Validate scoring logic on test cases | Done | Validation passes when re-run. The **committed** notebook still shows "2 of 9 cases FAILED" (F-M3). |
| CSV export of filtered results | In Progress | Merged on `main` and reachable (code is ahead of the board) |
| PDF reports / Clustering / Attrition / Network graph | In Progress | No code on any branch |
| Branch strategy (main protected, merges from `dev` only) | Done | `main` gets direct commits (HEAD `223ac14`) and merges from `sprint4` and `dev-auth`. `dev` is 55 commits behind. |

**What the team must do differently.** A ticket should only move to Done when (a) the code is merged to `main`, and (b) someone *other than the author* has run it from a fresh clone. The Blockers below exist because each piece worked on its author's machine: that machine had an old database password, an old database table, and CSV files that were never committed.

---

## 3. Findings

### Blockers

#### F-B1 — Database password in `docker-compose.yml` contradicts every documented connection string

| Field | Content |
|---|---|
| Severity | **Blocker.** It prevents delivery: the backend cannot start on any fresh machine. |
| Phase | 1 |
| Concept | The database container creates its user with a password. The backend connects with a password stored in `DATABASE_URL`. If the two differ, the database refuses the connection. The container only reads its password **the first time its data volume is created**. A developer whose volume was created before the password changed never notices, because their old database still accepts the old password. |
| Observed | Commit `2fb5d2f` ("fix local Postgres password") changed `POSTGRES_PASSWORD` to `devpassword123`. The backend service in the same compose file, `.env.example`, the README and `docs/setup_guide.md` all still use a different password (`memberinsight_user***`). A fresh stack fails with `backend: FATAL: password authentication failed for user "user01"` and restarts in a loop. |
| Expected | One password, used consistently. Basis: the README's promise of a working `docker compose up -d`, and the 20% reproducibility criterion. |
| Reproduction | Fresh clone → create `.env` with a `SECRET_KEY` → `docker compose up -d` → `docker logs memberinsight_backend`. |
| Evidence | **Verified by execution** in an isolated stack: 1 of 1 attempts. |
| Impact | Everyone except developers with an older database volume. Also affects the Docker-based demo. The team's own running database on port 5433 rejects `devpassword123`, which confirms it predates the change. |
| Recommendation | Pick one development password. Put it in `docker-compose.yml` via `${POSTGRES_PASSWORD}` from `.env`, and use it in `.env.example`, the README and the setup guide. Phase 3 will also assess the fact that both passwords are committed in history. |

#### F-B2 — Docker init schema is missing 7 columns that the backend queries at startup

| Field | Content |
|---|---|
| Severity | **Blocker.** The backend crashes on boot on any new database. |
| Phase | 0 / 1 |
| Concept | `db/init/01_schema.sql` creates the `members` table when the database is first created. The backend's `Member` model (`backend/app/models.py`) describes the columns it expects. `create_all()` only creates tables that are *missing*; it never adds columns to a table that already exists. So an old table stays old. |
| Observed | `01_schema.sql` still has the Sprint 1 table (11 columns). The model also expects `cert_count`, `skills_count`, `is_inactive`, `days_in_branch`, `semesters_in_branch`, `raw_score` and `engagement_score`. At startup, `seed_members()` runs `SELECT count(*) … members.cert_count …` and the backend dies with `UndefinedColumn`. |
| Expected | The init schema matches the model. |
| Reproduction | F-B1 steps with the password corrected → `docker logs memberinsight_backend`. |
| Evidence | **Verified by execution.** With the schema from `24e1969` substituted, the backend starts. |
| Impact | All fresh installs. The fix already exists on the unmerged `ui-shadcn-rebuild` branch. |
| Recommendation | Merge `24e1969` into `main`. Longer term, generate the schema from a single definition (see Phase 6). |

#### F-B3 — The datasets are not on `main`, and no committed script can regenerate them

| Field | Content |
|---|---|
| Severity | **Blocker.** It makes a graded deliverable (reproducibility) fail, and a fresh stack shows an empty dashboard. |
| Phase | 1 |
| Concept | Reproducibility means anyone can rebuild every published number from what is in the repository. That requires the input data, or a script with a fixed random seed that recreates it. Here `.gitignore` contains `*.csv`, so every data file is silently excluded from commits. |
| Observed | A fresh clone of `main` has an empty `data/` folder. The three CSVs exist only in commit `8eaaa5a` on `origin/sprint2`. No generator exists in history: `Faker` appears only in `requirements.txt`. On a fresh stack, `seed.py` prints "not found — skipping", so the dashboard has no members. Notebook 01 fails immediately because `../data/member_synthetic.csv` does not exist. |
| | **The developer machine uses different data.** The local `data/` folder has `Book(Fake20).csv`, identical to the committed raw file but under another name, plus **45-row** cleaned and scored files that match nothing committed. The committed files and the current notebooks produce **50** rows. The commit message of `24e1969` ("loads all 45 rows") describes the uncommitted local files. |
| Expected | Synthetic data is committed, or regenerable by a committed and seeded script. Basis: Phase 1 of the review plan. The README says `data/` is git-ignored, but that contradicts the backend and Dockerfile, which both need it. |
| Reproduction | `git clone … && ls data` → only `.gitkeep`. `git log --all -- '*.csv'` → only `8eaaa5a`. |
| Evidence | **Verified by execution.** |
| Impact | Every number in the PFE report and demo. Any figure quoted from the developer machine (45 members) cannot be reproduced from the repository (50 members). |
| Recommendation | Commit the synthetic CSVs to `main` (un-ignore `data/*.csv`, since these are synthetic, not real). Decide which dataset (45 or 50 rows) is authoritative and record that decision. Do **not** regenerate. If the original generator exists somewhere, commit it with its seed. |

#### F-B4 — The README install steps omit two required environment variables

| Field | Content |
|---|---|
| Severity | **Blocker.** A stranger following the README cannot reach a running system. |
| Phase | 1 |
| Concept | An environment variable is a setting passed to a program from outside its code, here through `.env` files. If a program requires one and the instructions never mention it, the person installing it is stuck. |
| Observed | (a) Step 3 `docker compose up -d` aborts before starting anything: `required variable SECRET_KEY is missing a value`. The README only mentions `SECRET_KEY` much later, under "Workflow & Conventions", and step 4 (which comes *after* step 3) creates a `.env` without it. (b) `frontend/src/lib/api.js` throws when it loads if `VITE_API_BASE_URL` is not set. That variable is not mentioned in any README, doc or example file. `App` imports this module, so the whole frontend fails to load. (c) The README tells users to run Postgres on 5432; `.env.example` also says 5432. |
| Expected | The install section lists every required variable in order and ships `frontend/.env.example`. |
| Reproduction | (a) Fresh clone → `docker compose config`. (b) Fresh clone → `cd frontend && npm ci && npm run dev` → open the page: the console shows `VITE_API_BASE_URL is not set`. |
| Evidence | (a) **Verified by execution.** (b) **Verified by execution** in vitest: importing `lib/api.js` without the variable throws that message. The effect on the full page in a browser is **inference** (see §5). |
| Impact | Every new installer. It only works for someone who already has both `.env` files. |
| Recommendation | Move `SECRET_KEY` into install step 4 before the compose step. Add `frontend/.env.example` with `VITE_API_BASE_URL=http://localhost:8000`, and a README step to copy it. |

#### F-B5 — Engagement scores and the active-member count depend on the day you look

| Field | Content |
|---|---|
| Severity | **Blocker.** It makes a graded deliverable wrong: the same data gives different scores and totals on different days, so numbers in the PFE report cannot be regenerated on demand. This is escalated from Major for that reason. |
| Phase | 1 |
| Concept | The score gives +0.5 points per semester since joining and −1 point after 90 days of inactivity. Both are measured *from a reference date*. If that date is "today", the score for an unchanged member changes as the calendar moves. The notebooks deliberately fixed the date for this reason; the backend did not. |
| Observed | `backend/app/scoring.py` uses `date.today()`. `stats.py` computes "active" members from `date.today()`. The two notebooks use **two different** fixed dates: `2026-08-04` in 01 and `2026-07-22` in scoring. On 2026-09-14, **20 of 50** members had a different score in the API than in the committed `members_scored.csv` (for example id 4: CSV 16.0, API 16.5; id 13: CSV 2.5, API 2.0). The overview reported **8 active / 42 inactive (16%)**. That share will keep falling until the soutenance with no change in data. The database also stores an `engagement_score` column, which the API ignores. |
| Expected | One fixed, documented reference date shared by the notebooks and the API, or an explicit decision that the score is "live", with the report's numbers dated. There is no documentary basis for either choice, so it is a decision (§8). |
| Reproduction | Bring up the stack with the committed data → `GET /members` with a token → compare `engagement_score` against `data/members_scored.csv` by `member_id`. |
| Evidence | **Verified by execution** (20/50 mismatches on one run). The daily drift is inferred from the code path and was not observed over several days. |
| Impact | The PFE report, the demo, and trust in the "active members" headline. Up to three different scores now exist for the same member. |
| Recommendation | Define `REFERENCE_DATE` once, pass it to both the notebooks and the backend, and show it on the dashboard. |

### Major

#### F-M1 — Members page always shows "No members to show yet."

| Field | Content |
|---|---|
| Severity | **Major.** A user hits it in normal use, and a whole navigation entry is useless. |
| Phase | 0 |
| Concept | The frontend has to read the response in the same shape the backend sends it. |
| Observed | `pages/MembersPage.jsx` reads `res.data`. `/members` returns a plain list, so `Array.isArray(res.data)` is false and the page renders zero rows. It also calls `/members/` with a trailing slash, which the API answers with a `307` redirect. |
| Expected | The roster lists the members. Basis: board ticket "Connect frontend to FastAPI endpoints". |
| Reproduction | Log in → click "Members". |
| Evidence | **Verified by execution** in vitest with the real `/members` response captured from the running API (50 members): 0 table rows, empty-state message shown. |
| Impact | Officers, demo. |
| Recommendation | Use the list directly and call `/members`. Better, route this page through `lib/api.js` like the rest of the app. |

#### F-M2 — Profile card, score breakdown and recommendations are unreachable

| Field | Content |
|---|---|
| Severity | **Major.** Three MVP features from the CDC ("Member card", "Engagement score", "Recommendations") cannot be reached by a user. |
| Phase | 0 |
| Observed | `MemberProfilePage` is not imported by any file. `App.jsx` offers only "Overview" and "Members", and search results do not link to a profile. |
| Expected | Reachable from the member list or from search results. |
| Reproduction | `grep -rn MemberProfilePage frontend/src` → only its own file. |
| Evidence | **Verified by static code search.** An unimported component cannot render, so this is certain even though it was not observed in a browser. |
| Impact | Demo and grading of three MVP features. The board marks all three Done. |
| Recommendation | Add a route or click-through from the roster and search results to `MemberProfilePage`. |

#### F-M3 — Committed notebook outputs contradict their own code

| Field | Content |
|---|---|
| Severity | **Major.** Notebooks are a graded deliverable ("commented notebooks documenting the full analysis"), and a reader sees failures and wrong numbers. |
| Phase | 1 |
| Concept | A notebook stores the output of the *last time* each cell ran. If the code is edited without re-running from the top, the saved output describes old code. Blank execution counts (`[ ]`) and out-of-order counts are the warning sign. |
| Observed | `01_load_and_clean.ipynb`: cells 11, 16 and 23 have no execution count. The stored outputs show "Removing 5 row(s)", "45 members", and a certification count of 1 for members who actually have 2 (the old separator bug). A fresh run shows 50 members, 0 rows removed, and correct counts. `scoring_pipeline.ipynb` stored output says **"2 of 9 cases FAILED"** and "capped 10.0"; a fresh run passes all 9. The committed `scoring_pipeline.html` is also stale ("Rows: 45", "capped 10.0"). The notebook's closing prose still says `engagement_score` is "bounded 0–10", which the code no longer does. `notebooks/.ipynb_checkpoints/scoring_pipeline-checkpoint.ipynb` is still tracked even though `ebb1714` says checkpoints are no longer tracked. |
| Expected | Outputs produced by a clean top-to-bottom run of the committed code. |
| Reproduction | `jupyter nbconvert --to notebook --execute` each notebook and compare its outputs with the committed file. |
| Evidence | **Verified by execution** (stored outputs diffed against a fresh run). |
| Impact | The supervisor and jury reading the notebooks. The PFE report if it copies numbers from them. |
| Recommendation | After F-B3 is resolved, "Restart & Run All" both notebooks, re-export the HTML, fix the prose, and untrack the checkpoint file. |

#### F-M4 — API tests are broken and none of them test access control

| Field | Content |
|---|---|
| Severity | **Major.** The only backend integration tests fail on a clean checkout, so the suite cannot catch regressions, including an accidentally unprotected route. |
| Phase | 0 |
| Observed | 3 of 4 API tests fail (401). No test checks that any route returns 401 or 403. Importing `app.main` also runs `seed_members()` against whatever database `.env` points to, before the test's rollback fixture takes effect. |
| Expected | Green tests on `main`, including a test that every member-data route rejects anonymous callers. Basis: review plan, rule 7. |
| Reproduction | Working database → `pytest tests/test_api_endpoints.py`. |
| Evidence | **Verified by execution.** |
| Impact | Team confidence, and Phase 3. The unmerged branch changes this file (+18 lines), which was not assessed here. |
| Recommendation | Give the test client an officer token, add an anonymous-request test per route, and move seeding out of import time. |

#### F-M5 — Fixes are split across diverging branches

| Field | Content |
|---|---|
| Severity | **Major.** What gets demonstrated depends on which branch is checked out, and each branch lacks something. |
| Phase | 0 |
| Observed | `ui-shadcn-rebuild` has the schema and data fixes plus a DB-driven overview, but a different UI rebuild. `main` has a newer shadcn rebuild (`223ac14`) without those fixes. The two branches touch 74 files between them. |
| Expected | One integration branch with all accepted work. Basis: the team's own branch strategy (Notion "Branching Strategy"). |
| Evidence | **Verified** (`git rev-list`, `git diff --stat`). |
| Recommendation | Decide which UI rebuild wins, cherry-pick the backend and data fixes onto `main`, and delete the stale branches. |

#### F-M6 — The working demo depends on state that exists only on one developer machine

| Field | Content |
|---|---|
| Severity | **Major.** The demo path relies on state absent from the repository. |
| Phase | 1 |
| Observed | The team's running stack works because of a database volume initialised with the old password and an old or migrated table, uncommitted 45-row CSVs, a local `frontend/.env`, a local `.env` on port 5433, and an untracked `scripts/create_test_officer.py`. None of this is reproducible from the repository. |
| Evidence | **Verified** (file hashes, a rejected password against the local database, `git status`). |
| Recommendation | Before the soutenance, rehearse the demo from a fresh clone on a second machine. |

#### F-M7 — Top-skills histogram (MVP) has no UI

| Field | Content |
|---|---|
| Severity | **Major.** It is a README MVP feature and marked Done. |
| Phase | 0 |
| Observed | `/stats/skills` works, but `getSkills` is never called and no chart exists. |
| Evidence | **Verified** (endpoint executed, code search). |
| Recommendation | Render it with the existing `CategoryChart`. |

### Minor

| ID | Title | Evidence | Recommendation |
|---|---|---|---|
| F-m1 | `eslint` fails with 7 errors (unused imports in `recommendations.test.jsx`, a useless assignment in `lib/api.js`, a `setState`-in-effect rule in `useApi.js`, and others). Code quality is graded jointly with reproducibility. | Verified | Fix or justify each one |
| F-m2 | README says Node 18+, but installed `vitest` requires Node `^22.12` and `jsdom` requires `^22.22.2`; `vite` requires `^20.19`. `npm ci` only warns, so tests would fail at run time on Node 18 or 20. | **Inference** from the declared `engines` fields. Only Node 22.23 was run. | Add `"engines"` and `.nvmrc`, and update the README |
| F-m3 | `frontend/.gitignore` is saved as UTF-16, which git cannot read, so its rules do nothing. For example `frontend/x.local` is not ignored. | Verified (`git check-ignore`) | Re-save as UTF-8 |
| F-m4 | Two API clients: `api/client.js` hard-codes `http://localhost:8000`, while `lib/api.js` uses `VITE_API_BASE_URL`. Login and the Members page ignore the configured URL, so any deployment or port change breaks them. | Verified (code read; during testing, requests went to `:8000` regardless of `.env`) | Keep one client |

### Observations

| ID | Observation | Route to |
|---|---|---|
| O-1 | **Five synthetic members have join dates in the future** (2026-10-13 to 2026-12-03), after both notebook reference dates. The "clamp at 0" fix in notebook 01 keeps them, so a member who "joins" in December is picked as the "New member" example with a score of 16.0. The dataset was **not** changed. | Phase 2/5 and the dataset owner |
| O-2 | `requirements.txt` is a full `pip freeze` of a personal environment, including `sentry-sdk`, `fastapi-cloud-cli` and `detect-installer`, with no Python version pin. It does not include `scikit-learn`, which the README and board list. Versions are exactly pinned (good). It installed cleanly on Python 3.12.3. | Phase 9 |
| O-3 | Notebook 01 reads the same CSV three times with three encodings; the last one wins. It happens to be harmless for this file (no bytes in 0x80–0x9F), but the intent is unclear. | Phase 4 (encoding) |
| O-4 | `backend/app/database.py` forces `LC_ALL=C` and `LANG=C` for the whole process. That is machine-specific and undocumented, and may affect accented-character handling. | Phase 4 |
| O-5 | Three scoring implementations exist: backend, notebook, and `frontend/src/utils/engagementScore.js`. The frontend one is dead code, still has the 0–10 ceiling, and uses month-based inactivity. Engagement bands ("High (7–10)") assume a 0–10 scale, while real scores reach 21.5. | Phase 6 |
| O-6 | The board's bonus tickets say "In Progress" but no code exists. The branch-protection policy is not being followed in practice. | Supervisor |

<a id="phase-34-findings"></a>
## 3b. Findings — Phases 3 (access control) and 4 (input handling)

**How these were tested.** A fresh copy of the working tree (commit `223ac14` plus the uncommitted blocker fixes) was run as the full Docker stack, with its own database, its own published ports and its own freshly generated signing key. The route list came from the running application itself (its OpenAPI schema), not from documentation. Every test used synthetic data and the fake `@ieee-essths-fake.tn` officer addresses. One probe member carrying accented, Arabic and formula-like text was inserted into the *scratch* database for the encoding tests and deleted afterwards. The team's running stack was not touched, and no committed dataset was modified.

**What "officer-only" has to mean.** The CDC restricts member data to officers. That promise holds only if there is **no path at all** to the data except through a logged-in officer account: not by reaching the database directly, not by creating an account you are not entitled to, and not by forging or replaying a token. Two of those paths are currently open (F-B6, F-B7).

### Blockers

#### F-B6 — The database is reachable on every network interface with a committed password, bypassing officer login entirely

| Field | Content |
|---|---|
| Severity | **Blocker.** It exposes confidential data: all member rows *and* the officer password hashes can be read without any officer account. |
| Phase | 3 |
| Concept | PostgreSQL listens on a TCP port. `docker-compose.yml` publishes that port as `"${DB_PORT:-5432}:5432"`, which binds it to **`0.0.0.0`** — every network interface of the host, not just the machine itself. The container's access rules (`pg_hba.conf`) end with `host all all all scram-sha-256`, meaning "accept a password login from any address". The password is the committed default `devpassword123`. So anyone who can reach the port and has read the repository can connect directly to the database, and the FastAPI officer check is simply not in the path. |
| Observed | From the host's own non-loopback address (`172.22.224.134`, not `localhost`), `psql` connected with `user01` / `devpassword123` and read: all 50 member rows; the `users` table (3 rows, bcrypt hashes `$2b$12$…`). The connected role is **superuser** with `createrole`. `ss -lnt` confirms both the review stack (`55432`) and the **team's own running stack** (`5433`) are bound to `0.0.0.0`, not `127.0.0.1`. |
| Expected | Member data reachable only through an authenticated officer request. The database port, if published at all, bound to `127.0.0.1`, and no usable password committed. Basis: CDC officer-only restriction; the plan's rule that member data is a Blocker by default. |
| Reproduction | On the same host/LAN as a running stack: `PGPASSWORD=devpassword123 psql -h <host-LAN-IP> -p 5433 -U user01 -d memberinsight_db -c 'select * from members; select email, hashed_password from users;'`. |
| Evidence | **Verified by execution** against the scratch stack from the host's LAN interface. Reach from *outside* the host (another LAN machine) was not tested — see Could not verify. |
| Impact | With real member data this is a direct confidentiality breach that needs no login. The leaked password **hashes** additionally let an attacker crack officer passwords offline at leisure. A superuser connection can also read or change anything in the database. |
| Recommendation | Bind the published port to loopback only (`"127.0.0.1:${DB_PORT:-5432}:5432"`). Do not ship a working default password — require `POSTGRES_PASSWORD` from `.env` with no default. For any deployment, the database should not be publicly reachable at all. |

#### F-B7 — Anyone who knows an officer's email can claim that officer's account; the email list is committed

| Field | Content |
|---|---|
| Severity | **Blocker.** It defeats officer-only access: an outsider can obtain a genuine officer account and then read all member data through the API. |
| Phase | 3 |
| Concept | "Authentication" must prove you are who you claim. `/auth/signup` only checks that the email you type is on an allowlist (`backend/app/data/officers_seed.json`) and that no account exists for it yet. It never proves you control that mailbox — there is no email confirmation, no invite code, no admin approval. Whoever signs up *first* for a given address gets it, with the `officer` role. The allowlist itself is committed to the repository, so the eligible addresses are public to anyone with repo access. |
| Observed | Against a fresh database, `POST /auth/signup` with `chair@ieee-essths-fake.tn` and an attacker-chosen password returned `200` and created an officer account (`role: officer, position: chair`) with no verification step. That account's token then read every protected route. Signup responses also distinguish "not on the allowlist" (`403`) from "already registered" (`400`), confirming which of the committed addresses are still unclaimed. |
| Expected | Creating an officer account requires proof of control of the address (email confirmation) or an out-of-band invite/approval. Basis: CDC officer-only restriction. |
| Reproduction | Fresh database → `curl -XPOST …/auth/signup -d '{"email":"chair@ieee-essths-fake.tn","password":"attacker-chosen"}'` → `200` → log in → `GET /members` returns all members. |
| Evidence | **Verified by execution.** |
| Impact | The whole officer-only guarantee rests on this door. If the real deployment seeds real officer emails and any of them has not registered yet, an outsider can take that identity. Because the real officers' addresses are the branch's actual ones, they are also guessable. |
| Recommendation | Require email verification (or an invite token / manual approval) before an account becomes active. Until then, treat the login wall as *not* an access control for real data, and never load real member data behind it. |

### Major

#### F-M8 — A signing key was committed to git history, and the backend accepts a trivially weak key

| Field | Content |
|---|---|
| Severity | **Major.** A known signing key lets anyone forge officer tokens; whether the live key is the exposed one is unconfirmed (see below), so this is Major rather than Blocker. |
| Phase | 3 |
| Concept | The `SECRET_KEY` signs every login token. Anyone who knows it can mint a token for any officer without a password. The current code correctly reads it from the environment, but an **earlier commit hard-coded it in the source**, and git keeps history forever, so the value is still retrievable from the repository. Separately, the backend does not check that the key is strong. |
| Observed | Commit `78da89a` (`feat: add JWT authentication`) hard-codes `SECRET_KEY = "dev-…"` in `backend/app/security.py`. It is no longer in the working tree, but `git show 78da89a:backend/app/security.py` still prints it. Loading the current `security.py` with `SECRET_KEY` set to `"a"`, `"secret"` or `"changeme"` was accepted and issued valid tokens — there is no minimum length or entropy check. |
| Expected | No signing key ever committed; a leaked key rotated; a minimum key strength enforced at startup. |
| Reproduction | `git show 78da89a:backend/app/security.py \| grep SECRET_KEY`. |
| Evidence | **Verified by execution** (history retrieval; weak-key acceptance). Whether the live key equals the committed one was **not** verified — see Could not verify. |
| Impact | If any deployment or teammate reused that committed key (it was the default for weeks), tokens can be forged today. The weak-key gap means a careless `.env` (`SECRET_KEY=secret`) is silently accepted. |
| Recommendation | Rotate to a fresh random key and never commit one. Reject a key shorter than, say, 32 hex characters at startup. Purging it from history is optional once rotated, but the key must be considered burned. |

#### F-M9 — Authorization trusts the token's claims alone; a deleted or non-existent officer's token still works

| Field | Content |
|---|---|
| Severity | **Major.** There is no way to revoke an officer's access before the token expires, and a token for a user who does not exist is accepted. |
| Phase | 3 |
| Concept | On each request the backend decodes the token and checks the `role` claim. It never looks the user up in the database. So the token, once issued, is a bearer pass for its whole lifetime regardless of what happens to the account. |
| Observed | A validly signed token with `sub` set to `nobody@evil.tn` (no such user) returned `200` on every protected route. There is no logout-server-side, no token blocklist, and no "is this user still an officer" check. |
| Expected | Either look the subject up and confirm they still exist and are still an officer, or keep a revocation list. Basis: the plan's "expiry enforced… no acceptance of… tokens [that should be rejected]" and the officer-only requirement. |
| Reproduction | Forge (with the current key) or issue a token whose `sub` is not in `users`, call `GET /members` → `200`. |
| Evidence | **Verified by execution.** |
| Impact | Removing someone from the officers list, or deleting their account, does not lock them out until their token expires (up to 60 min). Combined with F-M8 it means a forged `sub` needs no matching account. |
| Recommendation | Resolve `sub` against the `users` table on each request and reject if absent or no longer an officer. |

#### F-M10 — A token with no expiry is accepted

| Field | Content |
|---|---|
| Severity | **Major.** The expiry guarantee the plan asks for does not hold for a token that simply omits `exp`. |
| Phase | 3 |
| Concept | Tokens carry an `exp` (expiry) claim, and the library only enforces expiry if the claim is present. If a token arrives without `exp`, the default verification treats it as "never expires". |
| Observed | A token signed with the real key but with no `exp` claim returned `200` on protected routes. (The app's own login always sets `exp`, so this bites only forged or hand-made tokens — but those are exactly the threat.) A token with `exp` as a **string** was also accepted (the library coerces it). Expired tokens (`exp` in the past) were correctly rejected (`401`). |
| Expected | Require `exp` to be present and numeric. |
| Reproduction | Sign `{"sub":…,"role":"officer"}` with no `exp` using the current key → `200`. |
| Evidence | **Verified by execution.** |
| Impact | A forged or mis-issued token can be made to live forever, defeating the 60-minute window. |
| Recommendation | Decode with `options={"require": ["exp"]}` (and require `sub`). |

#### F-M11 — An outsider can lock any known officer out of logging in

| Field | Content |
|---|---|
| Severity | **Major.** A denial-of-service against a small, known set of accounts, triggerable by anyone. |
| Phase | 3 |
| Concept | To slow password guessing, five failed logins for an email block further attempts for 15 minutes. But the block is keyed only on the email, so the *attacker's* wrong guesses count against the *victim's* account. |
| Observed | Five wrong-password attempts on `chair@…`, then the **correct** password → `429 Too Many Failed Login Attempts`. The real officer is locked out for 15 minutes by someone else's guesses. |
| Expected | Rate-limiting that throttles the source without letting a third party lock out a legitimate user (e.g. per-IP, or a delay rather than a hard block, or CAPTCHA). |
| Reproduction | Five bad logins for an officer email, then a correct one → `429`. |
| Evidence | **Verified by execution.** |
| Impact | On demo day, anyone who has seen the officer emails (they are committed) can lock every officer out of the dashboard on a loop. The limiter is also per-process and in memory, so it neither survives a restart nor covers multiple workers. |
| Recommendation | Throttle by source IP, or use a short incremental delay instead of a hard per-email lock; move the counter to shared storage before running more than one worker. |

#### F-M12 — Frontend recommendations use the wall clock, so they drift and disagree with the fixed backend date

| Field | Content |
|---|---|
| Severity | **Major.** A member-facing MVP feature (recommendations) changes with the calendar and contradicts the now-fixed scoring date (F-B5). |
| Phase | 4 |
| Concept | The recommendation rules decide things like "this member has been inactive, suggest re-activation" by comparing dates against *now*. `getRecommendations` defaults `now` to `new Date()` (today), and `MemberProfilePage` does not override it, so the advice depends on the day it is viewed — the same bug class F-B5 just fixed on the backend. |
| Observed | For one member, recommendations evaluated as of the reference date `2026-07-22` were `join-committee, earn-certification, apply-travel-grant`; evaluated with a later clock they became `reactivate, join-committee, earn-certification`. |
| Expected | The frontend should use the same fixed reference date the backend now exposes (it is returned on `/stats/overview`), so scores, activity and recommendations all refer to the same day. |
| Reproduction | Call `getRecommendations(member)` with `now` = `2026-07-22` vs a later date; the list differs. |
| Evidence | **Verified by execution** (vitest). |
| Impact | Two officers looking on different days see different advice for an unchanged member, and the advice can contradict the "as of 2026-07-22" scores shown beside it. |
| Recommendation | Thread the backend's `reference_date` (or a shared constant) into `getRecommendations` instead of `new Date()`. |

#### F-M13 — CSV formula-injection neutralisation is bypassed by a leading space or tab

| Field | Content |
|---|---|
| Severity | **Major.** The exported-CSV protection the plan asks about has a hole: a value that begins with whitespace before the formula character is not neutralised. |
| Phase | 4 |
| Concept | To stop a spreadsheet treating a cell like `=cmd…` as a formula, the exporter prefixes a leading `=`, `+`, `-` or `@` with an apostrophe. Spreadsheets, though, also treat a formula as active when it is preceded by a space, a tab, or a carriage return. The guard only matches the formula character at the very start (`^[=+\-@]`), so `\t=…` or ` =…` slips through. |
| Observed | `escapeCsvField("\t=1+1")` → `\t=1+1` (unchanged, not quoted, not prefixed). `escapeCsvField(" =1+1")` → ` =1+1` (unchanged). `\r=1+1` and `\n=1+1` are wrapped in quotes but still **not** apostrophe-prefixed. The standard `=`, `+`, `-`, `@` prefixes *are* correctly neutralised, and numeric fields are deliberately left alone (a negative score renders as `-3.5`) — that intended boundary holds. |
| Expected | Strip or account for leading whitespace before testing for a formula character, so a leading-tab formula is also neutralised. |
| Reproduction | `buildCsvContent([{name:"\t=HYPERLINK(...)"}])` and open in a spreadsheet. |
| Evidence | **Verified by execution** (vitest) for the byte output. Behaviour in a real spreadsheet was **not** confirmed (see Could not verify). |
| Impact | The "attacker" is a member whose name or skill was entered starting with a tab/space then a formula. Low likelihood, real mechanism. Export is officer-only, so the victim is the officer opening the file. |
| Recommendation | Trim/normalise leading whitespace when deciding whether to prefix, or prefix any cell whose first non-space character is `= + - @`. |

### Minor

| ID | Title | Evidence | Recommendation |
|---|---|---|---|
| F-m5 | The password length cap (`max_length=72`) counts **characters**, but bcrypt truncates at 72 **bytes**. Two different passwords sharing the first 72 bytes are interchangeable: a 92-byte password (`"é"×36 + "X"×20`) registered, and a different one (`…+ "Y"×20`) logged in successfully. | Verified by execution | Cap on encoded byte length, or pre-hash with SHA-256 before bcrypt |
| F-m6 | Certifications and skills are stored as `;`-separated text with no escaping, so a single value containing a semicolon is counted as several. A probe field `"Cert with; semicolons"` scored as 2 certifications (`+3.0` extra points). | Verified by execution | Store as a real list/table, or escape the separator (cross-ref schema section) |
| F-m7 | JWT claim typing is loose: `exp` supplied as a string is accepted (library coercion). Minor next to F-M10 but part of the same weak-validation pattern. | Verified by execution | Require numeric `exp`; validate claim types |
| F-m8 | `/docs`, `/openapi.json` and `/health/db` are public (no auth). They expose the full API structure and whether the database is up. No member data leaks through them. | Verified by execution | Gate the docs/schema behind auth (or disable in production); require auth on `/health/db` or reduce what it reveals |
| F-m9 | Member-data responses carry no cache-control or basic security headers (only `content-type`, `server: uvicorn`). A shared browser could cache member JSON. | Verified (response headers) | Add `Cache-Control: no-store` to member-data responses; set standard security headers at the edge |

### Observations

| ID | Observation | Route to |
|---|---|---|
| O-7 | `ecdsa 0.19.2` (transitive via `python-jose`) has CVE-2024-23342 (Minerva timing attack on P-256), with no fixed version available. **Not exploitable here**: the app uses HS256 (HMAC), and only ECDSA signing/keygen is affected. | Phase 9 / dependency hygiene |
| O-8 | The login rate-limit counter is in-process and in memory: it resets on restart and is not shared across workers. (Recorded in the Phase 3 preview; confirmed.) | Cross-ref F-M11 |
| O-9 | There is no global or per-IP login limit: 40 logins across 40 different officer emails, one each, were all processed (`401`), so password-spraying one common password across all officers is unthrottled. | Supervisor / F-M11 |
| O-10 | CORS is correct but hardcoded: only `http://localhost:5173` is allowed (with credentials); other origins are rejected (`400`). This is safe locally but means a deployed frontend on any other origin will be blocked until the list is changed. | Cross-ref F-m4, Phase 9 deployment |
| O-11 | `backend/app/database.py` forces `LC_ALL=C`/`LANG=C`. Confirmed **not** to corrupt encoding — the SQLAlchemy engine and the server both report `client_encoding=UTF8` — but it is machine-specific and undocumented. | Phase 9 |
| O-12 | 16 of the 50 synthetic members carry a non-breaking space (`\xa0`) as their entire `certifications` value (mojibake from the raw generator). It is handled as "no certifications" (`cert_count 0`), so scoring is unaffected, but the raw and cleaned CSVs still contain it. | Dataset owner / Phase 2 |
| O-13 | The synthetic member **names are all ASCII**, so the CDC's "accented / French / Tunisian name forms" requirement is not actually exercised by the shipped dataset. Encoding was therefore tested with an inserted probe (below), not with the real data. | Phase 2 / dataset owner |
| O-14 | The login token is kept in `localStorage`, readable by any script on the page. Acceptable only while there is no XSS sink — none was found (see Verified working) — but it removes the second line of defence if one is ever introduced. | Cross-ref Verified working |
| O-15 | There is no password-reset or account-deactivation flow. With claim-only authorization (F-M9) and no revocation, there is no supported way to cut off an officer's access before their token expires. | Supervisor |

**Encoding — verified working (Phase 4).** A probe member `"Hédi Ben Aïssa — محمد الطرابلسي"`, specialty `"Génie Électrique"`, skills including `"Réseaux"`, was inserted into the scratch database. It round-tripped **intact** through the API (`/members/{id}`, `/stats/by-specialty`) with `content-type: application/json`; the engine, client and server encodings are all UTF-8. So the stack handles accented and non-Latin text correctly; the gap is that the shipped dataset does not contain any (O-13).

---

<a id="phase-56-findings"></a>
## 3c. Findings — Phases 5 (analytical integrity) and 6 (consistency & duplication)

**How these were tested.** Read against the CDC (`IEEE_ESSTHS_CDC_v3_Final.docx.pdf`, the MemberInsight section §3–§7) and the current `main` (HEAD `c465337`). The engagement-score determinism was already established in Phase 1 (byte-identical CSV regeneration). No code for clustering, attrition, or the collaboration graph exists on any branch (searched `sklearn`, `KMeans`, `networkx`, `attrition`, `cluster`), so the Phase-5 checks for target leakage, accuracy-vs-baseline, and cluster/graph over-interpretation are **not applicable** — there is no model to mislead anyone. The one analytical feature that did land is the PDF report (`backend/app/reports.py`).

**CDC facts used below.** §3.2: "Score d'engagement : Score **0–10** calculé automatiquement selon le barème". §3.3 filter example: "membres 2e année CS avec **score > 7/10**". §4 barème: event +1, committee +2, certification +1.5, travel-grant +1, seniority +0.5/semester, inactivity >3 months −1. The barème matches the implementation exactly (Phase 1 mutation tests). The CDC does **not** define engagement *bands/levels* or a semester length in days.

### Major

#### F-M14 — The PDF reports are generated from one hardcoded fake member, not the database

| Field | Content |
|---|---|
| Severity | **Major.** A delivered-looking feature (a CDC bonus) produces fictional numbers unrelated to any real data, and cannot be shown with real branch data as-is. |
| Phase | 5 (also 0/2) |
| Concept | A report is only meaningful if it summarises the actual data. Here the report generator is fed a stand-in dataset baked into the source, with a note to wire the real one in "later" — which has not happened. |
| Observed | `backend/app/routers/reports.py` `_get_members()` returns `MOCK_MEMBERS` from `backend/app/mock_members.py` with a `TODO: replace with the real member data source`. `MOCK_MEMBERS` contains **one** member (`"a1b2c3d4-0001"`, "Yassine Trabelsi"). Every `/reports/monthly`, `/reports/post-event`, `/reports/travel-grant` PDF is therefore built from that single fake record — the totals, "members by year/specialty", engagement-level distribution and top-skills tables are all fictional. |
| Expected | Reports summarise the seeded 50 members from the database, like every other endpoint. Basis: CDC §3.1/§7 (reports over branch data). |
| Reproduction | `GET /reports/monthly?year=2026&month=6` with an officer token → a PDF whose "Total members: 1". |
| Evidence | **Verified by execution** (read the code; `MOCK_MEMBERS` has length 1) — the endpoints were not rendered to PDF in a viewer, but the data source is unconditional. |
| Impact | The reports deliverable is a shell. Wiring it to the DB is **not** a small change because the mock schema differs from the DB's (F-M15 schema note, and the Schema section): the report needs per-event and per-grant *records*, which the DB does not store. |
| Recommendation | Feed the reports from the same query `/members` uses, and resolve the schema gap (Schema section) before the post-event and travel-grant reports can work on real data. |

#### F-M15 — The engagement score exceeds the CDC's 0–10 scale, and the band labels say "(7–10)" while scores reach 21.5

| Field | Content |
|---|---|
| Severity | **Major.** A graded deliverable (the score, and every view/label built on it) disagrees with the CDC's stated range, and the labels actively misdescribe the data. |
| Phase | 5 / 2 / 6 |
| Concept | The CDC specifies the engagement score as a 0–10 number. A prior team decision removed the upper cap (keeping only the floor at 0), so raw sums pass straight through. The band labels ("Low (0–3.9)", "Medium (4–6.9)", "High (7–10)") still describe a 0–10 scale. |
| Observed | `backend/app/scoring.py`: `final_score = max(SCORE_FLOOR, raw_total)` — floor only, no ceiling; tests assert "no upper ceiling". In the seeded data, scores run up to **21.5** (Phase 1). The band definitions in `backend/app/engagement_bands.py` and `frontend/src/memberSearch.js` both label the top band "High (7–10)", so a member scoring 21.5 is shown as "High (7–10)". |
| Expected | Either the score is bounded to 0–10 as the CDC says, or the team documents and justifies an uncapped score and **relabels** the bands (e.g. "High (7+)"). The CDC is explicit ("Score 0–10"); this is a documented-vs-implemented conflict, so it is a decision (see §8), not a silent choice. |
| Reproduction | `GET /members` → `max(engagement_score)` = 21.5; the UI/report band for that member reads "High (7–10)". |
| Evidence | **Verified by execution** (score range) and code read (floor-only, band labels). |
| Impact | The headline number the whole project is built around does not match its own spec, and the labels imply a ceiling that does not exist. Anyone reading "High (7–10)" will misjudge the distribution. |
| Recommendation | Take the §8 decision (cap vs. uncapped-and-relabel). Whichever is chosen, make the bands' top label honest and apply it in both code copies (F-M16). |

#### F-M16 — Three engagement-scoring implementations, and the frontend copy has drifted

| Field | Content |
|---|---|
| Severity | **Major.** The same business rule is coded three times with nothing keeping them in step; one copy already disagrees. This is the duplication defect the plan calls out. |
| Phase | 6 |
| Concept | A business rule (how the score is computed, and the band cut-offs) should have one authoritative definition. Here it is written in Python (backend), again in the notebook, and a third time in JavaScript — and the band cut-offs are written a fourth and fifth time. When they drift, two parts of the system disagree about the same member. |
| Observed | Scoring exists in `backend/app/scoring.py`, `notebooks/scoring_pipeline.ipynb`, and `frontend/src/utils/engagementScore.js`. The **frontend copy has drifted**: it still caps the score at 10 (`Math.min(10, …)`), uses **month-based** inactivity (`inactiveMonths > 3`) instead of the 90-day threshold, rounds differently, and reads camelCase fields (`eventsAttended`, `joinDate`). It appears to be dead code (not imported by any live view), which is why the drift went unnoticed. Band cut-offs (0/4/7) are duplicated between `backend/app/engagement_bands.py` and `frontend/src/memberSearch.js`; they currently agree, but nothing enforces it. |
| Expected | One source of truth per rule. The backend is the natural authority (the frontend already gets scores from the API). Delete or regenerate the dead JS scorer; derive the frontend bands from a single shared definition, or at least a test that fails when they diverge. |
| Evidence | **Verified by code read.** The backend/notebook agreement is enforced by an existing test (Phase 1); the JS copy is covered by nothing. |
| Impact | If anyone revives `engagementScore.js`, the UI would show capped, month-based scores that contradict the API. |
| Recommendation | Remove `frontend/src/utils/engagementScore.js` (and `dateUtils`/`aggregations` if only it uses them), and make the band cut-offs a single shared constant checked by a test. |

### Minor

| ID | Title | Evidence | Recommendation |
|---|---|---|---|
| F-m10 | "Active/inactive" is measured against three different reference points: the score's inactivity penalty and `/stats/overview` both use `REFERENCE_DATE − 90 days` (aligned during the F-B5 fix), but the monthly PDF (`reports.py`, `INACTIVITY_WINDOW_DAYS`) uses `month-end − 90`. For the current month these disagree, so a report and the dashboard can call the same member active/inactive differently. | Verified (code read) | Document that the report is "as of month end" and the dashboard "as of the reference date", or share one rule |
| F-m11 | The DB stores `engagement_score`, `raw_score`, `cert_count`, `is_inactive`, `days_in_branch`, `semesters_in_branch` (from the seed CSV), but the API recomputes the score on every request and ignores the stored column. Two sources of truth for the same number — they already diverged before the F-B5 fix (20/50). | Verified (Phase 1 divergence; code read) | Either serve the stored value or drop the stored columns; don't keep both |
| F-m12 | Engagement bands classify `score >= 7` as "High" (inclusive), while the CDC's filter example is `score > 7/10` (strict). A member scoring exactly 7 is "High"/kept where the CDC example would exclude them. Small, but it is the exact inclusive-vs-strict point flagged in the plan and it was never resolved. | Verified (`engagement_bands.py`/`memberSearch.js` vs CDC §3.3) | Decide inclusive vs strict at the boundary and match the CDC, or note the band scheme is separate from the filter example |

### Observations

| ID | Observation | Route to |
|---|---|---|
| O-16 | Member identity is an **integer** `member_id` in the DB, models, API and scored CSV, but a **string UUID** (`"a1b2c3d4-0001"`) in `backend/app/mock_members.py` and the frontend `mockMembers.js`. The report code and old UI assume the string form. | Schema section |
| O-17 | `events_attended` and `travel_grant_applications` are **integer counts** in the DB but **lists of records** (with names/dates) in `mock_members.py`; `certifications` is `;`-separated text in the DB but a list in the mock data and in the API's `MemberOut`. The representation of the same entity differs across layers. | Schema section |
| O-18 | Field naming is inconsistent: snake_case (`join_date`, `last_activity_date`) in the backend/API/DB vs camelCase (`joinDate`, `lastActivityDate`, `eventsAttended`) in the dead frontend `engagementScore.js`/`aggregations.js`. | Phase 6 / cleanup |

**Analytical integrity — verified working (Phase 5).**
- The engagement score is **deterministic and reproducible**: with the fixed reference date, the notebook regenerates the scored CSV byte-for-byte and the API matches it for all 50 members (Phase 1, re-confirmed after the F-B5 fix).
- **No over-claimed analysis.** There is no ML model, no accuracy figure, and no cluster/graph result presented, so there is nothing claiming more certainty than it has. The aggregate stats (`by-year`, `by-specialty`, `skills`, `monthly-trend`) are plain counts with percentages; the percentages are computed against the correct totals.
- The monthly-trend chart already **surfaces** gaps: `MemberTrendSection` warns when months are missing so the x-axis is not silently compressed (Phase 0 note).

<a id="phase-2-789-findings"></a>
## 3e. Findings — Phase 2 (functional correctness), Phases 7–9 (performance, UI/UX, delivery)

**How these were tested.** Against a fresh isolated stack seeded with the committed 50 members, then deliberately extended with synthetic boundary-case members (a brand-new member, a member with no activity ever recorded, a member missing optional fields, and members sitting exactly on the semester/inactivity boundaries) inserted into the *scratch* database only, and removed afterward. For Phase 7, the scratch database was further loaded with 5,000 and then 50,000 additional synthetic rows to measure response times at 100×–1000× current volume, then restored to 50. Frontend components were rendered against the real API responses for these members in jsdom (no live browser — same limitation as Phase 4).

### Major

#### F-M17 — A member with no activity ever recorded gets no inactivity penalty, though the CDC scores that case a −1

| Field | Content |
|---|---|
| Severity | **Major.** A CDC barème clause is implemented backwards for a real, reachable member shape (a member with `last_activity_date` unset). Not a Blocker because no seeded member currently has this shape, so no delivered number is wrong today. |
| Phase | 2 |
| Concept | The barème's inactivity criterion is described as "Sans participation à aucune activité" (without participation in any activity) → −1 pt. A member who has never done anything at all — no `last_activity_date` — is the purest case of that description. The code instead treats a missing `last_activity_date` as "skip the penalty entirely", the opposite of what the clause asks for. |
| Observed | `backend/app/scoring.py`: `if last_activity_date is not None: … else: inactivity_penalty = 0.0`. A probe member with `last_activity_date = NULL` and otherwise-zero activity scored **6.5** (all from seniority) with `inactivity_penalty: 0.0`, when a member who was merely inactive for 91+ days scores the same profile with a −1. None of the 50 seeded members have a null `last_activity_date` (confirmed by scanning `members_scored.csv`), so this defect is currently invisible — exactly the "appears only for non-matching/edge profiles" failure mode the review plan warns to probe for. |
| Expected | A member with no recorded activity should receive the −1 inactivity penalty, at least as strict a case as "inactive for X days". Basis: CDC §4 barème, description column, cited above. |
| Reproduction | Insert a member with `last_activity_date = NULL` and call `GET /members/{id}/score` → `inactivity_penalty: 0.0`. Reproduced in this review (one attempt, deterministic). |
| Evidence | **Verified by execution.** |
| Impact | Currently invisible with synthetic data, but will misscore any real member whose activity was never recorded (a very plausible real-world case for a brand-new or poorly-tracked member) — in the *generous* direction, so it would go unnoticed rather than complained about. |
| Recommendation | Treat `last_activity_date is None` as "always past the inactivity threshold" (apply the −1), or as a separate explicit "no activity recorded" state that a human reviews — either is better than silently applying no penalty. Add a test case for it (the existing 9-case suite has no null-date case). |

#### F-M18 — `/members` has no pagination and its cost scales linearly with member count

| Field | Content |
|---|---|
| Severity | **Major** as a documented limitation to size correctly, not because it is a problem *today*. |
| Phase | 7 |
| Concept | Every call to `/members` fetches every row and recomputes each member's score in Python before sending the whole list back. If nothing caps the response, its size and cost grow with however many members exist — fine while that number is small, a real problem if it ever isn't. |
| Observed | Response time and payload size measured at three volumes, same query, same synthetic shape:<br>• 50 members (current, real, seeded): ~15 KB, well under 100 ms.<br>• 5,050 members (100×): 1.68 MB, 0.16 s.<br>• 50,050 members (1000×): 15.0 MB, 1.4 s.<br>Growth is linear, and the database side is not the bottleneck (`EXPLAIN ANALYZE` on the equivalent query: 3.9 ms at 50,050 rows — a plain sequential scan, since there is no filter). The cost is FastAPI/Python serialising and scoring every row on every request. `member_id`-keyed lookups (`/members/{id}`) stay fast (~9 ms) at any table size, since the primary key is indexed. |
| Expected | Per the review plan: not a defect at current scale, but a stated volume where the current approach stops being appropriate, per rule 7 of Phase 7. |
| Reproduction | Seed N additional rows, time `GET /members` with `curl -w '%{time_total}'`. |
| Evidence | **Verified by execution** at 50, 5,050 and 50,050 rows. |
| Impact | None at the branch's actual scale (a few dozen to a few hundred members). It would become user-visible (multi-second loads) somewhere in the low tens of thousands of members — far beyond anything this CDC's user (one IEEE student branch) will reach, but worth stating explicitly rather than leaving unexamined. |
| Recommendation | No change needed now. If member count ever approaches the low thousands, add pagination (`limit`/`offset` or cursor) to `/members`, matching the pattern `/stats/skills` already uses for its `limit` parameter. |

### Minor

| ID | Title | Evidence | Recommendation |
|---|---|---|---|
| F-m16 | `/stats/by-year` and `/stats/by-specialty` render a member's missing (`NULL`) year/specialty as the **literal string `"None"`** (`str(v)` in `backend/app/routers/stats.py`'s `_grouped()`), which the frontend `CategoryChart` passes straight into a pie/bar label with no fallback. An officer would see a chart segment literally labelled "None". Not exercised by the current 50 members (none have a null year/specialty) — same invisible-until-probed pattern as F-M17. | Verified by execution (API) + code read (frontend passes the label through unconditionally; jsdom could not confirm the rendered SVG text due to `ResponsiveContainer` needing real layout, which jsdom does not provide) | Map `None`/`null` to a human label ("Not specified") server- or client-side before charting |
| F-m17 | The search UI's min/max score number inputs are marked `min={0} max={10}`, implying the 0–10 scale the CDC states — but real scores reach 21.5 (F-M15). The `max` attribute doesn't block typing a higher value (it only affects spinner arrows), so filtering still works; it is a stale visual cue, not a functional bug. | Verified by code read | Fix once the F-M15 cap-vs-relabel decision is made |
| F-m18 | The Login/Signup cards use a **fixed** `w-[360px]` with no responsive breakpoint. At a narrow phone viewport (~360px or less, minus default margins) this can overflow horizontally. Not confirmed in a real browser (see Could not verify) — this is **inference** from the fixed width and the absence of any `sm:`/`max-w-full` override in the same class list. | Inference (code read only; no real-browser rendering available) | Use `w-full max-w-[360px]` with side padding on the wrapping container |

### Observations

| ID | Observation | Route to |
|---|---|---|
| O-19 | No deployment configuration exists anywhere in the repo (no `vercel.json`, `render.yaml`, or CI/CD workflow), and the README lists "deployed dashboard (Vercel/Render) **or** documented local demo" as an open either/or, without saying which the team is delivering. Per the review plan, this must be **settled and recorded as a decision**, not left as a standing option — see §8. The local-demo path is fully documented and was re-verified end to end in this review (Phase 1), so it is a real fallback either way. | §8 decision / supervisor |
| O-20 | The CDC's deliverable #4, "Documentation technique (schéma BDD, endpoints API)", is not present **in the repository** — it exists (per Phase 0's Notion search) as Notion pages ("DB Schema", "API Reference") outside the delivered codebase. The raw materials for it are in-repo and accurate (`db/init/01_schema.sql` as the literal schema; FastAPI's auto-generated `/docs` Swagger UI as literal, always-current endpoint documentation), but no polished, repo-committed technical-documentation file exists, and deliverable #1 (source on GitHub) is the artifact a jury outside the team's Notion workspace would actually receive. | Team / supervisor |
| O-21 | The engagement score's lack of an upper bound is a **documented, deliberate decision**, not an oversight: `frontend/src/components/ScoreDisplay.jsx` has a comment explicitly stating the score is "Deliberately NOT rendered as 'x / 10'… the score has no upper bound." This confirms F-M15 is a conscious choice that was never reconciled with the CDC text or the stale "(7–10)" band label — reinforces that §8's decision is about *documenting/relabelling* a real choice already made, not picking a side from scratch. | Cross-ref F-M15 |

**Verified working (Phase 2, 7–9).**
- **No crashes on missing-field or edge-case members.** `MemberProfileCard`, `RecommendationsList`, and `ScoreDisplay` were rendered against 7 synthetic boundary members (brand-new, zero-activity, missing year/specialty, and the four semester/inactivity boundary values) with **zero crashes**; scores matched the unit-tested boundary values exactly (semester at 181/182 days, inactivity at 90/91 days).
- **Aggregate counts agree with detail views.** At 53 seeded members, `/stats/overview.total_members` (53) equalled `len(/members)` (53), and `/stats/by-year` and `/stats/by-specialty` each summed back to 53.
- **Zero-match filter combinations return an empty list**, not `null`/`undefined`/an exception, and the UI shows "0 member(s) found" rather than anything resembling a loading or error state.
- **CSV export handles missing fields cleanly**: a member with no specialty/year/skills exports as an empty cell, not the string `"null"`/`"undefined"` or a crash.
- **Loading, error, and empty states are visually and semantically distinct** everywhere that uses the shared `AsyncSection` component: loading shows an animated skeleton with an `aria-live` status region, error shows a destructive alert with a **Retry** button, and empty shows plain muted text — no two states share markup or would look alike to a user.
- **No color-only meaning found.** Positive/negative score contributions in `ScoreDisplay` are colored *and* prefixed with `+`/`−`, so the sign is never conveyed by color alone.
- **No silent text truncation** on member-facing data: `truncate`/`overflow-hidden` classes appear only in the shadcn UI chrome (sidebar, avatar, badge primitives), never on a name, skill, or specialty field.
- **Repository hygiene is clean**: no build artifacts, `__pycache__`, or `node_modules` tracked; no unexpectedly large binaries; no new secret-shaped strings in the last several commits (scanned `git log -p`).
- **Install instructions still work end to end** from a completely fresh copy of the current tree (re-verified alongside this phase, not just the earlier F-B1–F-B4 pass).

## 4. Verified working

- **Dependency install:** `pip install -r requirements.txt` succeeds on a fresh venv (Python 3.12.3). `npm ci` succeeds from the committed lockfile with 0 reported vulnerabilities. `vite build` succeeds.
- **Notebook reproducibility:** with the committed `8eaaa5a` input, both notebooks run top to bottom with no manual steps, and regenerate `members_cleaned.csv` and `members_scored.csv` **byte-for-byte identical** (SHA-256) to the committed copies. The pipeline itself is deterministic. Its problems are the missing input (F-B3) and stale stored outputs (F-M3).
- **Scoring unit tests are meaningful:** they caught 8/8 planted bugs, in both the backend and the notebook implementation.
- **Server-side access control on the route set:** the route list was taken from the running app's OpenAPI schema (13 operations). All 8 member-data routes returned **401 without a token** and **200 with an officer token**; a non-officer, missing, or mis-cased `role` claim → **403**. Enforcement is server-side (router-level dependency on `/stats`, per-route on `/members`), not UI-only.
- **JWT signature and algorithm (Phase 3):** rejected (`401`) — a tampered payload with an old signature, `alg=none` (signed and unsigned), a wrong signing key, and an HS512 token where HS256 is expected. The algorithm is pinned to HS256. (Weaknesses are the acceptance of a missing/loosely-typed `exp` (F-M10/F-m7) and trust in `sub` (F-M9).)
- **SQL injection (Phase 4):** all database access goes through the SQLAlchemy ORM or parameterised `text()`; the one raw query (monthly trend) takes no user input. Emails are validated (`EmailStr`); `member_id` and `limit` are typed integers. Injection payloads in the email/password and in `member_id` returned `401`/`422`, and both tables were intact afterwards.
- **XSS (Phase 4):** React escapes by default; there is no `dangerouslySetInnerHTML`, `innerHTML`, `eval`, or `document.write` in the source. A probe member whose name/skills were `<img src=x onerror=…>` / `<svg onload=…>` rendered as inert text (0 injected elements, no script ran).
- **Numeric parameter validation (Phase 4):** `/stats/skills?limit` is clamped to 1–50 (`422` outside, including huge and non-numeric values). The caller-supplied-threshold concern in the plan targets the collaboration graph, which does not exist.
- **Path traversal / arbitrary write (Phase 4):** the backend reads only fixed paths; the export filename is date-based and generated client-side; no user input reaches a filesystem path.
- **CSV text-field neutralisation and BOM (Phase 4):** values starting with `= + - @` are apostrophe-prefixed and numeric fields are left intact by design; the file is written with a UTF-8 BOM (bytes `EF BB BF` confirmed). The gap is leading-whitespace formulas (F-M13) and that it was never opened in a real spreadsheet.
- **Encoding round trip (Phase 4):** accented and Arabic text stored → API is byte-correct (see the note under §3b).
- **Built frontend bundle (Phase 3):** contains no secrets — only the API base URL `http://localhost:8000`; no keys, emails, or tokens; no source map shipped.
- **Once F-B1 to F-B4 are patched**, the backend seeds all 50 committed members and serves every endpoint.
- No absolute paths (`/home/…`, `C:\…`) in tracked code.

## 5. Could not verify

| Item | Reason |
|---|---|
| Frontend in a real browser (login flow, overview charts, CSV download, responsive layout at phone width) | The cached headless Chromium cannot start: the system library `libnspr4.so` is missing, and installing it needs admin rights. Behaviour was checked in jsdom (vitest) instead — sufficient for logic and crash-safety, not for real layout/overflow (F-m18) or SVG chart label rendering (F-m16). |
| CSV opened in a real spreadsheet application | No spreadsheet application available. It remains an **outstanding gap** (bears on F-M13). |
| Frontend unit tests are not vacuous | Spot-checked in Phase 2 by rendering real components against real (and boundary-case) API data rather than only reading the test files; a full audit of every existing test's mutation-sensitivity was not performed. |
| Setup on Windows (the README's primary instructions), Python 3.11, Node 18/20 | Only Linux (WSL2), Python 3.12.3 and Node 22.23 were available |
| Whether tutorials exist for the bonus features | None were found in the repo or in Notion search results. Tutorial content was not read. |
| GitHub branch-protection settings and repository visibility | Not accessible from here |
| Changes on `ui-shadcn-rebuild` to tests and frontend | Only its schema fix was exercised |
| **Whether the live signing key equals the committed one (F-M8)** | The forge-against-the-team-stack test was blocked by the sandbox. The team must compare their `.env` `SECRET_KEY` to the value in commit `78da89a` themselves; if equal, rotate immediately and treat all issued tokens as forgeable. |
| **Whether the exposed database (F-B6) is reachable from beyond the host** | Confirmed only from the host's own LAN interface. Reach from another machine on the network was not tested; it depends on the host firewall and network. |

## 6. Invented constants register

For supervisor sign-off — every threshold, band, window or weight chosen by a developer rather than specified in a project document, as of `main` @ `c465337`.

| Constant | Value | Defined in | # places | Depends on it | Document authority? |
|---|---|---|---|---|---|
| Inactivity window | 90 days | `backend/app/scoring.py`, `backend/app/reports.py` (`INACTIVITY_WINDOW_DAYS`), `notebooks/01_load_and_clean.ipynb`, `notebooks/scoring_pipeline.ipynb` | 4 (2 names) | Inactivity penalty, `/stats/overview` active count, monthly PDF active count | **Yes** — CDC barème: "Inactivité > 3 mois". 90 days ≈ 3 months, close enough not to flag as a discrepancy on its own; see F-m10 for the *reference point* each copy measures from. |
| Seniority period | 182 days ("a semester") | `backend/app/scoring.py`, both notebooks | 3 | Seniority points | No. The CDC says "+0.5/semestre" but never defines a semester's length in days; 182 (~26 weeks) is a developer choice, never wrong per se but unstated. |
| Reference date | `2026-07-22` (`DEFAULT_REFERENCE_DATE`, overridable via env) | `backend/app/scoring.py`, imported by both notebooks (fixed in F-B5) | 1 (now shared) | Every score, `/stats/overview`, the two notebooks | No. Chosen to match the synthetic dataset's generation date — a reasonable but undocumented pick. The frontend recommendations (F-M12) do **not** use it yet. |
| Engagement score ceiling | none (floor-only, `SCORE_FLOOR = 0.0`) | `backend/app/scoring.py`, both notebooks | 2 | Every displayed/exported score | **Contradicts** the CDC ("Score 0–10", §3.2) — see F-M15 and the decision in §8. |
| Engagement bands | 0 / 4 / 7 ("Low/Medium/High") | `backend/app/engagement_bands.py`, `frontend/src/memberSearch.js` (duplicated, F-M16) | 2 | Search filter, CSV export level column, PDF report level table | No project document defines bands; self-described in the frontend comment as "a new design decision". Top label "(7–10)" is stale against the uncapped score (F-M15). |
| Filter threshold example | `score > 7` (strict) | CDC §3.3 only — not implemented as a fixed UI control | — | — | Yes (CDC), but it is only an *example* filter value, not a band boundary; conflated with the "High" band cut-off (`>= 7`) in F-m12. |
| JWT lifetime | `ACCESS_TOKEN_EXPIRE_MINUTES = 60` | `backend/app/security.py` | 1 | Session length; also the outer bound on how long F-M9/F-M10's unrevoked-token risk lasts | No document specifies it; reasonable default. |
| Login lockout | 5 attempts / 15 minutes, keyed by email | `backend/app/routers/auth.py` | 1 | Brute-force throttling (and F-M11's lock-out-a-victim risk) | No document specifies it. |
| Password length bounds | 8–72 characters | `backend/app/schemas.py` | 1 | Signup validation (interacts with F-m5, bcrypt's 72-**byte** truncation) | No; 72 is bcrypt's own limit, correctly identified in a code comment, but enforced in characters not bytes. |
| PDF report inactivity window | 90 days from **month-end**, not the shared reference date | `backend/app/reports.py` `INACTIVITY_WINDOW_DAYS` | (counted above) | Monthly report's "active members" figure | No; same 90-day value as the score, but a different anchor date — this is the F-m10 duplication, not a new number. |

Not applicable / does not exist in the codebase: attrition horizon, cluster count, project-group weight, graph pruning threshold — no clustering, attrition, or collaboration-graph code exists on any branch (confirmed by search across all local and remote branches).

## 7. Schema section

The CDC (§3, all MemberInsight clauses) and the implemented DB schema (`db/init/01_schema.sql` / `backend/app/models.py`) are consistent with each other for the MVP. The gap is between that schema and **two features that were added without updating it**: the PDF reports (this review's Phase 5 finding, F-M14) and — per the review plan's own consolidated prior findings — the bonus attrition and collaboration-graph work, which does not exist in this codebase yet but is recorded here because the plan asks for one schema section covering all of it.

**Why this is one problem, not several.** Every one of these features needs the same thing the current schema doesn't provide: activity that is dated and individually identifiable, and events/grants that exist as their own entities rather than as a count on the member row. A per-member `events_attended INTEGER` cannot say *which* event, *when*, or *who else* was there — which is exactly what a report, an attrition model, or a collaboration graph each need, just used differently.

| What's needed | What the schema provides | Consequence |
|---|---|---|
| **PDF reports** (built, F-M14) | `events_attended`, `travel_grant_applications` as **integer counts**; `certifications` as `;`-text | The report code (`build_participation_report_pdf`, "who attended event X") needs a list of named, dated events per member — the DB has none, so the report runs on a hardcoded mock instead. |
| **Attrition prediction** (not built) | No dated activity history at all, only two summary dates (`join_date`, `last_activity_date`) | A per-member trend ("activity dropped over the last N months") cannot be computed; only a single last-touch date exists. |
| **Collaboration graph** (not built) | Events are not entities — no `events` table, no membership join table | "Members who share an event" cannot be queried; there is nothing to join on. |
| **Related open question** | — | Whether `events_attended`/`travel_grant_applications` should be *counts* (current) or *lists of records* (what `mock_members.py` already assumes) is unresolved and now has two live examples of each in the codebase (O-17). |

**Options** (neutral — this is a programme-level decision, not this review's to make):

1. **Extend this schema**: add `events`, `event_attendance` (member↔event, dated), and `grant_applications` tables; keep `members` as the summary row. Needed regardless of which bonus features are pursued.
2. **Adopt the parallel project's model**, if it already solves this (reported to exist in the programme; not reviewed here).
3. **Accept the limitation and document it**: ship the MVP + PDF reports on the current schema (wiring reports to real counts, not per-event lists), and explicitly scope out attrition/graph as schema-blocked rather than merely unbuilt.

**Schema note — resolved by this review.** One item the earlier findings flagged as unresolved is now settled by evidence: the review plan's "identifier type… unresolved" note refers to `member_id` being an **integer** in the DB/API/CSV but a **string UUID** in `mock_members.py`/`mockMembers.js` (O-16). That is not two live identity schemes in production — it is the DB/API on one consistent integer scheme, and dead/mock-only code on a UUID scheme that was never wired to the database. It should still be cleaned up (pick one, in the schema options above), but it is not presently a contradiction a user can observe.

## 8. Decisions required

| Decision | Options | Cost of each |
|---|---|---|
| Authoritative dataset | 50-row committed version / 45-row local version | 50: the local database and any numbers already quoted change. 45: the file must be committed, and notebook 01's current code cannot produce it. |
| Scoring reference date | One fixed date everywhere / "live" today() with dated reports | Fixed: stable, reproducible numbers, but "inactive" no longer means "inactive now". Live: numbers drift, and every figure in the report needs a date. |
| Which UI rebuild survives | `main` (`223ac14`) / `ui-shadcn-rebuild` | Whichever loses must be redone or discarded. The backend and data fixes are needed either way. |
| How officer identity is proven at signup (F-B7) | Email verification / one-time invite tokens / manual admin approval | Verification: needs an email sender (SMTP) — extra setup. Invite tokens or manual approval: no email infra, but an officer must hand out or approve each account. Doing nothing leaves the officer wall bypassable. |
| Whether real member data is ever loaded before F-B6/F-B7 are fixed | Keep synthetic-only until fixed / load real data now | *(Resolved — both fixed and verified 2026-09-15.)* |
| Engagement score: cap at 10 (match CDC) or keep uncapped and relabel | Cap at 10, matching CDC §3.2 literally / keep uncapped, rename bands (e.g. "High (7+)") and document the deviation | Capping changes every score above 10 (several members) and may compress meaningful differences between high performers. Uncapped keeps more information but means the project's own headline "0–10 score" claim is false as shipped; whichever is chosen, fix the band labels (F-M15) to match. |
| PDF reports: wire to real data now, or ship as a documented preview | Query the DB like other endpoints, accepting the count-only schema (no per-event report detail) / leave reading `MOCK_MEMBERS` and disclose it as a preview/demo of the format only | Wiring now is a schema-scoped fix (§7 option 3) achievable without new tables; disclosing as a preview is honest but weakens the bonus-feature claim at the soutenance. |
| Schema extension for attrition/graph bonus features (§7) | Extend schema now / adopt the parallel project's model / accept the limitation and document it | Extending or adopting costs schema-migration and re-seeding time this late in the schedule; accepting the limitation costs the two bonus features outright, which the CDC already treats as optional. |
| Deployment vs. documented local demo (O-19) | Deploy to Vercel/Render as the CDC's first option / commit to the documented local demo as the delivered path | Deploying needs choosing a host, wiring the frontend's API base URL and CORS allowlist (O-10) for that origin, and hosting the DB somewhere reachable but not public (F-B6's lesson). The local demo is already fully documented and re-verified (Phase 1) — lower effort, but is only demonstrable in person or over a screen-share, not link-shareable. |

## 9. PFE report material (so far)

- **The "works on my machine" chain.** A password change that only affects new database volumes, an init schema nobody re-ran, and data files silently excluded by `*.csv`. Each was invisible to its author, and all three were found by running a fresh clone.
- **Stale notebook outputs.** The committed notebook "reports" a validation failure and a wrong member count that the code no longer produces.
- **Date-dependent scoring.** 20 of 50 scores differ between the pipeline and the API on the same data — the same wall-clock bug then found again in the frontend recommendations (F-M12).
- **Authentication that authenticates nothing.** Signup trusts a committed email list (F-B7); authorization trusts the token's own claims without checking the user exists (F-M9); and the database sits open on the network beside it (F-B6). Together they make a good teaching example of "a login page is not access control".
- **Defence that held.** SQL injection, XSS and path traversal were all probed and did not land — worth writing up as *why* (ORM/parameterisation, React escaping, no user-controlled paths), not just that the boxes are ticked.
- **Mutation-testing the scoring tests.** A cheap, concrete way to show that the tests would catch real bugs.
- **A feature that looks done and isn't.** The PDF reports pass a click-through demo (a PDF really downloads) while being wired to one hardcoded fake member — a clean example of "reachable and rendering" not being the same as "correct", worth contrasting with F-M1/F-M2 where the opposite happened (correct but unreachable).
- **A number that contradicts its own spec.** The engagement score's CDC range (0–10) vs. the shipped range (up to 21.5), and how a stale band label ("High (7–10)") papered over the gap until someone looked at the data.
- **A rule implemented backwards for the case it was written for.** "No activity ever" scoring *better* (no penalty) than "inactive for 91 days" (−1 pt) — and why hand-picking edge-case test data, not just typical data, is what catches this class of bug.

## 10. Recommended order of work

1. **F-B1, F-B2, F-B4.** Nothing can be tested or demonstrated until a fresh clone starts. *(Done.)*
2. **F-B3, then decision §8.1.** Every number downstream depends on which dataset is authoritative. *(Done: 50-row.)*
3. **F-B5.** Fix the reference date before re-running notebooks. *(Done.)*
4. **F-B6, F-B7.** The two access-control blockers. *(Done and verified 2026-09-15; pushed to `origin/main`.)*
5. **F-M8.** Confirm the live signing key is not the committed one; rotate regardless; add a key-strength check.
6. **F-M9, F-M10, F-M11.** Harden token verification (look up `sub`, require `exp`) and de-weaponise the login lockout. F-M4 (Phase 0) gives the test harness to lock these in with regression tests.
7. **F-M3.** Re-run the notebooks once data and date are settled. *(Done.)*
8. **F-M17.** Fix the null-activity scoring bug and add a test case for it — cheap, and it's a real barème violation once real (imperfectly tracked) member data is loaded.
9. **Decision §8 (score cap) and F-M15, F-M16.** Settle the score's range before touching anything downstream of it (bands, reports, PFE-report numbers) a second time.
10. **F-M5.** Consolidate branches before any UI work, so fixes are not made twice.
11. ~~F-M1, F-M2, F-M7~~ *(Verified fixed in Phase 2 — done independently of this review.)* **F-M12** (frontend recommendations still use the wall clock) remains open.
12. **§7 schema decision, then F-M14.** Wiring the PDF reports to real data depends on which schema option is chosen.
13. **§8 deployment decision (O-19)** and, regardless of outcome, **commit a technical-documentation file to the repo** (O-20) covering the DB schema and API endpoints — Notion access cannot be assumed for grading.
14. **F-m16 (chart "None" labels), F-m17 (stale 0–10 input hints)** once the score-range decision (step 9) is made, since both depend on it.
15. **F-M13** and the remaining Minors, then a rehearsal from a fresh clone on a second machine (F-M6), including opening the exported CSV in a real spreadsheet and loading the app in a real browser at a phone-width viewport (F-m18) — both still-open verification gaps in this review.
12. **F-M13**, the Minors (including F-m10/F-m11/F-m12 consistency cleanups), then a rehearsal from a fresh clone on a second machine (F-M6), including opening the exported CSV in a real spreadsheet.
