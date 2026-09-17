from sqlalchemy import Boolean, Column, Date, Float, Integer, String
from .database import Base
from sqlalchemy import ForeignKey
from sqlalchemy.orm import relationship


class ActivityLogEntry(Base):
    __tablename__ = "activity_log"

    id = Column(Integer, primary_key=True)
    member_id = Column(Integer, ForeignKey("members.member_id"), nullable=False)
    activity_type = Column(String(30), nullable=False)  # "event" | "certification" | "grant_application"
    name = Column(String(200), nullable=False)
    date = Column(Date, nullable=False)
    status = Column(String(20), nullable=True)  # only used for grant_application

    member = relationship("Member", backref="activity_log")

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    role = Column(String(20), default="officer", nullable=False)
    position = Column(String(20), nullable=True)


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
    cert_count = Column(Integer, default=0)
    travel_grant_applications = Column(Integer, default=0)
    last_activity_date = Column(Date)
    skills = Column(String)
    skills_count = Column(Integer, default=0)
    is_inactive = Column(Boolean, default=False)
    days_in_branch = Column(Integer)
    semesters_in_branch = Column(Integer)
    raw_score = Column(Float)
    engagement_score = Column(Float)
