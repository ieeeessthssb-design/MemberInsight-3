from app.routers import members, stats, auth
from app.database import engine, Base
from app.seed import seed_members
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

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

# Include routers for members and stats
app.include_router(members.router)
app.include_router(stats.router)
app.include_router(auth.router)
