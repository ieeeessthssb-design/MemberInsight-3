"""
CDC requirement, not current-code drift-detection.

The CDC (Projet 3, section 3.2) states the engagement score is "Score 0-10
calcule automatiquement selon le bareme ci-dessous" -- a closed 0-10 scale.

tests/test_scoring_formula.py deliberately asserts the OPPOSITE as its
"ground truth" ("there is NO upper cap on the score... any divergence is
genuine drift") -- that file is a legitimate drift-detector between the
backend and the notebook implementations, and is left untouched, but per
the Test Suite Plan's Operating Rule 1, a test suite must still assert the
CDC's actual requirement somewhere and let it fail against current code
rather than silently agreeing with the implementation.

This test is EXPECTED TO FAIL against the current implementation. That
failure is the intended, documented output of this test, not a bug in the
test: backend/app/scoring.py's compute_engagement_score floors at 0 but
never caps at 10 (see docs/decisions/ADR-0003-no-score-ceiling.md and
DOCS_STATUS.md). Do not "fix" this test to match current behavior -- the
team must either add a ceiling to the implementation or formally revise the
CDC's stated scale (ADR-0003 already frames this as an open question for
supervisor sign-off).
"""
import datetime
import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(REPO_ROOT / "backend"))

from app.scoring import compute_engagement_score  # noqa: E402

REFERENCE_DATE = datetime.date(2026, 7, 22)


def test_a_highly_active_veteran_members_score_never_exceeds_ten():
    """A member with a decade of tenure, many events, committees,
    certifications and grant applications must still score at most 10,
    per the CDC's stated 0-10 scale."""
    result = compute_engagement_score(
        events_attended=20,
        committee_roles=5,
        certifications=";".join(f"cert{i}" for i in range(5)),
        travel_grant_applications=5,
        join_date=REFERENCE_DATE - datetime.timedelta(days=3640),
        last_activity_date=REFERENCE_DATE,
        reference_date=REFERENCE_DATE,
    )
    assert result.final_score <= 10.0, (
        f"final_score={result.final_score} exceeds the CDC's stated 0-10 scale; "
        "backend/app/scoring.py enforces a floor but no ceiling (see ADR-0003). "
        "This failure is expected until the team resolves that ADR."
    )
