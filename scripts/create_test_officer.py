"""Create (or reset) a local officer account for manual testing.

Signup only accepts addresses from backend/app/data/officers_seed.json. This
writes the account straight to the `users` table instead, so testing doesn't
need a real officer's address. Running it again resets the password.

For local development databases only.

Usage:
    python scripts/create_test_officer.py [email] [password]
"""
import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(REPO_ROOT / "backend"))

from app import models, security  # noqa: E402
from app.database import SessionLocal, engine  # noqa: E402

DEFAULT_EMAIL = "tester@ieee-essths-fake.tn"
DEFAULT_PASSWORD = "memberinsight-test"


def create_test_officer(email: str, password: str) -> str:
    email = email.strip().lower()
    if not 8 <= len(password.encode("utf-8")) <= 72:
        raise ValueError("Password must be 8-72 bytes, the same rule as signup.")

    models.User.__table__.create(engine, checkfirst=True)
    db = SessionLocal()
    try:
        user = db.query(models.User).filter(models.User.email == email).first()
        action = "Reset password for" if user else "Created"
        if user is None:
            user = models.User(email=email)
            db.add(user)
        user.hashed_password = security.hash_password(password)
        user.role = "officer"
        user.position = "tester"
        db.commit()
        return action
    finally:
        db.close()


if __name__ == "__main__":
    email = sys.argv[1] if len(sys.argv) > 1 else DEFAULT_EMAIL
    password = sys.argv[2] if len(sys.argv) > 2 else DEFAULT_PASSWORD
    action = create_test_officer(email, password)
    print(f"{action} officer account {email.strip().lower()}")
