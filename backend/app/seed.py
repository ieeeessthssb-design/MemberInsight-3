"""Seed the `members` table from the scored member CSV.

`seed_members()` runs automatically from `main.py` every time the backend
starts (including inside the Docker container). It is idempotent: if the
`members` table already has rows, seeding is skipped, so restarting the
backend or rebuilding the container never duplicates or overwrites data.

A database created before the scored columns existed (Sprint 1 schema, or an
old Docker volume) cannot be read by the current model. Startup refuses to run
against it; rebuild the table from the CSV with:

    cd backend && python -m app.seed --reset
"""
import argparse
import ast
from pathlib import Path

import pandas as pd
from sqlalchemy import inspect, text

from .database import SessionLocal, engine
from .models import Member

REPO_ROOT = Path(__file__).resolve().parents[2]
SCORED_CSV_PATH = REPO_ROOT / "data" / "members_scored.csv"

RESET_HINT = "cd backend && python -m app.seed --reset"


def _list_cell(raw) -> list[str]:
    """CSV cells store lists as Python literals, e.g. "['SQL', 'Figma']"."""
    if pd.isna(raw):
        return []
    return [item.strip() for item in ast.literal_eval(raw) if str(item).strip()]


def _date(value):
    return None if pd.isna(value) else value.date()


def missing_member_columns() -> list[str]:
    """Model columns absent from the live `members` table ([] if it matches or doesn't exist)."""
    inspector = inspect(engine)
    if not inspector.has_table(Member.__tablename__):
        return []
    live = {column["name"] for column in inspector.get_columns(Member.__tablename__)}
    return [column.name for column in Member.__table__.columns if column.name not in live]


def _insert_from_csv(db, csv_path: Path) -> int:
    frame = pd.read_csv(csv_path, parse_dates=["join_date", "last_activity_date"])

    rows = []
    for row in frame.itertuples(index=False):
        certifications = _list_cell(row.certifications)
        skills = _list_cell(row.skills)
        rows.append(Member(
            member_id=int(row.member_id),
            name=row.name,
            join_date=row.join_date.date(),
            year=row.year,
            specialty=row.specialty,
            events_attended=int(row.events_attended),
            committee_roles=int(row.committee_roles),
            certifications="; ".join(certifications),
            # Counted from the lists rather than copied from the CSV's
            # cert_count/skills_count, which predate the separator fix.
            cert_count=len(certifications),
            travel_grant_applications=int(row.travel_grant_applications),
            last_activity_date=_date(row.last_activity_date),
            skills="; ".join(skills),
            skills_count=len(skills),
            is_inactive=bool(row.is_inactive),
            days_in_branch=int(row.days_in_branch),
            semesters_in_branch=int(row.semesters_in_branch),
            raw_score=float(row.raw_score),
            engagement_score=float(row.engagement_score),
        ))
    db.bulk_save_objects(rows)

    # Explicit ids bypass the SERIAL sequence; move it past them so a later
    # INSERT without an id doesn't collide with member 1.
    db.execute(text(
        "SELECT setval(pg_get_serial_sequence('members', 'member_id'), "
        "COALESCE((SELECT MAX(member_id) FROM members), 1))"
    ))
    db.commit()
    return db.query(Member).count()


def seed_members(csv_path: Path = SCORED_CSV_PATH) -> int:
    """Load the scored CSV into the `members` table if it is empty.

    Returns the number of rows inserted (0 if seeding was skipped).
    """
    missing = missing_member_columns()
    if missing:
        raise RuntimeError(
            f"The members table predates the current schema (missing: {', '.join(missing)}). "
            f"Rebuild it from {csv_path.name} with: {RESET_HINT}"
        )

    db = SessionLocal()
    try:
        if db.query(Member).count() > 0:
            return 0

        if not csv_path.exists():
            print(f"[seed] {csv_path} not found — skipping member seeding.")
            return 0

        count = _insert_from_csv(db, csv_path)
        print(f"[seed] Loaded {count} members from {csv_path.name}.")
        return count
    finally:
        db.close()


def reset_members(csv_path: Path = SCORED_CSV_PATH) -> int:
    """Drop and recreate `members` on the current schema, then load the CSV.

    Only the members table is touched; officer accounts in `users` survive.
    """
    if not csv_path.exists():
        raise FileNotFoundError(csv_path)

    Member.__table__.drop(engine, checkfirst=True)
    Member.__table__.create(engine)

    db = SessionLocal()
    try:
        count = _insert_from_csv(db, csv_path)
        print(f"[seed] Rebuilt members table: {count} rows from {csv_path.name}.")
        return count
    finally:
        db.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    parser.add_argument("csv", nargs="?", type=Path, default=SCORED_CSV_PATH)
    parser.add_argument(
        "--reset", action="store_true",
        help="drop and rebuild the members table from the CSV (users are kept)",
    )
    args = parser.parse_args()
    if args.reset:
        reset_members(args.csv)
    else:
        seed_members(args.csv)
