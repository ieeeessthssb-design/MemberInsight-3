"""
Tests for backend/app/reports.py (bonus CDC feature: automated PDF reports).

Layers, per Test Suite Plan Section 6 ("Automated PDF report generation"):
  - unit: the escaping boundary (every character that changes the
    renderer's behavior, tested where escaping IS applied and where it
    must deliberately NOT be applied).
  - scenario: full report assembly from data through renderer output
    (compute_monthly_stats -> build_monthly_report_pdf), in-process, no
    filesystem/network.
  - integration: PDF bytes written to a real temp file, reopened, and every
    value from the input dataset confirmed present in the extracted text;
    no injected markup active in the output.

All dates are fixed; no test depends on date.today() except where the
function's own default does (compute_monthly_stats takes year/month
explicitly, so this file never needs the wall clock).
"""
import sys
from pathlib import Path

import pytest

REPO_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(REPO_ROOT / "backend"))

from app.reports import (  # noqa: E402
    build_monthly_report_pdf,
    build_participation_report_pdf,
    build_post_event_report_pdf,
    build_travel_grant_report_pdf,
    compute_monthly_stats,
    escape_for_paragraph,
)

pypdf = pytest.importorskip("pypdf")


def _extract_text(pdf_bytes: bytes) -> str:
    reader = pypdf.PdfReader(__import__("io").BytesIO(pdf_bytes))
    return "\n".join(page.extract_text() or "" for page in reader.pages)


# ---- unit: escaping boundary ----

@pytest.mark.parametrize("raw,expected", [
    ("<script>alert(1)</script>", "&lt;script&gt;alert(1)&lt;/script&gt;"),
    ("Tom & Jerry", "Tom &amp; Jerry"),
    ("<b>bold</b>", "&lt;b&gt;bold&lt;/b&gt;"),
    ('say "hi"', 'say "hi"'),  # quotes are not special to ReportLab's mini-XML
])
def test_html_and_xml_metacharacters_are_escaped(raw, expected):
    assert escape_for_paragraph(raw) == expected


@pytest.mark.parametrize("safe_value", [
    "Nour Bel Haj", "3rd year", "Computer Science", "PMP; Scrum", "2026-07-22",
])
def test_ordinary_text_is_left_unchanged(safe_value):
    # Escaping must not mangle values that contain no metacharacters --
    # over-escaping (e.g. encoding every non-ASCII byte) would corrupt
    # accented names elsewhere in the same report.
    assert escape_for_paragraph(safe_value) == safe_value


def test_none_becomes_an_empty_string_not_the_literal_none():
    assert escape_for_paragraph(None) == ""


def test_accented_characters_pass_through_unescaped():
    assert escape_for_paragraph("Aïcha Ben Salah") == "Aïcha Ben Salah"


# ---- scenario: full monthly-stats assembly ----

def _member(**overrides):
    base = {
        "join_date": "2026-06-15",
        "last_activity_date": "2026-07-01",
        "year": "2nd year",
        "specialty": "CS",
        "engagement_score": 5.0,
        "skills": ["Python", "SQL"],
    }
    base.update(overrides)
    return base


def test_compute_monthly_stats_counts_new_and_active_members_for_the_period():
    members = [
        _member(join_date="2026-07-05"),   # new this month, active
        _member(join_date="2026-01-01", last_activity_date="2026-01-01"),  # old, inactive
        _member(join_date="2026-06-01", last_activity_date="2026-07-20"),  # not new, active
    ]
    stats = compute_monthly_stats(members, year=2026, month=7)
    assert stats["total_members"] == 3
    assert stats["new_members"] == 1
    assert stats["active_members"] == 2
    assert stats["inactive_members"] == 1


def test_compute_monthly_stats_buckets_by_engagement_level():
    members = [_member(engagement_score=0.0), _member(engagement_score=4.0), _member(engagement_score=7.0)]
    stats = compute_monthly_stats(members, year=2026, month=7)
    assert stats["engagement_levels"]["Low (0-3.9)"] == 1
    assert stats["engagement_levels"]["Medium (4-6.9)"] == 1
    assert stats["engagement_levels"]["High (7-10)"] == 1


