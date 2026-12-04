# Member Recommendations

**Status:** present and working, entirely on the **frontend** — no backend
endpoint exists for this feature. MVP feature, CDC Section 3.2
("Recommandations : suggestions de certifications ou formations selon le
profil").

**What question it answers:** what should this specific member do next to
raise their engagement score.

**Data consumed:** a single already-fetched `MemberOut` object (from
`GET /members/{id}`) — no additional network call, no server-side
computation.

**Method, as implemented** (`frontend/src/lib/recommendations.js`):

A fixed, ordered list of six rules (`RULES`), each a pure function of a
normalized profile (`normalizeProfile`) derived from the member object:

| Rule | Fires when | Points shown |
|---|---|---|
| Attend the next branch activity | inactive (idle > 3 months) | `2` |
| Join an organising committee | zero committee roles | `2` |
| Complete a first IEEE certification | zero certifications | `1.5` |
| Skill-based training (one of Python / Machine Learning / Embedded / Networking) | a listed skill matches a known training track and no matching certification is already held | `1.5` |
| Submit a Travel Grant application | zero applications on file | `1` |
| Attend a first branch event | zero events attended and not inactive | `1` |

All rules that apply are collected, sorted by descending `points`, and the
top 3 (`limit`, default) are shown. This runs client-side only, in
`MemberProfilePage.jsx` — confirmed by reading the component and by the
absence of any recommendation-related route in `GET /openapi.json`.

## Assumptions identifiable in the code

- The `points` value shown for each rule is **not** computed from the
  actual scoring formula at the time of recommendation — it is a
  hardcoded number in the rule table, manually kept in sync with
  `backend/app/scoring.py`'s weights by the developer (the code comment
  says as much: *"`points` is the engagement-score movement the action
  produces, read straight off the CDC's scale"*). Nothing enforces that
  these two independently-maintained numbers stay equal if either the
  formula or this table changes.
- The skill-to-training mapping (`SKILL_TRAINING`) covers exactly four
  skills (`python`, `machine learning`, `embedded`, `networking`) —
  case-insensitive substring match against the member's lowercased skill
  list. Any other skill produces no training recommendation.
- Idle-month computation (`monthsSince`) deliberately avoids parsing
  `"YYYY-MM-DD"` with `new Date()` (which the code comments note shifts by
  a day in negative-UTC-offset timezones), instead computing whole months
  from the string parts directly.

## Limitations this output does not support

- **Not personalized beyond the fixed rule set** — no ranking by
  historical uptake, no A/B-tested ordering, no consideration of a
  member's stated interests beyond their existing skill list.
- **The displayed point values can drift from the real score impact**
  since they are a separately maintained constant, not a live computation
  against `compute_engagement_score()` — see [constants.md](../constants.md).
- **No feedback loop**: nothing in the repository records whether a
  member (or officer, since only officers use this dashboard) ever acted
  on a shown recommendation.

## How to reproduce

```bash
cd frontend
npm test -- --run lib/recommendations   # covered by lib/recommendations.test.jsx
```
Confirmed: this test file passed as part of the full 91/91 frontend suite
run during this documentation pass (2026-09-15).
