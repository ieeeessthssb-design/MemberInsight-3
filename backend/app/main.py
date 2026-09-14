from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.exc import OperationalError
from sqlalchemy.orm import Session

from app.routers import members, stats, auth, reports
from app.database import engine, Base, get_db
from app.seed import seed_members

# App instance
app = FastAPI(
    title="MemberInsight API",
    description="Analytics dashboard API for IEEE ESSTHS member data.",
    version="0.1.0",
)

# Allow the React frontend (running on a different port) to call this API
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],  # the React dev server address
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# `members` is provisioned by db/init/01_schema.sql; create_all() adds `users`
# (for auth) if it's missing and is a no-op otherwise. seed_members() then
# loads the scored CSV into `members` — also a no-op once the table has rows.
Base.metadata.create_all(bind=engine)
seed_members()

# Root endpoint
@app.get("/")
def read_root():
    return {"message": "MemberInsight API is running.", "docs": "/docs"}

# Health check endpoint
@app.get("/health")
def health_check():
    return {"status": "ok"}

# DB health check endpoint
@app.get("/health/db")
def health_check_db(db: Session = Depends(get_db)):
    try:
        db.execute(text("SELECT 1"))
        return {"status": "ok"}
    except OperationalError:
        return JSONResponse(status_code=503, content={"status": "error"})

# Include routers
app.include_router(members.router)
app.include_router(stats.router)
app.include_router(auth.router)
app.include_router(reports.router)
