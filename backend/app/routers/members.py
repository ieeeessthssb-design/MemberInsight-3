from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from .. import models, schemas
from ..database import get_db
from ..scoring import score_member
from ..security import require_officer

router = APIRouter(prefix="/members", tags=["members"])


def _to_list(text: str | None) -> list[str]:
    """Convertit 'IEEE-101;PMP' en ['IEEE-101', 'PMP']; NULL ou '' -> []."""
    if not text:
        return []
    return [item.strip() for item in text.split(";") if item.strip()]


def _member_to_out(member: models.Member) -> schemas.MemberOut:
    """Le stockage garde certifications/skills en texte separe par ';'.
    On les convertit en listes AVANT la validation, sinon Pydantic rejette
    une str la ou MemberOut attend List[str]."""
    data = {col.name: getattr(member, col.name)
            for col in models.Member.__table__.columns}
    data["certifications"] = _to_list(member.certifications)
    data["skills"] = _to_list(member.skills)
    data["engagement_score"] = score_member(member).final_score
    return schemas.MemberOut.model_validate(data)


@router.get("", response_model=list[schemas.MemberOut])
def list_members(db: Session = Depends(get_db), current_user: dict = Depends(require_officer)):
    """List all members."""
    members = db.query(models.Member).all()
    return [_member_to_out(m) for m in members]


@router.get("/{member_id}", response_model=schemas.MemberOut)
def get_member(member_id: int, db: Session = Depends(get_db), current_user: dict = Depends(require_officer)):
    member = db.query(models.Member).filter(
        models.Member.member_id == member_id
    ).first()
    if member is None:
        raise HTTPException(status_code=404, detail="Member not found")
    return _member_to_out(member)


@router.get("/{member_id}/score", response_model=schemas.MemberScoreOut)
def get_member_score(member_id: int, db: Session = Depends(get_db), current_user: dict = Depends(require_officer)):
    member = db.query(models.Member).filter(
        models.Member.member_id == member_id
    ).first()
    if member is None:
        raise HTTPException(status_code=404, detail="Member not found")

    result = score_member(member)
    return schemas.MemberScoreOut(
        member_id=member.member_id,
        score=result.final_score,
        breakdown=schemas.ScoreBreakdown(
            events_points=result.events_points,
            committee_points=result.committee_points,
            certification_points=result.certification_points,
            travel_grant_points=result.travel_grant_points,
            seniority_points=result.seniority_points,
            inactivity_penalty=result.inactivity_penalty,
            raw_total=result.raw_total,
            final_score=result.final_score,
        ),
    )
