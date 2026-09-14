import datetime
from typing import Annotated, List

from pydantic import AfterValidator, BaseModel, ConfigDict, EmailStr, Field

MIN_PASSWORD_LENGTH = 8
# bcrypt only considers the first 72 bytes of a password and silently ignores the
# rest, so cap the input rather than let two different long passwords collide.
MAX_PASSWORD_LENGTH = 72


def _normalize_email(value: str) -> str:
    """Emails are case-insensitive in practice; store and compare one canonical form."""
    return value.strip().lower()


NormalizedEmail = Annotated[EmailStr, AfterValidator(_normalize_email)]


class UserCreate(BaseModel):
    email: NormalizedEmail
    password: str = Field(min_length=MIN_PASSWORD_LENGTH, max_length=MAX_PASSWORD_LENGTH)
    # Shared officer signup code; checked in the /auth/signup route, not here,
    # so a missing/wrong code is a 403 rather than a 422 that would reveal the
    # field even exists.
    signup_code: str = ""


class UserLogin(BaseModel):
    # No length bounds here: login must accept whatever was previously set and
    # simply fail authentication, rather than leak the current password policy.
    email: NormalizedEmail
    password: str


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    email: str
    role: str
    position: str | None = None


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


class MemberOut(BaseModel):
    """Response shape for GET /members and GET /members/{id}."""
    model_config = ConfigDict(from_attributes=True)

    member_id: int
    name: str
    join_date: datetime.date
    year: str | None
    specialty: str | None
    events_attended: int
    committee_roles: int
    certifications: List[str]
    travel_grant_applications: int
    last_activity_date: datetime.date | None
    skills: List[str]
    engagement_score: float


class ScoreBreakdown(BaseModel):
    events_points: float
    committee_points: float
    certification_points: float
    travel_grant_points: float
    seniority_points: float
    inactivity_penalty: float
    raw_total: float
    final_score: float


class MemberScoreOut(BaseModel):
    member_id: int
    score: float
    breakdown: ScoreBreakdown
