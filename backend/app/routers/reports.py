import re
from collections import defaultdict

from fastapi import APIRouter, Depends, Query
from fastapi.responses import Response
from sqlalchemy.orm import Session

from .. import models
from ..database import get_db
from ..lists import parse_list as _to_list
from ..security import require_officer
from ..reports import (
    build_monthly_report_pdf,
    build_post_event_report_pdf,
    build_travel_grant_report_pdf,
)

router = APIRouter(prefix="/reports", tags=["reports"])


def _slugify(value: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", value.lower()).strip("-")
    return slug or "report"


def _pdf_response(pdf_bytes: bytes, filename: str) -> Response:
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


def _get_members(db: Session):
    """Build the plain-dict shape the report builders expect, from real DB rows."""
    activity_by_member = defaultdict(list)
    for entry in db.query(models.ActivityLogEntry).all():
        activity_by_member[entry.member_id].append(entry)

    members = []
    # Les membres archives sont exclus, comme partout ailleurs en lecture :
    # un rapport PDF qui les compterait contredirait le tableau de bord.
    for member in db.query(models.Member).filter(models.NOT_ARCHIVED).all():
        entries = activity_by_member.get(member.member_id, [])
        events_attended = [
            {"event_name": e.name, "date": e.date.isoformat()}
            for e in entries if e.activity_type == "event"
        ]
        travel_grant_applications = [
            {"grant_name": e.name, "date": e.date.isoformat(), "status": e.status}
            for e in entries if e.activity_type == "grant_application"
        ]
        members.append({
            "member_id": member.member_id,
            "name": member.name,
            "year": member.year,
            "specialty": member.specialty,
            "join_date": member.join_date.isoformat() if member.join_date else None,
            "last_activity_date": member.last_activity_date.isoformat() if member.last_activity_date else None,
            "skills": _to_list(member.skills),
            "engagement_score": member.engagement_score,
            "certifications": _to_list(member.certifications),
            "events_attended": events_attended,
            "travel_grant_applications": travel_grant_applications,
        })
    return members


@router.get("/monthly")
def get_monthly_report(
    year: int = Query(..., ge=2000, le=2100),
    month: int = Query(..., ge=1, le=12),
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_officer),
):
    pdf_bytes = build_monthly_report_pdf(_get_members(db), year, month)
    filename = f"memberinsight-monthly-{year:04d}-{month:02d}.pdf"
    return _pdf_response(pdf_bytes, filename)


@router.get("/post-event")
def get_post_event_report(
    event_name: str = Query(..., min_length=1),
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_officer),
):
    pdf_bytes = build_post_event_report_pdf(_get_members(db), event_name)
    filename = f"memberinsight-event-{_slugify(event_name)}.pdf"
    return _pdf_response(pdf_bytes, filename)


@router.get("/travel-grant")
def get_travel_grant_report(
    grant_name: str = Query(..., min_length=1),
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_officer),
):
    pdf_bytes = build_travel_grant_report_pdf(_get_members(db), grant_name)
    filename = f"memberinsight-grant-{_slugify(grant_name)}.pdf"
    return _pdf_response(pdf_bytes, filename)