# Overview

MemberInsight is IEEE ESSTHS's officer-only analytics dashboard for its
member roster: it computes an engagement score per member, visualizes
branch composition, and lets officers search, filter, and export the member
list. Full requirements: the CDC (cahier des charges), Projet 3 section
(`IEEE_ESSTHS_CDC_v3_Final.docx.pdf`, pages 10–13) — not restated here; this
document tracks what the repository actually delivers against it.

Audience: a supervisor or jury member assessing CDC coverage without
opening the code, and any new contributor orienting for the first time.

## Confidentiality (CDC requirement, restated prominently)

**Real member data is confidential. Access is restricted to IEEE ESSTHS
officers only.** Every dataset in this repository is synthetic — see
[datasets.md](datasets.md). This entire documentation set, including every
captured example, uses only synthetic or clearly fictitious data. Full
treatment: [security.md](security.md).

## Actor roles confirmed to exist

Exactly **one** authenticated role exists in the code, confirmed by testing
every endpoint directly (not inferred from route names): **officer**
(`role = "officer"`, the only value ever assigned). There is no
"member"/read-only role, no anonymous-but-authenticated tier, and no
admin/super-officer tier beyond the informal, authorization-inert
`position` field (chair/vice-chair/secretary/treasurer/media). See the use
case diagram: [docs/diagrams/use-case.mmd](diagrams/use-case.mmd) (embedded below), and [security.md](security.md).

```mermaid
%% Use case diagram — actors and capabilities CONFIRMED BY TESTING against
%% the running backend (2026-09-15): every /members, /stats, /analytics and
%% /reports route requires require_officer (a valid JWT with role=officer);
%% /auth/signup and /auth/login are open; every other route 401s with no
%% token and 401/403s with an invalid or non-officer token.
%% No "member" (non-officer) role exists anywhere in the code or the
%% officer allowlist — the CDC's "membre simple" viewer role has no
%% corresponding implementation. See security.md.
flowchart LR
    Anon(("Anonymous\nvisitor"))
    Officer(("Officer\n(role=officer JWT)"))

    Anon --> UC1["Sign up\n(POST /auth/signup —\nrequires officer-allowlisted email\n+ OFFICER_SIGNUP_CODE;\n503 if the code is unset)"]
    Anon --> UC2["Log in\n(POST /auth/login)"]

    Officer --> UC3["View branch overview stats\n(/stats/overview, /stats/by-year,\n/stats/by-specialty, /stats/skills,\n/stats/monthly-trend)"]
    Officer --> UC4["List / view members\n(/members, /members/{id})"]
    Officer --> UC5["View a member's engagement score\nbreakdown (/members/{id}/score)"]
    Officer --> UC6["Search & filter members\n(client-side, in the browser)"]
    Officer --> UC7["Export filtered members to CSV\n(client-side download)"]
    Officer --> UC8["View clusters\n(/analytics/clusters,\n/analytics/clusters/summary)"]
    Officer --> UC9["Download PDF reports\n(/reports/monthly, /post-event,\n/travel-grant)"]
    Officer --> UC11["Manage the roster\n(add / edit members, archive & restore —\nPOST, PATCH, DELETE /members)"]
    Officer --> UC12["Maintain a member's skills,\ncertifications and activities\n(/members/{id}/skills, /certifications,\n/activities)"]
    Officer --> UC13["Change own password\n(/auth/me, /auth/change-password)"]
    Officer --> UC10["View collaboration graph\n(/analytics/collaboration-graph)"]
```
(source: [docs/diagrams/use-case.mmd](diagrams/use-case.mmd))

## MVP vs. bonus, as delivered — CDC coverage table

Status values used below: **present & working** (confirmed by executing
it), **present & broken** (code exists, confirmed not to work as intended),
**absent** (no implementation found).

