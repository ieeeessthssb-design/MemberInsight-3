import os
from datetime import datetime, timedelta, timezone
from pathlib import Path

from dotenv import load_dotenv
from jose import jwt, JWTError
from passlib.context import CryptContext
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from . import models
from .database import get_db

REPO_ROOT = Path(__file__).resolve().parents[2]
load_dotenv(REPO_ROOT / ".env")

SECRET_KEY = os.getenv("SECRET_KEY")
if not SECRET_KEY:
    raise RuntimeError(
        "SECRET_KEY is not set. Add a SECRET_KEY entry to the repo-root .env file. "
        'Generate one with: python -c "import secrets; print(secrets.token_hex(32))"'
    )

ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# Login takes a JSON body rather than an OAuth2 form, so HTTPBearer is the scheme
# that actually matches. auto_error=False so a missing header returns our own 401
# (with WWW-Authenticate) instead of the 403 HTTPBearer would raise by default.
bearer_scheme = HTTPBearer(auto_error=False)

credentials_exception = HTTPException(
    status_code=status.HTTP_401_UNAUTHORIZED,
    detail="Could not validate credentials",
    headers={"WWW-Authenticate": "Bearer"},
)


def hash_password(password: str) -> str:
    return pwd_context.hash(password)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)


def create_access_token(data: dict) -> str:
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)


def get_current_user_payload(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> dict:
    """Verifies the JWT on every protected request. Rejects missing, expired, or tampered tokens."""
    if credentials is None:
        raise credentials_exception
    try:
        payload = jwt.decode(credentials.credentials, SECRET_KEY, algorithms=[ALGORITHM])
    except JWTError:
        raise credentials_exception
    if payload.get("sub") is None:
        raise credentials_exception
    return payload


def require_officer(payload: dict = Depends(get_current_user_payload)) -> dict:
    """Extra guard: confirms the token belongs to an officer, not just any valid user."""
    if payload.get("role") != "officer":
        raise HTTPException(status_code=403, detail="Officer access required")
    return payload


def get_current_officer(
    payload: dict = Depends(require_officer),
    db: Session = Depends(get_db),
) -> models.User:
    """The officer's own row, for endpoints that act on the account itself.

    `require_officer` only ever sees the decoded token, which is enough to
    authorize a read but not to change a password. Loading the row here also
    means a token issued to an account that has since been deleted stops
    working immediately, rather than staying valid until it expires.
    """
    user = db.query(models.User).filter(models.User.email == payload["sub"]).first()
    if user is None:
        raise credentials_exception
    return user