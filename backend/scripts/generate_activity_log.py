import random
from datetime import date, timedelta

import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.database import SessionLocal, engine, Base
from app.models import Member, ActivityLogEntry

Base.metadata.create_all(bind=engine)  # ensures activity_log table exists before we query it

random.seed(42)
EVENT_NAMES = ["IEEE Day 2026", "Hackathon Fevrier", "Robotics Workshop", "Career Fair 2026", "Demo Day"]

db = SessionLocal()
members = db.query(Member).all()

db.query(ActivityLogEntry).delete()

for m in members:
    n_events = random.randint(0, 8)
    for _ in range(n_events):
        days_ago = random.randint(0, 600)
        db.add(ActivityLogEntry(
            member_id=m.member_id,
            activity_type="event",
            name=random.choice(EVENT_NAMES),
            date=date.today() - timedelta(days=days_ago),
        ))

db.commit()
print(f"Generated activity log for {len(members)} members")