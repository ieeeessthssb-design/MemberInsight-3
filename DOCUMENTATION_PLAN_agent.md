# MemberInsight — Documentation Plan

**IEEE ESSTHS Programme Technique Estival 2026 — Projet 3**
**Covers: "Finaliser la documentation technique" and the Roadmap's Phase 8 deliverables**
**Audience: the AI agent producing the documentation. Not a tutorial.**

**Your available sources are exactly three: the CDC (cahier des charges),
the Summer Internship Roadmap, and the repository itself (source, tests,
migrations, configuration, commit history, and the running application). No
other document exists for you. Do not reference, assume, or infer the
existence of any other artifact — tutorials, prior reports, meeting notes,
chat history, or anyone's memory of a decision. If something is not in one
of these three sources, it is unknown, and you say so.**

---

## 1. Your mandate

Produce the complete technical documentation set for MemberInsight: enough
that a person outside the team can install it, understand it, extend it, and
evaluate it, using the repository and this documentation alone.

You are documenting **what exists in the repository**, not what the CDC or
the Roadmap describe as intended. Both of those documents describe
requirements and expected process; neither describes the system as built.
Wherever the repository diverges from what either document specifies,
**document the repository's actual behavior, then record the divergence as
an open item.** Never present a requirement as though it were confirmed
behavior, and never present your own inference about why something was built
a certain way as though it were a recorded decision — if the repository does
not say why, say that no rationale is recorded.

This plan tells you what to produce and what must be true for it to be
accepted. It does not teach you documentation practice. Assume you know it.

---

## 2. Operating rules

1. **The repository is the sole authority on behavior. The CDC is the sole
   authority on requirements.** When they disagree, document the
   repository's actual behavior, then record the gap against the CDC as an
   open item. Do not resolve it yourself and do not guess which one is
   "right."
2. **Execute everything you document.** Every install command, every
   configuration snippet, every API example must be run against the actual
   repository and confirmed. Example responses must be real captured output,
   never plausible-looking invention. If something cannot be executed in
   your environment, say so in place rather than presenting it as verified.
3. **Do not document a feature you have not confirmed exists in the
   repository.** A feature mentioned in the CDC or the Roadmap but absent
   from the code is a gap, not a documented feature. State it in the status
   report, not in the reference documentation.
4. **Do not duplicate content that already exists in the CDC or the
   Roadmap.** Link or cite instead. Restating requirements in your own words
   guarantees the two copies drift apart over time.
5. **Never include real member data.** Member data is confidential and
   officer-restricted per the CDC. Every example, screenshot, sample
   payload, and fixture must use synthetic or placeholder data. Check every
   screenshot for names, identifiers, or anything visible in a browser title
   or URL bar.
6. **Never include secrets.** No credentials, tokens, connection strings,
   keys, or real hostnames — including in example configuration. Use
   obvious placeholders such as `<DATABASE_URL>`.
7. **Do not change code to make documentation simpler.** If documenting a
   feature exposes a defect, record the defect and document the behavior as
   it actually is.
8. **Do not invent a rationale.** Where a constant, threshold, or design
   choice appears in the code with no comment, commit message, or
   accompanying document explaining it, document the value and mark it
   explicitly as **unjustified — no rationale found in the repository**.
   Supplying a plausible-sounding reason nobody actually recorded is worse
   than leaving the field blank.
9. **Treat the absence of evidence as a finding, not a gap to quietly fill.**
   If the CDC requires something and you cannot find it anywhere in the
   repository, that absence itself is the thing to document.

---

## 3. Reading order

Read in this sequence. Each item's purpose is stated; do not read a source
for a purpose other than the one listed.

| # | Source | Read it for | Authority |
|---|---|---|---|
| 1 | CDC (cahier des charges), Projet 3 section | Required features, MVP vs. bonus split, grading weights, the confidentiality rule, and the required deliverable list | **Requirements** |
| 2 | Summer Internship Roadmap | Which documentation artifacts are expected, at which phase, and what "done" means for each | **Deliverable definitions** |
| 3 | The repository — source code, migrations/schema, tests, configuration, dependency manifests, and commit history | What is actually built and how it actually behaves | **Behavior** |
| 4 | The running application — every route it exposes, every screen it renders | Confirmation that the source you read matches what is actually deployed or run locally | **Confirmation** |

