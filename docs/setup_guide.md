## Database Setup (Docker)

### Prerequisites
- Docker Desktop installed (see docker.com)

### Steps

1. From the project root, start the database:
```bash
   docker compose up -d
```
2. Verify it's running:
```bash
   docker ps
```
3. The `members` table is created automatically on first startup.
   Verify with:
```bash
   docker exec -it memberinsight_db psql -U user01 -d memberinsight_db -c "\dt"
```
4. The connection string for the backend is already configured in `.env`:

DATABASE_URL=postgresql://user01:memberinsight_user***@localhost:5432/memberinsight_db


5. To stop the database:
```bash
   docker compose down
```
   (Data persists — starting it again with `docker compose up -d` keeps everything.)

6. To completely reset the database (delete all data and re-run init scripts):
```bash
   docker compose down -v
   docker compose up -d
```

7. If the backend refuses to start with `The members table predates the current schema`,
   the database was created before the scored columns existed. Rebuild just the
   `members` table from `data/members_scored.csv` (officer accounts in `users` are kept):
```bash
   cd backend && python -m app.seed --reset
```
   Regenerate that CSV first by re-running `notebooks/scoring_pipeline.ipynb` whenever the
   scoring formula changes.
### Troubleshooting: `password authentication failed for user "user01"`

If `psql -h localhost -p 5432 -U user01 -d memberinsight_db` rejects the
password even though it matches `.env`, you are almost certainly connecting to
a **different** Postgres — a natively installed server that already owns
port 5432 — rather than to the container.

Check who actually holds the port:
```bash
ss -lntp | grep 5432        # 127.0.0.1:5432 only => native server, not Docker
systemctl is-active postgresql
```

Confirm the container's own credentials are fine:
```bash
docker exec memberinsight_db psql -U user01 -d memberinsight_db -c '\conninfo'
```

If both are true, publish the container on a free host port instead. In your
local `.env` (gitignored):
```
DB_PORT=5433
DATABASE_URL=postgresql://user01:memberinsight_user***@localhost:5433/memberinsight_db
```
Then recreate the container so the new mapping is applied:
```bash
docker compose up -d --force-recreate
docker inspect memberinsight_db --format '{{json .NetworkSettings.Ports}}'
```

Note: a port conflict can leave the container running with **no** published
ports at all, so always confirm the mapping with `docker inspect` rather than
trusting that `docker compose up -d` succeeded.
