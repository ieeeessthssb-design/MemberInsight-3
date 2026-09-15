# -*- coding: utf-8 -*-
"""
Step 4 - Build the naive (unweighted) projection and confirm it's
useless. Every pair of members who ever shared an event becomes
connected, regardless of event size.
"""
import json
import itertools
import networkx as nx

with open("data/branch_activity.json", encoding="utf-8") as f:
    data = json.load(f)

G = nx.Graph()
G.add_nodes_from(m["member_id"] for m in data["members"])

for e in data["events"]:
    for a, b in itertools.combinations(e["attendee_ids"], 2):
        G.add_edge(a, b)

n_nodes = G.number_of_nodes()
n_edges = G.number_of_edges()
density = nx.density(G)
isolated = sum(1 for node in G.nodes() if G.degree(node) == 0)

print("Naive graph: {} nodes, {} edges, density={:.3f}, isolated={}".format(
    n_nodes, n_edges, density, isolated))
