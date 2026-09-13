"""Seed the `members` table from the scored member CSV on first startup.

This runs automatically from `main.py` every time the backend starts
(including inside the Docker container). It is idempotent: if the
`members` table already has rows, seeding is skipped, so restarting the
backend or rebuilding the container never duplicates or overwrites data.
"""
import ast
from pathlib import Path

import pandas as pd

from .database import SessionLocal
from .models import Member

REPO_ROOT = Path(__file__).resolve().parents[2]
SCORED_CSV_PATH = REPO_ROOT / "data" / "members_scored.csv"


def _joined_list(raw: str) -> str:
    """CSV cells store lists as Python literals, e.g. "['SQL', 'Figma']"."""
    items = ast.literal_eval(raw)
    return "; ".join(items)


def seed_members(csv_path: Path = SCORED_CSV_PATH) -> int:
    """Load the scored CSV into the `members` table if it is empty.

    Returns the number of rows inserted (0 if seeding was skipped).
    """
    db = SessionLocal()
    try:
        if db.query(Member).count() > 0:
            return 0

        if not csv_path.exists():
            print(f"[seed] {csv_path} not found — skipping member seeding.")
            return 0

        frame = pd.read_csv(csv_path, parse_dates=["join_date", "last_activity_date"])

        db.bulk_save_objects(
            Member(
                member_id=int(row.member_id),
                name=row.name,
                join_date=row.join_date.date(),
                year=row.year,
                specialty=row.specialty,
                events_attended=int(row.events_attended),
                committee_roles=int(row.committee_roles),
                certifications=_joined_list(row.certifications),
                cert_count=int(row.cert_count),
                travel_grant_applications=int(row.travel_grant_applications),
                last_activity_date=row.last_activity_date.date(),
                skills=_joined_list(row.skills),
                skills_count=int(row.skills_count),
                is_inactive=bool(row.is_inactive),
                days_in_branch=int(row.days_in_branch),
                semesters_in_branch=int(row.semesters_in_branch),
                raw_score=float(row.raw_score),
                engagement_score=float(row.engagement_score),
            )
            for row in frame.itertuples(index=False)
        )
        db.commit()

        count = db.query(Member).count()
        print(f"[seed] Loaded {count} members from {csv_path.name}.")
        return count
    finally:
        db.close()


if __name__ == "__main__":
    seed_members()
