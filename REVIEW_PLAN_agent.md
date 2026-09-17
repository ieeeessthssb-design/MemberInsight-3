# MemberInsight — Testing & Review Plan

**IEEE ESSTHS Programme Technique Estival 2026 — Projet 3**
**Covers Sprint 4 tickets: functional testing pass, security review, UI/UX review**
**Audience: the AI agent conducting the review. Not a tutorial.**

---

## 1. Your mandate

Conduct a full pre-delivery review of MemberInsight and produce one report.
You are reviewing, not building. Your output is findings and evidence, not
features.

This plan tells you **what to check and what must be true for a check to
pass**. It deliberately does not explain the underlying concepts to you.
Assume you understand them. Assume the readers of your report do not.

**The explanation burden moves to your report.** For every finding you
record, the report must explain the concept involved, in plain language, at
the point of use. A team member reading your report should not have to
search anything to understand what you found or why it matters.

Report readers are: the five-person project team (mixed experience, some in
first-year CS), the supervisor, and whoever writes the PFE report. Write for
all three.

---

## 2. Operating rules

Follow these for the whole review. Violating any of them invalidates the
findings that depend on it.

1. **Verify against the code, never against a tracker, document, or
   tutorial.** The Notion board is known to have drifted from reality. Prior
   session handoffs make claims about what was built. Treat every such claim
   as an allegation to be confirmed by execution.
2. **Do not report a finding you have not reproduced.** If you inferred
   something by reading code without running it, label it as inference in
   the report and say so explicitly. Never present inference as observation.
3. **Do not fix anything.** If you find a defect, record it. If a fix is
   trivial and you are confident, propose it in the report as a
   recommendation with the exact change described — do not apply it. The
   team decides what lands.
4. **Do not regenerate or modify the synthetic datasets.** Every number in
   the existing tutorials is tied to specific generator seeds. Regenerating
   silently invalidates all of them. If you believe a dataset is wrong, say
   so as a finding.
5. **Do not tune any constant, threshold, weight, or hyperparameter**, even
   if tuning improves a metric. Adjusting a value until output looks correct
   is itself a finding about the value, not a fix.
6. **Never use real member data.** Branch member data is confidential and
   officer-restricted per the CDC. Synthetic data only, for every check.
7. **A passing test is not evidence that behaviour is correct.** Confirm the
   test would fail if the behaviour broke. Vacuous tests are a finding.
8. **Record what you could not check and why.** An honest gap is worth more
   than a guessed pass. Unverifiable items get their own report section.

---

## 3. Severity model

Classify every finding with exactly one level. Justify the level in the
report — do not simply assert it.

| Level | Definition | Consequence |
|---|---|---|
| **Blocker** | Prevents delivery, or exposes confidential data, or makes a graded deliverable wrong | Must be resolved before soutenance |
| **Major** | Feature does not meet its CDC requirement, or a defect a user will hit in normal use | Resolve before soutenance if time allows; otherwise disclose in the report and the demo |
| **Minor** | Real defect with limited impact or an easy workaround | Log; fix if cheap |
| **Observation** | Not a defect. Risk, debt, inconsistency, or a decision needing sign-off | Route to the PFE report and the supervisor |

Anything touching confidential member data is a **Blocker** by default.
Argue explicitly if you downgrade one.

---

## 4. Evidence standard

Every finding must carry:

- **Reproduction** — the exact sequence that triggers it, in enough detail
  that a teammate reproduces it without asking you a question.
- **Observed vs. expected** — what happened, and what should have.
- **Basis for "expected"** — cite the CDC, the roadmap, the scrum breakdown,
  or state plainly that no document specifies it and you are applying
  judgement. Never present your own judgement as a documented requirement.
- **Blast radius** — what else is affected.

For anything you could not reproduce deterministically, state the conditions
under which it appeared and how many attempts out of how many.

---

## 5. Review phases

Work in this order. Later phases depend on earlier ones. Do not skip ahead;
if Phase 0 fails, most later results are meaningless and you must say so.

---

