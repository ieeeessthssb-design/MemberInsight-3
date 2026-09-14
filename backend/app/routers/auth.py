import json
import os
import secrets
from collections import defaultdict
from datetime import datetime, timedelta, timezone
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from .. import models, schemas, security
from ..database import get_db

router = APIRouter(prefix="/auth", tags=["auth"])

OFFICERS_SEED_PATH = Path(__file__).parent.parent / "data" / "officers_seed.json"


def _configured_signup_code() -> str:
    """Shared secret an officer must present to create an account, read fresh
    from the environment each call. Being on the officer allowlist is not
    proof of identity (the list is public), so signup also requires this code,
    shared out of band among officers. Empty/unset => signup is disabled, so a
    misconfigured deployment fails closed rather than reopening open signup."""
    return (os.getenv("OFFICER_SIGNUP_CODE") or "").strip()

# Throttle password guessing. The officer allowlist is a handful of known
# addresses, so the search space is small enough to brute force otherwise.
# NOTE: in-process state — it resets on restart and is not shared across
# workers. Move to Redis (or a real limiter) before running more than one.
FAILED_LOGIN_LIMIT = 5
FAILED_LOGIN_WINDOW = timedelta(minutes=15)
_failed_logins: dict[str, list[datetime]] = defaultdict(list)


def _recent_failures(email: str) -> list[datetime]:
    cutoff = datetime.now(timezone.utc) - FAILED_LOGIN_WINDOW
    recent = [t for t in _failed_logins[email] if t > cutoff]
    _failed_logins[email] = recent
    return recent


def load_officer_positions() -> dict[str, str]:
    with open(OFFICERS_SEED_PATH, encoding="utf-8") as f:
        data = json.load(f)
    return {entry["email"].strip().lower(): entry["position"] for entry in data}


@router.post("/signup", response_model=schemas.UserOut)
def signup(user: schemas.UserCreate, db: Session = Depends(get_db)):
    configured_code = _configured_signup_code()
    if not configured_code:
        # Fail closed: without a configured code, no account can be created.
        raise HTTPException(
            status_code=503,
            detail="Account creation is disabled. Ask an officer to set the signup code.",
        )
    # Constant-time compare so the code cannot be guessed by timing.
    if not secrets.compare_digest(user.signup_code.strip(), configured_code):
        raise HTTPException(status_code=403, detail="Invalid signup code.")

    officer_positions = load_officer_positions()
    # schemas.NormalizedEmail has already lowercased and stripped this.
    email = user.email

    if email not in officer_positions:
        raise HTTPException(
            status_code=403,
            detail="Only IEEE ESSTHS officers can create a MemberInsight account.",
        )

    existing = db.query(models.User).filter(models.User.email == email).first()
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")

    new_user = models.User(
        email=email,
        hashed_password=security.hash_password(user.password),
        role="officer",
        position=officer_positions[email],
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return new_user


@router.post("/login", response_model=schemas.Token)
def login(credentials: schemas.UserLogin, db: Session = Depends(get_db)):
    email = credentials.email

    if len(_recent_failures(email)) >= FAILED_LOGIN_LIMIT:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many failed login attempts. Try again later.",
        )

    user = db.query(models.User).filter(models.User.email == email).first()
    if not user or not security.verify_password(credentials.password, user.hashed_password):
        _failed_logins[email].append(datetime.now(timezone.utc))
        raise HTTPException(status_code=401, detail="Incorrect email or password")

    _failed_logins.pop(email, None)
    token = security.create_access_token({"sub": user.email, "role": user.role})
    return {"access_token": token, "token_type": "bearer"}
