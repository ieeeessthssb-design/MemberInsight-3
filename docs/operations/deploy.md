# Deploy

**Finding, stated plainly:** this repository contains no *hosting or CI/CD*
configuration of any kind. Confirmed by search: no `.github/` directory, no
`vercel.json`, no `render.yaml`, no `Procfile`, no `fly.toml`. That part of
the earlier finding still holds. What has changed since is that a
**frontend `Dockerfile` now exists** (`frontend/Dockerfile` +
`frontend/nginx.conf`), so `docker-compose.yml` now builds and runs all
three services — `db`, `backend`, `frontend` — as containers, where
previously only `db` and `backend` were containerized and the frontend had
to be run separately with `npm run dev`. The CDC's final-deliverable option
*"Dashboard web déployé (Vercel / Render) ou démo locale documentée"* is
still met only by its second branch — **a documented local demo, not a
hosted deployment** — but that local demo is now a single `docker compose
up -d --build` rather than two containers plus a manually-started dev
server.

Diagram (the local topology that **does** exist):
[docs/diagrams/deployment.mmd](../diagrams/deployment.mmd) (embedded below).

```mermaid
%% Deployment diagram — AS BUILT. The repository still contains no hosting
%% or CI/CD configuration (no .github/ directory, no vercel.json,
%% render.yaml, Procfile or fly.toml anywhere in the repo). It now DOES
%% contain a frontend/Dockerfile and nginx.conf, so all three services —
%% db, backend, frontend — build and run as containers via
%% `docker compose up -d --build`. This diagram documents that local
%% docker-compose topology; it is not a proposal for a hosted/production
%% deployment.
flowchart TB
    subgraph host["Developer's machine"]
        subgraph compose["docker-compose.yml"]
            subgraph dbc["memberinsight_db container\n(postgres:16)"]
                pg[(PostgreSQL)]
            end
            subgraph bec["memberinsight_backend container\n(built from backend/Dockerfile,\nCOPY of repo source at build time —\nNOT a bind mount / live-reload)"]
                api[uvicorn app.main:app]
            end
            subgraph fec["memberinsight_frontend container\n(built from frontend/Dockerfile:\nnode build stage -> nginx:1.27-alpine serve stage)"]
                nginx["nginx :80\nstatic frontend/dist + SPA fallback\n(nginx.conf: try_files ... /index.html)"]
            end
        end
    end

    pg -- "127.0.0.1:${DB_PORT:-5432}->5432\nloopback-only, per docker-compose.yml comment" --> host
    api -- "0.0.0.0:8000->8000\nno TLS, no origin allowlist beyond\nCORS localhost:5173" --> host
    nginx -- "0.0.0.0:5173->80\nhost port kept at 5173 to match the\nbackend's CORS allowlist" --> host

    api -- "DATABASE_URL (postgresql://...@db:5432/...)" --> pg
    nginx -. "VITE_API_BASE_URL baked in at IMAGE BUILD time\n(Vite convention) — the browser calls this\nURL directly, not through nginx" .-> api

    note["Still no hosted/production deployment (no Vercel/Render config,\nno CI/CD). The CDC's 'Dashboard web déployé (Vercel/Render) ou\ndémo locale documentée' deliverable is now met more fully than\nbefore: `docker compose up -d --build` runs the full stack —\ndb + backend + frontend — as containers, not just db + backend\nwith a host-run vite dev server. See operations/deploy.md."]
```
(source: [docs/diagrams/deployment.mmd](../diagrams/deployment.mmd))

## What is actually deployable, and how

- **Database + backend**: `docker-compose.yml` builds `backend/Dockerfile`
  (a static `COPY` of `backend/` and `data/` at image build time — **not** a
  live-reload bind mount) and runs both containers locally.
- **Frontend**: `frontend/Dockerfile` is a two-stage build — `node:20-slim`
  runs `npm ci && npm run build` (Vite), then the static `dist/` output is
  copied into an `nginx:1.27-alpine` image alongside `frontend/nginx.conf`,
  which serves it on port 80 with an SPA fallback (`try_files $uri $uri/
  /index.html`) so a hard refresh on a React Router route doesn't 404. In
  `docker-compose.yml` this container is published on host port `5173`
  (chosen to match the backend's hardcoded CORS allowlist entry for
  `http://localhost:5173`, see `backend/app/main.py`), even though nginx
  inside the container listens on 80.
- **Build-time vs. runtime configuration, a real gotcha**: `VITE_API_BASE_URL`
  is a Vite build-time constant, not a runtime environment variable — it
  gets baked into the static JS bundle when `npm run build` runs inside the
  image build, and cannot be changed afterward by setting an env var on the
  running container. `docker-compose.yml` passes it as a build `arg`
  defaulting to `http://localhost:8000` — the host-published backend port,
  reachable from the browser, not the in-network service name `backend`
  (the container never talks to the backend itself; only the browser does).
  Changing the backend's exposed URL requires rebuilding the frontend
  image, not just restarting the container.
- `docker compose up -d --build` (or plain `docker compose up -d` once
  images exist) starts all three containers, including a containerized
  frontend. The root README's warning about port `8000` clashing with a
  separately-run `uvicorn --reload` process still applies to the backend.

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
stale container), not against the container as found. The frontend
container did not exist yet in this running environment at the time of that
capture (`frontend/Dockerfile` was added later in the same working tree);
`docker compose up -d --build frontend` was not executed against a live
Docker daemon in this pass, so the three-container stack described above is
confirmed by reading `docker-compose.yml`, `frontend/Dockerfile`, and
`frontend/nginx.conf`, not by an end-to-end container run.

## If a real (hosted) deployment is undertaken later

Not attempted or verified in this pass (no target platform, credentials, or
requirement to do so exists in the repository). Anyone doing so would need
to additionally address, at minimum, everything in
[security.md](../security.md)'s CORS/rate-limiting notes, since both are
currently hardcoded for a single-machine local origin, and would need to
re-bake `VITE_API_BASE_URL` for the target backend URL at image-build time
rather than expecting a runtime override.