### Phase 0 — Establish what actually exists

**Run this first and report it first. Everything else is conditional on it.**

Prior work was built and verified inside session environments, not against
the project repository. Tutorials contain full source for code that may
never have been committed. Board statuses are known-unreliable.

Determine and record:

- Which features exist in the actual repository, on which branch, at which
  commit.
- Which features exist only as tutorial text.
- Which tests exist in the repo and which pass on a clean checkout.
- Where every board ticket's status disagrees with the code.

**Pass criteria:** You can state, per feature, exactly one of: *in the repo
and running*, *in the repo and broken*, *tutorial only*, or *absent*. No
feature is left ambiguous.

**Explain in the report:** why a verified-in-a-harness feature is not the
same as a delivered feature, and what the team must do differently so this
gap cannot recur. State the delivery risk in plain terms: a feature that
exists only in a tutorial cannot be demonstrated at the soutenance.

---

### Phase 1 — Reproducibility

Reproducibility carries **20% of the project grade** jointly with code
quality. Treat it as a graded deliverable, not hygiene.

Verify on a clean environment, from a fresh clone, with no access to any
prior session state:

- Dependencies install from a committed manifest, with versions pinned
  tightly enough that results do not shift.
- Every notebook runs top to bottom without manual intervention and without
  hidden out-of-order state.
- All random seeds are fixed wherever a result is reported.
- Datasets are either committed or regenerable by a committed script.
- Documented setup instructions are sufficient and complete — follow them
  literally, do not fill gaps from your own knowledge.

**Vulnerabilities to rule out:**

- Results that change between runs on identical inputs.
- Notebooks that only work in the authoring order.
- Absolute paths, machine-specific configuration, or undeclared environment
  variables.
- Library version drift silently changing numeric results — check
  especially anything where a default value is version-dependent.
- Committed artifacts that cannot be regenerated from committed code.

**Pass criteria:** A person with the repo and the README reaches a running
system and reproduces the documented numbers, without asking the team
anything.

**Explain in the report:** what reproducibility means for this project
concretely, why it is graded, and what specifically breaks if a number in
the PFE report cannot be regenerated on demand.

---

### Phase 2 — Functional correctness against the CDC

Check each MVP feature against its CDC specification, not against its
implementation's own assumptions.

Cover: dashboard overview and its charts, temporal evolution, top skills,
member profile view, engagement score, recommendations, search, combinable
filters, CSV export. Then bonus features present: PDF reports, clustering,
attrition prediction, collaboration graph.

For each, verify:

- The feature exists, is reachable through the UI, and works end to end —
  not merely that an endpoint responds.
- Behaviour matches the CDC's wording, including where the wording is
  narrow. **Specifically check whether the engagement score range is
  inclusive or strictly greater than the CDC's example threshold**; a
  prior decision chose inclusive where the CDC wrote strictly greater, and
  the discrepancy was never resolved.
- The engagement score matches the CDC's barème exactly: event
  participation, committee role, certification, grant application, tenure
  per semester, and the inactivity penalty.
- Boundary behaviour: empty result sets, a member with zero activity, a
  brand-new member, a member missing optional fields entirely, the maximum
  and minimum possible scores, and every filter combination producing zero
  matches.
- Search behaves correctly for the branch's actual names — accented
  characters and French/Tunisian name forms — and does not produce
  cross-category false positives.

**Vulnerabilities to rule out:**

- A member record missing an optional field crashing a view. This has
  happened before in this project and the failure mode was
  order-dependent — a defect that only appears for *non-matching* queries.
  Probe deliberately for it.
- Filters that silently drop records rather than matching zero.
- Aggregate counts that disagree with the underlying detail views.
- A score displayed in one place disagreeing with the same score computed
  elsewhere.
- Off-by-one errors at band boundaries. Test the exact boundary values, not
  values near them.
- Date handling across timezones, and any use of the current wall-clock time
  where a fixed reference date belongs.

**Pass criteria:** Every MVP feature demonstrably satisfies its CDC clause,
with boundary cases behaving sensibly and consistently across views.

