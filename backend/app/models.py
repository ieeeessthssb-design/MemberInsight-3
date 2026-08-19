from sqlalchemy import Column, Integer, String, Date
from .database import Base

class Member(Base):
    __tablename__ = "members"

    member_id = Column(Integer, primary_key=True)
    name = Column(String(100), nullable=False)
    join_date = Column(Date, nullable=False)
    year = Column(String(20))
    specialty = Column(String(50))
    events_attended = Column(Integer, default=0)
    committee_roles = Column(Integer, default=0)
    certifications = Column(String)
    travel_grant_applications = Column(Integer, default=0)
    last_activity_date = Column(Date)
    skills = Column(String)