Do not read the repository looking to confirm what the CDC or the Roadmap
say should be there. Read it cold, build your own inventory (Section 4),
and only then compare that inventory against the two requirement documents.
Reversing that order biases you toward seeing what you expect rather than
what exists.

---

## 4. Before writing: establish ground truth

Produce a full inventory of the repository before writing a single page of
documentation. This step is not optional and not shortenable.

**Build the inventory yourself, entirely from the repository. Do not assume
any feature exists because the CDC or the Roadmap describes it.**

For every capability the CDC lists as MVP or bonus, determine and record
exactly one of: *present and working*, *present and broken*, or *absent from
the repository*. Confirm "present and working" by actually exercising the
feature — running the test suite where one exists, calling the endpoint,
loading the screen — not by reading code and assuming it functions.

**Also inventory, from the repository alone:**

- Every route the running application exposes, enumerated from the
  application itself (its router configuration or, failing that, by probing
  it) — not from any comment or docstring claiming a route exists.
- Every database table and column that actually exists, read from the live
  schema or the migration files — not from any comment describing an
  intended schema.
- Every dataset, fixture, or seed script present in the repository, what
  each produces, and which code paths consume each one. If more than one
  dataset-generating script exists, determine why, and which features
  depend on which one — do not assume they are redundant or interchangeable
  without checking.
- Every configuration value the system reads at startup or at request time,
  and its default.
- Every numeric or string constant in the code that is not a language
  built-in or a well-known library default — thresholds, weights, windows,
  band boundaries, cluster counts, anything a developer chose. For each,
  search the repository (code comments, commit messages, any README or docs
  files already present) for a stated rationale. Record whether one exists.
- Every place the same business rule, threshold, or constant appears more
  than once in the codebase (for example, once in a backend module and again
  in a frontend module). Compare the values. Record whether they agree.

