"""Create (or reset) local officer accounts for manual testing.

Signup only accepts addresses from backend/app/data/officers_seed.json. This
writes accounts straight to the `users` table instead, so testing doesn't
need real officer addresses. Running it again resets passwords.

For local development databases only.

Usage:
    python scripts/create_test_officer.py [--all]
    python scripts/create_test_officer.py <email> [password]
"""
import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(REPO_ROOT / "backend"))

from app.database import SessionLocal, engine  # noqa: E402
from app.models import User  # noqa: E402
from app.test_officers import (  # noqa: E402
    create_test_officers,
    create_test_officer as create_single,
    TEST_OFFICERS,
    DEFAULT_PASSWORD,
)

DEFAULT_EMAIL = "tester@ieee-essths-fake.tn"


if __name__ == "__main__":
    User.__table__.create(engine, checkfirst=True)
    db = SessionLocal()
    try:
        if len(sys.argv) > 1 and sys.argv[1] == "--all":
            users = create_test_officers(db)
            db.commit()
            for user in users:
                print(f"Created/reset officer account {user.email} (role: {user.role})")
        else:
            email = sys.argv[1] if len(sys.argv) > 1 else DEFAULT_EMAIL
            password = sys.argv[2] if len(sys.argv) > 2 else DEFAULT_PASSWORD

            user = create_single(db, email, password)
            db.commit()

            action = "Reset password for" if user.id else "Created"
            print(f"{action} officer account {email.strip().lower()}")
    finally:
        db.close()
