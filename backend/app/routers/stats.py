from fastapi import APIRouter

router = APIRouter(prefix="/stats", tags=["Stats"])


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

