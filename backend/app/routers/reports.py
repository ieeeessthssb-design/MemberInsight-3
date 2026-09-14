import re
from fastapi import APIRouter, Depends, Query
from fastapi.responses import Response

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


def _get_members():
    # TODO: replace with the real member data source once available
    # (Postgres via the members router, or data/members.json)
    from ..mock_members import MOCK_MEMBERS
    return MOCK_MEMBERS


@router.get("/monthly")
def get_monthly_report(
    year: int = Query(..., ge=2000, le=2100),
    month: int = Query(..., ge=1, le=12),
    current_user: dict = Depends(require_officer),
):
    pdf_bytes = build_monthly_report_pdf(_get_members(), year, month)
    filename = f"memberinsight-monthly-{year:04d}-{month:02d}.pdf"
    return _pdf_response(pdf_bytes, filename)


@router.get("/post-event")
def get_post_event_report(
    event_name: str = Query(..., min_length=1),
    current_user: dict = Depends(require_officer),
):
    pdf_bytes = build_post_event_report_pdf(_get_members(), event_name)
    filename = f"memberinsight-event-{_slugify(event_name)}.pdf"
    return _pdf_response(pdf_bytes, filename)


@router.get("/travel-grant")
def get_travel_grant_report(
    grant_name: str = Query(..., min_length=1),
    current_user: dict = Depends(require_officer),
):
    pdf_bytes = build_travel_grant_report_pdf(_get_members(), grant_name)
    filename = f"memberinsight-grant-{_slugify(grant_name)}.pdf"
    return _pdf_response(pdf_bytes, filename)