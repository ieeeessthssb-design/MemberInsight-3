## Database Setup (Docker)

### Prerequisites
- Docker Desktop installed (see docker.com)

### Steps

0. Create the root `.env` from `.env.example` and set `SECRET_KEY` (see the
   README, step 3). `docker compose` refuses to run while `SECRET_KEY` is empty.

1. From the project root, start the database:
```bash
   docker compose up -d db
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
4. The connection string for the backend comes from `.env` (copied from
   `.env.example`). Its password must equal `POSTGRES_PASSWORD`:
```
POSTGRES_PASSWORD=devpassword123
DATABASE_URL=postgresql://user01:devpassword123@localhost:5432/memberinsight_db
```


5. To stop the database:
```bash
   docker compose down
```
   (Data persists — starting it again with `docker compose up -d db` keeps everything.)

6. To completely reset the database (delete all data and re-run init scripts):
```bash
   docker compose down -v
   docker compose up -d db
```
### Troubleshooting: `password authentication failed for user "user01"`

There are two usual causes.

**The volume was created with an older password.** Postgres only reads
`POSTGRES_PASSWORD` when the `pgdata` volume is first created; changing it later
has no effect on an existing volume. Either put the old password in both
`POSTGRES_PASSWORD` and `DATABASE_URL` in your `.env`, or reset the volume with
`docker compose down -v` (deletes local data).

**You are connecting to a different Postgres.** If
`psql -h localhost -p 5432 -U user01 -d memberinsight_db` rejects the password
even though it matches `.env`, a natively installed server may already own
port 5432.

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
DATABASE_URL=postgresql://user01:devpassword123@localhost:5433/memberinsight_db
```
Then recreate the container so the new mapping is applied:
```bash
docker compose up -d --force-recreate db
docker inspect memberinsight_db --format '{{json .NetworkSettings.Ports}}'
```

Note: a port conflict can leave the container running with **no** published
ports at all, so always confirm the mapping with `docker inspect` rather than
trusting that `docker compose up -d` succeeded.
