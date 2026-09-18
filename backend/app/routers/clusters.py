from datetime import date
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..database import get_db
from ..security import require_officer
from ..models import NOT_ARCHIVED, Member
from ..clustering import build_feature_matrix, fit_kmeans, describe_clusters, name_clusters, NUMERIC_FEATURES

router = APIRouter(prefix="/analytics", tags=["analytics"])

K = 4


def _load_members(db: Session):
    # Les membres archives sont exclus du clustering : ils ne figurent plus
    # dans le roster, donc les faire peser sur les centroides ferait diverger
    # les groupes de ce que l'officier voit a l'ecran.
    return db.query(Member).filter(NOT_ARCHIVED).all()


@router.get("/clusters")
def get_member_clusters(db: Session = Depends(get_db), current_user: dict = Depends(require_officer)):
    members = _load_members(db)
    if len(members) < K:
        return {"members": [], "note": f"Need at least {K} members to cluster; found {len(members)}."}

    reference_date = date.today()
    X, feature_names, raw_df, scaler, encoder = build_feature_matrix(members, reference_date)
    model = fit_kmeans(X, k=K)
    raw_df["cluster"] = model.labels_

    profiles = describe_clusters(raw_df, model.labels_)
    overall_means = {c: round(float(raw_df[c].mean()), 2) for c in NUMERIC_FEATURES}
    names = name_clusters(profiles, overall_means)

    return {
        "members": [
            {"member_id": int(row.member_id), "cluster_id": int(row.cluster), "cluster_label": names[int(row.cluster)]}
            for row in raw_df.itertuples()
        ]
    }


@router.get("/clusters/summary")
def get_cluster_summary(db: Session = Depends(get_db), current_user: dict = Depends(require_officer)):
    members = _load_members(db)
    if len(members) < K:
        return {"clusters": [], "note": f"Need at least {K} members to cluster; found {len(members)}."}

    reference_date = date.today()
    X, feature_names, raw_df, scaler, encoder = build_feature_matrix(members, reference_date)
    model = fit_kmeans(X, k=K)
    raw_df["cluster"] = model.labels_

    profiles = describe_clusters(raw_df, model.labels_)
    overall_means = {c: round(float(raw_df[c].mean()), 2) for c in NUMERIC_FEATURES}
    names = name_clusters(profiles, overall_means)

    return {"clusters": [{"cluster_id": cid, "label": names[cid], **profile} for cid, profile in profiles.items()]}