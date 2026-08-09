"""Load the cleaned member CSV into the Postgres `members` table.

Idempotent: the table is truncated before inserting, so re-running the
script never duplicates rows.

Usage:
    python scripts/load_members.py [path/to/members_cleaned.csv]
"""
import sys
from pathlib import Path

import pandas as pd
from sqlalchemy import text

REPO_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(REPO_ROOT / "backend"))

from app.database import SessionLocal  # noqa: E402
from app.models import Member  # noqa: E402

DEFAULT_CSV = REPO_ROOT / "data" / "members_cleaned.csv"

DATE_COLUMNS = ["join_date", "last_activity_date"]
# certifications and skills are stored as ';'-separated text, matching
# db/init/01_schema.sql; the API splits them on read.
TEXT_COLUMNS = ["name", "year", "specialty", "certifications", "skills"]
INT_COLUMNS = ["events_attended", "committee_roles", "travel_grant_applications"]


def _text(value) -> str | None:
    """Empty cells arrive from the CSV as NaN; store them as ''."""
    if pd.isna(value):
        return ""
    return str(value).strip()


def _date(value):
    """NaT -> None so the nullable last_activity_date stays NULL."""
    return None if pd.isna(value) else value.date()


def load(csv_path: Path) -> int:
    frame = pd.read_csv(csv_path)
    for column in DATE_COLUMNS:
        frame[column] = pd.to_datetime(frame[column])

    session = SessionLocal()
    try:
        # RESTART IDENTITY keeps the SERIAL sequence in step with the
        # explicit member_ids we are about to insert.
        session.execute(text("TRUNCATE TABLE members RESTART IDENTITY CASCADE"))

        session.bulk_save_objects([
            Member(
                member_id=int(row.member_id),
                name=_text(row.name),
                join_date=_date(row.join_date),
                year=_text(row.year),
                specialty=_text(row.specialty),
                events_attended=int(row.events_attended),
                committee_roles=int(row.committee_roles),
                certifications=_text(row.certifications),
                travel_grant_applications=int(row.travel_grant_applications),
                last_activity_date=_date(row.last_activity_date),
                skills=_text(row.skills),
            )
            for row in frame.itertuples(index=False)
        ])

        # Leave the sequence past the highest inserted id, otherwise the
        # next INSERT without an explicit id collides with row 1.
        session.execute(text(
            "SELECT setval(pg_get_serial_sequence('members', 'member_id'), "
            "COALESCE((SELECT MAX(member_id) FROM members), 1))"
        ))
        session.commit()
        return session.query(Member).count()
    finally:
        session.close()


if __name__ == "__main__":
    path = Path(sys.argv[1]) if len(sys.argv) > 1 else DEFAULT_CSV
    print(f"Loading {path}")
    print(f"Done. members table now holds {load(path)} rows.")
