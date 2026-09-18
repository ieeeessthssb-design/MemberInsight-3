"""
Section 6 ("Unit layer, always"): every developer-chosen constant that
appears in more than one place in the codebase is asserted equal across
those places.

See docs/constants.md for the full register. Only same-runtime (Python)
duplicates are testable here.

The engagement-band thresholds are ALSO duplicated in
frontend/src/memberSearch.js (ENGAGEMENT_LEVELS), independently of
backend/app/engagement_bands.py. That duplicate is cross-language
(Python vs. JavaScript) and cannot be asserted equal by a single test in
either runtime without one language parsing the other's source -- per the
plan's explicit allowance, that impossibility is recorded here as a
finding rather than worked around with a fragile cross-language parser:

FINDING: backend/app/engagement_bands.py's ENGAGEMENT_BANDS and
frontend/src/memberSearch.js's ENGAGEMENT_LEVELS must be kept in sync by
hand. Nothing in the repository or in this test suite enforces that. As of
this writing they agree (low/medium/high at 0/4/7). A future change to one
without the other would band scores differently in the API/PDF reports than
in the frontend's client-side search, silently, with no test to catch it.
"""
import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(REPO_ROOT / "backend"))

from app import scoring, reports  # noqa: E402


def test_inactivity_window_agrees_between_scoring_and_reports():
    """backend/app/reports.py defines INACTIVITY_WINDOW_DAYS as its own
    literal instead of importing scoring.INACTIVITY_THRESHOLD_DAYS
    (docs/constants.md flags this as a duplicated, not shared, constant).
    They currently agree; nothing enforces that they keep agreeing except
    this test."""
    assert reports.INACTIVITY_WINDOW_DAYS == scoring.INACTIVITY_THRESHOLD_DAYS
