"""Rebuild the Postgres `members` table from the scored member CSV.

Drops and recreates the table on the current schema, so it also repairs a
database created before the scored columns existed. Officer accounts in
`users` are not touched.

Usage:
    python scripts/load_members.py [path/to/members_scored.csv]
"""
import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(REPO_ROOT / "backend"))

from app.seed import SCORED_CSV_PATH, reset_members  # noqa: E402

if __name__ == "__main__":
    path = Path(sys.argv[1]) if len(sys.argv) > 1 else SCORED_CSV_PATH
    print(f"Loading {path}")
    print(f"Done. members table now holds {reset_members(path)} rows.")
