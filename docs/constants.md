# Constants Register

Every developer-chosen numeric or string constant found in the repository
(Section 4 inventory), its current value, every location it is defined, what
depends on it, and whether the repository records a rationale. This file is
what a supervisor approves or rejects values from — see
[docs/decisions/](decisions/) for the one-record-per-constant sign-off
status.

Definitions: see [glossary.md](glossary.md).

## Scoring formula constants

| Constant | Value | Defined in | Depends on it | Rationale in repo? |
|---|---|---|---|---|
| Event attendance points | `+1.0` / event | `backend/app/scoring.py` (`events_points`), matches CDC barème | `/members/{id}/score`, `/members`, clustering | **Yes** — matches the CDC's stated barème exactly (CDC p.11: "+1 pt / événement"). |
| Committee role points | `+2.0` / role | `backend/app/scoring.py` (`committee_points`) | same | **Yes** — matches CDC ("+2 pts"). |
| Certification points | `+1.5` / certification | `backend/app/scoring.py` (`certification_points`) | same | **Yes** — matches CDC ("+1.5 pts"). |
| Travel Grant points | `+1.0` / application | `backend/app/scoring.py` (`travel_grant_points`) | same | **Yes** — matches CDC ("+1 pt"). |
| Seniority points | `+0.5` / semester | `backend/app/scoring.py` (`seniority_points`) | same | **Yes** — matches CDC ("+0.5 / semestre"). |
| Inactivity penalty | `−1.0` flat, if inactive | `backend/app/scoring.py` (`inactivity_penalty`) | same | **Yes** — matches CDC ("-1 pt"). |
| `SEMESTER_LENGTH_DAYS` | `182` | `backend/app/scoring.py` | seniority calculation | Comment says "confirmé par le notebook" — **no independent rationale for why 182 (not 180, or a calendar-based half-year) was chosen; unjustified — no rationale found in the repository** beyond cross-referencing the notebook, which does not itself explain the value. |
| `INACTIVITY_THRESHOLD_DAYS` | `90` | `backend/app/scoring.py`, reused by `backend/app/routers/stats.py` and `backend/app/reports.py` (`INACTIVITY_WINDOW_DAYS`, a **separately defined** literal `90`, not imported from `scoring.py`) | inactivity penalty, active/inactive counts, monthly PDF report | CDC says "Inactivité > 3 mois" (which 90 days approximates) — **partially justified** by the CDC, but the exact day count (90 vs. a calendar 3-month span) is an implementation choice with no recorded justification. **Duplicated literal**: `reports.py` redefines the same value as `INACTIVITY_WINDOW_DAYS = 90` instead of importing `scoring.INACTIVITY_THRESHOLD_DAYS` — currently in agreement, but nothing enforces that they stay in agreement. |
| `CERT_SEPARATOR` | `";"` | `backend/app/scoring.py`; the same separator is re-implemented independently in `backend/app/routers/members.py` (`_to_list`), `backend/app/clustering.py` (`_split`), and `frontend` nowhere (the frontend receives already-split JSON lists) | parsing the `certifications`/`skills` text columns | Comment: "à confirmer — notebook utilise ';', pas ','" — **unjustified — no rationale found in the repository** for why the storage format is a delimited string rather than a normalized child table; flagged by the code's own comment as still needing confirmation. |
| `SCORE_FLOOR` | `0.0` | `backend/app/scoring.py` | floors `final_score` | **No stated rationale.** No corresponding ceiling exists — see next row. |
| **No score ceiling** | — | `backend/app/scoring.py`: `final_score = max(SCORE_FLOOR, raw_total)` — floor only | every score-consuming endpoint and the frontend | **Divergence, not a constant**: the CDC states the score is "0–10". The code enforces only a floor. Live-verified: member 1 scored **11.5** via `GET /members/1/score` on 2026-09-15. See [docs/analytics/engagement-score.md](analytics/engagement-score.md) and [DOCS_STATUS.md](../DOCS_STATUS.md). |
| `DEFAULT_REFERENCE_DATE` | `"2026-07-22"` | `backend/app/scoring.py`, overridable via `REFERENCE_DATE` env var, imported by both notebooks | every date-relative calculation across the API and notebooks | **Yes** — code comment explains it: fixed so the same data always yields the same score, rather than drifting with `date.today()`. |

