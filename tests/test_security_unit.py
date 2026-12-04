"""
Unit tests for backend/app/security.py's pure token/credential logic, in
isolation from HTTP and the database (contrast with tests/test_auth_password.py,
which exercises the same rules through real HTTP requests -- that file is the
integration layer for this one).
"""
import datetime
import sys
from pathlib import Path

import pytest
from jose import jwt

REPO_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(REPO_ROOT / "backend"))

from app import security  # noqa: E402
from fastapi import HTTPException  # noqa: E402
from fastapi.security import HTTPAuthorizationCredentials  # noqa: E402


# ---- password hashing ----

def test_a_hashed_password_is_not_the_plaintext():
    assert security.hash_password("correct horse") != "correct horse"


def test_verify_password_accepts_the_correct_password():
    hashed = security.hash_password("correct horse")
    assert security.verify_password("correct horse", hashed) is True


def test_verify_password_rejects_a_wrong_password():
    hashed = security.hash_password("correct horse")
    assert security.verify_password("wrong horse", hashed) is False


def test_hashing_the_same_password_twice_gives_different_hashes():
    # bcrypt salts each hash; two identical passwords must not be
    # comparable by string equality (that would mean no per-user salt).
    a = security.hash_password("correct horse")
    b = security.hash_password("correct horse")
    assert a != b
    assert security.verify_password("correct horse", a)
    assert security.verify_password("correct horse", b)


# ---- JWT creation/decoding ----

def test_create_access_token_round_trips_the_subject_and_role():
    token = security.create_access_token({"sub": "officer@example.test", "role": "officer"})
    payload = jwt.decode(token, security.SECRET_KEY, algorithms=[security.ALGORITHM])
    assert payload["sub"] == "officer@example.test"
    assert payload["role"] == "officer"


def test_create_access_token_sets_an_expiry_in_the_future():
    before = datetime.datetime.now(datetime.timezone.utc)
    token = security.create_access_token({"sub": "officer@example.test"})
    payload = jwt.decode(token, security.SECRET_KEY, algorithms=[security.ALGORITHM])
    exp = datetime.datetime.fromtimestamp(payload["exp"], tz=datetime.timezone.utc)
    assert exp > before
    expected = before + datetime.timedelta(minutes=security.ACCESS_TOKEN_EXPIRE_MINUTES)
    # Allow a few seconds of test-execution drift either side.
    assert abs((exp - expected).total_seconds()) < 5


def _credentials(token: str) -> HTTPAuthorizationCredentials:
    return HTTPAuthorizationCredentials(scheme="Bearer", credentials=token)


def test_get_current_user_payload_accepts_a_valid_token():
    token = security.create_access_token({"sub": "officer@example.test", "role": "officer"})
    payload = security.get_current_user_payload(_credentials(token))
    assert payload["sub"] == "officer@example.test"


def test_get_current_user_payload_rejects_a_missing_token():
    with pytest.raises(HTTPException) as excinfo:
        security.get_current_user_payload(None)
    assert excinfo.value.status_code == 401


def test_get_current_user_payload_rejects_an_expired_token():
    expired = jwt.encode(
        {
            "sub": "officer@example.test",
            "exp": datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(minutes=1),
        },
        security.SECRET_KEY,
        algorithm=security.ALGORITHM,
    )
    with pytest.raises(HTTPException) as excinfo:
        security.get_current_user_payload(_credentials(expired))
    assert excinfo.value.status_code == 401


def test_get_current_user_payload_rejects_a_token_signed_with_a_different_key():
    tampered = jwt.encode(
        {"sub": "officer@example.test",
         "exp": datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(minutes=5)},
        "a-completely-different-secret",
        algorithm=security.ALGORITHM,
    )
    with pytest.raises(HTTPException) as excinfo:
        security.get_current_user_payload(_credentials(tampered))
    assert excinfo.value.status_code == 401


def test_get_current_user_payload_rejects_a_token_with_no_subject():
    no_sub = jwt.encode(
        {"exp": datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(minutes=5)},
        security.SECRET_KEY,
        algorithm=security.ALGORITHM,
    )
    with pytest.raises(HTTPException) as excinfo:
        security.get_current_user_payload(_credentials(no_sub))
    assert excinfo.value.status_code == 401


# ---- role gate ----

def test_require_officer_accepts_an_officer_payload():
    result = security.require_officer({"sub": "x", "role": "officer"})
    assert result["role"] == "officer"


def test_require_officer_rejects_a_non_officer_role():
    with pytest.raises(HTTPException) as excinfo:
        security.require_officer({"sub": "x", "role": "admin"})
    assert excinfo.value.status_code == 403


def test_require_officer_rejects_a_missing_role():
    with pytest.raises(HTTPException) as excinfo:
        security.require_officer({"sub": "x"})
    assert excinfo.value.status_code == 403
