"""
Officer write access to the roster: create, edit, archive/restore, skills,
certifications and the activity log.

Same harness as `test_api_endpoints.py` — the real wired app against a
transaction-scoped session that is rolled back at the end, so the `members`
table is never permanently written to.

One difference matters: these endpoints call `db.commit()`, which the read-only
tests never triggered. The session is therefore bound with
`join_transaction_mode="create_savepoint"`, so an endpoint's commit releases a
savepoint instead of committing the outer transaction the fixture rolls back.
Without it, every member created here would survive in the developer's database.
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

# Les routes d'ecriture ajoutees pour la gestion du roster. Le tableau de
# `test_api_endpoints.py` ne couvre que des GET (il attend un 200 pour un
# officier), d'ou cette liste parallele : ici on ne verifie que le refus.
PROTECTED_WRITE_ROUTES = [
    ("post", "/members"),
    ("patch", "/members/999101"),
    ("delete", "/members/999101"),
    ("post", "/members/999101/restore"),
    ("post", "/members/999101/skills"),
    ("delete", "/members/999101/skills/Python"),
    ("post", "/members/999101/certifications"),
    ("delete", "/members/999101/certifications/Cert%20A"),
    ("get", "/members/999101/activities"),
    ("post", "/members/999101/activities"),
    ("delete", "/members/999101/activities/1"),
]

NEW_MEMBER = {
    "name": "CRUD Test Member",
    "join_date": "2025-03-01",
    "year": "2nd year",
    "specialty": "CS",
    "skills": ["Python"],
    "certifications": ["IEEE-101"],
}


def _call(client, method: str, path: str):
    """GET et DELETE n'acceptent pas de corps sur ce client de test."""
    if method in ("post", "patch"):
        return getattr(client, method)(path, json={})
    return getattr(client, method)(path)


def _auth_header(role: str) -> dict:
    token = create_access_token({"sub": f"{role}@test.local", "role": role})
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture(scope="module")
def db_session():
    engine = create_engine(os.environ["DATABASE_URL"])
    connection = engine.connect()
    trans = connection.begin()
    Session = sessionmaker(bind=connection, join_transaction_mode="create_savepoint")
    session = Session()

    session.add(
        Member(
            member_id=999101,
            name="CRUD Fixture Member",
            join_date=datetime.date(2025, 1, 15),
            year="2025",
            specialty="Software",
            events_attended=5,
            committee_roles=1,
            certifications="Cert A;Cert B",
            travel_grant_applications=1,
            last_activity_date=datetime.date(2026, 6, 1),
            skills="Python;SQL",
        )
    )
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


@pytest.fixture
def member_id(client):
    """Cree un membre jetable et renvoie son id."""
    resp = client.post("/members", json=NEW_MEMBER)
    assert resp.status_code == 201, resp.text
    return resp.json()["member_id"]


# --- autorisation -----------------------------------------------------------


@pytest.mark.parametrize("method,path", PROTECTED_WRITE_ROUTES)
def test_write_routes_reject_anonymous(anon_client, method, path):
    resp = _call(anon_client, method, path)
    assert resp.status_code == 401, resp.text


@pytest.mark.parametrize("method,path", PROTECTED_WRITE_ROUTES)
def test_write_routes_reject_non_officer(db_override, method, path):
    non_officer = TestClient(
        app, raise_server_exceptions=False, headers=_auth_header("member")
    )
    resp = _call(non_officer, method, path)
    assert resp.status_code == 403, resp.text


# --- creation et edition ----------------------------------------------------


def test_create_member_returns_201_and_assigns_an_id(client):
    resp = client.post("/members", json=NEW_MEMBER)
    assert resp.status_code == 201, resp.text
    body = resp.json()
    assert body["member_id"] > 0
    assert body["name"] == "CRUD Test Member"
    assert body["skills"] == ["Python"]
    assert body["is_archived"] is False


def test_create_member_never_accepts_a_client_supplied_id(client):
    """member_id vient de la sequence : l'envoyer ne doit pas l'imposer."""
    resp = client.post("/members", json={**NEW_MEMBER, "member_id": 424242})
    assert resp.status_code == 201, resp.text
    assert resp.json()["member_id"] != 424242


def test_created_member_is_readable_back(client, member_id):
    resp = client.get(f"/members/{member_id}")
    assert resp.status_code == 200, resp.text
    assert resp.json()["name"] == "CRUD Test Member"


