"""
API endpoint tests for the Sprint 2 backend.

Exercises the real wired app (`app.main:app`, both routers) against a
transaction-scoped DB session that is rolled back when the module
finishes, so the `members` table is never permanently written to.

Two seed members cover the shapes that matter: one with populated
';'-separated certifications/skills, and one with both columns NULL.

Member-data routes are officer-only, so `client` sends an officer JWT.
`anon_client` sends none and is used to prove every such route rejects
anonymous callers.
"""
import datetime
import os
import sys
from pathlib import Path

import pytest

REPO_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(REPO_ROOT / "backend"))

DATABASE_URL = None
env_path = REPO_ROOT / ".env"
if env_path.exists():
    for line in env_path.read_text().splitlines():
        if line.startswith("DATABASE_URL="):
            DATABASE_URL = line.split("=", 1)[1].strip()
os.environ.setdefault("DATABASE_URL", DATABASE_URL or "")

from sqlalchemy import create_engine  # noqa: E402
from sqlalchemy.orm import sessionmaker  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.main import app  # noqa: E402
from app.database import get_db  # noqa: E402
from app.models import Member  # noqa: E402
from app.security import create_access_token  # noqa: E402

# Every route that serves member data. Keep in sync with the routers.
PROTECTED_ROUTES = [
    "/members",
    "/members/999001",
    "/members/999001/score",
    "/members/999001/attrition-risk",
    "/stats/overview",
    "/stats/by-year",
    "/stats/by-specialty",
    "/stats/skills",
    "/stats/monthly-trend",
]


def _auth_header(role: str) -> dict:
    token = create_access_token({"sub": f"{role}@test.local", "role": role})
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture(scope="module")
def db_session():
    engine = create_engine(os.environ["DATABASE_URL"])
    connection = engine.connect()
    trans = connection.begin()
    Session = sessionmaker(bind=connection)
    session = Session()

    seed = [
        Member(
            member_id=999001,
            name="Audit Test Member",
            join_date=datetime.date(2025, 1, 15),
            year="2025",
            specialty="Software",
            events_attended=5,
            committee_roles=1,
            certifications="Cert A;Cert B",
            travel_grant_applications=1,
            last_activity_date=datetime.date(2026, 6, 1),
            skills="Python;SQL",
        ),
        Member(
            member_id=999002,
            name="Audit Test Member No Extras",
            join_date=datetime.date(2026, 1, 1),
            year="2026",
            specialty="Hardware",
            events_attended=0,
            committee_roles=0,
            certifications=None,
            travel_grant_applications=0,
            last_activity_date=None,
            skills=None,
        ),
    ]
    for m in seed:
        session.add(m)
    session.flush()

    yield session

    session.close()
    trans.rollback()
    connection.close()


@pytest.fixture(scope="module")
def db_override(db_session):
    def override_get_db():
        yield db_session

    app.dependency_overrides[get_db] = override_get_db
    yield
    app.dependency_overrides.clear()


@pytest.fixture(scope="module")
def client(db_override):
    return TestClient(
        app, raise_server_exceptions=False, headers=_auth_header("officer")
    )


@pytest.fixture(scope="module")
def anon_client(db_override):
    return TestClient(app, raise_server_exceptions=False)


def test_health(client):
    resp = client.get("/health")
    assert resp.status_code == 200, resp.text
    assert resp.json() == {"status": "ok"}


def test_get_member_nonexistent_id_404(client):
    # member_id is an integer PK in this schema, not a UUID as the
    # audit prompt assumed -- see note in the summary report.
    resp = client.get("/members/999999999")
    assert resp.status_code == 404, resp.text


def test_get_member_non_integer_id_422(client):
    resp = client.get("/members/not-an-id")
    assert resp.status_code == 422, resp.text


def test_member_score_has_breakdown(client):
    resp = client.get("/members/999001/score")
    assert resp.status_code == 200, resp.text
    body = resp.json()
    assert "breakdown" in body
    breakdown = body["breakdown"]
    for key in [
        "events_points", "committee_points", "certification_points",
        "travel_grant_points", "seniority_points", "inactivity_penalty",
        "raw_total", "final_score",
    ]:
        assert key in breakdown, f"missing breakdown field: {key}"


@pytest.mark.parametrize("path", PROTECTED_ROUTES)
def test_protected_route_rejects_anonymous(anon_client, path):
    resp = anon_client.get(path)
    assert resp.status_code == 401, resp.text


@pytest.mark.parametrize("path", PROTECTED_ROUTES)
def test_protected_route_rejects_non_officer(anon_client, path):
    resp = anon_client.get(path, headers=_auth_header("member"))
    assert resp.status_code == 403, resp.text


@pytest.mark.parametrize("path", PROTECTED_ROUTES)
def test_protected_route_allows_officer(client, path):
    resp = client.get(path)
    assert resp.status_code == 200, resp.text


# --- F-B7: signup requires a shared officer code, and fails closed ----------

def test_signup_disabled_when_code_unset(anon_client, monkeypatch):
    """With no OFFICER_SIGNUP_CODE configured, signup is disabled (503) — a
    misconfigured deployment must not silently allow open account creation."""
    monkeypatch.delenv("OFFICER_SIGNUP_CODE", raising=False)
    resp = anon_client.post("/auth/signup", json={
        "email": "chair@ieee-essths-fake.tn",
        "password": "ReviewPass123",
        "signup_code": "anything",
    })
    assert resp.status_code == 503, resp.text


def test_signup_rejects_wrong_code(anon_client, monkeypatch):
    monkeypatch.setenv("OFFICER_SIGNUP_CODE", "the-real-code")
    resp = anon_client.post("/auth/signup", json={
        "email": "chair@ieee-essths-fake.tn",
        "password": "ReviewPass123",
        "signup_code": "wrong-code",
    })
    assert resp.status_code == 403, resp.text
    assert "signup code" in resp.json()["detail"].lower()


def test_signup_correct_code_passes_gate_then_checks_allowlist(anon_client, monkeypatch):
    """A correct code must get past the code gate; a non-allowlisted email is
    then rejected by the officer check (403) *before* any account is created,
    so this proves the gate opens without writing to the database."""
    monkeypatch.setenv("OFFICER_SIGNUP_CODE", "the-real-code")
    resp = anon_client.post("/auth/signup", json={
        "email": "stranger@nowhere.example",
        "password": "ReviewPass123",
        "signup_code": "the-real-code",
    })
    assert resp.status_code == 403, resp.text
    assert "officer" in resp.json()["detail"].lower()
