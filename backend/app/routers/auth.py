import json
from pathlib import Path
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from .. import models, schemas, security
from ..database import get_db

router = APIRouter(prefix="/auth", tags=["auth"])

OFFICERS_SEED_PATH = Path(__file__).parent.parent / "data" / "officers_seed.json"


def load_officer_positions() -> dict[str, str]:
    with open(OFFICERS_SEED_PATH, encoding="utf-8") as f:
        data = json.load(f)
    return {entry["email"].lower(): entry["position"] for entry in data}


@router.post("/signup", response_model=schemas.UserOut)
def signup(user: schemas.UserCreate, db: Session = Depends(get_db)):
    officer_positions = load_officer_positions()
    email_lower = user.email.lower()

    if email_lower not in officer_positions:
        raise HTTPException(
            status_code=403,
            detail="Only IEEE ESSTHS officers can create a MemberInsight account.",
        )

    existing = db.query(models.User).filter(models.User.email == user.email).first()
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")

    new_user = models.User(
        email=user.email,
        hashed_password=security.hash_password(user.password),
        role="officer",
        position=officer_positions[email_lower],
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return new_user


@router.post("/login", response_model=schemas.Token)
def login(credentials: schemas.UserLogin, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.email == credentials.email).first()
    if not user or not security.verify_password(credentials.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Incorrect email or password")

    token = security.create_access_token({"sub": user.email, "role": user.role})
    return {"access_token": token, "token_type": "bearer"}