def test_patch_only_touches_the_fields_sent(client, member_id):
    resp = client.patch(f"/members/{member_id}", json={"specialty": "EE"})
    assert resp.status_code == 200, resp.text
    body = resp.json()
    assert body["specialty"] == "EE"
    # Non envoyes, donc inchanges.
    assert body["year"] == "2nd year"
    assert body["skills"] == ["Python"]


def test_patch_unknown_member_404(client):
    resp = client.patch("/members/999999999", json={"specialty": "EE"})
    assert resp.status_code == 404, resp.text


def test_create_member_rejects_a_blank_name(client):
    resp = client.post("/members", json={**NEW_MEMBER, "name": ""})
    assert resp.status_code == 422, resp.text


def test_create_member_rejects_a_negative_counter(client):
    resp = client.post("/members", json={**NEW_MEMBER, "events_attended": -1})
    assert resp.status_code == 422, resp.text


def test_create_member_accepts_a_single_character_name(client):
    """Companion to test_create_member_rejects_a_blank_name: that test
    alone would also pass under a buggy rule that rejects any name shorter
    than, say, 3 characters, not just an empty one. schemas.MemberName's
    min_length is 1, so exactly one character must be accepted."""
    resp = client.post("/members", json={**NEW_MEMBER, "name": "A"})
    assert resp.status_code == 201, resp.text
    assert resp.json()["name"] == "A"


def test_create_member_accepts_a_zero_counter(client):
    """Companion to test_create_member_rejects_a_negative_counter: proves
    the boundary is exactly at 0 (schemas.MemberCreate's `ge=0`), not some
    stricter rule that would also reject 0."""
    resp = client.post("/members", json={**NEW_MEMBER, "events_attended": 0})
    assert resp.status_code == 201, resp.text
    assert resp.json()["events_attended"] == 0


# --- competences et certifications ------------------------------------------


def test_add_skills_appends_without_duplicating(client, member_id):
    resp = client.post(f"/members/{member_id}/skills", json={"items": ["React", "SQL"]})
    assert resp.status_code == 200, resp.text
    assert resp.json()["skills"] == ["Python", "React", "SQL"]


def test_adding_an_existing_skill_is_a_no_op_whatever_the_case(client, member_id):
    client.post(f"/members/{member_id}/skills", json={"items": ["React"]})
    resp = client.post(f"/members/{member_id}/skills", json={"items": ["react"]})
    assert resp.status_code == 200, resp.text
    assert resp.json()["skills"] == ["Python", "React"]


def test_skill_containing_the_separator_is_rejected(client, member_id):
    """Sinon "C++; Python" creerait deux competences sans que l'officier le voie."""
    resp = client.post(f"/members/{member_id}/skills", json={"items": ["C++; Python"]})
    assert resp.status_code == 422, resp.text


def test_remove_skill_is_case_insensitive(client, member_id):
    client.post(f"/members/{member_id}/skills", json={"items": ["React"]})
    resp = client.delete(f"/members/{member_id}/skills/react")
    assert resp.status_code == 200, resp.text
    assert resp.json()["skills"] == ["Python"]


def test_certifications_add_and_remove(client, member_id):
    added = client.post(
        f"/members/{member_id}/certifications", json={"items": ["PMP"]}
    )
    assert added.status_code == 200, added.text
    assert added.json()["certifications"] == ["IEEE-101", "PMP"]

    removed = client.delete(f"/members/{member_id}/certifications/IEEE-101")
    assert removed.status_code == 200, removed.text
    assert removed.json()["certifications"] == ["PMP"]


def test_certifications_change_the_engagement_score(client, member_id):
    """Les certifications comptent dans le score : l'ajout doit se voir."""
    before = client.get(f"/members/{member_id}").json()["engagement_score"]
    client.post(f"/members/{member_id}/certifications", json={"items": ["PMP"]})
    after = client.get(f"/members/{member_id}").json()["engagement_score"]
    assert after > before


# --- archivage (suppression douce) ------------------------------------------


def test_archive_hides_the_member_from_the_roster_and_the_stats(client, member_id):
    before = client.get("/stats/overview").json()["total_members"]

    resp = client.delete(f"/members/{member_id}")
    assert resp.status_code == 204, resp.text

    assert client.get(f"/members/{member_id}").status_code == 404
    listed = [m["member_id"] for m in client.get("/members").json()]
    assert member_id not in listed
    assert client.get("/stats/overview").json()["total_members"] == before - 1


def test_archived_member_is_still_listable_on_demand(client, member_id):
    client.delete(f"/members/{member_id}")
    listed = client.get("/members", params={"include_archived": True}).json()
    archived = [m for m in listed if m["member_id"] == member_id]
    assert archived and archived[0]["is_archived"] is True


