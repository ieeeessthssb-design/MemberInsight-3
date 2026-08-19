import datetime
from collections import Counter
from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session
from .. import models, schemas
from ..database import get_db
from ..scoring import INACTIVITY_THRESHOLD_DAYS

router = APIRouter(prefix="/stats", tags=["stats"])


@router.get("/overview", response_model=schemas.StatsOverview)
def stats_overview(db: Session = Depends(get_db)):
    total = db.query(func.count(models.Member.member_id)).scalar() or 0
    cutoff = datetime.date.today() - datetime.timedelta(days=INACTIVITY_THRESHOLD_DAYS)
    active = (
        db.query(func.count(models.Member.member_id))
        .filter(models.Member.last_activity_date >= cutoff)
        .scalar()
        or 0
    )
    return schemas.StatsOverview(
        total_members=total,
        active_members=active,
        inactive_members=total - active,
    )


@router.get("/by-year", response_model=list[schemas.YearBreakdown])
def stats_by_year(db: Session = Depends(get_db)):
    rows = (
        db.query(models.Member.year, func.count(models.Member.member_id))
        .group_by(models.Member.year)
        .order_by(models.Member.year)
        .all()
    )
    return [schemas.YearBreakdown(year=year, count=count) for year, count in rows]


@router.get("/monthly-trend")
async def get_monthly_trend():
    """
    Return monthly membership trend data.
    Shows cumulative members and new joins per month.
    """
    # مؤقتاً: بيانات تجريبية
    # لاحقاً: ستجلب من قاعدة البيانات
    return [
        {"month": "2024-10", "joined": 12, "cumulative": 12},
        {"month": "2024-11", "joined": 8, "cumulative": 20},
        {"month": "2024-12", "joined": 0, "cumulative": 20},
        {"month": "2025-01", "joined": 5, "cumulative": 25},
        {"month": "2025-02", "joined": 0, "cumulative": 25},
        {"month": "2025-03", "joined": 11, "cumulative": 36},
        {"month": "2025-04", "joined": 9, "cumulative": 45},
    ]


@router.get("/by-specialty", response_model=list[schemas.SpecialtyBreakdown])
def stats_by_specialty(db: Session = Depends(get_db)):
    rows = (
        db.query(models.Member.specialty, func.count(models.Member.member_id))
        .group_by(models.Member.specialty)
        .order_by(models.Member.specialty)
        .all()
    )
    return [schemas.SpecialtyBreakdown(specialty=s, count=c) for s, c in rows]


@router.get("/skills", response_model=list[schemas.SkillCount])
def stats_skills(db: Session = Depends(get_db)):
    """Top skills, most represented first."""
    all_skills = db.query(models.Member.skills).all()
    counter = Counter()
    for (skills_text,) in all_skills:
        items = [s.strip() for s in (skills_text or "").split(";") if s.strip()]
        counter.update(items)
    return [
        schemas.SkillCount(skill=skill, count=count)
        for skill, count in counter.most_common()
    ]