**Explain in the report:** for each failure, what the correct behaviour
should be and why, citing the CDC clause. Where the CDC is ambiguous, say so
and present the options rather than picking one silently.

---

### Phase 3 — Access control and data protection

The CDC restricts member data to officers. This phase is the highest-risk
part of the review. Default every finding here to **Blocker**.

Authentication work has reportedly been completed. Several analytics
endpoints were written *after* that work landed and were authored carrying
explicit `TODO(auth)` markers. **Do not assume any route is protected. Test
every route individually.**

Verify:

- Every endpoint that returns member data rejects unauthenticated requests.
- Every such endpoint rejects authenticated non-officer requests, if any
  non-officer role can exist.
- Enumerate the full route list from the running application itself, not
  from documentation. Confirm no route was missed — in particular the
  reports routes, the clustering routes, the attrition risk route, and the
  collaboration graph route.
- Authorization is enforced server-side. A UI that hides a control is not
  access control.
- Token handling is sound: expiry enforced, signature verified, algorithm
  fixed, no acceptance of unsigned or weakly-signed tokens, no sensitive
  claims exposed.
- Direct object access is controlled — a member identifier cannot be
  substituted to retrieve records the caller should not see.
- Error responses and logs do not leak member data, internal paths, stack
  traces, or query structure.
- No secrets, credentials, connection strings, or tokens are committed to
  the repository or present in client-side bundles. Check history, not just
  the working tree.
- CORS configuration does not permit arbitrary origins.

**Additional exposure specific to this project — check each explicitly:**

- **Data leaving the application.** CSV export and PDF report downloads
  write member data to an officer's local disk, beyond any control the
  application enforces afterward. Confirm this is deliberate, scoped, and
  documented.
- **Over-broad responses.** Filtering was implemented client-side on the
  argument that the member table is small. Confirm what the server actually
  sends. If the full member list reaches the browser, that is acceptable
  only while every user is an officer — state that dependency explicitly as
  a constraint the team must not silently break.
- **Inferential disclosure.** The attrition endpoint returns a per-member
  prediction that a named individual is likely to leave. The collaboration
  graph exposes inferred relationships between named members that no member
  reported or consented to. Both are more sensitive than the underlying
  member table. Assess and report whether they should be officer-only,
  further restricted, aggregated, or withheld pending a branch decision.

**Pass criteria:** No route returns member data without authenticated
officer authorization. No secret is present in the repository or its
history. Every path by which data leaves the application is enumerated and
deliberate.

**Explain in the report:** what each vulnerability class means, how it would
be exploited in practice, and what an attacker or a curious non-officer
member would actually gain. For the inferential disclosure items, explain
plainly why a prediction or a relationship graph is more sensitive than the
data it was computed from — this is the point the team is least likely to
have considered.

---

### Phase 4 — Input handling and injection

Verify every point where external or user-controlled input enters the system
or leaves it in a structured format.

**Vulnerabilities to rule out:**

- **Spreadsheet formula injection in CSV export.** Values beginning with
  formula-triggering characters must be neutralised. A prior decision
  applied this to text fields but deliberately not to numeric fields so that
  a legitimate negative score is not mangled. Confirm that boundary is
  implemented as described and that no text path bypasses it.
- **Markup injection in PDF generation.** The reporting library parses
  certain text as markup. This has already caused two real defects: an
  ampersand in an event name rendering incorrectly, and a bracketed word
  being silently discarded with no error. Escaping was applied only on the
  path into parsed text, and deliberately not to table cells or document
  metadata. Verify that boundary holds in both directions — unescaped where
  it must be escaped, and not double-escaped where it must not.
- **Query and parameter injection** anywhere user input reaches a database
  query or a filter expression.
- **Unvalidated numeric and range parameters** on any endpoint. The
  collaboration graph accepts a caller-supplied threshold. Confirm out-of-
  range, negative, zero, non-numeric, and extreme values are rejected or
  clamped rather than producing an unbounded response.
