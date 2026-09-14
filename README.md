# MemberInsight

**Plateforme d'analyse et de connaissance des membres IEEE ESSTHS**

A web analytics dashboard reserved for IEEE ESSTHS officers. It visualizes member data, automatically computes an engagement score, filters and searches profiles, and generates reports. The project combines Python data science with React frontend development.

> **Project 3** of the IEEE ESSTHS Student Branch — Programme Technique Estival 2026
> Type: Data Science + Dashboard Web · Stack: Python + FastAPI + React

**Associated SDGs:** SDG 4 (Quality Education) · SDG 16 (Transparent Governance) · SDG 9 (Innovation)

---

## Table of Contents

- [Overview](#overview)
- [Learning Objectives](#learning-objectives)
- [Functional Scope](#functional-scope)
- [Engagement Score Formula](#engagement-score-formula)
- [Technical Architecture](#technical-architecture)
- [Project Structure](#project-structure)
- [Installation & Running](#installation--running)
- [Planning](#planning)
- [Final Deliverables](#final-deliverables)
- [Evaluation Criteria](#evaluation-criteria)
- [Team](#team)
- [Workflow & Conventions](#workflow--conventions)
- [Data Confidentiality](#data-confidentiality)

---

## Overview

MemberInsight gives IEEE ESSTHS officers a single place to understand the branch: who its members are, how engaged they are, and how that changes over time. Member records are cleaned and analyzed with a reproducible Python pipeline, exposed through a FastAPI backend, and presented in an interactive React dashboard.

| | |
|---|---|
| **Duration** | 8 weeks (± 2 weeks depending on progress) |
| **Team size** | 5 members |
| **Methodology** | Scrum — 2-week sprints, async daily stand-up |
| **Format** | 100% remote, except the final in-person pitch |
| **Supervision** | 1 mandatory 30-min weekly meeting |
| **Mid-term check** | End of Week 4 |
| **Defense** | Pitch + live demo before a jury — September 2026 |

---

## Learning Objectives

- Collecting and cleaning real-world data with Python + Pandas
- Building reproducible analysis pipelines (Jupyter Notebooks)
- Developing a Python backend API with FastAPI
- Creating interactive visualizations with React + Recharts
- Implementing rule-based scoring from business logic
- Securing access with officer-only authentication

---

## Functional Scope

### ✅ MVP — Required Features

#### Main Dashboard
- **Overview** — total members, active members, breakdown by year and specialty
- **Interactive charts** — pie charts and histograms showing branch composition
- **Time evolution** — member count curve by month / semester
- **Top skills** — histogram of the most represented skills

#### Member Profile & Engagement Score
- **Member card** — name, cohort, specialty, events, certifications
- **Engagement score** — 0–10 score computed automatically from the formula below
- **Recommendations** — suggested certifications or training based on the profile

#### Search & Filtering
- **Search** — by name, specialty, year, skill, or engagement level
- **Combinable filters** — e.g. 2nd-year CS members with a score above 7/10
- **CSV export** — download the filtered result set

### ⭐ Bonus — Advanced Features (only if ahead of schedule)

- **Automatic PDF reports** — monthly SB report, post-event report, Travel Grant report in one click
- **Network graph** — links between members (collaborations, shared project groups)
- **Attrition prediction** — members at risk of going inactive, via a simple ML model
- **Clustering** — grouping members by similar profile (k-means)

> Bonus features are only to be started once the MVP is fully validated. A team that ships a solid, well-documented MVP passes the programme — the bonus is a plus, never an obligation.

---

## Engagement Score Formula

Each member receives an automatically computed score from 0 to 10:

| Criterion | Points | Description |
|---|---|---|
| Event attendance | **+1 pt** | Per IEEE event attended |
| Committee role | **+2 pts** | Member of an organizing committee |
| IEEE certification obtained | **+1.5 pts** | Per validated certification |
| Travel Grant application submitted | **+1 pt** | Regardless of the outcome |
| Seniority in the branch | **+0.5 pt** | Per semester since the join date |
| Inactivity > 3 months | **−1 pt** | No participation in any activity |

---

## Technical Architecture

| Component | Technology | Role |
|---|---|---|
| Data analysis | Python + Pandas + Scikit-learn | Cleaning, transformation, scoring |
| Notebooks | Jupyter Notebooks | Exploration and documentation |
| Backend API | FastAPI (Python) | Exposing data to the frontend |
| Database | PostgreSQL | Member data storage |
| Frontend | React.js + Recharts | Interactive dashboard, visualizations |
| Authentication | JWT or Supabase Auth | Officer-only access |
| PDF generation *(bonus)* | ReportLab or WeasyPrint | Automatic report export |

---

## Project Structure

```
MemberInsight/
├── backend/        # FastAPI application
├── frontend/       # React dashboard
├── notebooks/      # Jupyter notebooks (cleaning, analysis, scoring)
├── data/           # Synthetic datasets (committed; never real member data)
├── docs/           # Technical documentation
└── README.md
```

---

## Installation & Running

The stack runs as three pieces: a **PostgreSQL database** in Docker, the **FastAPI backend**, and the **React frontend**. Detailed, per-component instructions live in [docs/setup_guide.md](docs/setup_guide.md) — the steps below are the quickest path from a fresh clone to a running app.

### Prerequisites

| Tool | Version | Used for |
|---|---|---|
| Python | 3.11+ | Notebooks, backend API |
| Node.js + npm | 22.12+ | React dashboard (Vite 8, Vitest 5 and jsdom need it) |
| Docker Desktop | latest | PostgreSQL database |
| Git | latest | Cloning, branching |

### 1. Clone the repository

```bash
git clone https://github.com/ieeeessthssb-design/MemberInsight-3.git
cd MemberInsight-3
```

### 2. Create the Python environment

```bash
python -m venv venv
venv\Scripts\activate        # Windows
# source venv/bin/activate   # macOS/Linux
pip install -r requirements.txt
```

Reactivate the `venv` every time you start working on the project.

### 3. Configure the environment variables

Copy the two example files. Both copies are git-ignored — never commit them.

```bash
cp .env.example .env                    # Windows: copy .env.example .env
cp frontend/.env.example frontend/.env  # Windows: copy frontend\.env.example frontend\.env
```

Then generate a signing key for the login tokens and paste it after `SECRET_KEY=` in the root `.env`:

```bash
python -c "import secrets; print(secrets.token_hex(32))"
```

`docker compose` and the backend both refuse to start while `SECRET_KEY` is empty. The other values in `.env.example` work as they are (see [Secrets & local config](#secrets--local-config) if port `5432` is already taken on your machine).

### 4. Start the database

```bash
docker compose up -d db
```

This starts only the `memberinsight_db` container (PostgreSQL 16) on port `5432`, and runs `db/init/01_schema.sql` the first time to create the tables. Wait until `docker ps` shows it as `healthy`.

> Run `db` only: `docker compose up -d` without it also starts a containerised backend on port 8000, which would clash with the backend you start in step 5. Use that full-Docker variant only if you are not running the backend yourself.

### 5. Run the backend

```bash
cd backend
uvicorn app.main:app --reload
```

> Run the command from inside `backend/` — the app imports itself as `app.main`, so that folder has to be the working directory.

On its first start the backend fills the empty `members` table from `data/members_scored.csv` (50 synthetic members).

| URL | What it is |
|---|---|
| http://127.0.0.1:8000 | API root |
| http://127.0.0.1:8000/docs | Interactive Swagger documentation |
| http://127.0.0.1:8000/health | Health check |

### 6. Run the frontend

In a **second terminal**, from the project root:

```bash
cd frontend
npm install        # first time only
npm run dev
```

The dashboard is served at **http://localhost:5173**, which is the origin already whitelisted in the backend's CORS configuration. Create an account on the sign-up page with one of the officer addresses listed in `backend/app/data/officers_seed.json` plus the `OFFICER_SIGNUP_CODE` you set in `.env` (see [Secrets & local config](#secrets--local-config)).

### Everyday startup

Once the initial setup is done, starting the project takes three commands:

| Terminal | Command | Result |
|---|---|---|
| 1 | `docker compose up -d db` | Database on `:5432` |
| 2 | `cd backend && uvicorn app.main:app --reload` | API on `:8000` |
| 3 | `cd frontend && npm run dev` | Dashboard on `:5173` |

### Reference date for scores

Engagement scores and the active/inactive counts are computed as of one fixed **reference date** (currently `2026-07-22`), not today's date, so the same data always gives the same numbers in the notebooks, the API and the dashboard. It is defined once as `DEFAULT_REFERENCE_DATE` in `backend/app/scoring.py`; you can override it by setting `REFERENCE_DATE=YYYY-MM-DD` in `.env`. If you change it, re-run both notebooks.

### Running the notebooks

With the virtual environment active, from the project root:

```bash
jupyter lab
```

Then open any notebook in `notebooks/`.

### Shutting down

Press `Ctrl+C` in the backend and frontend terminals, then stop the database:

```bash
docker compose down
```

Data is kept between restarts. To wipe it and re-run the init scripts, use `docker compose down -v`.

---

## Planning

The 8-week programme runs as **4 sprints of 2 weeks**.

| Phase | Weeks | Deliverables |
|---|---|---|
| Scoping & data | W1 | Data format defined, test data generated |
| Python pipeline | W1–W3 | Pandas notebooks: cleaning, analysis, engagement score |
| FastAPI backend | W3–W4 | Member endpoints, scores, aggregated statistics |
| Frontend dashboard | W4–W6 | Interactive charts, dashboard, member card |
| Search & filtering | W6–W7 | Search engine, filters, CSV export |
| Testing & polish | W7 | Testing, auth security, interface fixes |
| Report & defense | W8 | Final PFE report, pitch + demo |

**Mid-term check:** end of Week 4 — progress evaluation and scope adjustment if needed.

---

## Final Deliverables

1. Source code on GitHub (notebooks + FastAPI + React)
2. Deployed web dashboard (Vercel / Render) or a documented local demo
3. Commented Jupyter notebooks documenting the full analysis
4. Technical documentation (database schema, API endpoints)
5. PFE-format internship report
6. Defense presentation with a live dashboard demo

---

## Evaluation Criteria

| Criterion | Weight |
|---|---|
| Relevance and depth of the analyses | 25% |
| Quality of the visualizations and interface | 25% |
| Code quality and reproducibility | 20% |
| Internship report | 15% |
| Defense and demo | 15% |

---

## Team

| Role | Focus | Member |
|---|---|---|
| Team lead / Scrum lead | Coordination, supervisor liaison, board management | _TBD_ |
| Data / ML lead | Pandas pipeline, scoring logic, notebooks | _TBD_ |
| Backend developer | FastAPI, PostgreSQL, authentication | _TBD_ |
| Frontend developer | React dashboard, charts | _TBD_ |
| QA & documentation | Testing, technical docs, report | _TBD_ |

> Roles are informal and may rotate between sprints.

---

## Workflow & Conventions

### Environment Setup

Before running any Python code (notebooks or backend), each teammate should work inside a virtual environment so dependencies stay consistent across machines and don't collide with other projects:

```bash
python -m venv venv
venv\Scripts\activate        # Windows
# source venv/bin/activate   # macOS/Linux
pip install -r requirements.txt
```

Do this once per clone, and reactivate the `venv` each time you start working. Add any new dependency to `requirements.txt` (`pip freeze > requirements.txt`) so the rest of the team stays in sync. It's also worth adding `venv/` to `.gitignore` so nobody commits the environment folder.

### Secrets & local config

The backend and `docker compose` read their configuration from a `.env` file at
the repo root. It is gitignored, so each teammate creates their own from
`.env.example` (see step 3 above):

```bash
DB_PORT=5432
POSTGRES_PASSWORD=devpassword123
DATABASE_URL=postgresql://user01:devpassword123@localhost:5432/memberinsight_db
SECRET_KEY=<generate your own, see below>
OFFICER_SIGNUP_CODE=<pick one, share it among officers>
```

If something else (for example a native PostgreSQL install) already owns port
`5432`, set `DB_PORT=5433` and change the port in `DATABASE_URL` to `5433`.

`POSTGRES_PASSWORD` is only used when the database volume is first created. If
your volume was created earlier with another password, either set
`POSTGRES_PASSWORD` and the password in `DATABASE_URL` to that old value, or
wipe the volume with `docker compose down -v` (this deletes local data; the
backend re-seeds members on its next start).

Generate a signing key for `SECRET_KEY` (it signs the JWTs, so never commit it
or share one between machines):

```bash
python -c "import secrets; print(secrets.token_hex(32))"
```

The backend refuses to start if `DATABASE_URL` or `SECRET_KEY` is missing,
rather than silently falling back to an insecure default.

`OFFICER_SIGNUP_CODE` is a shared code the sign-up page requires in addition to
an allowlisted officer email. The officer email list is committed to the repo,
so it is not proof of identity on its own — the code is the second factor,
shared among officers out of band. **Left empty, account creation is disabled**
(fail closed), so a misconfigured deployment cannot silently allow open signup.
For local testing without signup, create an account directly with
`python scripts/create_test_officer.py`.

> Note: write `backend/requirements.txt` as UTF-8. PowerShell's
> `pip freeze > requirements.txt` emits UTF-16, which some tooling can't read.

### Branching

- `main` — protected; no direct pushes, merges from `dev` only
- `dev` — integration branch where feature branches are merged
- `feature/<task-name>` — one branch per task (e.g. `feature/engagement-score`)

**Every merge requires a Pull Request reviewed by at least one teammate.**

### Commit messages

Prefix commits by type to keep history readable:

```
feat:     a new feature
fix:      a bug fix
docs:     documentation only
chore:    tooling, config, scaffolding
refactor: code change that neither fixes a bug nor adds a feature
test:     adding or updating tests
```

### Scrum cadence

- **Sprints:** 2 weeks
- **Daily stand-up:** asynchronous, posted in the team channel
- **Sprint review & retrospective:** at the end of each sprint
- **Supervisor meeting:** weekly, 30 minutes, fixed slot

---

## Data Confidentiality

⚠️ **Real member data is confidential.** Access is restricted to IEEE ESSTHS officers only.

All development and testing is done against **synthetically generated data**. Real member records must never be committed to this repository, shared in demos, or included in any deliverable.

---

*IEEE ESSTHS Student Branch — Programme Technique Estival 2026*
