"""
Unit tests for backend/app/lists.py -- the single implementation of how
';'-separated text columns (certifications, skills) are parsed and
serialized (ADR-0001). No I/O, no database.
"""
import sys
from pathlib import Path

import pytest

REPO_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(REPO_ROOT / "backend"))

from app.lists import parse_list, serialize_list, add_items, remove_item  # noqa: E402


# ---- parse_list ----

def test_parse_list_splits_on_the_separator():
    assert parse_list("IEEE-101; PMP") == ["IEEE-101", "PMP"]


def test_parse_list_strips_whitespace_around_each_item():
    assert parse_list("  IEEE-101 ;PMP  ") == ["IEEE-101", "PMP"]


def test_parse_list_of_none_is_empty():
    assert parse_list(None) == []


def test_parse_list_of_empty_string_is_empty():
    assert parse_list("") == []


def test_parse_list_of_only_whitespace_is_empty():
    assert parse_list("   ") == []


def test_parse_list_drops_empty_segments_from_a_trailing_separator():
    assert parse_list("PMP;") == ["PMP"]


def test_parse_list_of_a_single_item_with_no_separator():
    assert parse_list("PMP") == ["PMP"]


# ---- serialize_list ----

def test_serialize_list_joins_with_separator_and_space():
    assert serialize_list(["IEEE-101", "PMP"]) == "IEEE-101; PMP"


def test_serialize_list_of_empty_list_is_none():
    assert serialize_list([]) is None


def test_serialize_list_of_none_is_none():
    assert serialize_list(None) is None


def test_serialize_list_drops_blank_entries():
    assert serialize_list(["PMP", "  ", ""]) == "PMP"


def test_serialize_list_dedupes_case_insensitively_keeping_first_spelling():
    assert serialize_list(["Python", "python", "PYTHON"]) == "Python"


def test_serialize_list_preserves_arrival_order():
    assert serialize_list(["b", "a", "c"]) == "b; a; c"


def test_serialize_list_rejects_an_item_containing_the_separator():
    with pytest.raises(ValueError):
        serialize_list(["C++; Python"])


def test_serialize_list_of_all_blank_entries_is_none():
    assert serialize_list(["", "   "]) is None


# ---- add_items / remove_item ----

def test_add_items_appends_to_existing_text():
    assert add_items("PMP", ["Scrum"]) == "PMP; Scrum"


def test_add_items_to_empty_text_starts_a_new_list():
    assert add_items(None, ["PMP"]) == "PMP"


def test_add_items_does_not_duplicate_an_existing_item_case_insensitively():
    assert add_items("PMP", ["pmp"]) == "PMP"


def test_remove_item_drops_the_matching_entry():
    assert remove_item("PMP; Scrum", "Scrum") == "PMP"


def test_remove_item_is_case_insensitive():
    assert remove_item("PMP; Scrum", "SCRUM") == "PMP"


def test_remove_item_of_the_only_entry_leaves_none():
    assert remove_item("PMP", "PMP") is None


def test_remove_item_not_present_is_a_no_op():
    assert remove_item("PMP; Scrum", "Java") == "PMP; Scrum"


def test_remove_item_from_empty_text_is_none():
    assert remove_item(None, "PMP") is None