## Attrition model constants

All in `backend/app/attrition.py`. Every one of them was **invented for the attrition feature**; no document fixes them, so each needs supervisor sign-off.

| Constant | Value | Depends on it | Rationale in repo? |
|---|---|---|---|
| `RISK_BANDS` | low < 0.33 ≤ medium < 0.66 ≤ high | `risk_level` in `GET /members/{id}/attrition-risk`, the badge on the profile card | **Invented.** Equal thirds of the probability range. The backend alone owns them, so the frontend does not duplicate them (unlike the engagement bands below). |
| `MIN_TRAIN_MEMBERS` | `10` | `insufficient_data` status | **Invented.** Below this, refuse to train rather than show a number. |
| `MIN_PER_CLASS` | `5` (= `CV_FOLDS`) | `insufficient_data` status | **Required** by 5-fold stratified cross-validation, which needs at least 5 members per class. |
| `CV_FOLDS` | `5` | model-quality metrics | **Invented**, a conventional default. |
| `WEAK_AUC` | `0.6` | the `warning` field | **Invented.** Below this cross-validated AUC the card warns that the model barely beats chance (0.5). |
| Attrition horizon | reuses `INACTIVITY_THRESHOLD_DAYS` (90) | the label and the eligibility rule | Reused, not new. See the row above. |

## Engagement bands (duplicated constant)

| Constant | Value | Defined in | Agrees? |
|---|---|---|---|
| Band thresholds (`low` 0, `medium` 4, `high` 7) and labels | `{low: "Low (0-3.9)", medium: "Medium (4-6.9)", high: "High (7-10)"}` | `backend/app/engagement_bands.py` **and independently** `frontend/src/memberSearch.js` (`ENGAGEMENT_LEVELS`) | **Yes, currently identical** (thresholds and label text match verbatim as of 2026-09-15). Nothing in the repository enforces they stay identical — a change to one will not propagate to the other. No rationale recorded for why these three thresholds (rather than any other split) were chosen. |

## Clustering constants

| Constant | Value | Defined in | Depends on it | Rationale in repo? |
|---|---|---|---|---|
| `K` (cluster count) | `4`, hardcoded | `backend/app/routers/clusters.py` | `/analytics/clusters`, `/analytics/clusters/summary` | **Unjustified — no rationale found in the repository.** No elbow-method or silhouette-score selection is wired into the endpoint, even though `clustering.py` defines a `choose_k()` helper that computes exactly that (`inertia`, `silhouette_score` over `k_range=range(2,8)`) — it exists in the module but is never called from the router. |
| `NUMERIC_FEATURES` | `["n_events", "committee_role", "n_certifications", "n_grants", "n_skills", "engagement_score"]` | `backend/app/clustering.py` | feature matrix for k-means | No stated rationale for this specific feature set (e.g., why `days_in_branch`/seniority is excluded). |
| Random seed | `42` (`random_state=42` in `choose_k`/`fit_kmeans`) | `backend/app/clustering.py` | reproducibility of cluster labels | Standard reproducibility practice; no incident or requirement cited. |
| Reference date for clustering | `date.today()` (wall-clock), **not** the shared `REFERENCE_DATE` | `backend/app/routers/clusters.py` | seniority/inactivity-derived features fed into k-means | **No rationale found.** Every other date-relative calculation in the codebase (scoring, stats, both notebooks) explicitly uses the shared `REFERENCE_DATE` specifically so results are reproducible across days — clustering is the one exception, so its input features (and therefore its cluster assignments) can silently change from one day to the next even with an unchanged database. |

## Collaboration graph constants

