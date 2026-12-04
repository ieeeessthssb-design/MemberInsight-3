"""
Sprint 2 audit: scoring formula unit tests.

Runs the same 9 cases from the verification prompt against BOTH
scoring implementations:
  - backend/app/scoring.py: compute_engagement_score
  - notebooks/scoring_pipeline.ipynb: compute_engagement_scores (extracted)

Ground truth used here (per the audit spec): there is NO upper cap on the
score. The ceiling has been removed from both implementations, so all nine
cases are expected to pass; any divergence is genuine drift.

Fixed reference date is used throughout, never today().
"""
import datetime
import json
import sys
from pathlib import Path

import pytest

REPO_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(REPO_ROOT / "backend"))

from app.scoring import compute_engagement_score as backend_score  # noqa: E402

REFERENCE_DATE = datetime.date(2026, 7, 22)


def days_before(n: int) -> datetime.date:
    return REFERENCE_DATE - datetime.timedelta(days=n)


CASES = [
    dict(case_id="new-member",
         events=0, committees=0, certs=0, grants=0,
         join_days_ago=0, inactive_days=0,
         expected_raw=0.0, expected_final=0.0),
    dict(case_id="inactive-member",
         events=0, committees=0, certs=0, grants=0,
         join_days_ago=365, inactive_days=200,
         expected_raw=0.0, expected_final=0.0),
    dict(case_id="highly-active",
         events=12, committees=2, certs=3, grants=2,
         join_days_ago=1274, inactive_days=0,
         expected_raw=26.0, expected_final=26.0),
    dict(case_id="inactivity-boundary-90",
         events=2, committees=0, certs=0, grants=0,
         join_days_ago=0, inactive_days=90,
         expected_raw=2.0, expected_final=2.0),
    dict(case_id="inactivity-boundary-91",
         events=2, committees=0, certs=0, grants=0,
         join_days_ago=0, inactive_days=91,
         expected_raw=1.0, expected_final=1.0),
    dict(case_id="semester-boundary-181",
         events=0, committees=0, certs=0, grants=0,
         join_days_ago=181, inactive_days=0,
         expected_raw=0.0, expected_final=0.0),
    dict(case_id="semester-boundary-182",
         events=0, committees=0, certs=0, grants=0,
         join_days_ago=182, inactive_days=0,
         expected_raw=0.5, expected_final=0.5),
    dict(case_id="no-ceiling",
         events=20, committees=5, certs=5, grants=5,
         join_days_ago=3640, inactive_days=0,
         expected_raw=52.5, expected_final=52.5),
    dict(case_id="floor-negative-raw",
         events=0, committees=0, certs=0, grants=0,
         join_days_ago=0, inactive_days=200,
         expected_raw=-1.0, expected_final=0.0),
]


def _certs_string(n: int) -> str:
    # backend scoring.py parses certifications as ';'-separated text
    return ";".join(f"cert{i}" for i in range(n)) if n else ""


def run_backend(case):
    join_date = days_before(case["join_days_ago"])
    last_activity = days_before(case["inactive_days"])
    result = backend_score(
        events_attended=case["events"],
        committee_roles=case["committees"],
        certifications=_certs_string(case["certs"]),
        travel_grant_applications=case["grants"],
        join_date=join_date,
        last_activity_date=last_activity,
        reference_date=REFERENCE_DATE,
    )
    return result.raw_total, result.final_score


def load_notebook_scoring_fn():
    """Extract compute_engagement_scores from the notebook by exec'ing
    only the constants + function-definition cells (source, tagged by the
    known cell comments), without running the data-loading/plotting cells."""
    import pandas as pd
    import numpy as np

    nb = json.loads((REPO_ROOT / "notebooks" / "scoring_pipeline.ipynb").read_text())
    ns = {"pd": pd, "np": np}
    for cell in nb["cells"]:
        if cell["cell_type"] != "code":
            continue
        src = "".join(cell["source"])
        # Only pull in the constants cell and the function-definition cell;
        # skip cells that load CSVs, run the pipeline, or save output.
        if src.startswith("# Cell 3 — Scoring constants") or \
           src.startswith("# Cell 4 — Vectorized scoring function"):
            exec(src, ns)
    assert "compute_engagement_scores" in ns, "could not extract scoring fn from notebook"
    return ns["compute_engagement_scores"], ns["REFERENCE_DATE"]


