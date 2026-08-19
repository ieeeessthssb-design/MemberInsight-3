from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from .. import models, schemas
from ..database import get_db
from ..scoring import compute_engagement_score

router = APIRouter(prefix="/members", tags=["members"])


def _to_list(text: str | None) -> list[str]:
    """Convertit 'IEEE-101;PMP' en ['IEEE-101', 'PMP']."""
    if not text:
        return []
    return [item.strip() for item in text.split(";") if item.strip()]


def _member_to_out(member: models.Member) -> schemas.MemberOut:
    data = schemas.MemberOut.model_validate(member)
    data.certifications = _to_list(member.certifications)
    data.skills = _to_list(member.skills)
    return data


@router.get("", response_model=list[schemas.MemberOut])
def list_members(db: Session = Depends(get_db)):
    """List all members."""
    members = db.query(models.Member).all()
    return [_member_to_out(m) for m in members]


@router.get("/{member_id}", response_model=schemas.MemberOut)
def get_member(member_id: int, db: Session = Depends(get_db)):
    member = db.query(models.Member).filter(
        models.Member.member_id == member_id
    ).first()
    if member is None:
        raise HTTPException(status_code=404, detail="Member not found")
    return _member_to_out(member)


@router.get("/{member_id}/score", response_model=schemas.MemberScoreOut)
def get_member_score(member_id: int, db: Session = Depends(get_db)):
    member = db.query(models.Member).filter(
        models.Member.member_id == member_id
    ).first()
    if member is None:
        raise HTTPException(status_code=404, detail="Member not found")

    result = compute_engagement_score(
        events_attended=member.events_attended,
        committee_roles=member.committee_roles,
        certifications=member.certifications,
        travel_grant_applications=member.travel_grant_applications,
        join_date=member.join_date,
        last_activity_date=member.last_activity_date,
    )
    return schemas.MemberScoreOut(
        member_id=member.member_id,
        score=result.capped_score,
        breakdown=schemas.ScoreBreakdown(
            events_points=result.events_points,
            committee_points=result.committee_points,
            certification_points=result.certification_points,
            travel_grant_points=result.travel_grant_points,
            seniority_points=result.seniority_points,
            inactivity_penalty=result.inactivity_penalty,
            raw_total=result.raw_total,
            capped_score=result.capped_score,
        ),
    )