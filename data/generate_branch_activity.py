# -*- coding: utf-8 -*-
"""
data/generate_branch_activity.py

Generates the branch calendar as three top-level collections instead of
per-member flattened copies:
  - members: id, name, specialty, year, committee role
  - events: event_id, name, kind, date, and an explicit attendee_ids list
  - project_groups: group_id, name, member_ids

Project groups are included because they are the strongest available
evidence of real collaboration: people on the same project genuinely
worked together, unlike people who happened to attend the same assembly.

Run: python3 data/generate_branch_activity.py
Writes: data/branch_activity.json
"""
import json
import random
from datetime import date, timedelta

random.seed(7)

FIRST_NAMES = [
    "Yassine", "Mariem", "Ahmed", "Nour", "Youssef", "Salma", "Amine",
    "A\u00efcha", "B\u00e9chir", "Cha\u00e2bane", "Rayen", "Ines", "Karim", "Sabrine",
    "Mohamed", "Wafa", "Hamza", "Nesrine", "Oussama", "Ranim", "Skander",
    "Emna", "Anis", "Rihem", "Firas", "Yosra", "Marwen", "Dorra",
    "Seifeddine", "Meriem", "Wassim", "Amira", "Bilel", "Sirine",
    "Fedi", "Nada", "Ghassen", "Rahma", "Aymen", "Lina", "Zied",
    "Chaima", "Mehdi", "Aya", "Slim",
]
LAST_NAMES = [
    "Trabelsi", "Gharbi", "Sassi", "Chaabane", "Meddeb", "Yahyaoui",
    "Rezgui", "Khelifi", "Bouazizi", "Jlassi", "Hammami", "Cherni",
    "Baccouche", "Marzouki", "Guesmi", "Dridi", "Mabrouk", "Feki",
    "Sahli", "Nasri", "Ben Salah", "Ayadi", "Bouzid", "Belhaj",
    "Tlili", "Zaidi", "Kacem", "Hentati", "Riahi", "Jomaa",
]
SPECIALTIES = ["CS", "EE", "Telecom", "Mechatronics", "Industrial", "Civil"]
YEARS = ["1st year", "2nd year", "3rd year"]
COMMITTEE_ROLES = [None, None, None, "logistics", "communications", "treasury", "chair"]

EVENT_NAMES = {
    "working_session": [
        "Robotics build session", "Website sprint", "PCB layout session",
        "App prototyping session", "Firmware debugging session",
        "Dataset labeling session", "Poster design session",
    ],
    "workshop": [
        "Git & Collaboration Workshop", "Intro to FastAPI Workshop",
        "PCB Design Workshop", "Public Speaking Workshop",
        "Machine Learning 101 Workshop", "Robotics Workshop",
        "CV & Interview Prep Workshop",
    ],
    "plenary": [
        "General Assembly - Fall", "General Assembly - Spring",
        "Elections Assembly", "Budget Review Assembly",
        "End of Year Assembly",
    ],
}

# Fixed sizes chosen so total attendances sum to a known, checkable value.
WORKING_SESSION_SIZES = [3, 4, 5, 6, 7, 8, 5]   # sum 38
WORKSHOP_SIZES = [7, 9, 11, 13, 15, 10, 12]     # sum 77
PLENARY_SIZES = [24, 28, 30, 32, 34]            # sum 148
# total = 263


def esc_ascii(s):
    return s


def make_members(n=45):
    members = []
    used_names = set()
    for i in range(1, n + 1):
        while True:
            fn = random.choice(FIRST_NAMES)
            ln = random.choice(LAST_NAMES)
            name = "{} {}".format(fn, ln)
            if name not in used_names:
                used_names.add(name)
                break
        members.append({
            "member_id": i,
            "name": name,
            "specialty": random.choice(SPECIALTIES),
            "year": random.choice(YEARS),
            "committee_role": random.choice(COMMITTEE_ROLES),
        })
    return members


def random_date(start, end):
    delta = (end - start).days
    return start + timedelta(days=random.randint(0, delta))


def make_events(member_ids):
    events = []
    event_id = 1
    date_cursor_start = date(2025, 9, 1)
    date_cursor_end = date(2026, 6, 15)

    def add_events(kind, sizes):
        nonlocal event_id
        names = EVENT_NAMES[kind]
        for idx, size in enumerate(sizes):
            attendees = random.sample(member_ids, size)
            events.append({
                "event_id": event_id,
                "name": names[idx % len(names)],
                "kind": kind,
                "date": random_date(date_cursor_start, date_cursor_end).isoformat(),
                "attendee_ids": sorted(attendees),
            })
            event_id += 1

    add_events("working_session", WORKING_SESSION_SIZES)
    add_events("workshop", WORKSHOP_SIZES)
    add_events("plenary", PLENARY_SIZES)
    return events


PROJECT_GROUP_NAMES = [
    "Line-Following Robot", "MemberInsight Dashboard",
    "IoT Weather Station", "IEEEXtreme Prep Team",
    "Solar Car Telemetry", "Chatbot Assistant",
]
PROJECT_GROUP_SIZES = [4, 5, 3, 6, 4, 5]


def make_project_groups(member_ids):
    groups = []
    pool = member_ids[:]
    random.shuffle(pool)
    cursor = 0
    for gid, (name, size) in enumerate(zip(PROJECT_GROUP_NAMES, PROJECT_GROUP_SIZES), start=1):
        # allow overlap across groups (members can be on >1 project),
        # but each group's own members are unique to itself
        group_members = random.sample(member_ids, size)
        groups.append({
            "group_id": gid,
            "name": name,
            "member_ids": sorted(group_members),
        })
    return groups


def main():
    members = make_members(45)
    member_ids = [m["member_id"] for m in members]
    events = make_events(member_ids)
    project_groups = make_project_groups(member_ids)

    data = {
        "members": members,
        "events": events,
        "project_groups": project_groups,
    }

    with open("data/branch_activity.json", "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)

    total_attendances = sum(len(e["attendee_ids"]) for e in events)
    by_kind = {}
    for e in events:
        by_kind.setdefault(e["kind"], []).append(len(e["attendee_ids"]))

    print("members={} events={} groups={}".format(
        len(members), len(events), len(project_groups)))
    print("total attendances={}".format(total_attendances))
    for kind, sizes in by_kind.items():
        print("  {:16s} n={:2d} sizes {}-{}".format(
            kind, len(sizes), min(sizes), max(sizes)))


if __name__ == "__main__":
    main()
