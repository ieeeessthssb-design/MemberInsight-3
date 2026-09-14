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

| Severity | Phases 0–1 | Phases 3–4 |
|---|---|---|
| Blocker | 5 (all fixed in the working tree) | 2 |
| Major | 7 | 6 |
| Minor | 4 | 5 |
| Observation | 6 | 9 |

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
| 14 | PDF reports (bonus) | **Absent** | — | Searched all branches |
| 15 | Clustering (bonus) | **Absent** | — | Searched all branches |
| 16 | Attrition prediction (bonus) | **Absent** | — | Searched all branches |
| 17 | Collaboration graph (bonus) | **Absent** | — | Searched all branches |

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
| Frontend in a real browser (login flow, overview charts, CSV download) | The cached headless Chromium cannot start: the system library `libnspr4.so` is missing, and installing it needs admin rights. Behaviour was checked in jsdom (vitest) instead. |
| CSV opened in a real spreadsheet application | No spreadsheet application available. It remains an **outstanding gap** (bears on F-M13). |
| Frontend unit tests are not vacuous | Deferred to Phase 2 |
| Setup on Windows (the README's primary instructions), Python 3.11, Node 18/20 | Only Linux (WSL2), Python 3.12.3 and Node 22.23 were available |
| Whether tutorials exist for the bonus features | None were found in the repo or in Notion search results. Tutorial content was not read. |
| GitHub branch-protection settings and repository visibility | Not accessible from here |
| Changes on `ui-shadcn-rebuild` to tests and frontend | Only its schema fix was exercised |
| **Whether the live signing key equals the committed one (F-M8)** | The forge-against-the-team-stack test was blocked by the sandbox. The team must compare their `.env` `SECRET_KEY` to the value in commit `78da89a` themselves; if equal, rotate immediately and treat all issued tokens as forgeable. |
| **Whether the exposed database (F-B6) is reachable from beyond the host** | Confirmed only from the host's own LAN interface. Reach from another machine on the network was not tested; it depends on the host firewall and network. |

## 6. Invented constants register — *partial, completed in Phase 6*

Found so far: `INACTIVITY_THRESHOLD_DAYS = 90` (backend, notebook 01, scoring notebook). `SEMESTER_LENGTH_DAYS = 182` (backend, both notebooks). Reference dates `2026-08-04` and `2026-07-22`, plus `today()` in the backend. Engagement bands 0 / 4 / 7 (`frontend/src/memberSearch.js`, self-described as "a new design decision"). Score ceiling 10 (dead frontend code only). `ACCESS_TOKEN_EXPIRE_MINUTES = 60`. Login lockout 5 attempts per 15 minutes.

## 7. Schema section — *pending (Section 6 of the plan)*

## 8. Decisions required

| Decision | Options | Cost of each |
|---|---|---|
| Authoritative dataset | 50-row committed version / 45-row local version | 50: the local database and any numbers already quoted change. 45: the file must be committed, and notebook 01's current code cannot produce it. |
| Scoring reference date | One fixed date everywhere / "live" today() with dated reports | Fixed: stable, reproducible numbers, but "inactive" no longer means "inactive now". Live: numbers drift, and every figure in the report needs a date. |
| Which UI rebuild survives | `main` (`223ac14`) / `ui-shadcn-rebuild` | Whichever loses must be redone or discarded. The backend and data fixes are needed either way. |
| How officer identity is proven at signup (F-B7) | Email verification / one-time invite tokens / manual admin approval | Verification: needs an email sender (SMTP) — extra setup. Invite tokens or manual approval: no email infra, but an officer must hand out or approve each account. Doing nothing leaves the officer wall bypassable. |
| Whether real member data is ever loaded before F-B6/F-B7 are fixed | Keep synthetic-only until fixed / load real data now | Real data now would be readable directly from the DB (F-B6) and behind claimable accounts (F-B7). Recommended: stay synthetic until both are closed. |

## 9. PFE report material (so far)

- **The "works on my machine" chain.** A password change that only affects new database volumes, an init schema nobody re-ran, and data files silently excluded by `*.csv`. Each was invisible to its author, and all three were found by running a fresh clone.
- **Stale notebook outputs.** The committed notebook "reports" a validation failure and a wrong member count that the code no longer produces.
- **Date-dependent scoring.** 20 of 50 scores differ between the pipeline and the API on the same data — the same wall-clock bug then found again in the frontend recommendations (F-M12).
- **Authentication that authenticates nothing.** Signup trusts a committed email list (F-B7); authorization trusts the token's own claims without checking the user exists (F-M9); and the database sits open on the network beside it (F-B6). Together they make a good teaching example of "a login page is not access control".
- **Defence that held.** SQL injection, XSS and path traversal were all probed and did not land — worth writing up as *why* (ORM/parameterisation, React escaping, no user-controlled paths), not just that the boxes are ticked.
- **Mutation-testing the scoring tests.** A cheap, concrete way to show that the tests would catch real bugs.

## 10. Recommended order of work

1. **F-B1, F-B2, F-B4.** Nothing can be tested or demonstrated until a fresh clone starts. *(Done in the working tree.)*
2. **F-B3, then decision §8.1.** Every number downstream depends on which dataset is authoritative. *(Done: 50-row.)*
3. **F-B5.** Fix the reference date before re-running notebooks. *(Done.)*
4. **F-B6, F-B7.** The two access-control blockers. Cheap to fix (bind the DB to loopback / drop the default password; add a signup verification step) and they gate whether real member data may be loaded at all. Do these before any demo with real data.
5. **F-M8.** Confirm the live signing key is not the committed one; rotate regardless; add a key-strength check.
6. **F-M9, F-M10, F-M11.** Harden token verification (look up `sub`, require `exp`) and de-weaponise the login lockout. F-M4 (Phase 0) gives the test harness to lock these in with regression tests.
7. **F-M3.** Re-run the notebooks once data and date are settled. *(Done.)*
8. **F-M5.** Consolidate branches before any UI work, so fixes are not made twice.
9. **F-M1, F-M2, F-M7, F-M12.** Make the MVP features reachable and put the frontend on the fixed reference date.
10. **F-M13** and the Minors, then a rehearsal from a fresh clone on a second machine (F-M6), including opening the exported CSV in a real spreadsheet.