- **Path traversal or arbitrary write** via any user-influenced filename on
  export or upload.
- **Cross-site scripting** anywhere member-supplied text is rendered.
- **Encoding correctness.** Accented characters must survive every round
  trip: storage, search, filter, CSV export, PDF render, and display.

**Specific unverified item — raise its status explicitly:** CSV output was
given a byte-order mark for spreadsheet compatibility with accented names.
Automated tests confirm the bytes. **Nobody has opened the file in a real
spreadsheet application.** Either complete that manual verification or record
it as an outstanding gap. Do not mark it passed on the strength of the
automated test alone.

**Pass criteria:** No input reaches an interpreter, renderer, filesystem
path, or exported document without appropriate handling for that specific
destination.

**Explain in the report:** each injection class, what the attacker-controlled
input is, and what the consequence is for this project — including the case
where the "attacker" is simply a member whose real name or an event's real
title contains an awkward character.

---

### Phase 5 — Analytical integrity

This project's output is analysis. A wrong number presented confidently is a
worse failure than a crash, because nothing surfaces it. **25% of the grade
is the relevance and richness of the analyses.**

Verify:

- **No target leakage in the attrition model.** Confirm that features are
  computed strictly from information available at the cutoff date, and that
  the invariance property holds: injecting activity after the cutoff must
  not change any feature value. Confirm the guarding test is not vacuous.
- **Every reported metric is accompanied by its baseline.** A metric without
  a comparison point is not a result. Confirm the majority-class baseline is
  reported alongside accuracy everywhere accuracy appears.
- **Metrics reported are appropriate to the class balance.** Flag any place
  where accuracy alone is presented on imbalanced data.
- **No extrapolation beyond the training range** at serving time, and no
  systematic distribution shift between training and serving inputs going
  unhandled.
- **Cluster and community results are not over-interpreted.** Confirm that
  unstable per-feature coefficients, and any result traceable to how the
  synthetic data was generated, are not presented as findings about real
  members.
- **Graph edge weighting** accounts for group size, so that large-attendance
  events do not dominate by combinatorics alone.
- **Derived quantities agree across implementations.** Confirm that any
  value computed in more than one place produces the same answer.
- **Deterministic results** where determinism is claimed.

**Vulnerabilities to rule out:**

- A metric improving because a defect was introduced. Leakage makes numbers
  look *better*, so it is never investigated by someone who is pleased with
  the result. Check the direction of every suspiciously strong result.
- Constants tuned until output matched an expected answer.
- Charts whose axes, scales, aggregation, or units misrepresent the
  underlying data.
- Visualisations implying precision, causation, or certainty the analysis
  does not support.
- Any conclusion in the documentation not supported by output you can
  reproduce.

**Pass criteria:** Every published number is reproducible, accompanied by a
baseline or comparison, and its stated limitations match what the method
actually supports.

**Explain in the report:** what target leakage is and why it presents as
success rather than failure; why accuracy misleads on imbalanced data; and
why a model fitted or tuned against the thing it is meant to predict tells
you nothing. Explain these to a reader who has not taken a statistics
course.

---

### Phase 6 — Consistency and duplication

Verify that the system does not contradict itself.

- **Engagement thresholds are duplicated across the Python backend and the
  JavaScript frontend with nothing enforcing that they match.** This is a
  known, recorded defect. Confirm the current values, confirm whether they
  currently agree, and assess the consequence when they drift.
- Locate every other duplicated constant, threshold, band, or business rule
  across backend, frontend, notebooks, and documentation.
- Confirm field naming is consistent across API, database, notebooks, and
  documentation — including identifier type and date field naming, both of
  which are recorded as unresolved.
- Confirm the same entity is represented consistently everywhere,
  particularly where the documented schema says one thing and the
  implementation does another.

**Compile the full list of invented constants** — every threshold, band,
window, weight, horizon, and cluster count chosen by a developer rather than
specified by a project document. At minimum: engagement band boundaries, the
inactivity window, the attrition horizon, the cluster count, the project
group weight, and the graph pruning threshold. For each, record its current
value, where it is defined, how many places define it, what depends on it,
and whether any project document authorises it.