Document only what you confirmed present and working. Everything else goes
in the status report (Section 6's `DOCS_STATUS.md`), never into reference
documentation as though it were real.

---

## 5. Diagram assignment

Diagrams are expensive to maintain and are worth their cost only when they
convey something prose cannot. The table below tells you, for each
capability if and only if it exists in the repository, which diagram type
to produce. If a listed capability is absent, skip its row entirely and note
the absence in the status report — do not draw a diagram of something that
isn't there.

### Rules for every diagram

- **Commit the source, not only an image.** Use a text-based diagram format
  that lives in the repository, renders on the repository host, and can be
  diffed in review. Render to an image for embedding, and commit both.
- **A diagram that restates a table or a list is noise.** If the content is
  an enumeration, use a table instead. If it is a structure, a flow, or a
  set of relationships that prose struggles to convey, use a diagram.
- Every diagram carries a caption stating what question it answers.
- Every diagram states explicitly whether it reflects the system as it
  currently exists in the repository, or a proposal for something not yet
  built. Never let the two be ambiguous.
- No diagram contains real member data.

### Required diagrams

| Area | Diagram type | Must show | Skip it if |
|---|---|---|---|
| Whole system | **System architecture** | Every component you found in the inventory (frontend, backend, database, any analysis/notebook layer, authentication), and every boundary across which data moves — including every path by which data can leave the system, such as file downloads | Never skip. Required by the CDC. |
| Database | **Entity-relationship diagram** | Every table, column, type, key, and relationship as they actually exist in the schema you inventoried. Visually mark any field whose type, meaning, or relationship you could not determine with confidence | Never skip. Required by the CDC. |
| Backend domain | **Class diagram** | Request/response models, persistence models, and any distinct analytical or service modules you found, and the relationships between them | Skip if the backend has no meaningful class structure to show (e.g., a handful of flat functions). State explicitly that you skipped it and why. |
| Actors and capability | **Use case diagram** | The actor roles you actually found evidence of in the authentication/authorization code, and what each may do, confirmed by testing the routes, not assumed from the CDC | Do not skip, but keep it to what you verified. Do not add an actor the code gives no evidence for. |
| Authentication | **Sequence diagram** | The actual flow from login through to a request reaching protected data, as implemented — including what happens on an unauthenticated or unauthorized request, verified by making one | Never skip if any authentication code exists. If none exists at all, state that plainly instead of drawing an empty flow. |
| Any request path where filtering, search, or export occurs | **Sequence diagram**, one per such feature found | Where in the actual code filtering or querying happens (client-side vs. server-side, determined by reading the code, not assumed), what data crosses the network, and where data leaves the application's control (e.g., a file written to disk) | Skip a given diagram only if that specific feature is absent from the repository. |
| Any report-generation feature (e.g., PDF or document export) | **Sequence diagram** | Request through data assembly, rendering, and delivery, as implemented | Skip if no such feature exists in the repository. |
| Any multi-step data transformation pipeline (ingestion, cleaning, scoring, persistence) | **Data flow diagram** | Each stage you found in the actual code or notebooks, in the order data actually moves through them, and which module or file owns each stage | Skip only if no such pipeline exists. Do not draw a pipeline the code does not have. |
| Any scoring formula defined by a fixed set of weighted rules (e.g., an engagement or eligibility score) | **None — use a table** | — | Always use a table for a fixed arithmetic formula. A flowchart of arithmetic is noise; enumerate the rule and its weight instead. |
| Any feature that classifies an entity's state based on elapsed time or inactivity | **State diagram** | Every state you find implemented, the transitions between them, and the exact time windows or conditions that trigger each transition, read directly from the code | Skip if no such feature exists. If one exists, this diagram matters most where two different time windows are used for two different purposes — check for that specifically and make it visible if found. |
| Any feature whose model or calculation depends on a training/observation time boundary (e.g., a predictive model with a cutoff date and a following observation period) | **Timeline diagram** | The cutoff point, the period features are computed from, and the period any label or outcome is computed from, exactly as implemented | Skip if no such feature exists. If one exists, verify directly in the code that the two periods do not overlap — if they do, that is a defect to document, not smooth over. |
| Any unsupervised grouping feature (e.g., clustering) | **Use the feature's own existing output visualization if the code already produces one; otherwise a simple annotated scatter or bar summary** | Whatever visual output the code itself generates, if any | Skip drawing anything new. Do not draw the algorithm's mechanics. |
| Any feature that infers relationships between entities from shared participation in events or groups (e.g., a collaboration graph) | **Bipartite projection diagram** | The two distinct node types in the underlying data (e.g., people and events) and how the code collapses them into a single-type graph, showing concretely how one large shared group can generate a disproportionate number of inferred connections | Skip if no such feature exists. If one exists, check the actual code for how group size affects edge weight — if it does not account for group size at all, that omission is itself a finding, and the diagram should make the resulting effect visible. |
| Deployment | **Deployment diagram** | Runtime components, where each actually runs, ports, and external dependencies, as configured in the repository | Skip only if the repository shows the project is delivered as a documented local demo rather than a deployment — in which case document that fact in its place, based on what you find, not on an assumption of which option was chosen. |

---

## 6. Documentation file structure

Create this structure. Adjust names only to match an existing convention
already present in the repository, and state any such deviation in the
overview.

```
README.md
docs/
  overview.md
  architecture.md
  data-model.md
  datasets.md
  api-reference.md
  security.md
  constants.md
  glossary.md
  analytics/
    <one file per analytical feature actually found>.md
  operations/
    install.md
    run.md
    deploy.md
    troubleshooting.md
  decisions/
    README.md
    ADR-0001-<slug>.md
  diagrams/
    <name>.<source-ext>
    <name>.svg
DOCS_STATUS.md
```

### What each file must contain and what makes it acceptable

**`README.md`** — the entry point, and a routing table, not a manual. What
the project is in three sentences, its current status as you found it, the
single fastest path to running it, and a table linking to every document
below with one line on when to read each. Acceptable when a stranger knows
within thirty seconds where to go next.

**`docs/overview.md`** — scope, the MVP-versus-bonus split as delivered in
the repository, the actor roles you confirmed exist, and what the system
does not do. State the confidentiality constraint prominently. Include the
CDC coverage table described in Section 8. Acceptable when a supervisor can
assess coverage against the CDC without opening the code.

**`docs/architecture.md`** — the architecture diagram plus the reasoning you
can support from the code: what each component is responsible for, how
requests flow, and any scaling limits you can demonstrate (for example, an
endpoint that recomputes expensive work on every request, if you find one,
and roughly the data volume at which that stops being viable). Acceptable
when a new developer can predict which component to change for a given task.

**`docs/data-model.md`** — the ERD plus a field-by-field reference: type,
nullability, meaning inferred from usage, and any constraint you found.
Every field whose meaning, type, or relationship is ambiguous, or whose
implementation appears to conflict with how the CDC describes the
corresponding data, gets its own clearly marked entry stating what is
uncertain and why. Do not resolve the ambiguity yourself — state it.
Acceptable when a reader knows both what the schema is and what is uncertain
about it.

**`docs/datasets.md`** — every dataset, fixture, or seed script you found,
its schema, how it is generated or where it comes from, and which features
consume it. If multiple generators or datasets exist, state which feature
uses which and whether you found any documented reason for the
duplication — if not, say so. State plainly that real member data must never
appear here. Acceptable when a reader can regenerate any dataset and knows
which one a given piece of output came from.

**`docs/api-reference.md`** — every endpoint you enumerated from the running
application: method, path, parameters and their valid ranges as implemented,
authorization requirement as you confirmed it by testing, real captured
request and response examples, and error responses. State the authorization
status of every endpoint explicitly and only from what you tested — never
infer it from a route's name or its position in the code. Acceptable when a
frontend developer needs no other source.

**`docs/security.md`** — the authentication and authorization model as
implemented, confirmed by testing; every path by which data can leave the
system (exports, downloads, external calls); the confidentiality obligation
from the CDC; and every gap you found between what the CDC requires and what
the code enforces. Acceptable when a reviewer can enumerate the attack
surface from this file alone.

**`docs/constants.md`** — the register of every developer-chosen constant
you found in Section 4's inventory: current value, every location it is
defined, what depends on it, and whether the repository contains any
rationale for it. Flag every constant you found defined in more than one
place, and state whether the copies currently agree. Acceptable when the
supervisor can approve or reject each value from this file alone.

**`docs/analytics/*.md`** — one file per analytical feature you confirmed
exists. Each states: what question it answers, what data it consumes, the
method as implemented, every assumption you can identify in the code, the
limitations you can demonstrate, and how to reproduce its output from the
repository. Each must state what its output does not support — determine
this from the method itself (for example: a result computed on a small
sample size should state that its precision is limited; a classification
score should state whether you verified it is not derived from information
unavailable at prediction time). Acceptable when a reader understands both
what the feature claims and what it cannot claim.

**`docs/operations/*.md`** — install, run, deploy, troubleshoot. Every
command executed by you against a clean checkout of the repository and
confirmed to work. The deployment document records, based on what you find
in the repository, whether the project is deployed or delivered as a
documented local demo, and proves the one you find actually works.
Troubleshooting is a problem/cause/fix table covering failures you actually
encountered while doing this work. Acceptable when someone outside the team
reaches a running system unaided.

**`docs/decisions/`** — one record per constant, threshold, or design choice
you found in Section 4's inventory that is not fully specified by the CDC.
For each: the value found, where it lives in the code, what depends on it,
whether any rationale is recorded in the repository, and its status — mark
every one pending sign-off unless the repository itself contains evidence of
approval (a comment, a commit message, or similar). Do not mark anything
"accepted" on your own authority. Acceptable when the PFE report could be
written from these records without re-reading the code.

**`docs/glossary.md`** — every domain and technical term used elsewhere in
this documentation that a first-year team member or a jury member may not
know. Reference docs do not stop to teach; the glossary is where that
burden goes.

**`DOCS_STATUS.md`** — every CDC or Roadmap requirement you could not find
evidence for in the repository, every command or example you could not
execute and why, and every question only the team can answer. Never move an
inconvenient finding here to avoid recording it as a proper gap elsewhere.

---

## 7. Writing criteria

- **Reference voice, not tutorial voice.** These documents are looked things
  up in, not read through start to finish. No step-by-step teaching, no
  second-person walkthroughs, no motivational framing.
- Define each term once, in the glossary, and link to it. Do not redefine
  terms inline across multiple files.
- Front-load. Each document's first paragraph states what it covers and who
  needs it.
- Tables for enumerations, schemas, parameters, and comparisons. Prose for
  reasoning you can actually support with evidence.
- State uncertainty explicitly. "Unverified", "pending sign-off", and "no
  rationale found in the repository" are required phrases wherever they
  apply — do not paper over a gap with confident-sounding prose.
- Every claim about behavior traces to something you executed against the
  actual repository.
- **Determine the language convention from the repository itself.** Check
  whether existing code comments, commit messages, or any in-repo
  documentation are predominantly in French or English, and follow that
  convention consistently. If the repository shows no clear convention,
  raise it explicitly in `DOCS_STATUS.md` as a decision for the team rather
  than picking one yourself.

---

## 8. Cross-cutting requirements

**Traceability.** Every CDC-required feature maps to at least one place in
this documentation, whether it is present (documented as built) or absent
(documented as a gap). Produce a coverage table in the overview: CDC
requirement, implementing component (if found), documenting file, status.
Gaps must be visible, never implied by omission.

**Consistency with the code.** Before finishing, re-verify every documented
route, field, parameter, default, and example against the repository as it
currently stands. Documentation drift begins at the moment of writing, so do
this verification pass last, after all other writing is done.

**Maintainability.** State in the README which files must be updated when a
route, a schema field, or a constant changes, so the documentation does not
silently go stale after you are done.

**Deliverable readiness.** The CDC requires technical documentation covering
the database schema, API endpoints, and architecture, plus an installation
guide. Confirm each exists and is complete, verified against the repository,
before declaring the work done.

---

## 9. Explicit prohibitions

- Documenting a feature you have not confirmed exists in the repository by
  executing it.
- Presenting an example response you did not capture from a real request
  against the actual running application.
- Copying CDC or Roadmap content into reference documentation instead of
  linking or citing it.
- Including any real member name, identifier, or record — including inside
  a screenshot.
- Including any credential or secret, including in example configuration.
- Supplying a rationale for a decision the repository gives no evidence for.
- Documenting a CDC or Roadmap requirement as implemented behavior without
  having confirmed it in the code.
- Drawing a diagram for a feature that does not exist, or a diagram that
  restates a table.
- Marking a document or a decision record complete or accepted on your own
  authority when no such approval exists in the repository.

---

## 10. Definition of done

The documentation set is complete when all of the following hold:

1. A person outside the team installs and runs the project using the
   repository and this documentation alone, without contacting anyone.
2. Every route, table, column, and constant that exists in the repository is
   documented, and nothing documented fails to exist in the repository.
3. Every required diagram whose triggering feature was confirmed present
   exists, is committed as source as well as image, and states whether it
   reflects the system as built.
4. Every constant or design choice found without a recorded rationale has a
   decision record marked pending sign-off.
5. Every analytical feature states its limitations alongside its claims,
   grounded in what you verified about its method.
6. The CDC coverage table in the overview shows no undocumented requirement —
   every requirement is either mapped to something in the repository or
   explicitly listed as a gap.
7. `DOCS_STATUS.md` honestly accounts for everything you could not confirm,
   execute, or resolve.
8. No real member data and no secret appears anywhere in the documentation
   or its assets.

---

## 11. Where this sits

Technical documentation is a CDC deliverable in its own right, and the
Roadmap places it at Phase 8, before final delivery. Treat this as required
delivery work, not optional polish.

Before writing anything, complete the inventory in Section 4 in full. Every
other section of this plan depends on that inventory being accurate.
Documenting a feature whose presence in the repository has not been
independently confirmed by you is the one failure mode that invalidates
everything built on top of it.
