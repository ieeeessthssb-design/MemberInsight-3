# Install

Every step below was executed against this repository's current checkout on
2026-09-15 (Linux, Python 3.12, Node not required for this section). Where a
step failed as documented, the failure and its cause are recorded rather
than smoothed over — see the callouts.

Audience: someone setting up the project for the first time, with no other
source of information.

## Prerequisites

| Tool | Version used to verify this guide | Confirmed via |
|---|---|---|
| Python | 3.12 | `.venv` in the repository was built with CPython 3.12 |
| Node.js + npm | Node under `frontend/node_modules`; `package.json` requires Vite 8 / Vitest 5, which need Node 22.12+ per the root README | `npm test`, `npm run dev` both ran successfully in this pass |
| Docker (Docker Desktop or the Docker Engine + Compose plugin) | `docker compose` v2 syntax used throughout | `docker ps` confirmed two running containers during this pass |
| Git | any recent version | — |

## 1. Clone and enter the repository

```bash
git clone <this repository's URL>
cd MemberInsight-3
```

## 2. Python environment

```bash
python -m venv .venv
source .venv/bin/activate        # .venv\Scripts\activate on Windows
pip install -r requirements.txt
```

> **Confirmed defect, blocking:** as of this pass, `requirements.txt` at the
> repository root does **not** include `scikit-learn` or `networkx`, both of
> which `backend/app/main.py` imports transitively at startup (via the
> `clusters` router and `collaboration_graph.py`). A backend started after
> only this step will fail with `ModuleNotFoundError: No module named
> 'sklearn'` the moment `uvicorn` tries to import `app.main`. This was
> reproduced directly in this pass. **Workaround, executed and confirmed to
> work:**
> ```bash
> pip install scikit-learn networkx
> ```
> See [troubleshooting.md](troubleshooting.md) and
> [DOCS_STATUS.md](../../DOCS_STATUS.md) — this is recorded as an open defect,
> not silently patched into `requirements.txt` by this documentation pass,
> per this plan's rule against changing code to make documentation simpler.

There is a second requirements file, `backend/requirements.txt`, which **is**
encoded correctly for `scikit-learn` — but it is saved as **UTF-16** (`file`
confirms this), which many `pip` versions cannot parse as-is. The root
README already documents this specific PowerShell `pip freeze` pitfall. This
documentation pass did not attempt to install from that file directly, since
the documented and tested install path is the root `requirements.txt`.

## 3. Environment variables

```bash
cp .env.example .env
cp frontend/.env.example frontend/.env
```

Generate a signing key and add it to the root `.env`:

```bash
python -c "import secrets; print(secrets.token_hex(32))"
```

`docker compose` and the backend both refuse to start with an empty
`SECRET_KEY`. See [security.md](../security.md) for what else `.env`
controls (`OFFICER_SIGNUP_CODE`, `DATABASE_URL`, `DB_PORT`,
`REFERENCE_DATE`) — every value is read fresh from the environment at
startup; there are no silent insecure defaults (confirmed:
`backend/app/database.py` and `backend/app/security.py` both `raise
RuntimeError` if their required variable is missing).

## 4. Start the database

```bash
docker compose up -d db
```

Provisions `db/init/01_schema.sql` (the `members` table) on first start
only. Wait for `docker ps` to show `memberinsight_db` as `(healthy)`.

> If a native PostgreSQL install already owns port 5432 on your machine, set
> `DB_PORT=5433` in `.env` (and update `DATABASE_URL` to match) before this
> step — this is the configuration actually in use in the environment this
> documentation was verified against, confirmed via `docker ps` showing
> `0.0.0.0:5433->5432/tcp`.

## 5. Run the backend

```bash
cd backend
uvicorn app.main:app --reload
```

Must be run from inside `backend/` — the app imports itself as `app.main`.
On first start with an empty `members` table, `seed_members()` loads
`data/members_scored.csv` (50 rows in the current checkout — see
[datasets.md](../datasets.md) for why the *live* count you get may differ).

Confirm it started:

```bash
curl http://127.0.0.1:8000/health        # {"status": "ok"}
curl http://127.0.0.1:8000/openapi.json  # lists every live route — see api-reference.md
```

## 6. Run the frontend

```bash
cd frontend
npm install
npm run dev
```

Serves at `http://localhost:5173` — the one origin the backend's CORS
configuration allows (see [security.md](../security.md)). Sign up on the
signup page with an email from `backend/app/data/officers_seed.json` and the
`OFFICER_SIGNUP_CODE` set in `.env` — **or**, since the current `.env` in
this environment has no `OFFICER_SIGNUP_CODE` set (signup returns 503,
confirmed live), create a local officer account directly:

```bash
python scripts/create_test_officer.py
# Reset password for officer account tester@ieee-essths-fake.tn
```

## 7. Verify the install end to end

```bash
pytest tests/ -q            # backend: 73 tests. 71 pass; 2 fail because
                             # /analytics/collaboration-graph is unreachable
                             # (a confirmed code defect, not an install
                             # problem — see security.md)
cd frontend && npm test -- --run   # 91/91 pass
```

Both commands were run in full during this documentation pass, against this
exact checkout, with the results quoted above.
