"""
Integration tests required unconditionally by Section 6 ("Integration
layer, always"):
  - CORS behaves as intended for an allowed origin and a disallowed one.
  - Error responses do not leak stack traces, internal paths, or the
    structure of an underlying query.

backend/app/main.py configures CORSMiddleware with a single hardcoded
allowed origin, http://localhost:5173 (see docs/constants.md).
"""
import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(REPO_ROOT / "backend"))


ALLOWED_ORIGIN = "http://localhost:5173"
DISALLOWED_ORIGIN = "http://evil.example.com"


def test_cors_reflects_the_allowed_origin(anon_client):
    resp = anon_client.get("/health", headers={"Origin": ALLOWED_ORIGIN})
    assert resp.headers.get("access-control-allow-origin") == ALLOWED_ORIGIN


def test_cors_does_not_reflect_a_disallowed_origin(anon_client):
    resp = anon_client.get("/health", headers={"Origin": DISALLOWED_ORIGIN})
    assert resp.headers.get("access-control-allow-origin") != DISALLOWED_ORIGIN
    assert "access-control-allow-origin" not in resp.headers


def test_cors_preflight_allows_the_configured_origin(anon_client):
    resp = anon_client.options(
        "/members",
        headers={
            "Origin": ALLOWED_ORIGIN,
            "Access-Control-Request-Method": "GET",
        },
    )
    assert resp.headers.get("access-control-allow-origin") == ALLOWED_ORIGIN


def test_cors_preflight_rejects_a_disallowed_origin(anon_client):
    resp = anon_client.options(
        "/members",
        headers={
            "Origin": DISALLOWED_ORIGIN,
            "Access-Control-Request-Method": "GET",
        },
    )
    assert resp.headers.get("access-control-allow-origin") != DISALLOWED_ORIGIN


# ---- error responses do not leak internals ----

def _assert_no_leakage(body_text: str) -> None:
    lowered = body_text.lower()
    assert "traceback" not in lowered
    assert "/home/" not in body_text
    assert str(REPO_ROOT) not in body_text
    assert "site-packages" not in lowered
    assert "select " not in lowered  # no raw SQL text
    assert "psycopg2" not in lowered
    assert "sqlalchemy" not in lowered


def test_404_response_does_not_leak_internals(authenticated_client):
    resp = authenticated_client.get("/members/999999999")
    assert resp.status_code == 404
    _assert_no_leakage(resp.text)
    assert set(resp.json().keys()) <= {"detail"}


def test_422_validation_error_does_not_leak_internals(authenticated_client):
    resp = authenticated_client.post("/members", json={"join_date": "not-a-date"})
    assert resp.status_code == 422
    _assert_no_leakage(resp.text)


def test_a_real_server_error_does_not_leak_a_traceback(authenticated_client, db_session):
    """GET /members 500s whenever a visible member has a NULL
    engagement_score (see tests/README.md's confirmed-defects list):
    schemas.MemberOut declares engagement_score as a non-Optional float,
    but the column is nullable and rows without a score exist. Reproduced
    here deterministically, inside this test's own rolled-back
    transaction, rather than relying on the shared dev database happening
    to contain such a row. Even a genuine unhandled exception must not
    leak a traceback or a file path to the client."""
    from app.models import Member
    import datetime

    member = Member(
        name="Null Score Fixture",
        join_date=datetime.date(2025, 1, 1),
        engagement_score=None,
        raw_score=None,
    )
    db_session.add(member)
    db_session.flush()

    resp = authenticated_client.get("/members")
    assert resp.status_code == 500, (
        "expected the known NULL-engagement_score defect to reproduce; if this "
        "now returns 200, backend/app/schemas.py's MemberOut.engagement_score "
        "has been made Optional (or the column is no longer nullable) -- "
        "update this test and DOCS_STATUS.md to reflect the fix."
    )
    _assert_no_leakage(resp.text)
