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
   docker exec -it memberinsight_db psql -U memberinsight_user -d memberinsight_db -c "\dt"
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