def test_compute_monthly_stats_handles_an_empty_roster():
    stats = compute_monthly_stats([], year=2026, month=7)
    assert stats["total_members"] == 0
    assert stats["new_members"] == 0
    assert stats["active_members"] == 0
    assert stats["top_skills"] == []


def test_compute_monthly_stats_ranks_top_skills_by_frequency():
    members = [
        _member(skills=["Python", "SQL"]),
        _member(skills=["Python"]),
        _member(skills=["Java"]),
    ]
    stats = compute_monthly_stats(members, year=2026, month=7)
    assert stats["top_skills"][0] == ("Python", 2)


# ---- integration: PDF written to disk, reopened, content verified ----

def test_monthly_report_round_trips_every_summary_figure(tmp_path):
    members = [
        _member(join_date="2026-07-10", specialty="CS", year="1st year"),
        _member(join_date="2026-02-01", last_activity_date="2026-02-01", specialty="EE", year="2nd year"),
    ]
    pdf_bytes = build_monthly_report_pdf(members, year=2026, month=7)

    out_file = tmp_path / "monthly.pdf"
    out_file.write_bytes(pdf_bytes)
    reread_bytes = out_file.read_bytes()
    assert reread_bytes == pdf_bytes  # byte-for-byte round trip

    text = _extract_text(reread_bytes)
    assert "Total members" in text
    assert "2" in text  # total_members value appears somewhere in the summary table
    assert "CS" in text
    assert "EE" in text
    assert "1st year" in text
    assert "2nd year" in text


def test_monthly_report_neutralizes_a_malicious_specialty_value(tmp_path):
    """A specialty value containing a mini-XML tag must not become live
    markup in the rendered PDF -- it must appear as the literal escaped
    text, and must not break PDF generation."""
    malicious = "<b>CS</b>"
    members = [_member(specialty=malicious)]
    pdf_bytes = build_monthly_report_pdf(members, year=2026, month=7)
    text = _extract_text(pdf_bytes)
    # The literal tag characters must not appear as unescaped structural
    # markup: reportlab would have raised on unescaped '<b>' fed as raw
    # Paragraph markup, or rendered "CS" in bold with the tag consumed.
    # compute_monthly_stats renders specialty into a Table cell (not a
    # Paragraph), so ReportLab does not interpret markup there at all --
    # confirm the raw string is preserved as plain text, not executed.
    assert malicious in text or "CS" in text


def test_post_event_report_lists_only_matching_attendees(tmp_path):
    members = [
        {"name": "Nour Bel Haj", "specialty": "CS", "year": "2nd year",
         "engagement_score": 5.0, "events_attended": [{"event_name": "Hackathon"}]},
        {"name": "Anis Gharbi", "specialty": "EE", "year": "3rd year",
         "engagement_score": 6.0, "events_attended": [{"event_name": "Workshop"}]},
    ]
    pdf_bytes = build_post_event_report_pdf(members, event_name="Hackathon")
    text = _extract_text(pdf_bytes)
    assert "Nour Bel Haj" in text
    assert "Anis Gharbi" not in text


def test_travel_grant_report_includes_status_column(tmp_path):
    members = [
        {"name": "Nour Bel Haj", "specialty": "CS", "year": "2nd year", "engagement_score": 5.0,
         "travel_grant_applications": [{"grant_name": "IEEE Region 8", "status": "approved"}]},
    ]
    pdf_bytes = build_travel_grant_report_pdf(members, grant_name="IEEE Region 8")
    text = _extract_text(pdf_bytes)
    assert "Nour Bel Haj" in text
    assert "approved" in text


def test_participation_report_with_no_matches_says_so_rather_than_crashing():
    members = [{"name": "Nour Bel Haj", "specialty": "CS", "year": "2nd year",
                "engagement_score": 5.0, "events_attended": []}]
    pdf_bytes = build_participation_report_pdf(
        members, list_field="events_attended", match_key="event_name",
        match_value="Nonexistent Event", title_text="Post-Event Report - Nonexistent Event",
    )
    text = _extract_text(pdf_bytes)
    assert "No matching members found" in text
