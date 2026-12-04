import datetime

from pydantic import BaseModel

class StatsOverview(BaseModel):
    total_members: int
    active_members: int
    inactive_members: int
    active_rate: float
    reference_date: datetime.date  # "Active" is measured as of this date

class CategoryCount(BaseModel):
    # Reused for by-year, by-specialty and skills
    label: str
    count: int
    percentage: float

class MonthlyTrendPoint(BaseModel):
    month: datetime.date   # First day of the month
    joined: int            # Number of members who joined in that month
    cumulative: int        # Running total of members up to that month

