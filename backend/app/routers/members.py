from fastapi import APIRouter, Depends
from ..security import require_officer

router = APIRouter(prefix="/members", tags=["Members"])

@router.get("/")
def list_members(current_user: dict = Depends(require_officer)):
    """Placeholder — will return the list of all members in Sprint 2."""
    return {"message": "Members endpoint — not yet implemented", "data": []}


@router.get("/{member_id}")
def get_member(member_id: int, current_user: dict = Depends(require_officer)):
    """Placeholder — will return one member by ID in Sprint 2."""
    return {"message": f"Member {member_id} — not yet implemented", "data": None}