**Vulnerabilities to rule out:**

- Two components disagreeing about whether the same member is engaged,
  inactive, or at risk.
- Documentation describing behaviour the code does not implement.
- A constant changed in one location and not the others.
- An inactivity window used for scoring that differs from the one used for
  reporting, so a report and a score contradict each other about the same
  member.

**Pass criteria:** One authoritative definition per business rule, or an
explicit recorded justification for each duplication.

**Explain in the report:** why duplicated business rules are a defect even
while the values happen to agree, and what the team should adopt as a single
source of truth.

---

### Phase 7 — Performance and resource safety

Several analytics endpoints retrain or recompute their models on every
request rather than using a persisted artifact. At the current data scale
this is acceptable. Confirm that, and establish where it stops being true.

Verify:

- Response times for every endpoint at current data volume.
- Behaviour at ten and one hundred times current volume, at minimum for the
  clustering, attrition, and graph endpoints.
- No unbounded response: confirm pagination or a hard limit wherever a
  response grows with data size.
- Caller-supplied parameters cannot force disproportionate work.
- No pathological query patterns against the database.
- Repeated identical requests do not perform redundant expensive work
  without justification.

**Vulnerabilities to rule out:**

- An endpoint whose cost grows quadratically with member count — the graph
  projection in particular.
- A caller-supplied threshold that can be set to return the entire edge set.
- Memory growth proportional to data size with no ceiling.
- A slow endpoint blocking the whole application.

**Pass criteria:** Every endpoint's cost behaviour is measured and
documented, with a stated data volume beyond which the current approach must
change.

**Explain in the report:** why retraining per request is a reasonable
trade-off at branch scale, and state the concrete threshold at which it
stops being one, so a future team knows when to revisit it.

---

### Phase 8 — Interface and experience review

Interface and visualisation quality carries **25% of the grade** — equal to
the analyses themselves. Review it as a graded deliverable.

Verify:

- Every state is handled visibly: loading, empty, error, partial data, and
  no-results-for-this-filter. Confirm each is distinguishable from the
  others. An empty state that looks identical to a loading state is a
  defect.
- Failures are communicated to the user rather than failing silently or
  showing a blank region.
- Charts are readable: labelled axes, stated units, legible legends, and
  scales that do not distort.
- Meaning is never carried by colour alone.
- Behaviour is sensible at the viewport sizes the demo will actually use.
- Navigation is coherent and no view is unreachable.
- Long values, accented characters, missing values, and extreme values
  render correctly rather than overflowing or truncating silently.
- Any view presenting a model output communicates its uncertainty. A risk
  score or a cluster label displayed as a bare number invites the reader to
  treat it as fact.
- Where the collaboration graph is displayed, members with no strong ties
  remain visible rather than being hidden by filtering — their absence from
  the graph is itself information.

**Pass criteria:** A supervisor using the dashboard for the first time,
without narration, can complete the CDC's stated officer tasks and is never
left uncertain whether the application is working.

**Explain in the report:** for each interface finding, what the user's
experience actually is and what it should be. Where a model output is shown
without its uncertainty, explain what a reader would wrongly conclude.

---

### Phase 9 — Documentation and delivery readiness

Verify the deliverables the CDC requires, as a recipient would receive them.

- Technical documentation: database schema, API reference, architecture.
  Confirm it describes the system as built, not as planned.
- Installation instructions sufficient for a stranger to run the project.
- Notebooks readable as documentation of the analysis, not only as code.
- Repository hygiene: no committed secrets, no generated artifacts that
  should be excluded, coherent commit history.

**Settle the deployment question and report it as a decision, not a gap.**
The CDC requires either a deployed dashboard or a documented local demo.
Deployment appears in no ticket. Determine which of the two the project is
actually delivering, verify that it works as a recipient would experience
it, and record the answer. File downloads are the first feature where
"works locally" and "works for a real officer" can diverge — check that
specifically.

**Vulnerabilities to rule out:**

