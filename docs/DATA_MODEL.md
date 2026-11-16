# Approved data ownership and model direction

Status: approved direction through checklist A–H. The Phase 1 runtime contract is
`src/core/schemas.ts`, with additive Phase 2 lesson state in
`src/core/lesson-state.ts` ([contract](PHASE2_LESSONS.md)); [PHASE1_FOUNDATION.md](PHASE1_FOUNDATION.md) documents fields,
ownership, limits and replay. [proposed-data-model.ts](proposed-data-model.ts) is a
historical design reference, including later-phase fields.

The owner approved [a new primary subscription transport](PHASE3_ROUTE_PROPOSAL.md)
on November 12, 2026 (America/New_York). Plugin 0.3.4 implements
[v3 lessons/v2 request manifests](PHASE3_DIRECT_LESSONS.md) that identify and hash
the actual direct-route request without relabeling old Codex v2 bytes. Native
inference was blocked at that milestone; v1/v2 schemas, hashes and uncertain-delivery recovery
remain supported. Credential records are
separate protected machine-local state, never learning records or synced plugin data.

Current status: [Phase 3 closed](PHASE3_CLOSEOUT.md) with admitted marked-Windows
lessons, and [Phase 4 is authorized](PHASE4_PLAN.md). Its first [assessment-validation
milestone](PHASE4_ASSESSMENT_VALIDATION.md) adds separate proposal, pinned-target
and in-memory capture contracts without changing v1 learning schemas or hashes.
Additive durable attempt/context authority is now implemented separately below. Technical applicability
and educational eligibility are distinct. Ordinary teaching snapshots hardcode assistance as independent;
that field and native_text provenance alone do not establish eligible independent
assessment evidence. Do not backfill mastery from old tutoring or generated data.

The new core validates exact answer spans and every pinned criterion before
comparing a candidate v1 event with the proposal. Educational eligibility needs
separate app-established explicit capture facts, matching technical replay and
current definitions; manual/generated/legacy evidence cannot gain eligibility
from native_text/independent labels alone. Its single-observation policy returns
exclusions/version/configuration hash, never an aggregate stage. Capture JSON is
not persisted authority or proof of terminal completion. [Contract and bounds](PHASE4_ASSESSMENT_VALIDATION.md).

The [durable-attempt contract](PHASE4_DURABLE_ASSESSMENTS.md) now adds
`assessment.attempt` v1 records under `Records/Assessments/<action-id>`, with an
exclusive start and linked content-addressed intent/final revisions. It pins the
capture, provider/model binding, snapshot/target, exact assessment request and
prompt/evaluator versions. Only validated terminal output can create a v1
assessment event; the action ID is its event ID for bounded direct lookup.
Committed source and event bytes are rechecked; uncertain or cancelled drafts
cannot be promoted on reopening. This is additive: v1 event/snapshot hashes and
`effective-evidence.v1` replay are unchanged. Generated origin persists, so stored
fixtures cannot establish independent mastery. A capture object alone is not a
dispatch/completion capability; the native composition must retain these boundaries.

The [mastery contract](PHASE4_MASTERY.md) adds `mastery-policy.v1` and a derived
`explained-mastery.v1` result without changing any persisted observation. Explicit
accepted levels, confidence, independent counts, sessions and conditions are pinned
to definition hashes. The result preserves exclusions and contradictions, reports
current local index coverage and cannot assert reliability from a sliced window.
Corrections/invalidation/policy changes recompute on every targeted read; no new
mastery cache or authoritative note property is stored. The example rules are
provisional, not calibrated teaching standards.