def run_notebook(case, fn, nb_reference_date):
    import pandas as pd

    df = pd.DataFrame([{
        "events_attended": case["events"],
        "committee_roles": case["committees"],
        "certifications": ["cert"] * case["certs"],
        "travel_grant_applications": case["grants"],
        "join_date": pd.Timestamp(days_before(case["join_days_ago"])),
        "last_activity_date": pd.Timestamp(days_before(case["inactive_days"])),
    }])
    out = fn(df, reference_date=nb_reference_date)
    row = out.iloc[0]
    return float(row["raw_score"]), float(row["engagement_score"])


@pytest.fixture(scope="module")
def notebook_fn():
    return load_notebook_scoring_fn()


@pytest.mark.parametrize("case", CASES, ids=[c["case_id"] for c in CASES])
def test_backend_scoring(case):
    raw, final = run_backend(case)
    assert raw == pytest.approx(case["expected_raw"]), (
        f"{case['case_id']}: backend raw={raw}, expected={case['expected_raw']}"
    )
    assert final == pytest.approx(case["expected_final"]), (
        f"{case['case_id']}: backend final={final}, expected={case['expected_final']} "
        f"(scores are floor-only; there is no upper ceiling)"
    )


@pytest.mark.parametrize("case", CASES, ids=[c["case_id"] for c in CASES])
def test_notebook_scoring(case, notebook_fn):
    fn, nb_reference_date = notebook_fn
    raw, final = run_notebook(case, fn, nb_reference_date)
    assert raw == pytest.approx(case["expected_raw"]), (
        f"{case['case_id']}: notebook raw={raw}, expected={case['expected_raw']}"
    )
    assert final == pytest.approx(case["expected_final"]), (
        f"{case['case_id']}: notebook final={final}, expected={case['expected_final']} "
        f"(scores are floor-only; there is no upper ceiling)"
    )


@pytest.mark.parametrize("case", CASES, ids=[c["case_id"] for c in CASES])
def test_backend_vs_notebook_agree(case, notebook_fn):
    """Cross-check: do the two implementations agree with EACH OTHER,
    regardless of whether either matches the 'no ceiling' spec?"""
    fn, nb_reference_date = notebook_fn
    b_raw, b_final = run_backend(case)
    n_raw, n_final = run_notebook(case, fn, nb_reference_date)
    assert b_raw == pytest.approx(n_raw), (
        f"{case['case_id']}: DRIFT raw -- backend={b_raw}, notebook={n_raw}"
    )
    assert b_final == pytest.approx(n_final), (
        f"{case['case_id']}: DRIFT final -- backend={b_final}, notebook={n_final}"
    )


def test_backend_defaults_to_shared_reference_date_not_today():
    """Without an explicit reference_date the API must score as of the shared
    REFERENCE_DATE. Dates are chosen to sit just inside both thresholds at
    REFERENCE_DATE, so scoring against any later "today" would add a semester
    of seniority and an inactivity penalty and change the result."""
    import re
    from app.scoring import REFERENCE_DATE as ref

    result = backend_score(
        events_attended=2,
        committee_roles=0,
        certifications="",
        travel_grant_applications=0,
        join_date=ref - datetime.timedelta(days=181),
        last_activity_date=ref - datetime.timedelta(days=90),
    )
    assert result.seniority_points == 0.0
    assert result.inactivity_penalty == 0.0
    assert result.final_score == 2.0

    source = (REPO_ROOT / "backend" / "app" / "scoring.py").read_text()
    assert "today()" not in re.sub(r"#.*", "", source), "scoring must not read the wall clock"


def test_notebooks_share_backend_reference_date(notebook_fn):
    """Both notebooks must take their date from backend/app/scoring.py rather
    than hard-coding one; two different hard-coded dates is how the cleaning
    notebook, the scoring notebook and the API drifted apart."""
    import re
    from app.scoring import REFERENCE_DATE as ref

    _, nb_reference_date = notebook_fn
    assert nb_reference_date.date() == ref

    for name in ("01_load_and_clean.ipynb", "scoring_pipeline.ipynb"):
        nb = json.loads((REPO_ROOT / "notebooks" / name).read_text(encoding="utf-8"))
        code = "\n".join("".join(c["source"]) for c in nb["cells"] if c["cell_type"] == "code")
        assert "from app.scoring import REFERENCE_DATE" in code, name
        assert not re.search(r"Timestamp\(\s*[\"']\d{4}-\d{2}-\d{2}", code), (
            f"{name} hard-codes its own reference date"
        )
