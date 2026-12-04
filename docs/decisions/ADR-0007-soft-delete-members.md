# ADR-0007: Removing a member archives the row instead of deleting it

**Status:** Decided — taken deliberately when officer write access was added,
rather than found in existing code.

**Decision:** `DELETE /members/{member_id}` sets `members.is_archived = TRUE`
and returns 204. The row, and its `activity_log` history, are kept.
`POST /members/{member_id}/restore` reverses it.

**Where it lives:**
- Column: `members.is_archived BOOLEAN NOT NULL DEFAULT FALSE`, declared in
  `backend/app/models.py`, `db/init/01_schema.sql`, and added to
  already-provisioned databases by `backend/app/migrations.py`.
- The shared predicate `models.NOT_ARCHIVED`, applied by every read path.
- Endpoints: `backend/app/routers/members.py`.

**Rationale:** the roster is the branch's own record of its members, edited by
hand by officers under time pressure. A mis-click on a table row should not be
able to destroy a member's entire history — including the `activity_log`
entries that a hard delete would cascade away. The reversible version costs one
column and one predicate.

**What depends on it:** an archived member must disappear from *every* read, or
the roster and the statistics would contradict each other on screen. The filter
is therefore applied in:

| Location | How |
|---|---|
| `routers/members.py` | `list_members` (unless `include_archived=true`), `get_member`, `get_member_score`, and every write route via `_get_visible_member_or_404` |
| `routers/stats.py` | all five endpoints — the four ORM queries use `NOT_ARCHIVED`; `MONTHLY_TREND_SQL` re-states `WHERE is_archived = FALSE` in raw SQL because `generate_series` keeps that query Postgres-specific |
| `routers/clusters.py` | `_load_members`, so archived members do not pull the k-means centroids |
| `routers/reports.py` | `_get_members`, so generated PDFs match the dashboard |

**Consequence to know about:** adding a read path over `members` means
remembering this filter. Nothing in the schema enforces it — a plain
`db.query(Member).all()` silently includes archived rows. `NOT_ARCHIVED` exists
as one named predicate to make the omission visible in review.

**Alternative rejected:** a hard `DELETE`, which is simpler and needs no column,
but is unrecoverable from the UI and would cascade to `activity_log`.
`GET /members?include_archived=true` plus a "Show archived" toggle gives
officers the same "it's really gone" view without the irreversibility.