[Native boundary 4a](PHASE4_NATIVE_BOUNDARY.md) adds atomic exclusive desktop attempt
creation and separate assessment-purpose transport/session binding without changing
persisted schemas, hashes or prompts. The owner requires [learning settings](PRD.md#user-facing-learning-settings)
with repetitions/spacing and subject overrides. [Implemented in 0.3.18](PHASE4_LEARNING_SETTINGS.md):
the existing plugin settings envelope gains `learning-preferences.v1`, including
general defaults and up to 64 partial stable-domain-ID overrides. Missing settings
gain defaults; invalid/future values refuse without resetting. No observation is
rewritten. `mastery-policy.v2` / `explained-mastery.v2` use the exact saved submission
time for spacing and require a configured number of satisfied contexts. V1 files
and interpretation are unchanged. `querySpaced` recalculates from the same bounded
observations with changed rules; the 0.3.19 native progress view consumes them.

The [native workflow](PHASE4_NATIVE_WORKFLOW.md) adds canonical, bounded
`native-assessment-action.v1` receipts under
`Records/AssessmentActions/<session-id>/<action-id>.json` (64 per session) and
`native-assessment-change.v1` intents under
`Records/AssessmentChanges/<action-id>/{Invalidation,Correction}.json`.
Each metadata file is at most 16 KiB and exclusively created. Receipts link exact
lesson turn/exercise/input hashes and explicit conditions to the existing durable
attempt; they cannot grant dispatch or completion. Intents pin one exact existing
v1 invalidation/supersession event before commitment. Reopening or interruption
recovers only local saved work. Edits exclude old snapshots, restoration does not
erase invalidation, and fresh explicit reassessment retains both original and
replacement. Conflict replay remains authoritative; no old schema/hash is changed.

## Machine-local authentication records

The [OAuth boundary](PHASE3_OAUTH.md) uses version-1 encrypted
`tutor.subscription-session` records, separate from all learning schemas. Each
issued client has its own host-bound issuer/subject mapping, validated token set,
scopes and expiry. States distinguish ready, pending exchange/refresh/revocation,
reauthorization required and signed out. Pending checkpoints prevent replay after
uncertain delivery; signed-out records retain mapping/host but no tokens. These
records and the stable host marker remain outside OneDrive, vaults and plugin data.
No v1 mock/v2 Codex record or request hash is changed or automatically migrated.

Version 0.3.8 adds optional `profile` (bounded email/name) to the protected v1
session and token schemas. Existing records without it remain readable and are
not rewritten by Load. New ID tokens supply display fields only after validation;
omitted refresh ID tokens retain the prior validated profile. New tokens replace
that profile even when fields are absent. Sign-out retains the account mapping/
profile but clears tokens. These fields never determine identity or workspace.
The full local registration UUID encoded as base64url provides a stable, distinct
22-character label suffix; it is not a credential. Settings shows it with available
account details. Neither profile nor suffix enters copied diagnostics, lesson
records or synced settings. Older strict readers may refuse newly extended auth
records; completed historical helpers must not be rerun against them.

The [0.3.8 identity check](PHASE3_NATIVE_IDENTITY.md) privately remembers selected
registration/revisions in one controls instance. Its strict redacted report contains
only comparison results, counters, runtime/vault metadata and action outcomes.
The helper never reads credentials; reload discards the private checkpoint.

Plugin 0.3.7 adds a separate [pending-consent unload diagnostic](PHASE3_NATIVE_UNLOAD.md).
An explicitly prepared, bounded JSON receipt lives only in the current renderer's
memory across plugin disable/re-enable. It carries runtime metadata, random plugin
instance IDs, a vault-path hash and allowlisted statuses/counters, never account/
registration IDs, tokens or callback URLs. It is not a credential record or a new
learning/settings schema; no localStorage, plugin data or vault persistence is
used. Full app exit loses the receipt. The owner explicitly copies the redacted
report to a read-only helper that combines it with original-file preservation.

The [direct wire request](PHASE3_RESPONSES.md) now has an independent
`subscription.responses.v1` descriptor: selected model, exact canonical JSON body,
UTF-8 byte count and SHA-256 of those bytes. V3 lessons/v2 manifests bind that
descriptor to the explicit snapshot/provenance before HTTP. Existing saved bytes remain
unchanged; there is no implicit Codex conversion or replay path.

## Entities

Phase 5 reuses the existing goal, competency and typed-edge schemas unchanged.
Only explicit `targetCompetencyIds` define goal targets. Inline `prerequisiteIds`
and `prerequisite_of` edges form one derived adjacency index; ordinary links and
other edge kinds grant no prerequisite or goal-target authority. Duplicate entity
IDs, missing references, incompatible prerequisite domains and cycles remain
diagnostics, never an automatic winner. Catalog indexes are rebuildable.

`goal-planner.v1` plans and `activity-choice.v1` choices are ephemeral application
results, not persisted learning records or input to mastery. A plan binds catalog,
settings and source revisions, records selected goals and bounded graph/evidence
coverage, and links evidence by event/snapshot and projection/policy hashes.
Choice/override retains readiness blockers without changing graph facts, saved
goal status or mastery. That original planner introduces no new vault format,
migration, persistent cache or assessment event. [Contract and limits](PHASE5_PLAN.md).

The [native editor](PHASE5_NATIVE.md) writes only an explicit goal definition:
name, desired performance, targets, priority and status. Version0.3.25 removes the
Description input while retaining existing saved descriptions. It also retains
the existing domain/deadline, identity, creation date, body and unrelated YAML.
The expected hash is the current parsed catalog entity, checked inside the actual
note update; unrelated authored edits are preserved. Failed/conflicting saves keep
the draft. Catalog pages and path lookups are rebuildable indexes, not new authority.

Native planning verifies existing assessment action/change receipts and the current
question/answer plus session definition before using effective evidence. Pending
intents with no matching committed event withhold readiness without recovery or
new invalidation records. Previously excluded evidence stays excluded without
requiring its old source text. Evidence summaries retain session IDs for navigation.
Explicit planned lessons reuse the existing session/provider formats with the
selected `goalId` and target competency; the choice itself is never an assessment.

The November 16 [revised study-area design](PHASE5_STUDY_AREAS_PLAN.md#4-persisted-records-and-ownership)
specifies a new authored area kind above reusable goals and competencies, with
versioned immutable planning attempts, proposals, approvals, policy bindings and
planned lesson/activity state. The selected area points to exact committed approved
revisions; staged/draft definitions cannot grant execution. Multi-file application
uses an accepted intent, exact create-only writes, a commit and an expected-hash
reference update, preserving conflicts and local recovery without replay.

A planned lesson has one catalog session across its activities, so multiple checks
do not manufacture independent sessions. A new planned-activity capture version
pins activity/plan/policy and exact source; old v1 receipts and v1/v2 mastery retain
their meaning. The initial area has one primary domain and explicitly selected
Markdown sources. [5A](PHASE5A_LOCAL_WORKFLOW.md) now implements `study_area` plus
strict version-1 local proposal, approval, policy and run-lifecycle contracts in
0.5.0. The ID map is explicit in each normalized definition's key/UUID; an approval
embeds that exact proposal and freezes note/policy writes. Its slot pins the expected
prior selected approval. A matching commit and area reference are both required.
Ready runs reserve a single session ID but do not create a session or teaching state.
Planning attempts/model provenance are 5B, activity execution/source receipts are 5D,
and feedback is 5E. No existing schema is converted or relabeled. Older plugins
cannot edit the new kinds; retain their bytes on downgrade.

| Entity | Purpose | Authoritative representation |
| --- | --- | --- |
| Study area | Learner brief, selected sources and approved outline/lesson/run references | Markdown owned properties, referencing immutable study records |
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
  Domains/ Concepts/ Competencies/ Goals/ Sessions/ Graph/
  Records/
    Events/<writer-id>/<segment-id>.jsonl
    Lessons/<session-id>/Intent/<state-hash>.json
    Lessons/<session-id>/State/<state-hash>.json
    Responses/<snapshot-id>.json
    Imports/<import-id>.json
    Pending/<transaction-id>.json
    Commits/<transaction-id>.json
    Conflicts/<content-hash>.json
    Writers/<writer-id>.json
    Cache/<source-path-hash>.json
    Exports/<export-id>-<part>.json
  Views/                  # later: .base files
```

This visible layout keeps records portable and discoverable. Configuration holds
the chosen root. No credentials or runtime executables belong in these folders.
Phase 1 keeps bounded, rebuildable revision caches in `Records/Cache/`; non-secret
settings and writer ID are in plugin configuration. Deleting caches must not remove
learning history. Review-item storage is deferred with its later phase.

## Linked notes, bounded records and retrieval indexes

Concepts, competencies and goals have individual linked Markdown definitions at
useful granularity. General conceptual links support Obsidian graph navigation;
typed prerequisite edges remain separate and validated. Derived progress links
back to its evidence and target goals, without treating model suggestions as
accepted graph changes or note views as demonstrated competence.

Avoid a lifetime event file, a lifetime transcript, or an ever-growing evidence
array in frontmatter. Rotate per-writer JSONL segments at explicit byte/record
limits and roll long sessions into linked parts with stable session/turn IDs.
Validate oversized records before persistence and surface limits without silent
truncation. Exact response snapshots may be separate bounded immutable records;
a chunked representation needs a reviewed schema and content hash before use.
Preserve existing authored notes; never split them automatically.

Index segment offsets, event IDs and target entity IDs for bounded targeted reads.
Use rebuildable checkpoint/projection metadata with processed segment revisions,
policy versions and source hashes so routine updates process changed records.
Corrections and invalidations must recompute affected evidence, including older
segments when referenced. Detect missing/changed segments and sync conflicts;
never use a checkpoint to hide unresolved evidence or delete the only audit copy.
Full replay remains a correctness/recovery operation and runs without blocking
ordinary editor work. Index/cache loss must be recoverable from authoritative data.

Context retrieval uses small current evidence summaries and selected excerpts;
raw history is fetched only for a specific audit or explanation. Summary records
include source references and projection/definition revisions. Budgeted source
selection, lexical lookup, graph expansion and cache invalidation belong to the
context builder, not merely the entity schema. No vector store is required for
the initial design. Numeric file/context limits and scale targets are proposals
to choose and measure before implementation acceptance, not established results.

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

## Implementation details to validate

The owner approved the visible records folder, bounded per-writer segment direction,
correction/audit rules and minimum Obsidian version. During Phase 1, choose and
validate concrete segment/record limits, active-editor write behavior and runtime
schema details. Concrete mastery thresholds are deliberately deferred to Phase 4 evaluation.

## Phase 2 schema compatibility

Existing version-1 entities, snapshots, events and fixtures are unchanged. Lesson
revisions use their own version-1 `mock.lesson` schema and content-hash chain.
Submission/invalidation and session status use the existing evidence ledger.
Intent precedes evidence, and evidence precedes the mock request. Unknown or
forked lesson data is preserved read-only. See [exact ownership, bounds and
recovery](PHASE2_LESSONS.md); no data migration or mastery policy is introduced.

The 0.2.1 Markdown dialog adds optional current/next turn metadata and bounded
prior-snapshot invalidation events to the lesson schema. Advancing to a new
question atomically commits a distinct turn/exercise/snapshot, using the prepared
next identity. Same-exercise attempt lineage remains separate. New notes use
numbered Markdown headings; UUIDs remain in durable records. Old note/record
formats remain readable and are never converted automatically.

## Phase 3 additive schema and exact context

Plugin 0.3.1 keeps the same persisted lesson/event schemas. Local settings gain
an optional/default-empty `codexEntry` path; no credentials are stored there or
copied across the two Windows machines. Diagnostics and pre-flow baselines live
outside the vault under ignored `work/` and are not learning evidence. Baselines
contain only paths/lengths/hashes and a hashed canonical vault identity.
Version 0.3.2 changes only owned process/check lifecycle; persisted schemas and
local settings are unchanged. Cancellation never creates or rewrites lesson data.

Version 0.3.3 added `subscription` as a selectable local setting for future new
lessons, which currently refuse before any lesson write. Native sign-in/model
choices remain in memory, never in shared settings. Protected credentials stay
outside the vault. That version persisted no v3 lessons/v2 manifests. Native auth
diagnostics contain random instance IDs and a hashed vault binding only; they
remain test evidence outside the learning ledger. See [the check](PHASE3_NATIVE_AUTH.md).

Preserved Codex GPT lessons use version 2 `tutor.lesson`, retaining the bounded content-addressed
Intent/State chain. Provider/model/CLI identity and explicit context selection are
immutable for the lesson. Each submission saves exact messages and a hash-linked
manifest before inference; the strict bundle validates snapshot identity, exact
question/answer, payload digest and byte usage. A completed validated reply/next
question is separate from the raw incomplete envelope revisions. Neither the model
nor a settings change can choose IDs, trusted provenance, write targets or silently
replace provider/model. Existing v1 mock/marker/dialog records and all foundational
snapshot/event schemas remain unchanged. Old readers reject new lesson records
read-only; no migration is attempted. See [the contract](PHASE3_INTEGRATION.md).

Pending/streaming/error/cancelled GPT delivery is uncertain after restart. Reopen
and Resume do not infer again; a validated insertion can recover without a provider.
An explicit new attempt may send again, preserving prior context/draft/snapshot.
No remote exactly-once claim, assessment, mastery, new storage authority or lifetime
transcript is introduced. Settings remain local to each disposable vault; tokens
are not stored in settings, records or reports.

Version 0.3.4 adds strict v3 `tutor.lesson` and v2 context-manifest variants for
`subscription.responses.v1`. They store the exact canonical wire body, its SHA-256
and UTF-8 size, source provenance, domain/model and a per-lesson local binding
digest. The digest derives from the protected machine host, registration, vault,
lesson and model; it contains no raw credential/account/registration ID. Provider,
selection and an attempt's request remain immutable. Sources bind to the exact
snapshot and explicit selected definitions/excerpts. Runtime review of personal
credit use being off is registration-bound and memory-only, cleared on auth/model/
Disconnect/reload changes; it is not a synced authorization claim or gate bypass.
Draft writes honor abort signals and drain before intent-based recovery. Unknown
schema versions remain read-only; v1/v2 records are not rewritten. The native
factory still refuses before lesson writes. See [the contract and new fixture
check](PHASE3_DIRECT_LESSONS.md) for limits and evidence boundaries.

## Bounded live acceptance receipt (0.3.10)

The explicit live-check permit is memory-only; it is never part of plugin settings,
auth records, lessons or synced authorization. Existing schemas are unchanged.
A user-copied `phase3.native-live-report` carries runtime/context, one generated
lesson ID, redacted request counters/outcomes and comparison booleans. It includes
no account identifiers, credentials or learning text. The read-only helper wraps
it in `phase3.native-live-acceptance`, recomputes ten rules, independently audits
the saved v3 lesson/ledger and compares original file bytes. Actual model-request
counts are separate from the helper's zero auth/model calls. Failed evidence never
opens general tutoring. See [the new check](PHASE3_NATIVE_LIVE.md).

Version0.3.11 adds a fixed `contentType` category to live request receipts:
`event_stream`, `json`, `html`, `other`, `missing`, or null before HTTP headers.
It records no raw header/parameter. The strict report reader accepts historical
0.3.10 receipts with this field absent and requires it for 0.3.11; it never invents
a category for old evidence. Learning requests, manifests, settings and auth
records do not change. The archived first live failure remains byte-identical.

Version0.3.12 live receipts additionally require `requestLimit: 1` and per-request
`stream` diagnostics: eventsSeen/eventsAccepted, lastAcceptedEvent, rejectedEvent,
rejectedItemType and rejectionStage. Counts and known protocol names are bounded;
unknown names become `unknown`. No event payload, text, IDs, URLs, tool arguments
or account details are exported. The fixed vocabulary is diagnostic only, never
an admission list. Historical0.3.10/0.3.11 reports retain absent fields. One-request
reports remain failed under full two-request acceptance even when a diagnostic
was collected successfully. Learning/auth/settings schemas stay unchanged.

Version0.3.13 requires the additional per-stream `rejectedEventTypeSha256` field.
It is null for known/no rejection, or a lowercase 64-character digest of
`"tutor.stream-event-name.v1\0" + type` (UTF-8, literal NUL separator) for an
unknown nonempty type of at most 100 UTF-16 code units. Invalid/unbounded types
have no fingerprint. Only this type is hashed; no event payload or raw unknown
name enters the receipt. The schema ties a non-null digest to an unknown
rejection. Archive 0.3.12 keeps this field absent; no backfill/normalization.
Six extra public names are diagnostic-only and remain parser refusals. Version1
receipt kind and historical readers stay; lesson/auth/settings/request schemas
do not change. [Evidence and limits](PHASE3_RESPONSES.md#returned-unknown-event-diagnostic--0313).

Version 0.3.14 additionally requires `metadataEventsSeen` and
`metadataEventsAccepted` in each stream receipt. They are integers within the
existing 4096-event bound, no larger than the corresponding overall counts;
seen equals accepted plus one only when `response.metadata` was rejected.
Earlier receipts retain absent counters without a backfill. No metadata payload,
model header, Guardian ID, moderation presentation or buffering reason is stored
in the report or lesson. The event can neither add output nor complete a response.
Existing lesson/auth/settings/request schemas remain unchanged. [Current contract](PHASE3_RESPONSES.md#identified-metadata-event-and-bounded-compatibility--0314).

Version 0.3.15 adds `phase3.native-cancellation-report`, with both contexts fixed
to 0.3.15, requestLimit 1 and the current stream fields. Its audit alone adds
`firstCancelled`, requiring one cancelled attempt with a nonempty draft and no
validated output. `noCancelledReply` checks both turn 1 and turn 2 in this mode.
The collector emits `phase3.native-cancellation-acceptance` and recomputes the
saved audit; nine scoped checks can pass while liveReadiness remains blocked.
Legacy report kinds retain their exact audit/evaluation and absent fields. No
learning/settings/auth/request schema migration or private text export. [Evidence](PHASE3_RESPONSES.md#accepted-first-reply-and-cancellation-only-check--0315).

Version 0.3.16 normal admission adds no persisted enable flag, learning, settings,
request or credential schema. It reuses v3 lessons/v2 context and rechecks exact
streaming request/snapshot/committed evidence before HTTPS, allowing the existing
explicit source selection and recent-turn bounds. Owned request state and its
revocation generation are memory-only. Old diagnostic receipt schemas/collectors
stay unchanged; normal copied status reports inference as explicit_submit_gated.
All original raw reports retain their actual kind, version and result. [Scope](PHASE3_RESPONSES.md#accepted-cancellation-and-bounded-native-use--0316).

Version 0.3.17 adds prompt `tutor.v2` to direct v2 context manifests. It specifies
Obsidian math delimiters and JSON escaping for future submissions. The manifest
prompt version must match one of two exact supported instruction strings; v1
requests, hashes, byte counts and history remain readable unchanged. New direct
requests use v2, including subsequent explicitly submitted turns in existing
lessons. Transport `subscription.responses.v1` and lesson schema 3 are unchanged;
legacy Codex context keeps `tutor.v1`. No automatic conversion or resend occurs.

## Phase 5B planning attempts and model provenance

Runtime0.5.1 adds immutable study planning attempts with exact request/context,
terminal completion and app identity allocations. New v2 proposals derive from that
proof; v1 study proposals and all earlier evidence/lesson formats remain unchanged.
See [the durable planning contract](PHASE5B_DURABLE_PLANNING.md). Planning creates
no evidence, mastery, session or automatic approval. Native activation follows in5C.

## Phase 5C native area/outline activation — 0.5.2

[Native study areas](PHASE5C_NATIVE_STUDY_AREAS.md) activate the existing 5A/5B
contracts without migrating earlier notes or evidence. A paged, rebuildable
in-memory index caches start/approval-intent metadata; selected history is always
revalidated. Source reads preserve exact BOM/CRLF/Unicode and reject changed or
unsaved selections. Persisted progress fingerprints use semantic audited fields,
not an instance-local generation. No new lesson execution or assessment format is
introduced at this milestone.

### Optional planning failure diagnostics — 0.5.3

New failed/cancelled v1 planning attempts may include `diagnostic` with version
`study.planning-diagnostic.v1`: a fixed service stage/code and optional bounded
HTTP categories/counts and stream diagnostic. There are no defaults or mutations
of older records; their canonical bytes/hashes stay unchanged. Prepared/dispatching/
validated states cannot carry this field. It cannot confer completion authority.
The copied `study.planning-report.v1` includes status, delivery, failure, diagnostic
or null, and received-text byte count; it excludes the request, draft and identities.
See [the failure follow-up](PHASE5C_PLANNING_DIAGNOSTICS.md).

[0.5.4](PHASE5C_PLANNING_LIMITS.md) admits up to 32,768 events in planning-only
failure diagnostics, using an extension that retains the same field/relationship
checks. The original stream receipt schema stays capped at 4,096. Old canonical
planning records remain unchanged and readable; no migration or request/prompt
version change is needed for a purpose-specific transport budget.

### Versioned outline instructions and local output inspection — 0.5.5

`study.planning-request.v1` now accepts `study.outline.v2` in addition to the exact
saved `study.outline.v1` and unchanged `study.lesson.v1` prompt contracts. Only new
outline requests default to v2. Validation regenerates bytes using the recorded
version, rejects mismatched purpose/instructions, and never rewrites old requests.
Context, output, attempt/proposal/completion schemas and their authority remain
unchanged. Reuse still requires approved definitions; prior draft IDs confer none.

The copied `study.planning-report.v1` may include `outputValidation` with version
`study.planning-output-diagnostic.v1` and a fixed code, calculated on inspection of
a planning-output failure. It is not persisted in the original attempt. Codes
identify an unapproved domain/competency/goal/unit reference, input-hash mismatch,
generic invalid output, or no reproduced failure. No raw field/value/ID/error is
exported. A successful local parse cannot turn failed delivery into completion.
See [the revision repair](PHASE5C_REVISION_FAILURE.md).
