"""
Unit and scenario tests for backend/app/clustering.py.

Unit layer: feature-matrix construction invariants, determinism given a
fixed seed, and handling of a categorical value the encoder was not fit on
(Test Suite Plan, Section 6, "Clustering" row).

Scenario layer: the full path from raw members through
build_feature_matrix -> fit_kmeans -> describe_clusters -> name_clusters.

No database, no HTTP: members are built as plain objects in memory.
"""
import datetime
import sys
from dataclasses import dataclass
from pathlib import Path

import numpy as np
import pytest

REPO_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(REPO_ROOT / "backend"))

from app.clustering import (  # noqa: E402
    NUMERIC_FEATURES,
    build_feature_matrix,
    describe_clusters,
    fit_kmeans,
    name_clusters,
)

REFERENCE_DATE = datetime.date(2026, 7, 22)


@dataclass
class FakeMember:
    member_id: int
    specialty: str | None
    events_attended: int
    committee_roles: int
    certifications: str | None
    travel_grant_applications: int
    skills: str | None
    join_date: datetime.date
    last_activity_date: datetime.date | None


def make_members(n=12):
    specialties = ["CS", "EE", "Telecom"]
    members = []
    for i in range(n):
        members.append(FakeMember(
            member_id=i + 1,
            specialty=specialties[i % len(specialties)],
            events_attended=i,
            committee_roles=i % 3,
            certifications=";".join(f"cert{j}" for j in range(i % 4)) or None,
            travel_grant_applications=i % 2,
            skills=";".join(f"skill{j}" for j in range(i % 5)) or None,
            join_date=REFERENCE_DATE - datetime.timedelta(days=30 * i),
            last_activity_date=REFERENCE_DATE - datetime.timedelta(days=i),
        ))
    return members


# ---- unit: feature matrix invariants ----

def test_scaled_numeric_columns_have_approximately_zero_mean_and_unit_variance():
    members = make_members(20)
    X, feature_names, raw_df, scaler, encoder = build_feature_matrix(members, REFERENCE_DATE)
    for i, name in enumerate(NUMERIC_FEATURES):
        col_index = feature_names.index(name)
        column = X[:, col_index]
        assert column.mean() == pytest.approx(0.0, abs=1e-9), f"{name} mean is not ~0"
        # population std (ddof=0), matching sklearn's StandardScaler.
        assert column.std() == pytest.approx(1.0, abs=1e-9), f"{name} std is not ~1"


def test_a_constant_numeric_column_does_not_produce_nan_after_scaling():
    # If every member has the same value for a feature, variance is 0 and a
    # naive (x - mean) / std would divide by zero. StandardScaler handles
    # this by leaving the column at 0 rather than NaN; assert that directly
    # rather than trusting the library silently.
    members = make_members(5)
    for m in members:
        m.events_attended = 3  # constant across all members
    X, feature_names, raw_df, scaler, encoder = build_feature_matrix(members, REFERENCE_DATE)
    col_index = feature_names.index("n_events")
    assert not np.isnan(X[:, col_index]).any()
    assert (X[:, col_index] == 0).all()


def test_unseen_specialty_at_transform_time_does_not_crash():
    """The encoder is fit on the training roster's specialties; a later
    transform call (e.g. scoring a single new member) with a specialty
    never seen during fit must not raise, per handle_unknown='ignore'."""
    train_members = make_members(9)  # specialties: CS, EE, Telecom
    _, _, _, scaler, encoder = build_feature_matrix(train_members, REFERENCE_DATE)

    unseen_member = FakeMember(
        member_id=999, specialty="Biomedical", events_attended=1, committee_roles=0,
        certifications=None, travel_grant_applications=0, skills=None,
        join_date=REFERENCE_DATE - datetime.timedelta(days=10),
        last_activity_date=REFERENCE_DATE,
    )
    # Re-using the already-fit encoder is the actual call pattern for
    # scoring one member against a previously built matrix.
    X_new, feature_names_new, raw_df_new, _, _ = build_feature_matrix(
        [unseen_member], REFERENCE_DATE, encoder=encoder
    )
    specialty_cols = [c for c in feature_names_new if c.startswith("specialty=")]
    # handle_unknown="ignore" means every known-specialty column is 0 for a
    # member whose specialty was never seen at fit time.
    for col in specialty_cols:
        assert X_new[0, feature_names_new.index(col)] == 0.0


def test_fit_kmeans_is_deterministic_given_a_fixed_seed():
    members = make_members(20)
    X, *_ = build_feature_matrix(members, REFERENCE_DATE)
    model_a = fit_kmeans(X, k=4, random_state=42)
    model_b = fit_kmeans(X, k=4, random_state=42)
    assert list(model_a.labels_) == list(model_b.labels_)
    assert model_a.cluster_centers_ == pytest.approx(model_b.cluster_centers_)


# ---- scenario: full path from raw members to labeled, named clusters ----

def test_full_path_from_raw_members_to_named_clusters_covers_every_member_once():
    members = make_members(16)
    X, feature_names, raw_df, scaler, encoder = build_feature_matrix(members, REFERENCE_DATE)
    model = fit_kmeans(X, k=4, random_state=42)
    raw_df["cluster"] = model.labels_

    profiles = describe_clusters(raw_df, model.labels_)
    overall_means = {c: round(float(raw_df[c].mean()), 2) for c in NUMERIC_FEATURES}
    names = name_clusters(profiles, overall_means)

    assigned_member_ids = set(raw_df["member_id"])
    assert assigned_member_ids == {m.member_id for m in members}
    assert sum(p["size"] for p in profiles.values()) == len(members)
    # Every cluster that exists must have a name.
    assert set(names.keys()) == set(profiles.keys())
    for label in names.values():
        assert isinstance(label, str) and label
