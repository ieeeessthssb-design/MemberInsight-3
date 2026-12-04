# -*- coding: utf-8 -*-
"""
backend/app/routers/analytics.py

Serves the collaboration graph as a nodes-and-edges payload ready for
a force-directed frontend to render.

This endpoint deserves more caution than the other analytics routes:
a relationship graph is more disclosive than the member table it's
built from -- it reveals who associates with whom, which no member
consented to have published. It sits behind require_officer, the
same dependency the reports ticket uses, since it was written after
that auth work landed.
"""
import json
from pathlib import Path

from fastapi import APIRouter, Depends, Query

from ..security import require_officer
from ..collaboration_graph import (
    build_graph,
    prune_weak_edges,
    compute_centrality,
    detect_communities,
    DEFAULT_MIN_WEIGHT,
)

router = APIRouter(prefix="/analytics", tags=["analytics"])

REPO_ROOT = Path(__file__).resolve().parents[3]
BRANCH_ACTIVITY_PATH = REPO_ROOT / "data" / "branch_activity.json"


def _load_branch_activity() -> dict:
    with open(BRANCH_ACTIVITY_PATH, encoding="utf-8") as f:
        return json.load(f)


@router.get("/collaboration-graph")
def get_collaboration_graph(
    min_weight: float = Query(DEFAULT_MIN_WEIGHT, ge=0.0),
    current_user: dict = Depends(require_officer),
):
    data = _load_branch_activity()
    members_by_id = {m["member_id"]: m for m in data["members"]}

    G_full = build_graph(data, weighting="newman")
    G = prune_weak_edges(G_full, min_weight)

    centrality = compute_centrality(G)
    communities = detect_communities(G)

    nodes = []
    for member_id in G.nodes():
        member = members_by_id.get(member_id, {})
        c = centrality[member_id]
        nodes.append({
            "id": member_id,
            "name": member.get("name"),
            "specialty": member.get("specialty"),
            "year": member.get("year"),
            # Rounding happens HERE, at the API boundary, never inside
            # the model (Step 8) -- the graph itself keeps full-precision
            # floats so weight and distance never disagree.
            "strength": round(c["strength"], 4),
            "betweenness": round(c["betweenness"], 4),
            "degree": c["degree"],
            "community": communities.get(member_id),  # None if isolated
        })

    edges = []
    for a, b, d in G.edges(data=True):
        edges.append({
            "source": a,
            "target": b,
            "weight": round(d["weight"], 4),
            "shared": d["shared"],
        })

    isolated_count = sum(1 for n in nodes if n["community"] is None)

    summary = {
        "member_count": len(nodes),
        "edge_count": len(edges),
        "isolated_count": isolated_count,
        "min_weight": min_weight,
        "warning": (
            "More than half the branch has no tie strong enough to "
            "display at this threshold. Consider lowering min_weight."
            if isolated_count > len(nodes) / 2
            else None
        ),
    }

    return {"nodes": nodes, "edges": edges, "summary": summary}
