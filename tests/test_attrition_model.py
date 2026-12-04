"""Tests unitaires du modele d'attrition (backend/app/attrition.py).

Pas de base de donnees : les membres sont des SimpleNamespace, et la date de
reference est figee, jamais today().
"""
import datetime
import sys
from pathlib import Path
from types import SimpleNamespace

import pytest

REPO_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(REPO_ROOT / "backend"))

from app import attrition  # noqa: E402

REF = datetime.date(2026, 7, 22)


def days_before(n: int) -> datetime.date:
    return REF - datetime.timedelta(days=n)


def member(member_id, *, events=5, inactive_days=10, join_days_ago=400,
           committees=0, certs=None, skills=None, grants=0,
           year="2nd", specialty="CS"):
    return SimpleNamespace(
        member_id=member_id,
        events_attended=events,
        committee_roles=committees,
        certifications=certs,
        skills=skills,
        travel_grant_applications=grants,
        join_date=days_before(join_days_ago),
        last_activity_date=None if inactive_days is None else days_before(inactive_days),
        year=year,
        specialty=specialty,
        engagement_score=3.0,
        raw_score=3.0,
        is_inactive=False,
    )


def signal_roster():
    """12 actifs tres engages, 12 inactifs peu engages : un signal net."""
    active = [member(i, events=8 + i % 5, grants=2) for i in range(1, 13)]
    inactive = [member(100 + i, events=i % 3, inactive_days=200) for i in range(1, 13)]
    return active + inactive


# --- label -----------------------------------------------------------------

@pytest.mark.parametrize("inactive_days, expected", [
    (90, False),
    (91, True),
    (None, True),
])
def test_inactivity_label_uses_the_90_day_rule(inactive_days, expected):
    assert attrition.is_inactive(member(1, inactive_days=inactive_days), REF) is expected


# --- fuite de cible --------------------------------------------------------

def test_features_ignore_every_column_that_carries_the_label():
    """Changer ce qui contient le label ne doit changer aucune feature."""
    before = attrition.build_features([member(1)], REF)

    leaky = member(1)
    leaky.last_activity_date = days_before(500)
    leaky.engagement_score = 0.0
    leaky.raw_score = -1.0
    leaky.is_inactive = True
    after = attrition.build_features([leaky], REF)

    assert before.equals(after)


# --- eligibilite -----------------------------------------------------------

@pytest.mark.parametrize("join_days_ago, expected", [
    (-10, False),   # adhesion dans le futur
    (89, False),    # trop recent pour avoir pu devenir inactif
    (90, True),
])
def test_eligibility_excludes_future_and_too_recent_members(join_days_ago, expected):
    assert attrition.is_eligible(member(1, join_days_ago=join_days_ago), REF) is expected


# --- statuts ---------------------------------------------------------------

def test_an_inactive_member_gets_no_prediction():
    roster = signal_roster()
    result = attrition.predict_member(roster, roster[-1], REF)
    assert result.status == "already_inactive"
    assert result.risk_probability is None


def test_a_brand_new_member_is_too_new_to_assess():
    newcomer = member(999, join_days_ago=30)
    result = attrition.predict_member(signal_roster() + [newcomer], newcomer, REF)
    assert result.status == "insufficient_history"


def test_too_few_members_in_one_class_refuses_to_train():
    roster = [member(i) for i in range(1, 20)] + [member(100, inactive_days=200)]
    result = attrition.predict_member(roster, roster[0], REF)
    assert result.status == "insufficient_data"


def test_an_active_member_gets_a_prediction_with_factors_and_metrics():
    roster = signal_roster()
    result = attrition.predict_member(roster, roster[0], REF)

    assert result.status == "predicted"
    assert 0.0 <= result.risk_probability <= 1.0
    assert result.risk_level in {"low", "medium", "high"}
    assert len(result.top_factors) <= attrition.TOP_FACTORS
    assert all(f.contribution > 0 for f in result.top_factors)
    assert result.model.n_train == len(roster) - 1
    assert result.model.cv_roc_auc > attrition.WEAK_AUC
    assert result.warning is None


def test_a_disengaged_active_member_scores_higher_than_an_engaged_one():
    roster = signal_roster()
    drifting = member(500, events=0, grants=0)
    engaged = member(501, events=14, grants=3)
    roster += [drifting, engaged]

    p_drifting = attrition.predict_member(roster, drifting, REF).risk_probability
    p_engaged = attrition.predict_member(roster, engaged, REF).risk_probability
    assert p_drifting > p_engaged


# --- leave-one-out et determinisme -----------------------------------------

def test_the_target_is_never_in_its_own_training_set(monkeypatch):
    seen_ids = []
    original = attrition.build_features

    def spy(members, ref):
        seen_ids.append([m.member_id for m in members])
        return original(members, ref)

    monkeypatch.setattr(attrition, "build_features", spy)
    roster = signal_roster()
    attrition.predict_member(roster, roster[0], REF)

    training_ids = seen_ids[0]
    assert roster[0].member_id not in training_ids
    assert len(training_ids) == len(roster) - 1


def test_two_runs_give_identical_results():
    roster = signal_roster()
    assert attrition.predict_member(roster, roster[0], REF) == attrition.predict_member(roster, roster[0], REF)


# --- bandes et alerte ------------------------------------------------------

@pytest.mark.parametrize("probability, expected", [
    (0.0, "low"),
    (0.329, "low"),
    (0.33, "medium"),
    (0.659, "medium"),
    (0.66, "high"),
    (1.0, "high"),
])
def test_risk_band_boundaries(probability, expected):
    assert attrition.risk_level(probability) == expected


def test_a_dataset_with_no_signal_raises_a_warning():
    """Profils identiques : le modele ne peut rien separer, AUC = 0.5."""
    roster = [member(i) for i in range(1, 11)] + [
        member(100 + i, inactive_days=200) for i in range(1, 11)
    ]
    result = attrition.predict_member(roster, roster[0], REF)
    assert result.status == "predicted"
    assert result.warning is not None
