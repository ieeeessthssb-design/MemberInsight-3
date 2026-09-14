ENGAGEMENT_BANDS = [
    {"id": "low", "label": "Low (0-3.9)", "min": 0},
    {"id": "medium", "label": "Medium (4-6.9)", "min": 4},
    {"id": "high", "label": "High (7-10)", "min": 7},
]

_BANDS_BY_THRESHOLD_DESC = sorted(ENGAGEMENT_BANDS, key=lambda b: b["min"], reverse=True)


def get_engagement_level(score):
    if not isinstance(score, (int, float)) or isinstance(score, bool):
        return None
    if score != score:  # NaN check
        return None
    for band in _BANDS_BY_THRESHOLD_DESC:
        if score >= band["min"]:
            return band["id"]
    return None


def get_engagement_label(score):
    level_id = get_engagement_level(score)
    if level_id is None:
        return None
    return next(b["label"] for b in ENGAGEMENT_BANDS if b["id"] == level_id)