- Documentation describing endpoints, fields, or behaviour that no longer
  exist.
- Setup instructions that only work for someone who already has the project
  running.
- A demo path that depends on state present only on a developer's machine.

**Pass criteria:** Someone outside the team installs and uses the project
from the repository and its documentation alone.

**Explain in the report:** exactly what remains between the current state
and a deliverable the supervisor can install unaided.

---

## 6. Schema findings — consolidate, do not re-derive

Two separate analyses have independently concluded that the documented
schema cannot support the features built on it: the attrition work requires
a dated per-member activity history, and the collaboration graph requires
events to exist as shared entities with their own identity rather than as
per-member text. A related unresolved question is whether event and grant
fields are counts or lists of records. A parallel project in the same
programme reportedly models this data properly.

**Do not re-derive these findings. Verify they are accurately stated, then
consolidate them into a single schema section** covering: what each analysis
needs, what the schema provides, which features are therefore constrained or
unimplementable in production, and what the options are.

**Explain in the report:** why these are one problem rather than three, and
what the team must decide. Frame the options neutrally — extending this
schema, adopting the parallel project's model, or accepting the limitation
and documenting it — without recommending one, since this is a
programme-level decision above the team.

---

## 7. Required report structure

Produce one report. Use this structure.

1. **Verdict** — Is the project deliverable as it stands? State it in the
   first sentence. Then the count of findings by severity, and the shortest
   path to a deliverable state.
2. **What exists** — Phase 0 results. The authoritative inventory. Every
   feature classified unambiguously.
3. **Findings** — grouped by severity, Blockers first. One entry per finding
   using the table below.
4. **Verified working** — what you confirmed correct. A review reporting only
   failures gives the team no signal about what is safe to leave alone.
5. **Could not verify** — with the reason for each. Never pad this by moving
   a failure here.
6. **Invented constants register** — the full table from Phase 6, for
   supervisor sign-off.
7. **Schema section** — consolidated per section 6 above.
8. **Decisions required** — everything needing a human decision, each with
   the options and what each option costs.
9. **PFE report material** — design decisions, trade-offs, and reproduced
   defects worth writing up. This project's strongest report material is
   defects that were found by execution and explained; collect them.
10. **Recommended order of work** — dependency-ordered, with the reasoning
    for the order stated.

### Per-finding format

| Field | Content |
|---|---|
| ID | Stable identifier |
| Title | One line, states the defect not the symptom |
| Severity | Blocker / Major / Minor / Observation, with justification |
| Phase | Which review phase found it |
| Concept | **Plain-language explanation of what a reader must understand to follow this finding.** Mandatory. Assume no prior knowledge. |
| Observed | What happens now |
| Expected | What should happen, and on what authority |
| Reproduction | Exact steps |
| Evidence | Verified by execution, or inference — state which |
| Impact | What breaks, for whom, and how visible it is |
| Recommendation | Direction of fix. Do not apply it. |

---

## 8. Explicit prohibitions

Doing any of these invalidates the review:

- Marking an item passed on the strength of a test you did not confirm
  would fail if the behaviour broke.
- Reporting a status from the board, a handoff, or a tutorial as a verified
  fact.
- Presenting reasoning as observation.
- Modifying code, data, seeds, or constants to make a check pass.
- Omitting a finding because it duplicates a previously known issue — a known
  issue that is still present is still a finding, and the fact that it was
  known and unfixed is itself worth recording.
- Softening a Blocker because the deadline is close.
- Producing a report a first-year team member cannot read.

---

## 9. Where this sits

Everything in this plan is MVP and delivery work. All three bonus-tier
tickets (automatic PDF reports, clustering, attrition prediction, and the
collaboration graph) now have implementations and written tutorials, so no
bonus work remains to compete for time. Per the project's own standing rule,
this review and the remaining delivery work — technical documentation, the
PFE report, the pitch deck, and the soutenance — outrank anything else.

Treat this review as the gate between "features exist" and "the project is
deliverable." Phase 0 will likely determine how much of the rest is real.
