import datetime
from collections import Counter

from fastapi import APIRouter, Depends, Query
from sqlalchemy import func, text
from sqlalchemy.orm import Session

from ..database import get_db
from ..lists import parse_list as _split
from ..scoring import INACTIVITY_THRESHOLD_DAYS, REFERENCE_DATE
from ..stats_schemas import StatsOverview, CategoryCount, MonthlyTrendPoint
from ..models import NOT_ARCHIVED, Member
from ..security import require_officer

# Guard the whole router: these endpoints serve the same member data as /members,
# so any endpoint added here is officer-only by default rather than by memory.
router = APIRouter(
    prefix="/stats",
    tags=["stats"],
    dependencies=[Depends(require_officer)],
)

def _pct(part: int, whole: int) -> float:
    return round(part / whole * 100, 1) if whole else 0.0


# Le filtre `is_archived` est re-ecrit a la main ici : cette requete est du SQL
# brut (generate_series est specifique a Postgres), donc elle ne peut pas
# reutiliser models.NOT_ARCHIVED comme les requetes ORM du reste du fichier.
MONTHLY_TREND_SQL = text("""
WITH visible AS (
    SELECT join_date FROM members WHERE is_archived = FALSE
),
bounds AS (
    SELECT date_trunc('month', MIN(join_date))::date AS first_month,
           date_trunc('month', MAX(join_date))::date AS last_month
    FROM visible
),
months AS (
    SELECT generate_series(first_month, last_month, interval '1 month')::date AS month
    FROM bounds
),
joins_per_month AS (
    SELECT date_trunc('month', join_date)::date AS month, COUNT(*) AS joined
    FROM visible GROUP BY 1
)
SELECT m.month,
       COALESCE(j.joined, 0) AS joined,
       SUM(COALESCE(j.joined, 0)) OVER (ORDER BY m.month) AS cumulative
FROM months m
LEFT JOIN joins_per_month j ON j.month = m.month
ORDER BY m.month
""")


@router.get("/overview", response_model=StatsOverview)
def overview(db: Session = Depends(get_db)):
    total = db.query(func.count(Member.member_id)).filter(NOT_ARCHIVED).scalar() or 0
    # Same rule as the score's inactivity penalty: inactive means more than
    # INACTIVITY_THRESHOLD_DAYS before the shared reference date.
    cutoff = REFERENCE_DATE - datetime.timedelta(days=INACTIVITY_THRESHOLD_DAYS)
    active = (
        db.query(func.count(Member.member_id))
        .filter(NOT_ARCHIVED, Member.last_activity_date >= cutoff)
        .scalar() or 0
    )
    return StatsOverview(
        total_members=total,
        active_members=active,
        inactive_members=total - active,
        active_rate=_pct(active, total),
        reference_date=REFERENCE_DATE,
    )


def _grouped(db: Session, column) -> list[CategoryCount]:
    """Shared helper: count rows per distinct value of `column`, with percentages."""
    rows = (
        db.query(column, func.count(Member.member_id))
        .filter(NOT_ARCHIVED)
        .group_by(column).order_by(column).all()
    )
    total = sum(c for _, c in rows)
    return [CategoryCount(label=str(v), count=c, percentage=_pct(c, total))
            for v, c in rows]


@router.get("/by-year", response_model=list[CategoryCount])
def by_year(db: Session = Depends(get_db)):
    return _grouped(db, Member.year)


@router.get("/by-specialty", response_model=list[CategoryCount])
def by_specialty(db: Session = Depends(get_db)):
    return _grouped(db, Member.specialty)


@router.get("/skills", response_model=list[CategoryCount])
def skills(limit: int = Query(10, ge=1, le=50), db: Session = Depends(get_db)):
    """Top skills. Aggregated in Python because skills is a separated text column."""
    counter = Counter()
    for (skills_text,) in db.query(Member.skills).filter(NOT_ARCHIVED).all():
        counter.update(_split(skills_text))
    total = sum(counter.values())
    return [CategoryCount(label=s, count=c, percentage=_pct(c, total))
            for s, c in counter.most_common(limit)]


@router.get("/monthly-trend", response_model=list[MonthlyTrendPoint])
def monthly_trend(db: Session = Depends(get_db)):
    """Members joined per month plus running total, with empty months filled in."""
    if not db.query(Member.member_id).filter(NOT_ARCHIVED).first():
        return []
    rows = db.execute(MONTHLY_TREND_SQL).fetchall()
    return [MonthlyTrendPoint(month=m, joined=j, cumulative=c) for m, j, c in rows]
