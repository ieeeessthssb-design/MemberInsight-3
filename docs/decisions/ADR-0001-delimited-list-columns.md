# ADR-0001: Store `certifications` / `skills` as `";"`-delimited text columns

**Status:** Pending sign-off.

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
