"""
API endpoint tests for the Sprint 2 backend.

Exercises the real wired app (`app.main:app`, both routers) against a
transaction-scoped DB session that is rolled back when the module
finishes, so the `members` table is never permanently written to.

Two seed members cover the shapes that matter: one with populated
';'-separated certifications/skills, and one with both columns NULL.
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
from app.security import require_officer  # noqa: E402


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
def client(db_session):
    def override_get_db():
        yield db_session

    app.dependency_overrides[get_db] = override_get_db
    # /members and /stats are officer-only; these tests exercise the data
    # contract, not authentication.
    app.dependency_overrides[require_officer] = lambda: {"sub": "tests@local", "role": "officer"}
    yield TestClient(app, raise_server_exceptions=False)
    app.dependency_overrides.clear()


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


def test_member_includes_uncapped_engagement_score(client):
    resp = client.get("/members/999001")
    assert resp.status_code == 200, resp.text
    body = resp.json()
    score = client.get("/members/999001/score").json()["score"]
    assert body["engagement_score"] == score


def test_overview_reports_average_engagement_score(client):
    resp = client.get("/stats/overview")
    assert resp.status_code == 200, resp.text
    assert resp.json()["average_engagement_score"] >= 0
