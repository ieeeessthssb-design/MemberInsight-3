from fastapi import APIRouter, Depends

from ..security import require_officer

# Guard the whole router: these endpoints serve the same member data as /members,
# so any endpoint added here is officer-only by default rather than by memory.
router = APIRouter(
    prefix="/stats",
    tags=["Stats"],
    dependencies=[Depends(require_officer)],
)


@router.get("/overview")
def stats_overview():
    """Placeholder — total and active member counts (Sprint 2)."""
    return {"message": "Stats overview — not yet implemented", "data": {}}


@router.get("/by-year")
def stats_by_year():
    """Placeholder — member counts grouped by year (Sprint 2)."""
    return {"message": "Stats by year — not yet implemented", "data": {}}


@router.get("/by-specialty")
def stats_by_specialty():
    """Placeholder — member counts grouped by specialty (Sprint 2)."""
    return {"message": "Stats by specialty — not yet implemented", "data": {}}
