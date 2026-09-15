# -*- coding: utf-8 -*-
"""
Step 3 - Count the pairs each event kind would manufacture, before
building any graph. This is arithmetic, not graph code: for an event
with n attendees, projection creates n * (n-1) / 2 pairs.
"""
import json
from itertools import combinations
from collections import defaultdict

with open("data/branch_activity.json", encoding="utf-8") as f:
    data = json.load(f)

pairs_by_kind = defaultdict(int)
events_by_kind = defaultdict(int)

for e in data["events"]:
    n = len(e["attendee_ids"])
    pair_count = n * (n - 1) // 2
    pairs_by_kind[e["kind"]] += pair_count
    events_by_kind[e["kind"]] += 1

total_pairs = sum(pairs_by_kind.values())

print("Pairs manufactured by each event kind:")
for kind in pairs_by_kind:
    n_events = events_by_kind[kind]
    n_pairs = pairs_by_kind[kind]
    pct = 100.0 * n_pairs / total_pairs
    print("  {:16s} {} events -> {:5d} pairs ({:.1f}% of all)".format(
        kind, n_events, n_pairs, pct))

print("Total pairs: {}".format(total_pairs))
