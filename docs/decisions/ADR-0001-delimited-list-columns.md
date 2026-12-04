# ADR-0001: Store `certifications` / `skills` as `";"`-delimited text columns

**Status:** Decided — option (a). Signed off when officer write access was
added (see the *Decision* section at the end).

**Value found:** `members.certifications` and `members.skills` are
`VARCHAR` columns holding a `";"`-joined string (e.g. `"IEEE-101; PMP"`),
not a normalized child table, a native Postgres array, or a JSON column.

**Where it lives:**
- Schema: `db/init/01_schema.sql`.
- Parsing (three independent implementations of the same split logic):
  `backend/app/routers/members.py::_to_list`,
  `backend/app/scoring.py::_parse_list`,
  `backend/app/clustering.py::_split`.
- The separator itself, `";"`, is `CERT_SEPARATOR` in `scoring.py` but is
  re-typed as a literal `";"` in the other two modules rather than imported.

**What depends on it:** every endpoint and pipeline stage that reads
certifications or skills — `GET /members`, `GET /members/{id}`, the
engagement score formula, clustering's feature matrix, and both notebooks.

**Rationale recorded in the repository:** none for the delimited-string
design itself. `scoring.py`'s own comment on the separator character reads
*"⚠️ à confirmer — notebook utilise ';', pas ','"* — the code itself flags
this as still needing confirmation, not as a settled design.

**Risk surfaced by this choice:** the same parsing logic is duplicated three
times; a future change to the separator or its escaping would need to be
applied in three places to stay consistent, with nothing in the codebase
enforcing that.

**Recommendation for sign-off:** decide whether to (a) formally document
`";"` as the canonical separator with a single shared parsing utility, or
(b) migrate to a normalized `member_certifications` / `member_skills` table.
Not decided here — this record exists to make the choice visible, not to
make it.

## Decision (taken when officers gained write access)

Option **(a)**: `";"` is the canonical separator, and the parsing lives in a
single shared utility, `backend/app/lists.py`.

**Why now:** adding member CRUD forced the question. As long as the application
only ever read these columns, three duplicate parsers were redundant but
harmless. Writing to them needs the inverse operation (serialising a list back
to text), and a writer that disagreed with any reader about the separator would
silently corrupt data.

**Why not (b), the normalized child tables:** the delimited columns are read by
`scoring.py`, `clustering.py`, `stats.py`'s `/stats/skills` aggregation,
`seed.py`, `scripts/load_members.py`, the report builder and both notebooks.
Normalising would have meant rewriting all of them, with a migration, to
support a feature that does not need it.

**What changed in the code:**
- `backend/app/lists.py` is now the only place that knows the storage format:
  `LIST_SEPARATOR`, `parse_list`, `serialize_list`, `add_items`, `remove_item`.
- The four copies of the splitter that existed
  (`routers/members.py::_to_list`, `scoring.py::_parse_list`,
  `clustering.py::_split`, and `routers/stats.py::_split` — one more than this
  record originally listed) now all delegate to it. `scoring.CERT_SEPARATOR`
  is kept as an alias of `LIST_SEPARATOR` because the notebooks import it.
- `serialize_list` **rejects an entry containing `";"`** rather than writing it,
  and the API surfaces that as a 422. Without this, an officer typing
  `"C++; Python"` into the skills field would silently create two entries.
- Entries are de-duplicated case-insensitively on write, so adding `"python"`
  to a member who already has `"Python"` is a no-op.

**What this does not change:** the storage format itself, every existing row,
and every reader's behaviour. The risk this record originally surfaced — one
change to the separator needing three coordinated edits — is now closed: there
is one definition.
