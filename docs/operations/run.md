# Run

Everyday startup and shutdown, once [install.md](install.md) has been done
once. Audience: someone who already has the project installed and wants to
start working.

## Start (three terminals)

| Terminal | Command | Result | Confirmed |
|---|---|---|---|
| 1 | `docker compose up -d db` | Database on the host port set by `DB_PORT` (default `5432`) | `docker ps` showed `memberinsight_db ... (healthy)` |
| 2 | `cd backend && uvicorn app.main:app --reload` | API on `:8000` | `curl http://127.0.0.1:8000/health` → `{"status":"ok"}` |
| 3 | `cd frontend && npm run dev` | Dashboard on `:5173` | `npm test -- --run` passed 91/91 in the same environment |

## Reference date

Engagement scores and active/inactive counts are computed as of one fixed
reference date (`REFERENCE_DATE`, default `2026-07-22`), not the current
day, so the same data always produces the same numbers — see
[constants.md](../constants.md). Override with `REFERENCE_DATE=YYYY-MM-DD`
in the root `.env` and restart the backend. Note the one confirmed
exception: `/analytics/clusters*` uses `date.today()` instead — see
[docs/analytics/clustering.md](../analytics/clustering.md).

## Notebooks

```bash
source .venv/bin/activate   # or the venv name you created in install.md
jupyter lab
```
Open `notebooks/01_load_and_clean.ipynb` or `notebooks/scoring_pipeline.ipynb`.
Both were read (via `jupyter nbconvert --to script --stdout`) during this
documentation pass to confirm their stages; full interactive re-execution
end to end was not additionally performed in this pass — see
[DOCS_STATUS.md](../../DOCS_STATUS.md).

## Regenerating synthetic fixtures

```bash
python data/generate_branch_activity.py      # -> data/branch_activity.json (collaboration graph input)
python backend/scripts/generate_activity_log.py   # -> activity_log table (currently has no reader; see data-model.md)
python scripts/load_members.py               # loads data/members_cleaned.csv (UNSCORED — see datasets.md)
python scripts/create_test_officer.py [email] [password]   # local-only officer account, bypasses signup
```

## Shut down

```bash
# Ctrl+C in the backend and frontend terminals, then:
docker compose down
```

Data in the `pgdata` Docker volume persists across `docker compose down` /
`up`. To wipe it and re-run `db/init/01_schema.sql` from empty:

```bash
docker compose down -v
```

## Running the test suites

```bash
pytest tests/ -q                      # backend — see install.md for the expected 71/73
cd frontend && npm test -- --run      # frontend — 91/91
```
