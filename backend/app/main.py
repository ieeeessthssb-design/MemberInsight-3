from app.routers import members, stats, auth, reports, clusters, analytics
from app.database import engine, Base, SessionLocal, get_db
from app.migrations import (
    backfill_engagement_scores,
    run_startup_migrations,
    sync_member_id_sequence,
)
from app.seed import seed_members

import os

from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.exc import OperationalError
from sqlalchemy.orm import Session

# App instance
app = FastAPI(
    title="MemberInsight API",
    description="Analytics dashboard API for IEEE ESSTHS member data.",
    version="0.1.0",
)

# Extra origins (comma-separated) on top of the localhost dev default, e.g.
# the deployed frontend's URL: CORS_ALLOWED_ORIGINS=https://frontend.example.com
_extra_origins = [
    origin.strip()
    for origin in os.environ.get("CORS_ALLOWED_ORIGINS", "").split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", *_extra_origins],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# `members` is provisioned by db/init/01_schema.sql; create_all() adds `users`
# (for auth) if it's missing and is a no-op otherwise. seed_members() then
# loads the scored CSV into `members` — also a no-op once the table has rows.
# run_startup_migrations() sits between the two because create_all() never
# alters an existing table: it adds the columns the ORM expects to a database
# that was created before them. sync_member_id_sequence() then runs *after*
# seeding, because seed_members() inserts explicit member_ids and would leave
# the sequence pointing at 1 — the first POST /members would collide.
# See app/migrations.py.
Base.metadata.create_all(bind=engine)
run_startup_migrations(engine)
seed_members()
sync_member_id_sequence(engine)
backfill_engagement_scores(SessionLocal)


@app.get("/")
def read_root():
    return {"message": "MemberInsight API is running.", "docs": "/docs"}


@app.get("/health")
def health_check():
    return {"status": "ok"}


@app.get("/health/db")
def health_check_db(db: Session = Depends(get_db)):
    try:
        db.execute(text("SELECT 1"))
        return {"status": "ok"}
    except OperationalError:
        return JSONResponse(status_code=503, content={"status": "error"})


# Routers
app.include_router(members.router)
app.include_router(stats.router)
app.include_router(auth.router)
app.include_router(reports.router)
app.include_router(clusters.router)
app.include_router(analytics.router)