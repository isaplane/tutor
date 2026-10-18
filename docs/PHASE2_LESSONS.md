# Phase 2 implemented contract

The owner authorized the bounded [Phase 2 plan](PHASE2_PLAN.md) on October 17,
2026 (America/New_York). Plugin **0.2.1** implements minimal editable Markdown
conversations using one deterministic in-process mock. No network, credentials,
automatic grading, mastery or later-phase component is involved. Windows is the
initial target. The owner supplied a [passing Windows audit](phase2-windows-acceptance.json)
for the earlier marker layout and feedback from the actual lesson flow. The owner
now finds the revised mock satisfactory. Its
[corrected v2 Windows audit](phase2-windows-dialog-passed.json) passed both groups:
four completed sessions, including the new two-turn dialog, and preservation of
215 files. Bounded Phase 2 is complete with documented deferrals. This saved-data
audit does not independently establish rendering, unsaved buffers, sync/locks or
performance; existing evidence boundaries and provisional limits remain.

## Notes, submissions and insertion

New lessons use ordinary Markdown headings: **Tutor 1**, **You 1**, **Tutor reply 1**,
then **Tutor 2**, **You 2**, and so on. Each reply says which numbered answer it
responds to. There are no HTML markers or wrapper code blocks in new notes. Math
such as `$\bar{x}$` and `$$...$$`, lists and inline code use Obsidian's normal
renderer. Users can include fenced code inside an answer; structural headings
inside code fences or display-math blocks are ignored by the lesson parser.
`## Your notes` separates the dialog from the user's free-form notes.

These labels describe the current implementation, not required final presentation.
The owner now prefers to omit redundant reply-parent prose and probably numbers;
future heading-localized follow-ups are recorded in [PRD](PRD.md). No saved notes
are relabeled or threaded in this handoff. The [Phase 3 proposal](PHASE3_PLAN.md)
keeps full nested conversation work outside the bounded provider integration.

Start commands initialize missing example definitions without changing existing
ones, create a new session and open it. Stable session/turn/exercise/submission
UUIDs live in the catalog and durable lesson records. Numbered headings map to
those identities without exposing UUIDs in the conversation. Changing or copying
an owned heading produces a safe error rather than silently claiming another
region. Existing Phase 1 sessions and earlier marker-based lessons are not
converted; their notes, records, snapshots and output remain readable.

`Submit mock lesson answer` captures `Editor.getValue()` synchronously at invocation.
It preserves the exact Markdown question/response strings, including indentation,
Unicode and trailing line breaks. The heading line itself is structural; source
between the question/answer/reply or notes headings belongs to the snapshot.
Ordinary typing never submits or calls a provider. Snapshot schema/hash is unchanged,
with `independent` assistance and a `mock.<pack>.v1` context key. Assistance is
capture metadata, not a judgment about learning performance.

A durable intent precedes the ledger's committed immutable snapshot and
`response.submitted` event, then the mock request. In-flight double clicks show
**Tutor is already replying** and make no second submission. Repeating Submit
with an empty next response shows **This answer was already submitted**. Writing
under the next **You** and explicitly submitting creates a new turn/question/
response identity. Intentional retries before a completed reply and legacy
`Submit as new mock attempt` behavior retain same-exercise snapshot lineage;
different dialog questions have independent exercise/turn IDs. Current and prior
submitted-region changes append invalidation events without erasing evidence or
rewriting tutor replies. Loaded dialog input hashes also detect edit/revert while
an async operation is pending. Changes reverted entirely outside the running
service cannot be inferred from unchanged files.

Notifications show only **Tutor is thinking…**, **Tutor is replying…**, and short
completion/cancellation/error guidance. No answer or draft text is streamed into
notifications. Every accepted chunk is durably saved as an incomplete draft;
only completed output is inserted into the note. The next scripted question,
heading number and UUIDs are saved before insertion, so restart/retry cannot
produce duplicate questions or replace an already typed next response.

Insertion rechecks unique session/domain identity, headings and submitted input
hash. The matching open Markdown buffer is updated across pane switches; closed
notes use `Vault.process`. Duplicate panes, copied IDs, missing targets, edited
owned output and excessive note size preserve a conflict draft. An already matching
reply makes insertion idempotent. Authored body/YAML and later responses are
preserved. Requests contain only the current question/answer and script step;
they do not load a lifetime transcript or make a learning-quality claim.

## Storage and recovery

`src/core/lesson-state.ts` is the new strict runtime schema. Existing catalog,
snapshot, event and fixture schemas remain version 1 without field changes.
Lesson schema version 1 adds optional dialog fields without changing old records.
New dialog records require 0.2.1; an older strict reader rejects those additional
fields read-only. There is no in-place migration or automatic conversion.
The additive layout is:

```text
Learning/Records/Lessons/<session-id>/
  Intent/<sha256-of-state>.json
  State/<sha256-of-state>.json
```

Each immutable revision includes a revision number, previous content hash,
identities, pack, lifecycle and at most one current attempt. Optional `dialog`
metadata holds the current ordinal and one prepared next question/identity; an
optional bounded invalidation list retains edits to earlier dialog submissions. The attempt contains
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
insertion but before its status write reuses the existing reply/headings and
preserves a next answer already typed there. Legacy lessons retain output-marker
recovery. An interrupted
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
| Explicit responses/attempts | 8 total per lesson; up to 8 dialog questions; complete and start another at the limit |
| Remembered edit state | At most 16 lessons with at most 8 submitted input hashes/layouts each; coalesced audit input |
| Event, snapshot, segment and cache | Unchanged [foundation bounds](PHASE1_FOUNDATION.md) |

These limits are provisional. No Windows numeric-limit/performance acceptance is
claimed or requested. Existing notes are never split automatically.

## Checks and desktop delivery

Run `npm run check` and `npm run acceptance:phase2 -- VAULT`. The latter validates
the exact disposable marker, allocates a fresh `MockLessonAcceptance/<run-id>`,
exercises two dialog turns for each subject plus cancellation/restart, and compares every existing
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

Audit diagnostic v2 corrects historical legacy-attempt handling. Those attempts
share one mutable answer region; older snapshots need not equal the latest answer.
The audit validates each immutable snapshot/submission, explicit successor lineage
and applicable saved tutor block, and compares the latest answer exactly. Dialog
turns keep independent answer regions and each applicable region remains checked.
This is a read-only tooling correction, with no note/record migration or plugin
behavior change. The [returned Windows diagnostic](phase2-windows-audit-diagnostic.json)
matches the reproduced legacy case; the
[corrected actual Windows run](phase2-windows-dialog-passed.json) now passes and
closes that discrepancy. Prior failures remain archived without alteration.
