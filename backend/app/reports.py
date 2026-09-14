
import calendar
import io
from collections import Counter
from datetime import date, timedelta
from xml.sax.saxutils import escape as _xml_escape

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.lib.units import cm
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

from .engagement_bands import ENGAGEMENT_BANDS, get_engagement_label

INACTIVITY_WINDOW_DAYS = 90
_STYLES = getSampleStyleSheet()


def escape_for_paragraph(text):
    if text is None:
        return ""
    return _xml_escape(str(text))


def _parse_date(value):
    if not value:
        return None
    try:
        return date.fromisoformat(value)
    except (TypeError, ValueError):
        return None


def _table_style(header_bg=colors.HexColor("#465FFF")):
    return TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), header_bg),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("FONTSIZE", (0, 0), (-1, -1), 9),
        ("BOTTOMPADDING", (0, 0), (-1, 0), 6),
        ("TOPPADDING", (0, 0), (-1, 0), 6),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#d1d5db")),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f3f4f6")]),
    ])


def _document(buffer, title):
    return SimpleDocTemplate(
        buffer, pagesize=A4, title=title,
        leftMargin=2 * cm, rightMargin=2 * cm, topMargin=2 * cm, bottomMargin=2 * cm,
    )


def _header(title, subtitle, generated_on):
    return [
        Paragraph(title, _STYLES["Title"]),
        Paragraph(subtitle, _STYLES["Heading3"]),
        Paragraph(f"Generated on {generated_on.isoformat()}", _STYLES["Normal"]),
        Spacer(1, 0.5 * cm),
    ]


def _month_bounds(year, month):
    first_day = date(year, month, 1)
    last_day = date(year, month, calendar.monthrange(year, month)[1])
    return first_day, last_day


def compute_monthly_stats(members, year, month):
    if not isinstance(members, list):
        members = []
    first_day, last_day = _month_bounds(year, month)
    inactivity_cutoff = last_day - timedelta(days=INACTIVITY_WINDOW_DAYS)

    total_members = len(members)
    new_members = [m for m in members if (jd := _parse_date(m.get("join_date"))) is not None and first_day <= jd <= last_day]
    active_members = [m for m in members if (lad := _parse_date(m.get("last_activity_date"))) is not None and lad >= inactivity_cutoff]

    by_year = Counter(m.get("year") or "Unknown" for m in members)
    by_specialty = Counter(m.get("specialty") or "Unknown" for m in members)

    level_counts = Counter()
    for m in members:
        level = get_engagement_label(m.get("engagement_score")) or "No score yet"
        level_counts[level] += 1

    skill_counts = Counter()
    for m in members:
        skills = m.get("skills")
        if isinstance(skills, list):
            skill_counts.update(skills)

    return {
        "period_start": first_day,
        "period_end": last_day,
        "total_members": total_members,
        "new_members": len(new_members),
        "active_members": len(active_members),
        "inactive_members": total_members - len(active_members),
        "by_year": dict(sorted(by_year.items())),
        "by_specialty": dict(sorted(by_specialty.items())),
        "engagement_levels": {
            band["label"]: level_counts.get(band["label"], 0) for band in ENGAGEMENT_BANDS
        } | ({"No score yet": level_counts["No score yet"]} if level_counts["No score yet"] else {}),
        "top_skills": skill_counts.most_common(5),
    }


