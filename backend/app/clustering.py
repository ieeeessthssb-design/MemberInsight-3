"""
K-means clustering of members by profile similarity, built against the
real Member schema (flat integer counts, ';'-separated text fields).
"""
import pandas as pd
from sklearn.cluster import KMeans
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.metrics import silhouette_score

from .scoring import compute_engagement_score

NUMERIC_FEATURES = [
    "n_events", "committee_role", "n_certifications",
    "n_grants", "n_skills", "engagement_score",
]


def _split(text_value):
    if not text_value:
        return []
    return [s.strip() for s in text_value.split(";") if s.strip()]


def _raw_frame(members, reference_date):
    rows = []
    for m in members:
        result = compute_engagement_score(
            events_attended=m.events_attended,
            committee_roles=m.committee_roles,
            certifications=m.certifications,
            travel_grant_applications=m.travel_grant_applications,
            join_date=m.join_date,
            last_activity_date=m.last_activity_date,
            reference_date=reference_date,
        )
        rows.append({
            "member_id": m.member_id,
            "specialty": m.specialty or "Unknown",
            "n_events": m.events_attended,
            "committee_role": int(bool(m.committee_roles)),
            "n_certifications": len(_split(m.certifications)),
            "n_grants": m.travel_grant_applications,
            "n_skills": len(_split(m.skills)),
            "engagement_score": result.final_score,
        })
    return pd.DataFrame(rows)


def build_feature_matrix(members, reference_date, encoder=None):
    df = _raw_frame(members, reference_date)

    if encoder is None:
        encoder = OneHotEncoder(handle_unknown="ignore", sparse_output=False)
        specialty_encoded = encoder.fit_transform(df[["specialty"]])
    else:
        specialty_encoded = encoder.transform(df[["specialty"]])

    specialty_cols = list(encoder.get_feature_names_out(["specialty"]))
    specialty_df = pd.DataFrame(specialty_encoded, columns=specialty_cols, index=df.index)

    scaler = StandardScaler()
    numeric_scaled = scaler.fit_transform(df[NUMERIC_FEATURES])
    numeric_df = pd.DataFrame(numeric_scaled, columns=NUMERIC_FEATURES, index=df.index)

    features_df = pd.concat([numeric_df, specialty_df], axis=1)
    return features_df.values, list(features_df.columns), df, scaler, encoder


def choose_k(X, k_range=range(2, 8), random_state=42):
    results = {}
    for k in k_range:
        model = KMeans(n_clusters=k, random_state=random_state, n_init=10)
        labels = model.fit_predict(X)
        results[k] = (model.inertia_, silhouette_score(X, labels))
    return results


def fit_kmeans(X, k, random_state=42):
    model = KMeans(n_clusters=k, random_state=random_state, n_init=10)
    model.fit(X)
    return model


def describe_clusters(raw_df, labels, numeric_cols=NUMERIC_FEATURES):
    df = raw_df.copy()
    df["cluster"] = labels
    profiles = {}
    for cluster_id, group in df.groupby("cluster"):
        profiles[int(cluster_id)] = {
            "size": int(len(group)),
            "dominant_specialty": group["specialty"].mode().iloc[0],
            **{col: round(float(group[col].mean()), 2) for col in numeric_cols},
        }
    return profiles


def name_clusters(profiles, overall_means):
    ranked = sorted(profiles.items(), key=lambda kv: kv[1]["engagement_score"], reverse=True)
    names = {}
    for rank, (cluster_id, profile) in enumerate(ranked):
        if rank == 0:
            names[cluster_id] = "Veteran / highly engaged"
        elif profile["committee_role"] >= 0.5 and profile["engagement_score"] > overall_means["engagement_score"]:
            names[cluster_id] = "Active officers-in-training"
        elif profile["n_events"] < overall_means["n_events"] * 0.5:
            names[cluster_id] = "At-risk / drifting"
        else:
            names[cluster_id] = "Steady / moderate engagement"
    return names