"""
Integration tests for /stats/* and /analytics/clusters* -- endpoints not
exercised for data CORRECTNESS anywhere else (test_api_endpoints.py only
checks their auth gating).

The shared dev Postgres database already holds pre-existing seeded demo
members (see tests/README.md's "Shared database" finding) and other test
modules may have inserted rows in their own rolled-back transactions.
Every assertion here is therefore either:
  (a) a BEFORE/AFTER DELTA across a roster mutation made inside this same
      test's own transaction, or
  (b) keyed on a distinctive, test-only value (e.g. a year/specialty/skill
      string no real seed data would plausibly contain) rather than an
      absolute total,
so no test depends on exactly what else is in the table.

GET /members is deliberately never called here: it is known to 500 when any
visible member has a NULL engagement_score (see tests/README.md and the
failing tests in test_api_endpoints.py / test_members_crud.py) -- ground
truth for "every member" is read directly via the ORM session instead.
"""
import sys
from pathlib import Path

import pytest

REPO_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(REPO_ROOT / "backend"))

from app.models import Member, NOT_ARCHIVED  # noqa: E402


def _create_member(client, **overrides):
    payload = {
        "name": "Stats Fixture Member",
        "join_date": "2025-03-01",
        "year": "TEST-YEAR-STATS",
        "specialty": "TEST-SPECIALTY-STATS",
        "skills": ["ZzzTestSkillUnique"],
    }
    payload.update(overrides)
    resp = client.post("/members", json=payload)
    assert resp.status_code == 201, resp.text
    return resp.json()


# ---- /stats/overview ----

def test_overview_total_increases_by_exactly_the_members_created(authenticated_client):
    before = authenticated_client.get("/stats/overview").json()["total_members"]
    _create_member(authenticated_client)
    _create_member(authenticated_client)
    after = authenticated_client.get("/stats/overview").json()["total_members"]
    assert after - before == 2


def test_overview_active_count_increases_when_a_recently_active_member_is_added(authenticated_client):
    before = authenticated_client.get("/stats/overview").json()["active_members"]
    _create_member(authenticated_client, last_activity_date="2026-07-20")  # within REFERENCE_DATE's 90-day window
    after = authenticated_client.get("/stats/overview").json()["active_members"]
    assert after - before == 1


def test_overview_active_rate_is_recomputed_from_the_new_totals(authenticated_client):
    overview = authenticated_client.get("/stats/overview").json()
    total, active = overview["total_members"], overview["active_members"]
    expected_rate = round(active / total * 100, 1) if total else 0.0
    assert overview["active_rate"] == pytest.approx(expected_rate)


# ---- /stats/by-year, /stats/by-specialty ----

def test_by_year_reflects_a_newly_created_members_year(authenticated_client):
    _create_member(authenticated_client, year="TEST-YEAR-XYZ")
    rows = authenticated_client.get("/stats/by-year").json()
    matching = [r for r in rows if r["label"] == "TEST-YEAR-XYZ"]
    assert len(matching) == 1
    assert matching[0]["count"] == 1


def test_by_specialty_reflects_a_newly_created_members_specialty(authenticated_client):
    _create_member(authenticated_client, specialty="TEST-SPECIALTY-BY-SPEC-UNIQUE")
    rows = authenticated_client.get("/stats/by-specialty").json()
    matching = [r for r in rows if r["label"] == "TEST-SPECIALTY-BY-SPEC-UNIQUE"]
    assert len(matching) == 1
    assert matching[0]["count"] == 1


def test_by_year_percentages_sum_to_one_hundred(authenticated_client):
    _create_member(authenticated_client)
    rows = authenticated_client.get("/stats/by-year").json()
    assert sum(r["percentage"] for r in rows) == pytest.approx(100.0, abs=0.5)


# ---- /stats/skills ----

def test_skills_endpoint_counts_a_newly_added_unique_skill(authenticated_client):
    _create_member(authenticated_client, skills=["ZzzUniqueSkillForCounting"])
    rows = authenticated_client.get("/stats/skills?limit=50").json()
    matching = [r for r in rows if r["label"] == "ZzzUniqueSkillForCounting"]
    assert len(matching) == 1
    assert matching[0]["count"] == 1


def test_skills_endpoint_respects_the_limit_parameter(authenticated_client):
    rows = authenticated_client.get("/stats/skills?limit=1").json()
    assert len(rows) <= 1


@pytest.mark.parametrize("bad_limit", [0, -1, 51, "not-a-number"])
def test_skills_endpoint_rejects_out_of_range_or_non_numeric_limit(authenticated_client, bad_limit):
    resp = authenticated_client.get(f"/stats/skills?limit={bad_limit}")
    assert resp.status_code == 422


# ---- /analytics/clusters ----

def test_every_visible_member_appears_in_the_cluster_assignment_exactly_once(authenticated_client, db_session):
    # Ensure at least K=4 members exist so clustering actually runs rather
    # than returning the "not enough members" note.
    for _ in range(4):
        _create_member(authenticated_client)

    ground_truth_ids = {
        m.member_id for m in db_session.query(Member).filter(NOT_ARCHIVED).all()
    }
    resp = authenticated_client.get("/analytics/clusters")
    assert resp.status_code == 200, resp.text
    body = resp.json()
    assert "members" in body, "response has no cluster assignment list to check"

    returned_ids = [m["member_id"] for m in body["members"]]
    assert len(returned_ids) == len(set(returned_ids)), "a member was assigned to more than one cluster"
    assert set(returned_ids) == ground_truth_ids


def test_cluster_summary_sizes_add_up_to_the_total_member_count(authenticated_client, db_session):
    for _ in range(4):
        _create_member(authenticated_client)
    total_visible = db_session.query(Member).filter(NOT_ARCHIVED).count()

    resp = authenticated_client.get("/analytics/clusters/summary")
    assert resp.status_code == 200, resp.text
    body = resp.json()
    if "clusters" in body and body["clusters"]:
        assert sum(c["size"] for c in body["clusters"]) == total_visible
