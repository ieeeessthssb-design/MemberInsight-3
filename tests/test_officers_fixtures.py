"""Example tests demonstrating the use of test officer fixtures.

These fixtures make it easy to set up authenticated test clients for testing
protected endpoints without needing to manually create users or tokens.
"""
import sys
from pathlib import Path

from jose import jwt

REPO_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(REPO_ROOT / "backend"))

from app import security  # noqa: E402


def _decode(bearer_header: str) -> dict:
    token = bearer_header.removeprefix("Bearer ")
    return jwt.decode(token, security.SECRET_KEY, algorithms=[security.ALGORITHM])


def test_authenticated_client_has_officer_token(authenticated_client, test_officer):
    """The original version of this test asserted that the officer's
    plaintext email is a substring of the Authorization header -- but that
    header holds a base64url-encoded, HMAC-signed JWT, so the raw email
    string never appears in it verbatim. That assertion could never pass
    regardless of correctness. Fixed to decode the token and check its
    claims, which is what the test actually intended to verify."""
    payload = _decode(authenticated_client.headers["Authorization"])
    assert payload["sub"] == test_officer["email"]
    assert payload["role"] == "officer"


def test_admin_client_has_admin_token(admin_client, test_admin):
    """See test_authenticated_client_has_officer_token's docstring: same
    fix, same reason."""
    payload = _decode(admin_client.headers["Authorization"])
    assert payload["sub"] == test_admin["email"]
    assert payload["role"] == "admin"


def test_test_officer_fixture_contains_required_fields(test_officer):
    """Verify test_officer fixture structure."""
    assert "user" in test_officer
    assert "email" in test_officer
    assert "password" in test_officer
    assert "token" in test_officer
    assert test_officer["user"].role == "officer"


def test_test_admin_fixture_contains_required_fields(test_admin):
    """Verify test_admin fixture structure."""
    assert "user" in test_admin
    assert "email" in test_admin
    assert "password" in test_admin
    assert "token" in test_admin
    assert test_admin["user"].role == "admin"


def test_anon_client_has_no_auth(anon_client):
    """Verify anon_client fixture has no authorization header."""
    assert "Authorization" not in anon_client.headers
