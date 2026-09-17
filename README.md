# MemberInsight

**Plateforme d'analyse et de connaissance des membres IEEE ESSTHS**

MemberInsight is an officer-only web dashboard that visualizes IEEE ESSTHS
member data, computes an automatic engagement score, and lets officers
search, filter, and export member profiles. It is **Project 3** of the IEEE
ESSTHS Student Branch's Programme Technique Estival 2026 — the full
requirements live in the CDC (cahier des charges) and are not repeated
here; see [docs/overview.md](docs/overview.md) for the CDC-coverage table
this repository was checked against.

**Status, as verified against this repository on 2026-09-15:** the MVP
feature set is present and working, with two confirmed exceptions worth
knowing before you start — the engagement score has no upper ceiling despite
the CDC's stated 0–10 scale, and a fresh install needs one manual dependency
fix before the backend will start. Both, and every other finding from this
pass, are recorded in [DOCS_STATUS.md](DOCS_STATUS.md).

## Fastest path to a running system

```bash
git clone <this repo> && cd MemberInsight-3
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
pip install scikit-learn networkx   # confirmed missing from requirements.txt — see DOCS_STATUS.md
cp .env.example .env && cp frontend/.env.example frontend/.env
python -c "import secrets; print(secrets.token_hex(32))"   # paste into .env as SECRET_KEY
docker compose up -d db
cd backend && uvicorn app.main:app --reload &
cd ../frontend && npm install && npm run dev
```
Full, step-by-step instructions (with every command actually run and
confirmed against this repository): [docs/operations/install.md](docs/operations/install.md).

## Documentation map

| Document | Read this when you need to... |
|---|---|
| [docs/overview.md](docs/overview.md) | Check what's built against the CDC, in three sentences plus a coverage table |
| [docs/architecture.md](docs/architecture.md) | Decide which component to change, or understand request flow and scaling limits |
| [docs/data-model.md](docs/data-model.md) | Write a query or migration — every table/column, as it actually exists |
| [docs/datasets.md](docs/datasets.md) | Regenerate or understand any dataset, fixture, or seed script |
| [docs/api-reference.md](docs/api-reference.md) | Integrate a frontend (or anything else) against the backend |
| [docs/security.md](docs/security.md) | Assess the attack surface, auth model, or data-exit paths |
| [docs/constants.md](docs/constants.md) | Find every hardcoded threshold/weight and whether it's justified |
| [docs/glossary.md](docs/glossary.md) | Look up a term used elsewhere in this documentation |
| [docs/analytics/](docs/analytics/) | Understand one analytical feature's method, assumptions, and limits (one file per feature: engagement score, clustering, collaboration graph, recommendations) |
| [docs/operations/install.md](docs/operations/install.md) | Set up the project from a clean checkout |
| [docs/operations/run.md](docs/operations/run.md) | Day-to-day start/stop, once installed |
| [docs/operations/deploy.md](docs/operations/deploy.md) | Understand what deployment story actually exists (spoiler: local demo only) |
| [docs/operations/troubleshooting.md](docs/operations/troubleshooting.md) | Fix a problem someone already hit while producing this documentation |
| [docs/decisions/](docs/decisions/) | See every undocumented constant/design choice pending supervisor sign-off |
| [docs/diagrams/](docs/diagrams/) | Diagram sources (Mermaid `.mmd`, diffable, embedded inline in the docs above) |
| [DOCS_STATUS.md](DOCS_STATUS.md) | See everything that couldn't be confirmed, executed, or resolved by this documentation pass |

## Project structure

```
MemberInsight/
├── backend/        # FastAPI application
├── frontend/       # React dashboard
├── notebooks/      # Jupyter notebooks (cleaning, analysis, scoring)
├── data/           # Synthetic datasets and generation scripts (never real member data)
├── tests/          # Backend pytest suite
├── docs/           # This documentation set
└── README.md       # You are here
```

## Data confidentiality

⚠️ **Real member data is confidential.** Access is restricted to IEEE ESSTHS
officers only (CDC requirement). Every dataset in this repository is
synthetic — see [docs/datasets.md](docs/datasets.md). Real member records
must never be committed, screenshotted, or included in any deliverable.

## Keeping this documentation current

This documentation set drifts the moment the code changes underneath it.
When you touch one of these, update the file listed:

| You changed... | Update |
|---|---|
| A route, its auth requirement, or its request/response shape | [docs/api-reference.md](docs/api-reference.md), and [docs/security.md](docs/security.md) if auth changed |
| A table or column (`backend/app/models.py`, `db/init/01_schema.sql`) | [docs/data-model.md](docs/data-model.md), and the ER diagram source ([docs/diagrams/er-diagram.mmd](docs/diagrams/er-diagram.mmd)) |
| A hardcoded threshold, weight, or constant | [docs/constants.md](docs/constants.md), and mark its ADR (or add a new one) under [docs/decisions/](docs/decisions/) |
| A dataset, fixture, or seed/generation script | [docs/datasets.md](docs/datasets.md) |
| An analytical method (scoring, clustering, collaboration graph, recommendations) | The matching file under [docs/analytics/](docs/analytics/) |
| Install/run/deploy steps | The matching file under [docs/operations/](docs/operations/) |

## Team, planning, and evaluation criteria

Team composition, sprint planning, evaluation weightings, and full
functional requirements are defined by the CDC and the Summer Internship
Roadmap — see those documents directly rather than a restated copy here, per
this documentation's own rule against duplicating requirements content
(see [docs/overview.md](docs/overview.md) for how this repository maps
against them).

---
*IEEE ESSTHS Student Branch — Programme Technique Estival 2026*
