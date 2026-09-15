# -*- coding: utf-8 -*-
"""
backend/app/collaboration_graph.py

Builds a member-to-member collaboration graph, projected from the
bipartite member<->event and member<->project_group data.

Key decisions (all flagged for supervisor sign-off, alongside the
engagement bands and other invented constants):
  - Newman weighting: each shared event of size n contributes 1/(n-1)
    to every pair in it, so a small working session counts far more
    per pair than a large plenary.
  - PROJECT_GROUP_WEIGHT = 3.0: a shared project counts as three times
    a shared room of the same size, since it is the strongest available
    evidence of real collaboration.
  - DEFAULT_MIN_WEIGHT = 0.25: the pruning threshold used unless the
    caller overrides it via the API's min_weight parameter.
"""
import itertools
from collections import defaultdict

import networkx as nx

PROJECT_GROUP_WEIGHT = 3.0
DEFAULT_MIN_WEIGHT = 0.25


def _pair_contribution(n_participants, weighting):
    """The weight ONE shared event/group of this size contributes to
    EACH pair of its participants. n < 2 contributes nothing (no pair
    exists)."""
    if n_participants < 2:
        return 0.0
    if weighting == "naive":
        return 1.0
    if weighting == "newman":
        return 1.0 / (n_participants - 1)
    raise ValueError("Unknown weighting: {}".format(weighting))


def build_graph(data, weighting="newman"):
    """Builds the weighted member-to-member graph from branch activity
    data (members/events/project_groups).

    Every member is added as a node even if they have zero edges —
    isolated members are a finding (Step 6), not noise to hide.

    Each edge carries:
      - weight: collaboration strength (higher = closer)
      - distance: 1/weight, precomputed here so no caller can
        accidentally hand a strength value to a shortest-path
        algorithm that expects a cost (Step 7)
      - shared: how many events/groups contributed to this pair,
        for transparency in the UI
    """
    G = nx.Graph()
    G.add_nodes_from(m["member_id"] for m in data["members"])

    pair_weight = defaultdict(float)
    pair_shared_count = defaultdict(int)

    for event in data["events"]:
        attendees = event["attendee_ids"]
        contribution = _pair_contribution(len(attendees), weighting)
        if contribution == 0.0:
            continue
        for a, b in itertools.combinations(sorted(attendees), 2):
            pair_weight[(a, b)] += contribution
            pair_shared_count[(a, b)] += 1

    for group in data.get("project_groups", []):
        members = group["member_ids"]
        contribution = _pair_contribution(len(members), weighting) * PROJECT_GROUP_WEIGHT
        if contribution == 0.0:
            continue
        for a, b in itertools.combinations(sorted(members), 2):
            pair_weight[(a, b)] += contribution
            pair_shared_count[(a, b)] += 1

    for (a, b), weight in pair_weight.items():
        G.add_edge(
            a, b,
            weight=weight,
            distance=(1.0 / weight) if weight else float("inf"),
            shared=pair_shared_count[(a, b)],
        )

    return G


def prune_weak_edges(G, min_weight):
    """Returns a copy of G with edges below min_weight removed. Nodes
    (including ones that become isolated) are kept — see the Step 6
    callout: isolated members are a finding, not a rendering problem."""
    H = G.copy()
    H.remove_edges_from([
        (a, b) for a, b, d in G.edges(data=True) if d["weight"] < min_weight
    ])
    return H


def compute_centrality(G):
    """Returns {member_id: {"strength": ..., "betweenness": ..., "degree": ...}}.

    strength (weighted degree): sum of edge weights touching the node.
    Popularity-like: high strength means many/strong collaboration ties.

    betweenness: computed on DISTANCE, never on weight (Step 7). High
    betweenness means the node sits on many shortest paths between
    other pairs -- a bridge between parts of the branch that would
    otherwise not be connected. This can be high even when strength
    is modest.
    """
    strength = {n: 0.0 for n in G.nodes()}
    for a, b, d in G.edges(data=True):
        strength[a] += d["weight"]
        strength[b] += d["weight"]

    betweenness = nx.betweenness_centrality(G, weight="distance")
    degree = dict(G.degree())

    return {
        n: {
            "strength": strength[n],
            "betweenness": betweenness[n],
            "degree": degree[n],
        }
        for n in G.nodes()
    }


def detect_communities(G):
    """Returns {member_id: community_index}, where an isolated member
    (no surviving edges after pruning) maps to None rather than to a
    community of its own.

    greedy_modularity_communities does NOT skip isolated nodes -- it
    returns each one as its own size-1 "community". Left unfiltered,
    that makes every isolated member look like they belong to a real
    (if small) group, exactly the outcome Step 6 warns against: an
    isolated member is a finding (nobody they collaborate with
    strongly enough to survive pruning), not something to paper over
    with a community label. Only genuine multi-member communities
    (size > 1) are kept; everything else maps to None."""
    raw_communities = nx.community.greedy_modularity_communities(G, weight="weight")
    real_communities = [c for c in raw_communities if len(c) > 1]
    result = {}
    for idx, community in enumerate(real_communities):
        for member_id in community:
            result[member_id] = idx
    for member_id in G.nodes():
        result.setdefault(member_id, None)
    return result
