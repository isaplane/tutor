# Proposed data model and ownership

Status: review draft. [proposed-data-model.ts](../../proposed-data-model.ts) expresses
the proposed interfaces; runtime schema validation remains Phase 1 work.

## Entities

| Entity | Purpose | Authoritative representation |
| --- | --- | --- |
| Domain | Subject configuration, enabled dimensions and domain pack | Markdown with versioned YAML properties |
| Concept | Idea, references, explanations and links | Markdown |
| Competency | Observable ability, rubric, evidence requirements and prerequisites | Markdown for authored definition; events for derived performance |
| Goal | Desired outcome and target competencies | Markdown |
| Session | Activity identity, mode, targets and readable dialogue | Markdown plus durable response snapshots and lifecycle records |
| Response snapshot | Exact assessed exercise/answer and assistance context | Immutable structured record with content hash |
| Assessment event | Source-linked observation against a versioned rubric | Append-only JSONL |
| Review item | Recall prompt and linkage | Markdown; scheduler state is a rebuildable projection of review events |
| Graph edge | Typed relationship between stable entity IDs | Catalog properties or structured graph records; representation reviewed in Phase 1 |

All entity IDs are stable UUIDs independent of filenames. Paths are resolved
through an index rebuilt from note properties. A copied note containing the same
entity ID is a conflict, not an automatic second entity. IDs are typed by entity
kind; links cannot silently substitute a concept for a competency.

## Proposed vault layout

```text
Learning/
  Domains/ Concepts/ Competencies/ Goals/ Sessions/ Reviews/
  Records/
    Events/<writer-id>/<segment-id>.jsonl
    Responses/<snapshot-id>.json
    Imports/<import-id>.json
    Pending/<transaction-id>.json
  Views/                  # later: .base files
```

This visible layout keeps records portable and discoverable. Configuration holds
the chosen root. No credentials or runtime executables belong in these folders.
Local caches and non-secret settings may be in the plugin configuration directory;
deleting a cache must not remove learning history.

## Observation and correction semantics

1. Submission saves an immutable response snapshot before evaluation. Include
   the exercise text, response text, IDs, assistance and hash. Repeated submission
   of the same request ID reuses its snapshot; an intentional new attempt has a
   new ID, even if the text is identical.
2. An assessment event has a unique ID, domain/session/competency references,
   source snapshot, rubric version and criteria results, confidence category,
   evaluator/prompt versions, and trusted provenance.
3. Model output cannot choose trusted provenance or grant itself eligibility.
   Resolve references, verify rubric criteria and snapshot hash, bound values,
   and apply a documented eligibility policy. Novel competency proposals are
   reviewed separately.
4. Corrections append a replacement assessment and a supersession event. Retain
   the original. Reject supersession cycles, cross-competency replacement and
   multiple unresolved replacements. Mark unresolved references pending instead
   of silently dropping them during replay.
5. Editing an assessed response adds an invalidation event linked to the original
   snapshot. Reassessment captures a new snapshot. Earlier evidence remains
   available for audit but its applicability is explicit.
6. Imported Voice evidence validates session ID and uses external provenance.
   Retain the original import; deduplicate imports by stable IDs and canonical
   content hashes. Lower trust/confidence is separate from assistance level.

## Deterministic replay

Replay uses validated events, competency definitions and an explicitly versioned
projection policy. Preserve each assessment's rubric snapshot/version so changing
a current rubric does not retrospectively pretend a different task was tested.
Report the definition and policy revisions used for a projection.

Resolve correction/invalidation relationships before aggregating evidence. A
deterministic ordering uses assessment timestamp and event ID for independent
observations, while explicit references establish correction dependencies.
Arrival order and local file order are not global authority. Missing references
or conflicting IDs are reported; affected evidence does not establish mastery.

The first replay projection in Phase 1 builds evidence indexes, correction status,
and eligible observation summaries. Full mastery rules arrive in Phase 4. Phase 1
must not invent reliable mastery from counts or mock grades.

## Mastery and scheduling

Separate learning stage (`not_introduced`, `introduced`, `developing`,
`reliable_under_tested_conditions`) from an optional reassessment due date.
The UI may display “review due” alongside a prior reliable status rather than
discarding demonstrated ability merely because time passed.

Dimensions are domain-configurable. Reliable performance requires configurable
independent evidence, appropriate contexts and acceptable confidence. Passive
exposure is not successful recall. A single failure adds evidence without deleting
all earlier successes. Confidence categories are evaluator confidence, not
calibrated mastery probabilities.

FSRS recall state belongs to review items. Competency reassessment belongs to
competency projections. A review may contribute relevant evidence, but a due date
or FSRS stability must not substitute for explanation, application or transfer.

## Failure and sync behavior

- Serialize writes within one process. Give each active installation a distinct
  writer identity and detect copied identities on concurrent writers.
- Import the same ID/content idempotently; quarantine the same ID with different
  content and preserve both originals for inspection.
- Do not silently truncate partially written JSONL or overwrite synced records.
  Recover a known interrupted local transaction; preserve unknown corrupt input.
- Treat notes, snapshots and events as separate writes with a recovery journal.
  Projection failures leave committed evidence intact for retry.
- Reject unsupported schema versions with an explanatory read-only state.
  Migrations require backups and a separate reviewed plan.
- Update only owned properties/markers. Preserve arbitrary body text and unrelated
  YAML properties; malformed frontmatter is a surfaced error.

## Decisions to review

Confirm the visible records folder, per-writer segment layout, active-editor write
policy, correction applicability rules, and minimum Obsidian version before Phase
1. Concrete mastery thresholds are deliberately deferred to Phase 4 evaluation.
