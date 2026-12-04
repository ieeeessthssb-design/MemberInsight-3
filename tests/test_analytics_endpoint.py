# -*- coding: utf-8 -*-
"""
Endpoint tests for GET /analytics/collaboration-graph.

These require the FastAPI app and its auth dependency, so they use
TestClient rather than a bare HTTP call. The dependency itself
(require_officer) is overridden rather than re-tested here -- the
auth ticket's own tests own verifying JWT validation; this ticket
only needs to confirm the route SITS behind that dependency and that
its payload shape is correct once past it.
"""
import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(REPO_ROOT / "backend"))

from fastapi.testclient import TestClient
from app.main import app
from app.security import require_officer


def _fake_officer():
    return {"sub": "test@ieee-essths-fake.tn", "role": "officer"}


def test_collaboration_graph_requires_authentication():
    """Without any auth override, a request with no token must be
    rejected -- confirms the route is actually protected, not just
    assumed to be (the exact gap this ticket's Step 11 flags)."""
    client = TestClient(app)
    response = client.get("/analytics/collaboration-graph")
    assert response.status_code == 401


def test_collaboration_graph_payload_shape_when_authenticated():
    """Once authenticated as an officer, the endpoint must return the
    nodes/edges/summary shape a force-directed frontend expects, with
    isolated members present (not hidden) and rounding only visible
    at this API boundary."""
    app.dependency_overrides[require_officer] = _fake_officer
    client = TestClient(app)
    try:
        response = client.get("/analytics/collaboration-graph")
        assert response.status_code == 200
        data = response.json()

        assert "nodes" in data and "edges" in data and "summary" in data
        assert data["summary"]["member_count"] == len(data["nodes"])
        assert data["summary"]["edge_count"] == len(data["edges"])

        # Isolated members (community is None) must be present as
        # nodes, never dropped from the payload.
        isolated = [n for n in data["nodes"] if n["community"] is None]
        assert data["summary"]["isolated_count"] == len(isolated)

        # Every node has the fields a frontend needs.
        for node in data["nodes"]:
            assert set(["id", "name", "strength", "betweenness", "degree", "community"]) <= set(node.keys())
    finally:
        app.dependency_overrides.pop(require_officer, None)
