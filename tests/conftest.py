"""Shared pytest fixtures for all tests."""
import os
import sys
from pathlib import Path

import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from fastapi.testclient import TestClient

REPO_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(REPO_ROOT / "backend"))

DATABASE_URL = None
env_path = REPO_ROOT / ".env"
if env_path.exists():
    for line in env_path.read_text().splitlines():
        if line.startswith("DATABASE_URL="):
            DATABASE_URL = line.split("=", 1)[1].strip()
os.environ.setdefault("DATABASE_URL", DATABASE_URL or "")

from app.main import app  # noqa: E402
from app.database import get_db  # noqa: E402
from app.models import User  # noqa: E402
from app.security import create_access_token, hash_password  # noqa: E402
from app.test_officers import create_test_officer, DEFAULT_PASSWORD  # noqa: E402


@pytest.fixture(scope="session")
def db_engine():
    """Database engine for the entire test session."""
    return create_engine(os.environ["DATABASE_URL"])


@pytest.fixture(scope="session")
def connection(db_engine):
    """Database connection shared across test session."""
    conn = db_engine.connect()
    trans = conn.begin()
    yield conn
    trans.rollback()
    conn.close()


@pytest.fixture
def db_session(connection):
    """Database session for each test with automatic rollback."""
    Session = sessionmaker(
        bind=connection, join_transaction_mode="create_savepoint"
    )
    session = Session()
    yield session
    session.close()


@pytest.fixture
def db_override(db_session):
    """Override FastAPI's get_db dependency to use test session."""

    def override_get_db():
        yield db_session

    app.dependency_overrides[get_db] = override_get_db
    yield
    app.dependency_overrides.clear()


@pytest.fixture
def test_officer(db_session):
    """Create a single test officer and return authenticated client.

    Returns:
        dict with keys:
            - user: User object
            - email: officer email
            - password: officer password
            - token: JWT access token
    """
    email = "test-officer@ieee-essths-fake.tn"
    password = DEFAULT_PASSWORD

    user = create_test_officer(db_session, email, password, "officer", "tester")
    db_session.flush()

    token = create_access_token({"sub": email, "role": "officer"})

    return {
        "user": user,
        "email": email,
        "password": password,
        "token": token,
    }


@pytest.fixture
def test_admin(db_session):
    """Create a single test admin and return authenticated client.

    Returns:
        dict with keys:
            - user: User object
            - email: admin email
            - password: admin password
            - token: JWT access token
    """
    email = "test-admin@ieee-essths-fake.tn"
    password = DEFAULT_PASSWORD

    user = create_test_officer(db_session, email, password, "admin", "administrator")
    db_session.flush()

    token = create_access_token({"sub": email, "role": "admin"})

    return {
        "user": user,
        "email": email,
        "password": password,
        "token": token,
    }


@pytest.fixture
def authenticated_client(db_override, test_officer):
    """FastAPI TestClient authenticated as a test officer."""
    return TestClient(
        app,
        raise_server_exceptions=False,
        headers={"Authorization": f"Bearer {test_officer['token']}"},
    )


@pytest.fixture
def admin_client(db_override, test_admin):
    """FastAPI TestClient authenticated as a test admin."""
    return TestClient(
        app,
        raise_server_exceptions=False,
        headers={"Authorization": f"Bearer {test_admin['token']}"},
    )


@pytest.fixture
def anon_client(db_override):
    """FastAPI TestClient with no authentication."""
    return TestClient(app, raise_server_exceptions=False)
