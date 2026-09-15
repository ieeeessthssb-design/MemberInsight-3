import datetime
from typing import List
from pydantic import BaseModel, ConfigDict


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
from pydantic import EmailStr

class UserCreate(BaseModel):
    email: EmailStr
    password: str

class UserLogin(BaseModel):
    email: EmailStr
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