| CDC requirement (Projet 3) | Level | Implementing component | Documenting file | Status |
|---|---|---|---|---|
| Vue d'ensemble (totaux, actifs, par année/spécialité) | MVP | `GET /stats/overview`, `/stats/by-year`, `/stats/by-specialty` + `OverviewPage.jsx` | [api-reference.md](api-reference.md) | **Present & working** |
| Graphiques interactifs (camemberts, histogrammes) | MVP | `CategoryChart.jsx` (Recharts pie/bar), used by `ByYearChart`/`BySpecialtyChart` | [architecture.md](architecture.md) | **Present & working** |
| Évolution temporelle (courbe membres/mois-semestre) | MVP | `GET /stats/monthly-trend` + `MemberTrendSection.jsx`/`TrendChart.jsx` | [api-reference.md](api-reference.md) | **Present & working** |
| Top compétences (histogramme) | MVP | `GET /stats/skills` + `TopSkillsChart` in `OverviewPage.jsx` | [api-reference.md](api-reference.md) | **Present & working** |
| Fiche membre | MVP | `GET /members/{id}` + `MemberProfilePage.jsx`/`MemberProfileCard.jsx` | [api-reference.md](api-reference.md) | **Present & working** |
| Score d'engagement (0–10, calculé automatiquement) | MVP | `compute_engagement_score()`, `GET /members/{id}/score` | [docs/analytics/engagement-score.md](analytics/engagement-score.md) | **Present & working, but the "0–10" bound is not enforced** — live-confirmed score of 11.5. See [ADR-0003](decisions/ADR-0003-no-score-ceiling.md). |
| Recommandations (certifications/formations selon le profil) | MVP | `frontend/src/lib/recommendations.js` (client-side rule engine) + `RecommendationsList.jsx` | [docs/analytics/recommendations.md](analytics/recommendations.md) | **Present & working** |
| Recherche (nom, spécialité, année, compétence, engagement) | MVP | `frontend/src/memberSearch.js` + `MemberSearch.jsx` (entirely client-side; no backend query parameters exist) | [architecture.md](architecture.md), [docs/diagrams/search-filter-export-sequence.mmd](diagrams/search-filter-export-sequence.mmd) | **Present & working** |
| Filtres combinables | MVP | Same as above | Same | **Present & working** |
| Export CSV | MVP | `frontend/src/csvExport.js` (client-side, browser download) | [security.md](security.md) (data-exit path) | **Present & working** |
| Gestion des membres (ajout, modification, suppression) | MVP | `POST`/`PATCH`/`DELETE /members` + `MemberFormDialog.jsx`, `ConfirmDialog.jsx` on `MembersPage.jsx` | [api-reference.md](api-reference.md), [ADR-0007](decisions/ADR-0007-soft-delete-members.md) | **Present & working** — removal is a reversible archive, not a hard delete |
| Gestion des compétences / certifications d'un membre | MVP | `/members/{id}/skills`, `/members/{id}/certifications` + `MemberProfileCard.jsx` | [api-reference.md](api-reference.md) | **Present & working** |
| Saisie des activités d'un membre | MVP | `/members/{id}/activities` + `MemberActivitySection.jsx`; first consumer of `activity_log`, and the only write path to `last_activity_date` | [data-model.md](data-model.md) | **Present & working** |
| Gestion du compte officier (changement de mot de passe) | MVP | `GET /auth/me`, `POST /auth/change-password` + `AccountPage.jsx` | [security.md](security.md) | **Present & working** — no password *reset*/recovery exists |
| Rapports PDF automatiques (mensuel, post-événement, Travel Grant) | Bonus | `GET /reports/monthly`, `/post-event`, `/travel-grant` + `backend/app/reports.py` (ReportLab) | [docs/diagrams/report-generation-sequence.mmd](diagrams/report-generation-sequence.mmd), [api-reference.md](api-reference.md) | **Present & broken** — confirmed to render from a hardcoded single mock member, never the real `members` table; no frontend page calls these endpoints. |
| Graphe de réseau (collaborations, groupes de projet) | Bonus | `backend/app/collaboration_graph.py` + `backend/app/routers/analytics.py` + `CollaborationPage.jsx` | [docs/analytics/collaboration-graph.md](analytics/collaboration-graph.md) | **Present & working** — router registered, reachable as officer, surfaced on the Collaboration page. Still reads `data/branch_activity.json`, not Postgres. |
| Prédiction d'attrition (ML simple) | Bonus | `GET /members/{id}/attrition-risk` + `backend/app/attrition.py` + `AttritionRiskCard.jsx` on `MemberProfilePage.jsx` | [docs/analytics/attrition.md](analytics/attrition.md) | **Present & working** — logistic-regression classifier trained at request time on the live roster; see the linked doc for the model, its status states, and known limits. |
| Clustering (k-means, profils similaires) | Bonus | `backend/app/clustering.py` + `GET /analytics/clusters*` | [docs/analytics/clustering.md](analytics/clustering.md) | **Present & working**, once the missing `scikit-learn`/`networkx` dependencies are installed — see [DOCS_STATUS.md](../DOCS_STATUS.md) for the confirmed defect in the documented install path. |

## What the system does not do

- No non-officer role of any kind (no member self-service, no public view).
- No pagination, filtering, or search on the backend — every "search" is a
  full-roster fetch filtered in the browser (see
  [architecture.md](architecture.md)'s scaling-limit note).
- No hosted/production deployment — see [operations/deploy.md](operations/deploy.md).
- No email verification, password reset, or account recovery. (An officer can
  change their own password, but only while signed in.)
- No audit trail: nothing records which officer created, edited or archived a
  member.
- No officer-account management in the app — officers are still created only
  through the allowlisted `/auth/signup` flow.
- No persisted history of a member's score or cluster assignment over time
  — every value is recomputed live, on every request.

## Where to go next

See the routing table in the root [README.md](../README.md).
