from fastapi import APIRouter

router = APIRouter(prefix="/members", tags=["Members"])

@router.get("/")
def list_members():
    """Placeholder — will return the list of all members in Sprint 2."""
    return {"message": "Members endpoint — not yet implemented", "data": []}


@router.get("/{member_id}")
def get_member(member_id: int):
    """Placeholder — will return one member by ID in Sprint 2."""
    return {"message": f"Member {member_id} — not yet implemented", "data": None}