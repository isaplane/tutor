# Phase 2 implemented contract

The owner authorized the bounded [Phase 2 plan](PHASE2_PLAN.md) on October 17,
2026 (America/New_York). Plugin 0.2.0 implements short statistics/language lessons
through one engine and a deterministic, in-process mock. No network, credentials,
automatic grading, mastery or later-phase component is involved. Windows is the
initial target. Actual Phase 2 desktop interaction remains pending; core/mock
tests do not establish Windows editor, sync, lock or performance behavior.

## Notes, submissions and insertion

Start commands initialize missing example definitions without changing existing
ones, create a new session and open its Markdown note. Existing Phase 1 sessions
are not converted. The unchanged version-1 `tutor` session properties contain only
catalog/lifecycle metadata. A lesson/session marker, exercise/answer start/end
markers, continuation slot and per-submission output markers carry stable UUIDs.
Keep markers on their own lines. Write your answer between the answer markers.

`Submit mock lesson answer` captures `Editor.getValue()` synchronously at command
invocation. It retains the exact exercise/answer region strings: only the line
break immediately after each start marker is structural; all bytes represented
by the remaining strings, including indentation, Unicode and trailing line breaks,
belong to the snapshot. Ordinary editing never submits or calls a provider.
The snapshot has the existing version-1 hash, session/turn/exercise/submission
IDs, `independent` assistance and a `mock.<pack>.v1` context key. This assistance
field is capture metadata, not a judgment of the learner's performance.

The durable lesson intent is written first. The existing evidence ledger commits
the immutable snapshot and `response.submitted` event before the provider runs.
Repeated normal submissions/resumes reuse the current IDs. The command layer
suppresses in-flight double clicks, including clicks on the new-attempt command.
`Submit as new mock attempt` explicitly creates a new submission, even with the
same answer, and links `previousSnapshotId`. Changed submitted exercise/answer
content appends one `response.invalidated` event; old snapshots/output remain.
Parsable editor changes are coalesced, with edit-and-revert detection tied to the
snapshot ID while the service has that lesson loaded. Resume and insertion also
compare current content. Edits made and reverted entirely outside the running
plugin cannot be inferred from unchanged files. Malformed regions fail closed.

Streaming appears in a native notice labeled **INCOMPLETE mock draft**, with every
accepted chunk durably recorded. Completed output is inserted only after checking
the unique session/domain identity, owned markers and submitted input hash again.
Insertion targets a range in the matching open Markdown buffer, including an
inactive pane; closed notes use `Vault.process`. Multiple panes for the same note
are refused, preserving their buffers. Unrelated YAML and authored body text stay
intact. Renames resolve through the catalog ID index. Missing/copied IDs, changed
markers, changed answers and excessive note size retain a conflict draft instead
of inserting elsewhere. An existing matching output marker makes insertion
idempotent; edited prior output is preserved and reported.

## Storage and recovery

`src/core/lesson-state.ts` is the new strict runtime schema. Existing catalog,
snapshot, event and fixture schemas remain version 1 without field changes.
The additive layout is:

```text
Learning/Records/Lessons/<session-id>/
  Intent/<sha256-of-state>.json
  State/<sha256-of-state>.json
```

Each immutable revision includes a revision number, previous content hash,
identities, pack, lifecycle and at most one current attempt. The attempt contains
the exact snapshot/submission intent, draft/status and optional invalidation.
Earlier attempts remain in earlier revisions and the existing response/event
ledger. No transcript is accumulated in YAML. Neither copy is deleted/overwritten.

The validated Intent copy is recovery authority if the final State copy is
missing or torn. Both copies are checked against their content-addressed filename.
A known torn copy is retained alongside its valid counterpart. A torn intent
without any valid counterpart, unknown schema/file, hash mismatch without a valid
copy, missing revision or fork makes that lesson read-only; raw data stays intact.
There is no migration, automatic conflict winner or destructive repair.

Opening a lesson performs no provider request. `Resume mock lesson` explicitly
recovers the current submission through the evidence ledger, synchronizes owned
session status and retries the same scripted request or insertion. A prior partial
draft remains in history when retry starts from the beginning. A crash after
insertion but before its status write reuses the output marker. An interrupted
initial note creation with no usable session note is surfaced; no authored note
is reconstructed or replaced automatically.

`Cancel mock continuation` aborts independently of the command queue. Cancellation,
stream errors, premature termination and plugin unload cannot create a successful
tutor turn or assessment. Partial drafts stay incomplete. Pause cancels an active
turn and persists a lifecycle event; completion is an explicit terminal lifecycle
action and sets `endedAt`, including when the user chooses to stop incomplete work.
It does not change that draft into successful output or create a grade.
The most-recent command checks at most 50 catalog sessions; older lessons can be
opened directly and resumed by ID. No provider starts automatically after restart.

## Provisional bounds

| Item | Enforced bound / behavior |
| --- | --- |
| Lesson note | Existing 256 KiB; refuse insertion without truncating authored content |
| Current exercise/answer request | 16 KiB total budget, with space reserved for the envelope; no history or vault retrieval |
| Tutor draft | 8 KiB UTF-8; last accepted bounded partial retained on excess |
| Lesson state record | 128 KiB UTF-8 per copy |
| Lesson history | 256 revisions, two copies per revision; reserve the final revision for completion |
| Explicit attempts | 8 per lesson; complete and start another short lesson at the limit |
| Remembered edit state | At most 16 lesson states; coalesced audit input per active lesson |
| Event, snapshot, segment and cache | Unchanged [foundation bounds](PHASE1_FOUNDATION.md) |

These limits are provisional. No Windows numeric-limit/performance acceptance is
claimed or requested. Existing notes are never split automatically.

## Checks and desktop delivery

Run `npm run check` and `npm run acceptance:phase2 -- VAULT`. The latter validates
the exact disposable marker, allocates a fresh `MockLessonAcceptance/<run-id>`,
exercises both lessons plus cancellation/restart, and compares every existing
learning-root path and SHA-256 before/after. Reports include generated IDs, counts,
statuses and folders. It does not change existing histories, initialize Phase 1
fixtures, rerun benchmarks or invoke GPT.

`--audit` compares saved desktop lesson records, evidence, lifecycle and output
read-only; it requires completed statistics/language flows, a recorded pause and
a cancelled draft. Clipboard/source modes compare a copied live buffer with its
committed snapshot without normalizing the answer. Reports are unique JSON files
under `work/`; they contain metadata/assertions rather than answer text. See the
[short Windows flow](PHASE2_WINDOWS_ACCEPTANCE.md). A report alone cannot prove
that a human performed the claimed Obsidian actions or used an unsaved buffer.
