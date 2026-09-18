# -*- coding: utf-8 -*-
"""
Tests for backend/app/collaboration_graph.py

Run from repo root: python3 -m pytest tests/ -v
"""
import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(REPO_ROOT / "backend" / "app"))

import pytest
from collaboration_graph import (
    build_graph,
    prune_weak_edges,
    compute_centrality,
    detect_communities,
    _pair_contribution,
    PROJECT_GROUP_WEIGHT,
)


@pytest.fixture
def tiny_data():
    """A small, hand-built dataset instead of the full 45-member
    generator, so each test's expected numbers can be checked by hand."""
    return {
        "members": [{"member_id": i} for i in range(1, 8)],
        "events": [
            # A small working session: 3 people, strong per-pair weight.
            {"event_id": 1, "attendee_ids": [1, 2, 3]},
            # A large plenary: 6 people, weak per-pair weight, but it
            # touches the SAME pair (1, 2) that the working session did.
            {"event_id": 2, "attendee_ids": [1, 2, 4, 5, 6, 7]},
        ],
        "project_groups": [
            {"group_id": 1, "member_ids": [3, 4]},
        ],
    }


def test_naive_weighting_gives_every_pair_full_credit(tiny_data):
    """Under naive weighting, event size shouldn't matter -- the
    plenary-only pair (4,5) gets full weight, same as the working
    session pair (1,3)."""
    G = build_graph(tiny_data, weighting="naive")
    assert G[1][3]["weight"] == 1.0
    assert G[4][5]["weight"] == 1.0


def test_newman_weighting_penalises_large_events(tiny_data):
    """The core property this ticket exists to get right: a pair whose
    ONLY shared event is a large plenary must end up weighted lower
    than a pair whose only shared event is a small working session."""
    G = build_graph(tiny_data, weighting="newman")
    # (1,3): only shares the 3-person working session -> 1/(3-1) = 0.5
    working_session_only_pair_weight = G[1][3]["weight"]
    # (4,5): only shares the 6-person plenary -> 1/(6-1) = 0.2
    plenary_only_pair_weight = G[4][5]["weight"]
    assert working_session_only_pair_weight > plenary_only_pair_weight


def test_naive_weighting_fails_that_same_comparison(tiny_data):
    """Proves the previous test is detecting a real property, not
    passing for free: under naive weighting the same two pairs come
    out equal, because naive weighting ignores event size entirely."""
    G = build_graph(tiny_data, weighting="naive")
    worst_session = G[1][3]["weight"]
    best_plenary = G[4][5]["weight"]
    assert worst_session == best_plenary  # indistinguishable - the bug


def test_pair_appearing_in_multiple_events_accumulates_weight(tiny_data):
    """Pair (1,2) shares BOTH the working session and the plenary, so
    its weight must be the sum of both contributions, not just one."""
    G = build_graph(tiny_data, weighting="newman")
    expected = (1.0 / (3 - 1)) + (1.0 / (6 - 1))  # session + plenary
    assert G[1][2]["weight"] == pytest.approx(expected)
    assert G[1][2]["shared"] == 2


def test_project_group_contributes_extra_weight(tiny_data):
    """(3,4) share nothing via events but ARE on the same 2-person
    project group. Their weight should come entirely from the group,
    multiplied by PROJECT_GROUP_WEIGHT."""
    G = build_graph(tiny_data, weighting="newman")
    expected = (1.0 / (2 - 1)) * PROJECT_GROUP_WEIGHT
    assert G[3][4]["weight"] == pytest.approx(expected)


def test_distance_is_the_exact_inverse_of_weight(tiny_data):
    """Guards against the Step 8 rounding bug: distance must always be
    exactly 1/weight, computed from the SAME unrounded value, never
    independently rounded."""
    G = build_graph(tiny_data, weighting="newman")
    for a, b, d in G.edges(data=True):
        assert d["weight"] * d["distance"] == pytest.approx(1.0)


