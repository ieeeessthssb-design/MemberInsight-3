from app.routers import members, stats, auth, reports, clusters
from app.database import engine, Base, get_db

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

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# `members` is provisioned by db/init/01_schema.sql; `users` (for auth) has no
# init-script entry yet, so create it here if missing. Idempotent — a no-op
# once the table exists.
Base.metadata.create_all(bind=engine)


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