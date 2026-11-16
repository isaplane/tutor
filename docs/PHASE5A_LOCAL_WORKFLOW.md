# Phase 5A: study-area records and local approval

Implemented November 16, 2026 (America/New_York), from clean **936c018** on
`phase5/goals-planner`. Runtime **0.5.0** implements milestone 5A of the
[revised Phase 5 plan](PHASE5_STUDY_AREAS_PLAN.md). The learner's study-area workflow
remains the goal; this milestone supplies its local persistence and approval core.
It adds no native command, model request, credential access or automatic migration.

## Implemented boundary

- `StudyAreaRepository` creates/edits Name, brief, selected-source descriptors and
  lifecycle status. It preserves stable IDs after renames, arbitrary note bodies,
  comments, unrelated YAML and CRLF. The editor cannot set approval pointers.
  The catalog adds `study_area`, 32-entry area pages and existing identity/reference
  diagnostics. Areas are neither graph endpoints nor learning evidence.
- Strict version-1 contracts cover normalized outline/lesson proposals, approval
  intents, application commits, explicit generic policies and planned-run lifecycle
  state. Only generated-fixture and learner-edit proposal provenance is accepted.
  Raw model output is not a valid input to these services. AI output normalization,
  temporary-key allocation and terminal-attempt provenance belong to 5B.
- `StudyWorkflow` supports local drafts, learner revisions, decline, exact approval,
  create-only application and explicit local recovery. It validates the selected
  goal/prerequisite closure using the existing catalog graph, including typed edges,
  and checks current definitions, selected sources, area content and learning settings.
  Drafts never create live definitions or policies.
- A lesson proposal references an approved outline, its selected units/goals/skills
  and at most six ordered activities. Unsupported check policies and out-of-scope
  references refuse. Approval does not create a session or start teaching.
- A ready-run reservation binds one session ID for every activity in that lesson.
  It does not create the actual catalog session. The lifecycle validator pins that
  ID, the lesson and ordered activity identities, bounds answers and rejects terminal
  rewrites. Fresh execution requires the selected committed lesson, matching run
  reference and actual matching active session. No execution controller exists yet.

The new subject fixture is practical street-tree selection, independent of the two
seeded packs. It demonstrates local configuration, not live AI planning or grading.

## Storage and authority

```text
Learning/Study Areas/<area-id>.md
Learning/Records/StudyPlanning/<proposal-id>/Start.json
Learning/Records/StudyPlanning/<proposal-id>/State/<hash>.json
Learning/Records/StudyApprovals/<area-id>/<slot-hash>/<approval-id>/Intent.json
Learning/Records/StudyApprovals/<area-id>/<slot-hash>/<approval-id>/Commit.json
Learning/Records/StudyPolicies/<policy-id>/Binding.json
Learning/Records/StudyLessons/<run-id>/Start.json
Learning/Records/StudyLessons/<run-id>/State/<hash>.json
```

Hashes use the existing canonical JSON SHA-256 helper, including `hash(text)` for
exact note/excerpt strings. Source ranges use the editor's UTF-16 offsets; limits
use serialized UTF-8 bytes. Source snapshots retain the exact selected excerpt,
selection hash and full-note revision. No source ownership metadata is written.
The native source selector, bounded desktop source reads, rename reconciliation and
notifications outside `Learning/` remain 5B/5C work before native planning admission.

Each proposal has at most 32 immutable revisions, each normalized proposal at most
64 KiB. A run has at most 128 lifecycle checkpoints, enough for six activities with
eight submissions each plus bounded control changes. Every new record is capped at
256 KiB including serialization escapes. Sources are limited to two 4 KiB excerpts
from notes within the existing 256 KiB bound. The existing graph limits stay intact;
additional referenced catalog definitions are capped at 256. Overflow refuses
without trimming or deleting history. These are provisional implementation budgets.

An approval slot hashes the area, proposal kind and expected prior selected approval.
Only that slot's bounded siblings are read to detect competing decisions. Two intents
in a slot are a conflict even if one is newer or already selected. Unknown/torn files,
missing proposal history, invalid hashes and forks withhold use. There is no distributed
lock or claim that future sync arrivals have already been certified.