def test_archiving_twice_is_harmless(client, member_id):
    assert client.delete(f"/members/{member_id}").status_code == 204
    assert client.delete(f"/members/{member_id}").status_code == 204


def test_restore_brings_the_member_back(client, member_id):
    client.delete(f"/members/{member_id}")
    resp = client.post(f"/members/{member_id}/restore")
    assert resp.status_code == 200, resp.text
    assert resp.json()["is_archived"] is False
    assert client.get(f"/members/{member_id}").status_code == 200


def test_archived_member_rejects_edits_until_restored(client, member_id):
    client.delete(f"/members/{member_id}")
    assert client.patch(f"/members/{member_id}", json={"specialty": "EE"}).status_code == 404


# --- journal d'activites ----------------------------------------------------


def test_logging_an_event_bumps_the_counter_and_the_last_activity_date(client, member_id):
    before = client.get(f"/members/{member_id}").json()
    assert before["last_activity_date"] is None

    resp = client.post(
        f"/members/{member_id}/activities",
        json={"activity_type": "event", "name": "Robotics Workshop", "date": "2026-07-01"},
    )
    assert resp.status_code == 201, resp.text

    after = client.get(f"/members/{member_id}").json()
    assert after["events_attended"] == before["events_attended"] + 1
    assert after["last_activity_date"] == "2026-07-01"


def test_logging_a_certification_adds_it_to_the_member(client, member_id):
    resp = client.post(
        f"/members/{member_id}/activities",
        json={"activity_type": "certification", "name": "PMP", "date": "2026-06-01"},
    )
    assert resp.status_code == 201, resp.text
    assert "PMP" in client.get(f"/members/{member_id}").json()["certifications"]


def test_a_grant_application_bumps_its_own_counter(client, member_id):
    resp = client.post(
        f"/members/{member_id}/activities",
        json={"activity_type": "grant_application", "name": "IEEE Travel", "date": "2026-05-01"},
    )
    assert resp.status_code == 201, resp.text
    assert client.get(f"/members/{member_id}").json()["travel_grant_applications"] == 1


def test_an_older_activity_never_rewinds_the_last_activity_date(client, member_id):
    client.post(
        f"/members/{member_id}/activities",
        json={"activity_type": "event", "name": "Recent", "date": "2026-07-01"},
    )
    client.post(
        f"/members/{member_id}/activities",
        json={"activity_type": "event", "name": "Older", "date": "2026-01-01"},
    )
    assert client.get(f"/members/{member_id}").json()["last_activity_date"] == "2026-07-01"


def test_unknown_activity_type_is_rejected(client, member_id):
    resp = client.post(
        f"/members/{member_id}/activities",
        json={"activity_type": "party", "name": "x", "date": "2026-06-01"},
    )
    assert resp.status_code == 422, resp.text


def test_activities_are_listed_newest_first(client, member_id):
    for name, day in (("Older", "2026-01-01"), ("Newer", "2026-07-01")):
        client.post(
            f"/members/{member_id}/activities",
            json={"activity_type": "event", "name": name, "date": day},
        )
    names = [a["name"] for a in client.get(f"/members/{member_id}/activities").json()]
    assert names == ["Newer", "Older"]


def test_deleting_an_activity_reverses_its_counter(client, member_id):
    created = client.post(
        f"/members/{member_id}/activities",
        json={"activity_type": "event", "name": "Mistake", "date": "2026-07-01"},
    ).json()
    assert client.get(f"/members/{member_id}").json()["events_attended"] == 1

    resp = client.delete(f"/members/{member_id}/activities/{created['id']}")
    assert resp.status_code == 204, resp.text
    assert client.get(f"/members/{member_id}").json()["events_attended"] == 0


def test_deleting_an_activity_belonging_to_another_member_404s(client, member_id):
    created = client.post(
        f"/members/{member_id}/activities",
        json={"activity_type": "event", "name": "Theirs", "date": "2026-07-01"},
    ).json()
    resp = client.delete(f"/members/999101/activities/{created['id']}")
    assert resp.status_code == 404, resp.text


def test_a_counter_never_goes_negative(client, member_id):
    """Les compteurs seedes n'ont pas de ligne d'activite correspondante, donc
    rien ne garantit qu'ils puissent absorber chaque suppression."""
    created = client.post(
        f"/members/{member_id}/activities",
        json={"activity_type": "event", "name": "Once", "date": "2026-07-01"},
    ).json()
    client.patch(f"/members/{member_id}", json={"events_attended": 0})
    client.delete(f"/members/{member_id}/activities/{created['id']}")
    assert client.get(f"/members/{member_id}").json()["events_attended"] == 0
