import datetime

from pydantic import BaseModel

class StatsOverview(BaseModel):
    total_members: int
    active_members: int
    inactive_members: int
    active_rate: float
    # Mean of the live (uncapped) engagement scores; 0.0 when there are no members.
    average_engagement_score: float

class CategoryCount(BaseModel):
    # Reused for by-year, by-specialty and skills
    label: str
    count: int
    percentage: float

class MonthlyTrendPoint(BaseModel):
    month: datetime.date   # First day of the month
    joined: int            # Number of members who joined in that month
    cumulative: int        # Running total of members up to that month