`StudyRecordIndex` maintains paged revision pointers and diagnostic/conflict metadata
on updates; paging does not scan lifetime history. It has no approval authority.
Direct record loads and the matching commit plus selected area reference establish
authority. Original immutable revisions remain inspectable.

## Applying an approved revision

1. Recheck the current displayed draft and its inputs; freeze the normalized
   proposal, app-assigned identities, exact definition-note bytes and policy bindings.
2. Exclusively create the accepted intent. An uncertain create stops that invocation.
3. Apply only its exact definitions/policies. Existing matching owned definitions
   can be reused after renames while preserving authored additions. Different or torn
   contents refuse; no overwrite repair is attempted.
4. Verify the result and save the exact immutable application commit.
5. Compare the area's full expected text inside its actual update and select the
   committed reference. Source/definition/settings changes withhold fresh use.

A concurrent authored-body edit can leave a valid committed result unselected.
Ordinary recovery preserves that edit and refuses selection. An explicit local
re-review can supply the current text hash to `recover`; owned area fields and every
source/definition/settings binding must still match. Changed meaning needs a new
reviewed draft. Recovery has no provider or evidence-write capability.

New outline selection currently refuses while an area has a reserved current run.
The later execution/feedback milestones must implement finished-run handling and
active-plan pinning before loosening that guard. Ready reservations interrupted
before area selection remain harmless orphan records; 5D must add their native
resume/selection flow along with session creation. No authoritative record is pruned.

## Policies and preservation

An explicit `generic.explanation.v1` binding pins domain/competency hashes, approval
provenance, the single `reason`/`explanation` criterion, `supported` passing level,
moderate/high confidence and named context identities/descriptions. Changing an
existing approved context's meaning requires a new context ID. New shared-skill
meanings require new competency identities; reuse is exact, with no evidence transfer.
The 5B app allocator must allocate fresh IDs for newly introduced meanings rather
than accept IDs supplied by a model.

Bindings feed existing `createMasteryPolicy` and `configuredMasteryPolicy`; numeric
rules come from current saved preferences, including subject overrides. Insufficient
contexts refuse instead of lowering the requirement. No binding means no generic
assessment policy. Existing v1/v2 mastery, seed mappings and all old lesson/request/
prompt/assessment formats retain their meaning.

`ObsidianStudyIO` is a separate narrow, unwired desktop adapter. It allows only these
record paths and UUID-named create-only domain/goal/competency files. It has no
overwrite/delete/append method and refuses unrelated notes, old assessment paths,
whole-course scans, oversize records and symlinks. It shares reviewed exact-marker,
real-path and exclusive-create helpers with the existing assessment adapter; that
adapter retains its original allowlist, budgets and behavior.

Older plugins do not understand the new area/record kinds. Preserve their bytes and
refuse edits when downgrading; there is no automatic conversion or rollback of data.
The development version is now [phase-aligned](DEVELOPMENT_CONTEXT.md#development-build-versions);
stored schema and prompt versions are independent and never rewritten to match it.

## Validation and next work

Focused generated checks pass **38 tests, zero failures/skips**, covering preservation,
renames, strict contracts, bounds, stale inputs, policy scope, all seven application
write interruption points, uncertain creation, competing decisions, local re-review,
run/session binding and the dedicated adapter in new generated marked directories.
The initial diagnostic failure was fixed by recognizing nested union-version errors;
it never allowed the invalid record. Full regression results are in [TESTING.md](TESTING.md).

Next implement **5B durable AI planning**: strict purpose-specific request/output
validation, bounded current context, app allocation of model temporary keys, exact
attempt/request/provenance records, generated transport and separate admission.
Native Study areas UI is 5C, actual lesson/activity execution and captures are 5D,
feedback/replanning is 5E, and focused new Windows completion is 5F. No completed
Windows test, existing vault or real account/model request is needed for 5A.