def build_monthly_report_pdf(members, year, month, generated_on=None):
    generated_on = generated_on or date.today()
    stats = compute_monthly_stats(members, year, month)
    month_label = stats["period_start"].strftime("%B %Y")

    buffer = io.BytesIO()
    doc = _document(buffer, title=f"MemberInsight Monthly Report - {month_label}")
    story = _header("IEEE ESSTHS MemberInsight", f"Monthly Branch Report &mdash; {month_label}", generated_on)

    summary_rows = [
        ["Metric", "Value"],
        ["Total members", str(stats["total_members"])],
        ["New members this month", str(stats["new_members"])],
        ["Active members (last 90 days)", str(stats["active_members"])],
        ["Inactive members", str(stats["inactive_members"])],
    ]
    story.append(Paragraph("Summary", _STYLES["Heading2"]))
    story.append(Table(summary_rows, style=_table_style(), hAlign="LEFT"))
    story.append(Spacer(1, 0.5 * cm))

    year_rows = [["Year", "Members"]] + [[k, str(v)] for k, v in stats["by_year"].items()]
    story.append(Paragraph("Members by year", _STYLES["Heading2"]))
    story.append(Table(year_rows, style=_table_style(), hAlign="LEFT"))
    story.append(Spacer(1, 0.5 * cm))

    specialty_rows = [["Specialty", "Members"]] + [[k, str(v)] for k, v in stats["by_specialty"].items()]
    story.append(Paragraph("Members by specialty", _STYLES["Heading2"]))
    story.append(Table(specialty_rows, style=_table_style(), hAlign="LEFT"))
    story.append(Spacer(1, 0.5 * cm))

    level_rows = [["Level", "Members"]] + [[k, str(v)] for k, v in stats["engagement_levels"].items()]
    story.append(Paragraph("Engagement level distribution", _STYLES["Heading2"]))
    story.append(Table(level_rows, style=_table_style(), hAlign="LEFT"))
    story.append(Spacer(1, 0.5 * cm))

    story.append(Paragraph("Top 5 skills", _STYLES["Heading2"]))
    if stats["top_skills"]:
        skill_rows = [["Skill", "Members"]] + [[k, str(v)] for k, v in stats["top_skills"]]
        story.append(Table(skill_rows, style=_table_style(), hAlign="LEFT"))
    else:
        story.append(Paragraph("No skills recorded.", _STYLES["Normal"]))

    doc.build(story)
    return buffer.getvalue()


def find_participants(members, list_field, match_key, match_value):
    if not isinstance(members, list):
        return []
    results = []
    for member in members:
        entries = member.get(list_field)
        if not isinstance(entries, list):
            continue
        for entry in entries:
            if isinstance(entry, dict) and entry.get(match_key) == match_value:
                results.append((member, entry))
                break
    return results


def _participation_table(participants, extra_column=None):
    header = ["Name", "Specialty", "Year", "Engagement level"]
    if extra_column:
        header.insert(3, extra_column["header"])
    rows = [header]
    for member, entry in participants:
        level = get_engagement_label(member.get("engagement_score")) or "No score yet"
        row = [member.get("name") or "", member.get("specialty") or "", member.get("year") or "", level]
        if extra_column:
            row.insert(3, extra_column["get"](entry))
        rows.append(row)
    return rows


def build_participation_report_pdf(members, list_field, match_key, match_value, title_text, generated_on=None, extra_column=None):
    generated_on = generated_on or date.today()
    participants = find_participants(members, list_field, match_key, match_value)

    buffer = io.BytesIO()
    doc = _document(buffer, title=title_text)
    story = _header("IEEE ESSTHS MemberInsight", escape_for_paragraph(title_text), generated_on)
    story.append(Paragraph(f"Total: {len(participants)}", _STYLES["Heading2"]))
    story.append(Spacer(1, 0.3 * cm))

    if participants:
        rows = _participation_table(participants, extra_column=extra_column)
        story.append(Table(rows, style=_table_style(), hAlign="LEFT"))
    else:
        story.append(Paragraph("No matching members found.", _STYLES["Normal"]))

    doc.build(story)
    return buffer.getvalue()


def build_post_event_report_pdf(members, event_name, generated_on=None):
    return build_participation_report_pdf(
        members, list_field="events_attended", match_key="event_name", match_value=event_name,
        title_text=f"Post-Event Report - {event_name}", generated_on=generated_on,
    )


def build_travel_grant_report_pdf(members, grant_name, generated_on=None):
    return build_participation_report_pdf(
        members, list_field="travel_grant_applications", match_key="grant_name", match_value=grant_name,
        title_text=f"Travel Grant Report - {grant_name}", generated_on=generated_on,
        extra_column={"header": "Status", "get": lambda entry: entry.get("status") or "unknown"},
    )