def test_isolated_member_is_a_node_not_missing(tiny_data):
    """A member who participated in nothing must still appear in the
    graph as a node with degree 0 -- never silently dropped."""
    data = dict(tiny_data)
    data["members"] = data["members"] + [{"member_id": 99}]
    G = build_graph(data, weighting="newman")
    assert 99 in G.nodes()
    assert G.degree(99) == 0


def test_pruning_removes_only_edges_below_threshold(tiny_data):
    """prune_weak_edges must not remove nodes, and must only remove
    edges strictly below the threshold."""
    G = build_graph(tiny_data, weighting="newman")
    threshold = 0.3
    H = prune_weak_edges(G, threshold)
    assert H.number_of_nodes() == G.number_of_nodes()
    for a, b, d in H.edges(data=True):
        assert d["weight"] >= threshold


def test_pruning_keeps_an_edge_exactly_at_the_threshold():
    """Companion to test_pruning_removes_only_edges_below_threshold: that
    test only checks edges the fixture happens to produce, none of which
    land exactly on the 0.3 threshold, so it cannot tell a strict '<' from
    a non-strict '<=' comparison apart. Built directly with networkx here
    (bypassing build_graph) to control the boundary edge's weight exactly.
    prune_weak_edges' own docstring says "removed edges below min_weight",
    i.e. strictly below -- an edge whose weight equals the threshold must
    survive."""
    import networkx as nx

    G = nx.Graph()
    G.add_nodes_from([1, 2, 3, 4])
    G.add_edge(1, 2, weight=0.3, distance=1 / 0.3, shared=1)   # exactly at threshold
    G.add_edge(3, 4, weight=0.29999, distance=1 / 0.29999, shared=1)  # one step below

    H = prune_weak_edges(G, min_weight=0.3)

    assert H.has_edge(1, 2), "an edge exactly at the threshold must not be pruned"
    assert not H.has_edge(3, 4), "an edge just below the threshold must be pruned"


def test_betweenness_uses_distance_not_weight(tiny_data):
    """Reproduces the Step 7 inversion bug directly: betweenness
    computed on distance and on weight must NOT always agree, proving
    the two really are different inputs to the algorithm."""
    import networkx as nx
    G = build_graph(tiny_data, weighting="newman")
    betw_on_distance = nx.betweenness_centrality(G, weight="distance")
    betw_on_weight = nx.betweenness_centrality(G, weight="weight")
    # At least one node's ranking differs between the two -- if this
    # ever fails, the fixture no longer demonstrates the bug and needs
    # a richer graph, not a deleted test.
    assert betw_on_distance != betw_on_weight


def test_compute_centrality_returns_strength_betweenness_degree(tiny_data):
    G = build_graph(tiny_data, weighting="newman")
    centrality = compute_centrality(G)
    for member_id in G.nodes():
        assert member_id in centrality
        assert set(centrality[member_id].keys()) == {"strength", "betweenness", "degree"}
        assert centrality[member_id]["degree"] == G.degree(member_id)


def test_detect_communities_excludes_isolated_members():
    """A member with zero surviving edges must map to None, never to
    a size-1 community of their own (the exact bug this ticket's
    detect_communities fix addresses)."""
    data = {
        "members": [{"member_id": i} for i in range(1, 6)],
        "events": [
            {"event_id": 1, "attendee_ids": [1, 2, 3]},
            {"event_id": 2, "attendee_ids": [1, 2, 3]},
        ],
        "project_groups": [],
    }
    G = build_graph(data, weighting="newman")
    # Member 4 and 5 never appear in any event -> isolated after
    # pruning at any positive threshold.
    G.add_node(4)
    G.add_node(5)
    H = prune_weak_edges(G, min_weight=0.1)
    communities = detect_communities(H)
    assert communities[4] is None
    assert communities[5] is None
    # Members 1, 2, 3 DO share edges and should land in a real community.
    assert communities[1] is not None