| Constant | Value | Defined in | Depends on it | Rationale in repo? |
|---|---|---|---|---|
| `PROJECT_GROUP_WEIGHT` | `3.0` | `backend/app/collaboration_graph.py` | every edge derived from a shared project group | Module docstring states the reasoning ("a shared project ... is the strongest available evidence of real collaboration") but this is an assertion, not a derivation from data — **unjustified in the sense of not being empirically grounded; the module itself flags it "for supervisor sign-off."** |
| `DEFAULT_MIN_WEIGHT` | `0.25` | `backend/app/collaboration_graph.py` | the pruning threshold applied unless the `min_weight` query parameter overrides it | Same docstring, same self-flagged status: "for supervisor sign-off." |
| Weighting scheme (Newman `1/(n-1)` vs. "naive" flat `1.0`) | Newman used by default | `backend/app/collaboration_graph.py` (`weighting="newman"` default) | every edge weight | **Yes, unusually well-documented**: `data/count_pairs.py` and `data/build_naive_graph.py` are throwaway scripts, still in the repo, that walk through *why* the naive (unweighted) projection was rejected — this is the one constant-adjacent decision with a recorded, evidence-based rationale, though it is recorded in scratch scripts rather than a proper decision record. See [ADR-0002](decisions/ADR-0002-collaboration-graph-weighting.md). |

## Authentication / security constants

| Constant | Value | Defined in | Depends on it | Rationale in repo? |
|---|---|---|---|---|
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `60` | `backend/app/security.py` | JWT `exp` claim | No stated rationale for 60 specifically. |
| `MIN_PASSWORD_LENGTH` / `MAX_PASSWORD_LENGTH` | `8` / `72` | `backend/app/schemas.py` | signup validation | **Yes for the max**: comment explains bcrypt only considers the first 72 bytes, so the cap prevents silent truncation collisions. No stated rationale for the minimum of 8 specifically (a common convention, not cited as one here). |
| `FAILED_LOGIN_LIMIT` / `FAILED_LOGIN_WINDOW` | `5` attempts / `15` minutes | `backend/app/routers/auth.py` | login throttling | No stated rationale for the specific numbers. Code comments flag the throttle itself as in-process only ("resets on restart... move to Redis... before running more than one worker") — an operational limitation, not a rationale gap. |
| CORS allowed origin | `http://localhost:5173` (hardcoded, single origin) | `backend/app/main.py` | which frontend origins may call the API | Matches the Vite dev server default port; no other origin is configurable via environment variable. |

## Frontend/backend duplicated base-URL sourcing

| Constant | Value | Defined in | Agrees? |
|---|---|---|---|
| API base URL | `frontend/src/lib/api.js`: read from `VITE_API_BASE_URL` (required, throws if unset). `frontend/src/api/client.js`: **hardcoded** `const API_URL = 'http://localhost:8000'`, ignoring the env variable entirely. | Two separate, independently-written HTTP client modules in the frontend (`lib/api.js` used by stats/members pages; `api/client.js` used by `api/auth.js` for login/signup) | **Currently the same value in local dev, by coincidence** — `VITE_API_BASE_URL` in `frontend/.env.example` is also `http://localhost:8000`. Nothing keeps them in sync if that changes (e.g., for a deployed API), since one path does not read the environment variable at all. |

## Report/PDF constants

| Constant | Value | Defined in | Depends on it | Rationale in repo? |
|---|---|---|---|---|
| `INACTIVITY_WINDOW_DAYS` | `90` | `backend/app/reports.py` | monthly report's "active members (last 90 days)" line | Duplicate of `scoring.INACTIVITY_THRESHOLD_DAYS` — see the row above under scoring constants. |
| Top-skills count in monthly report | `5` (`most_common(5)`) | `backend/app/reports.py` | monthly PDF report | No stated rationale; differs from the `/stats/skills` endpoint's own default limit of 10 (`backend/app/routers/stats.py`, `Query(10, ...)`) — same kind of statistic, two different hardcoded counts. |

## Not found / explicitly absent

- No environment-variable-driven configuration exists for: score ceiling, cluster count `K`, engagement band thresholds, or CORS origins beyond the single hardcoded one. Changing any of these requires editing source, not configuration.
