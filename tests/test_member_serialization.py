"""
MemberOut serialization, without a database: the search UI filters on
`engagement_score`, so it must be present and agree with the /score endpoint.
"""
import datetime
import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(REPO_ROOT / "backend"))

from app.models import Member  # noqa: E402
from app.routers.members import _member_to_out  # noqa: E402
from app.scoring import score_member  # noqa: E402


def _member(**overrides):
    fields = dict(
        member_id=1,
        name="Serialization Test",
        join_date=datetime.date(2025, 1, 15),
        year="2nd year",
        specialty="CS",
        events_attended=5,
        committee_roles=1,
        certifications="Cert A;Cert B",
        travel_grant_applications=1,
        last_activity_date=datetime.date.today(),
        skills="Python;SQL",
    )
    fields.update(overrides)
    return Member(**fields)


def test_member_out_includes_engagement_score_matching_score_endpoint():
    member = _member()
    out = _member_to_out(member)
    assert out.engagement_score == score_member(member).final_score
    assert out.certifications == ["Cert A", "Cert B"]


def test_engagement_score_is_floored_not_capped():
    busy = _member(events_attended=40, committee_roles=5)
    assert _member_to_out(busy).engagement_score > 10

    idle = _member(
        events_attended=0, committee_roles=0, certifications=None,
        travel_grant_applications=0, join_date=datetime.date.today(),
        last_activity_date=datetime.date.today() - datetime.timedelta(days=200),
    )
    assert _member_to_out(idle).engagement_score == 0.0
