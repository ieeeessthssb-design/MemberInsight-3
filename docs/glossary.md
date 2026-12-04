# Glossary

Terms used across this documentation set. Defined once here; other documents
link to this file rather than redefining them inline.

| Term | Meaning in this project |
|---|---|
| **Officer** | The only authenticated role that exists in the code. A `users` row with `role = "officer"`. Every protected endpoint requires this role (see [security.md](security.md)). The CDC's "membre simple" (plain member, read-only) role has no implementation — see [overview.md](overview.md) coverage table. |
| **Officer allowlist** | The committed file `backend/app/data/officers_seed.json`, listing the email addresses and `position` values allowed to sign up. Being on the list is not proof of identity by itself — see **signup code**. |
| **Signup code** (`OFFICER_SIGNUP_CODE`) | A shared secret, set in the root `.env`, that `/auth/signup` requires in addition to an allowlisted email. Empty/unset disables signup entirely (fails closed). |
| **Reference date** (`REFERENCE_DATE`) | The single fixed date (`backend/app/scoring.py`, default `2026-07-22`) against which every "active", "inactive", "seniority" and engagement-score calculation is measured, instead of the wall-clock date, so the same data always produces the same numbers. Overridable via the `REFERENCE_DATE` environment variable. |
| **Engagement score** | The 0-and-up numeric score computed by `compute_engagement_score()` in `backend/app/scoring.py` from event attendance, committee roles, certifications, Travel Grant applications, seniority and an inactivity penalty. See [docs/analytics/engagement-score.md](analytics/engagement-score.md). Despite the CDC describing it as a 0–10 scale, the implementation has no upper ceiling — see that file and [DOCS_STATUS.md](../DOCS_STATUS.md). |
| **Engagement band** | One of three labels (`low`, `medium`, `high`) a score is sorted into by fixed thresholds, defined independently in `backend/app/engagement_bands.py` and `frontend/src/memberSearch.js`. See [constants.md](constants.md). |
| **Inactive member** | A member whose `last_activity_date` is more than `INACTIVITY_THRESHOLD_DAYS` (90 days) before the reference date. Used both as a scoring penalty and as the active/inactive count on the overview page. See [docs/diagrams/inactivity-state.mmd](diagrams/inactivity-state.mmd). |
| **Seniority** | Whole semesters (182-day blocks) elapsed between a member's `join_date` and the reference date, each worth +0.5 points. |
| **Cluster** | One of `K = 4` groups produced by k-means over a standardized numeric feature vector plus one-hot specialty, computed fresh on every request to `/analytics/clusters` (no persisted cluster assignment). See [docs/analytics/clustering.md](analytics/clustering.md). |
| **Collaboration graph** | A member-to-member graph projected from shared events and project groups, weighted so a smaller shared group counts more per pair than a larger one (Newman weighting). Implemented in `backend/app/collaboration_graph.py`, served by `GET /analytics/collaboration-graph` (officer-only) and rendered on the frontend's Collaboration page. Built from `data/branch_activity.json`, not from Postgres — see [docs/analytics/collaboration-graph.md](analytics/collaboration-graph.md). |
| **Bipartite projection** | The technique of turning a two-node-type graph (members, and the events/groups they share) into a one-node-type graph (member-to-member) by connecting members who share a group, as used by the collaboration graph. |
| **Newman weighting** | A weighting scheme where a shared group of `n` people contributes `1/(n-1)` to every pair inside it, so large groups (e.g. a 34-person plenary) contribute far less per pair than small ones (e.g. a 4-person working session). |
| **MemberOut / MemberScoreOut / ScoreBreakdown / StatsOverview / CategoryCount / MonthlyTrendPoint** | Pydantic response models defined in `backend/app/schemas.py` and `backend/app/stats_schemas.py`. See [docs/diagrams/class-diagram.mmd](diagrams/class-diagram.mmd) and [api-reference.md](api-reference.md). |
| **Seed (seeding)** | `backend/app/seed.py`'s `seed_members()`, which loads `data/members_scored.csv` into the `members` table on backend startup — but only if the table is currently empty (idempotent, not a sync). See [datasets.md](datasets.md). |
| **MVP** | "Fonctionnalités obligatoires" — the mandatory feature set defined by the CDC (cahier des charges), Projet 3 section, as distinct from bonus features. |
| **Bonus (feature)** | An optional CDC feature ("si temps disponible") not required to pass the programme. |
| **CDC** | *Cahier des charges* — `IEEE_ESSTHS_CDC_v3_Final.docx.pdf`, the requirements document for this and three other student-branch projects. The sole authority on what MemberInsight is required to do. |
| **PFE report** | *Projet de Fin d'Études* style internship report — one of the CDC's required final deliverables, separate from this technical documentation set. |
| **ADR** | Architecture Decision Record — one file per undocumented constant or design choice found in the repository, under [docs/decisions/](decisions/), each marked pending sign-off unless the repository itself records approval. |
