# Deploy

**Finding, stated plainly:** this repository contains no hosting or CI/CD
configuration of any kind. Confirmed by search: no `.github/` directory, no
`vercel.json`, no `render.yaml`, no `Procfile`, no `fly.toml`, and no
`Dockerfile` for the frontend (only `backend/Dockerfile` exists). The CDC's
final-deliverable option *"Dashboard web déployé (Vercel / Render) ou démo
locale documentée"* is therefore met only by its second branch: **a
documented local demo**, not a hosted deployment. This is recorded as-is,
per this plan's rule against presenting a requirement as confirmed behavior
it is not.

Diagram (the local topology that **does** exist):
[docs/diagrams/deployment.mmd](../diagrams/deployment.mmd) (embedded below).

```mermaid
%% Deployment diagram — AS BUILT. The repository contains no hosting
%% configuration (no Vercel/Render config, no Dockerfile for the frontend,
%% no CI/CD workflow — confirmed by search: no .github/ directory, no
%% vercel.json, render.yaml, Procfile or fly.toml anywhere in the repo).
%% What exists is a docker-compose-based LOCAL development deployment.
%% This diagram documents that local topology; it is not a proposal for a
%% production deployment.
flowchart TB
    subgraph host["Developer's machine"]
        subgraph compose["docker-compose.yml"]
            subgraph dbc["memberinsight_db container\n(postgres:16)"]
                pg[(PostgreSQL)]
            end
            subgraph bec["memberinsight_backend container\n(built from backend/Dockerfile,\nCOPY of repo source at build time —\nNOT a bind mount / live-reload)"]
                api[uvicorn app.main:app]
            end
        end
        subgraph devproc["Host process (not containerized)"]
            vite["vite dev server\nnpm run dev\n:5173"]
        end
    end

    pg -- "127.0.0.1:${DB_PORT:-5432}->5432\nloopback-only, per docker-compose.yml comment" --> host
    api -- "0.0.0.0:8000->8000\nno TLS, no origin allowlist beyond\nCORS localhost:5173" --> host
    vite -- "http://localhost:5173" --> host

    api -- "DATABASE_URL (postgresql://...@db:5432/...)" --> pg
    vite -- "VITE_API_BASE_URL (http://localhost:8000)" --> api

    note["No production/hosted deployment exists in this repository.\nThe README's 'Dashboard web déployé (Vercel/Render) ou démo\nlocale documentée' CDC deliverable is met only by the second\noption: a documented local demo. See DOCS_STATUS.md and\noperations/deploy.md."]
```
(source: [docs/diagrams/deployment.mmd](../diagrams/deployment.mmd))

## What is actually deployable, and how

- **Database + backend**: `docker-compose.yml` builds `backend/Dockerfile`
  (a static `COPY` of `backend/` and `data/` at image build time — **not** a
  live-reload bind mount) and runs both containers locally.
  `docker compose up -d` (without restricting to `db`) starts **both** the
  database and a containerized backend on `:8000` — the root README warns
  this clashes with a separately-run `uvicorn --reload` process on the same
  port.
- **Frontend**: no containerization exists. `npm run build` (defined in
  `frontend/package.json`, calls `vite build`) produces `frontend/dist/` —
  confirmed present in the working tree at the time of this pass — but
  nothing in the repository serves that build output anywhere; there is no
  static file server, `nginx` config, or platform config referencing
  `dist/`.

## Confirmed by testing this pass

```bash
docker ps
# memberinsight_backend   Up ...   0.0.0.0:8000->8000/tcp
# memberinsight_db        Up ... (healthy)   0.0.0.0:5433->5432/tcp
```
Both containers were already running in this environment, started from an
image built **before** the `clusters`/`reports`/`analytics` routers existed
in `main.py` — confirmed: the running container's `/openapi.json` listed
only 13 route operations (no `/analytics/*`, no `/reports/*`, no
`/analytics/clusters*`), while the
current source, once its missing dependencies are installed, exposes 17.
**A container built from the current source is required to get current
behavior** — this documentation's [api-reference.md](../api-reference.md)
was verified against the current source running locally (`uvicorn`, not the
stale container), not against the container as found.

## If a real deployment is undertaken later

Not attempted or verified in this pass (no target platform, credentials, or
requirement to do so exists in the repository). Anyone doing so would need
to additionally address, at minimum, everything in
[security.md](../security.md)'s CORS/rate-limiting notes, since both are
currently hardcoded for a single-machine local origin.
