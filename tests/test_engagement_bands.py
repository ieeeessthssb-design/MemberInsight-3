"""
Unit tests for backend/app/engagement_bands.py.

CDC requirement: the engagement score and its band boundaries are covered
exhaustively at the unit layer (Test Suite Plan, Section 6, "General rules").
Bands (from backend/app/engagement_bands.py): low [0, 4), medium [4, 7),
high [7, 10] (the display labels say "0-3.9" / "4-6.9" / "7-10", but the
comparison in code is `score >= band["min"]`, so the true boundary is the
exact min value of each band, not the ".9" figures in the label text).

Every boundary is tested on both sides plus one value further out, per the
plan's operating rule 4.
"""
import math
import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(REPO_ROOT / "backend"))

from app.engagement_bands import get_engagement_level, get_engagement_label  # noqa: E402


def test_score_of_zero_is_low():
    assert get_engagement_level(0) == "low"


def test_score_just_below_the_low_medium_boundary_is_low():
    assert get_engagement_level(3.9) == "low"


def test_score_at_the_low_medium_boundary_is_medium():
    assert get_engagement_level(4.0) == "medium"


def test_score_just_above_the_low_medium_boundary_is_medium():
    assert get_engagement_level(4.1) == "medium"


def test_score_just_below_the_medium_high_boundary_is_medium():
    assert get_engagement_level(6.9) == "medium"


def test_score_at_the_medium_high_boundary_is_high():
    assert get_engagement_level(7.0) == "high"


def test_score_just_above_the_medium_high_boundary_is_high():
    assert get_engagement_level(7.1) == "high"


def test_score_at_the_top_of_the_scale_is_high():
    assert get_engagement_level(10) == "high"


def test_score_above_the_stated_scale_is_still_high():
    # The CDC's scale tops out at 10, but the code has no ceiling (see
    # test_cdc_score_ceiling.py) -- a score of 11.5 must still band as
    # "high" rather than crash or return None, since it is the highest band.
    assert get_engagement_level(11.5) == "high"


def test_negative_score_is_not_a_recognised_band():
    # There is no band below "low" (min 0); the function must not silently
    # treat a negative score as "low" just because it's the smallest defined
    # threshold, since compute_engagement_score never floors below 0 for
    # the *displayed* band -- but this function has no lower guard, so make
    # explicit what the code actually does: score < 0 has no band >= it,
    # so it must resolve to None rather than raising or defaulting.
    assert get_engagement_level(-0.1) is None


def test_non_numeric_score_returns_none():
    assert get_engagement_level("7") is None
    assert get_engagement_level(None) is None
    assert get_engagement_level([7]) is None


def test_boolean_score_returns_none():
    # bool is a subclass of int in Python; True == 1 would silently band as
    # "low" if the isinstance(..., (int, float)) guard didn't explicitly
    # exclude bool. This is exactly the kind of defect a boundary-blind test
    # would miss.
    assert get_engagement_level(True) is None
    assert get_engagement_level(False) is None


def test_nan_score_returns_none():
    assert get_engagement_level(float("nan")) is None


def test_label_matches_level_for_each_band():
    assert get_engagement_label(0) == "Low (0-3.9)"
    assert get_engagement_label(4.0) == "Medium (4-6.9)"
    assert get_engagement_label(7.0) == "High (7-10)"


def test_label_is_none_when_level_is_none():
    assert get_engagement_label(None) is None
    assert get_engagement_label(float("nan")) is None
