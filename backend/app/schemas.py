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


class ScoreBreakdown(BaseModel):
    events_points: float
    committee_points: float
    certification_points: float
    travel_grant_points: float
    seniority_points: float
    inactivity_penalty: float
    raw_total: float
    capped_score: float


class MemberScoreOut(BaseModel):
    member_id: int
    score: float
    breakdown: ScoreBreakdown


class StatsOverview(BaseModel):
    total_members: int
    active_members: int
    inactive_members: int


class YearBreakdown(BaseModel):
    year: str
    count: int


class SpecialtyBreakdown(BaseModel):
    specialty: str
    count: int


class SkillCount(BaseModel):
    skill: str
    count: int