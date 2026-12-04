"""Utilities for creating test officers in the database.

Provides both standalone functions and pytest fixtures for test setup.
"""
from typing import Optional
from sqlalchemy.orm import Session
from . import models, security


TEST_OFFICERS = [
    {"email": "admin@ieee-essths-fake.tn", "role": "admin", "position": "administrator"},
    {"email": "editor@ieee-essths-fake.tn", "role": "officer", "position": "editor"},
    {"email": "viewer@ieee-essths-fake.tn", "role": "viewer", "position": "viewer"},
    {"email": "tester@ieee-essths-fake.tn", "role": "officer", "position": "tester"},
]
DEFAULT_PASSWORD = "memberinsight-test"


def create_test_officer(
    db: Session,
    email: str,
    password: str = DEFAULT_PASSWORD,
    role: str = "officer",
    position: Optional[str] = None,
) -> models.User:
    """Create or reset a test officer account.

    If the officer already exists, updates password, role, and position.

    Args:
        db: Database session
        email: Officer email address
        password: Officer password (default: DEFAULT_PASSWORD)
        role: Officer role (default: "officer")
        position: Officer position (optional)

    Returns:
        The created or updated User object
    """
    email = email.strip().lower()
    if not 8 <= len(password.encode("utf-8")) <= 72:
        raise ValueError("Password must be 8-72 bytes, the same rule as signup.")

    user = db.query(models.User).filter(models.User.email == email).first()
    if user is None:
        user = models.User(email=email)
        db.add(user)

    user.hashed_password = security.hash_password(password)
    user.role = role
    user.position = position
    db.flush()

    return user


def create_test_officers(
    db: Session,
    officers: Optional[list[dict]] = None,
    password: str = DEFAULT_PASSWORD,
) -> list[models.User]:
    """Create multiple test officer accounts.

    Args:
        db: Database session
        officers: List of officer dicts with keys: email, role (optional), position (optional)
                 Defaults to TEST_OFFICERS if not provided
        password: Password for all officers (default: DEFAULT_PASSWORD)

    Returns:
        List of created or updated User objects
    """
    if officers is None:
        officers = TEST_OFFICERS

    users = []
    for officer_config in officers:
        email = officer_config["email"]
        role = officer_config.get("role", "officer")
        position = officer_config.get("position")

        user = create_test_officer(db, email, password, role, position)
        users.append(user)

    return users
