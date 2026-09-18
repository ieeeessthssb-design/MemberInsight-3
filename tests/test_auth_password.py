"""
`GET /auth/me` and `POST /auth/change-password`.

Unlike every other protected route, these act on the officer's own `users` row
rather than on member data, so the fixture inserts a real user and signs its
tokens with that address — `require_officer` alone would not be enough.

Same rollback harness as `test_members_crud.py`, including
`join_transaction_mode="create_savepoint"` so the endpoint's own commit does not
escape the transaction the fixture rolls back.
"""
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
from app.models import User  # noqa: E402
from app.routers import auth as auth_router  # noqa: E402
from app.security import create_access_token, hash_password, verify_password  # noqa: E402

OFFICER_EMAIL = "password-test@ieee-essths-fake.tn"
CURRENT_PASSWORD = "currentpass123"
NEW_PASSWORD = "brandnewpass456"


@pytest.fixture(scope="module")
def db_session():
    engine = create_engine(os.environ["DATABASE_URL"])
    connection = engine.connect()
    trans = connection.begin()
    Session = sessionmaker(bind=connection, join_transaction_mode="create_savepoint")
    session = Session()

    session.add(
        User(
            email=OFFICER_EMAIL,
            hashed_password=hash_password(CURRENT_PASSWORD),
            role="officer",
            position="tester",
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


@pytest.fixture
def client(db_override, db_session):
    """Un client authentifie comme l'officier du fixture.

    Le mot de passe est remis a sa valeur initiale avant chaque test, parce que
    les tests qui reussissent a le changer le laisseraient modifie pour les
    suivants. Le compteur d'echecs, lui, est en memoire du processus : il est
    partage entre les tests et doit etre vide aussi.
    """
    user = db_session.query(User).filter(User.email == OFFICER_EMAIL).first()
    user.hashed_password = hash_password(CURRENT_PASSWORD)
    db_session.flush()
    auth_router._failed_logins.pop(OFFICER_EMAIL, None)

    token = create_access_token({"sub": OFFICER_EMAIL, "role": "officer"})
    return TestClient(
        app,
        raise_server_exceptions=False,
        headers={"Authorization": f"Bearer {token}"},
    )


def _change(client, current: str, new: str):
    return client.post(
        "/auth/change-password",
        json={"current_password": current, "new_password": new},
    )


# --- /auth/me ---------------------------------------------------------------


def test_me_returns_the_signed_in_officer(client):
    resp = client.get("/auth/me")
    assert resp.status_code == 200, resp.text
    body = resp.json()
    assert body["email"] == OFFICER_EMAIL
    assert body["role"] == "officer"
    assert body["position"] == "tester"


def test_me_never_exposes_the_password_hash(client):
    assert "hashed_password" not in client.get("/auth/me").json()


def test_me_rejects_a_token_whose_account_no_longer_exists(db_override):
    """Charger la ligne invalide immediatement un token orphelin, la ou
    `require_officer` seul l'aurait accepte jusqu'a son expiration."""
    token = create_access_token(
        {"sub": "deleted-officer@ieee-essths-fake.tn", "role": "officer"}
    )
    orphan = TestClient(
        app, raise_server_exceptions=False, headers={"Authorization": f"Bearer {token}"}
    )
    assert orphan.get("/auth/me").status_code == 401


def test_me_requires_a_token(db_override):
    assert TestClient(app, raise_server_exceptions=False).get("/auth/me").status_code == 401


# --- changement de mot de passe ---------------------------------------------


def test_change_password_succeeds_and_takes_effect(client, db_session):
    assert _change(client, CURRENT_PASSWORD, NEW_PASSWORD).status_code == 204

    user = db_session.query(User).filter(User.email == OFFICER_EMAIL).first()
    assert verify_password(NEW_PASSWORD, user.hashed_password)
    assert not verify_password(CURRENT_PASSWORD, user.hashed_password)


def test_wrong_current_password_is_rejected(client, db_session):
    assert _change(client, "not-my-password", NEW_PASSWORD).status_code == 401

    user = db_session.query(User).filter(User.email == OFFICER_EMAIL).first()
    assert verify_password(CURRENT_PASSWORD, user.hashed_password)


def test_new_password_below_the_minimum_length_is_rejected(client):
    assert _change(client, CURRENT_PASSWORD, "short").status_code == 422


def _current_hash(db_session):
    user = db_session.query(User).filter(User.email == OFFICER_EMAIL).first()
    db_session.refresh(user)
    return user.hashed_password


def test_new_password_length_boundary_is_exactly_at_the_minimum(client, db_session):
    """Companion to the test above: "short" (5 chars) is far below the
    minimum, so that test alone would also pass under a buggy off-by-a-few
    length check. schemas.MIN_PASSWORD_LENGTH is 8: one character below
    must be rejected, exactly 8 must be accepted, and each result must
    actually persist/not-persist (not just return the expected status)."""
    from app.schemas import MIN_PASSWORD_LENGTH

    too_short = "x" * (MIN_PASSWORD_LENGTH - 1)
    at_minimum = "x" * MIN_PASSWORD_LENGTH

    resp_short = _change(client, CURRENT_PASSWORD, too_short)
    assert resp_short.status_code == 422
    # The rejected change must not have taken effect.
    assert verify_password(CURRENT_PASSWORD, _current_hash(db_session))

    resp_exact = _change(client, CURRENT_PASSWORD, at_minimum)
    assert resp_exact.status_code == 204
    assert verify_password(at_minimum, _current_hash(db_session))


def test_new_password_length_boundary_is_exactly_at_the_maximum(client, db_session):
    """schemas.MAX_PASSWORD_LENGTH is 72 (bcrypt only considers the first
    72 bytes). Exactly 72 must be accepted; 73 must be rejected."""
    from app.schemas import MAX_PASSWORD_LENGTH

    at_maximum = "x" * MAX_PASSWORD_LENGTH
    over_maximum = "x" * (MAX_PASSWORD_LENGTH + 1)

    resp_over = _change(client, CURRENT_PASSWORD, over_maximum)
    assert resp_over.status_code == 422

    resp_exact = _change(client, CURRENT_PASSWORD, at_maximum)
    assert resp_exact.status_code == 204
    assert verify_password(at_maximum, _current_hash(db_session))


def test_new_password_identical_to_the_current_one_is_rejected(client):
    assert _change(client, CURRENT_PASSWORD, CURRENT_PASSWORD).status_code == 400


def test_repeated_wrong_attempts_are_throttled(client):
    """Un token vole donnerait sinon un oracle illimite sur le mot de passe."""
    for _ in range(auth_router.FAILED_LOGIN_LIMIT):
        assert _change(client, "wrong", NEW_PASSWORD).status_code == 401
    assert _change(client, "wrong", NEW_PASSWORD).status_code == 429
    # Meme le bon mot de passe est refuse tant que la fenetre n'est pas passee.
    assert _change(client, CURRENT_PASSWORD, NEW_PASSWORD).status_code == 429


def test_a_successful_change_clears_the_failure_counter(client):
    _change(client, "wrong", NEW_PASSWORD)
    assert _change(client, CURRENT_PASSWORD, NEW_PASSWORD).status_code == 204
    assert OFFICER_EMAIL not in auth_router._failed_logins


def test_change_password_requires_a_token(db_override):
    anon = TestClient(app, raise_server_exceptions=False)
    resp = anon.post(
        "/auth/change-password",
        json={"current_password": CURRENT_PASSWORD, "new_password": NEW_PASSWORD},
    )
    assert resp.status_code == 401, resp.text
