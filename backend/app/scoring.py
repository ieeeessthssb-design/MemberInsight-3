import datetime
from dataclasses import dataclass

INACTIVITY_THRESHOLD_DAYS = 90       # confirmé par le notebook
SEMESTER_LENGTH_DAYS = 182            # confirmé par le notebook
SCORE_FLOOR = 0.0

CERT_SEPARATOR = ";"  # ⚠️ à confirmer — notebook utilise ';', pas ','


def _parse_list(text: str | None) -> list[str]:
    """Convertit 'IEEE-101; PMP' en ['IEEE-101', 'PMP']."""
    if not text or not text.strip():
        return []
    return [item.strip() for item in text.split(CERT_SEPARATOR) if item.strip()]


@dataclass
class ScoreResult:
    events_points: float
    committee_points: float
    certification_points: float
    travel_grant_points: float
    seniority_points: float
    inactivity_penalty: float
    raw_total: float
    final_score: float


def compute_engagement_score(
    events_attended: int,
    committee_roles: int,
    certifications: str | None,
    travel_grant_applications: int,
    join_date: datetime.date,
    last_activity_date: datetime.date | None,
    reference_date: datetime.date | None = None,
) -> ScoreResult:
    reference_date = reference_date or datetime.date.today()

    events_points = events_attended * 1.0
    committee_points = committee_roles * 2.0

    certs_list = _parse_list(certifications)
    certification_points = len(certs_list) * 1.5

    travel_grant_points = travel_grant_applications * 1.0

    days_since_join = (reference_date - join_date).days
    whole_semesters = max(0, days_since_join // SEMESTER_LENGTH_DAYS)
    seniority_points = whole_semesters * 0.5

    if last_activity_date is not None:
        days_inactive = (reference_date - last_activity_date).days
        inactivity_penalty = -1.0 if days_inactive > INACTIVITY_THRESHOLD_DAYS else 0.0
    else:
        inactivity_penalty = 0.0

    raw_total = (
        events_points + committee_points + certification_points
        + travel_grant_points + seniority_points + inactivity_penalty
    )
    final_score = max(SCORE_FLOOR, raw_total)  # floor only -- no upper ceiling

    return ScoreResult(
        events_points=events_points,
        committee_points=committee_points,
        certification_points=certification_points,
        travel_grant_points=travel_grant_points,
        seniority_points=seniority_points,
        inactivity_penalty=inactivity_penalty,
        raw_total=raw_total,
        final_score=final_score,
    )


def score_member(member, reference_date: datetime.date | None = None) -> ScoreResult:
    """Score a Member row (or anything exposing the same attributes)."""
    return compute_engagement_score(
        events_attended=member.events_attended,
        committee_roles=member.committee_roles,
        certifications=member.certifications,
        travel_grant_applications=member.travel_grant_applications,
        join_date=member.join_date,
        last_activity_date=member.last_activity_date,
        reference_date=reference_date,
    )
