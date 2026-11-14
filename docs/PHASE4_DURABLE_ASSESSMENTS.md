# Phase 4 milestone 2: durable assessment attempts

Implemented November 14, 2026 (America/New_York), from `35d5338` on
`phase4/assessment-mastery`, under the [authorized plan](PHASE4_PLAN.md).
This connects the [validation core](PHASE4_ASSESSMENT_VALIDATION.md) to additive
attempt storage and the existing evidence ledger using generated providers.
It does not enable native assessment commands, real assessment HTTP/authentication,
automatic grading of teaching turns, mastery aggregation or a new Windows check.
Plugin/package version remains **0.3.17**; existing tutoring remains available.

## Exact capture and request

`src/core/assessments.ts` accepts a fresh explicit action with an app-assigned
action/turn/exercise ID, selected session/competency/exercise type, exact question
and answer, context key and explicit assistance/basis. Duplicate clicks must keep
the same action ID; an intentional new assessment gets a new action ID and fresh
snapshot. The model cannot assign these fields. The service derives capture
origin from the configured provider, never from model output or an old teaching
snapshot. Generated providers remain marked generated throughout storage.

Before transport, it pins the selected domain/competency/rubric, creates a new
v1 snapshot and submission event, and saves a complete `assessment.attempt` v1
record. The record includes writer/owner binding, action hash, operation ID,
reserved event/transaction identity, capture facts, provider/model binding and
exact request bytes/hash/versions. Snapshot and submission must also be committed
and read back from the ledger before dispatch. The current selected target is
checked again; changed definitions do not silently replace the pinned request.

`src/core/assessment-request.ts` defines a distinct `assessment.responses.v1`
request, fixed `assessment.v1` instructions and `assessment-validator.v1`
evaluator. It supplies the whole question/answer, exact snapshot/target bindings,
assistance/context and selected definitions. No history scan, source paths,
credential, arbitrary instruction, model change or automatic omission is added.
The wire retains `store:false`, streaming and empty tools/`tool_choice:none`.
Canonical request bytes must fit **32 KiB**. Validation regenerates the expected
request only for equality checking; restored bytes are never upgraded or resent.
Old `subscription.responses.v1` tutor.v1/v2 requests remain distinct and unchanged.

## Storage and ownership

`src/storage/assessments.ts` uses one targeted folder:

```text
Learning/Records/Assessments/<action-id>/
  Start.json
  Intent/<content-hash>.json
  State/<content-hash>.json
```

`Start.json` requires **atomic exclusive creation**. Only the fresh invocation
whose creation succeeds may send; merely finding a valid saved record cannot
restore that permission. An error after a possibly successful creation remains
uncertain and grants no dispatch. The store requires an `AssessmentRecordIO.create`
implementation with this guarantee; a stat-then-write substitute is not valid.
The current Obsidian record adapter has not been extended to supply it.

Later records are immutable, content-addressed, revision-linked intent/final pairs.
The start and fixed capture/request fields cannot change. A complete matching
intent can recover a torn final copy; neither copy is overwritten or deleted.
Malformed/unknown records, forks, missing revisions and incompatible transitions
refuse instead of choosing a winner. Limits are **32 revisions**, at most **63
files**, and **128 KiB per record**. These are provisional bounds, not a Windows
latency or hardware power-loss/fsync certification. Normal loads target one
attempt folder; no full attempt/history scan is introduced.

The service owns one operation. Same-action duplicate calls share the in-flight
result; another action is refused while it is busy. Changed input under an old
action ID is refused. Exclusive creation also prevents two services sharing the
same atomic filesystem from both dispatching that action. This does not establish
global exactly-once execution across offline, independently synced machines.
Recovery writes require the original local writer/owner binding. Other machines
can inspect available records but cannot silently take over the attempt.

## Terminal completion and event commitment

The shared Responses protocol reducer retains all existing model/response/item,
tool/refusal/metadata and terminal-completion checks. Its ordinary teaching wrapper
still requires `replyMarkdown`/`nextQuestion` and an **8 KiB** output. The separate
`AssessmentResponseStream` requires the pinned assessment proposal and its
**16 KiB** output limit. The only diagnostic extension is the fixed
`assessment_output` rejection stage; old receipts keep their original fields.

Only the assessment parser can produce an in-memory completion token after valid
terminal completion. The service consumes it once, bound to the operation,
request hash and model; JSON fields such as `completed:true`, copied objects,
another operation or a complete-looking draft cannot substitute. Accumulated
deltas must equal the terminal output. A provider adapter must finish its own
authenticated request/lease cleanup before returning that token.

After validation, application code builds the existing v1 `assessment.recorded`
event. Its ID is the action/attempt ID, enabling direct lookup without a scan.
Writer, transaction, times, source provenance and evaluator version are app-owned;
only criterion results/assistance/confidence come from the validated matching
proposal. The event must fit the existing **32 KiB** ledger limit. No v1 schema,
hash, old prompt or replay migration occurs.

The **commit point** is the start of writing the validated terminal checkpoint,
after the final active-operation check. From that point a matching durable intent
authorizes only finishing this already validated local event. Cancellation during
that save cannot undo an accepted assessment; storage finishes or recovers with
the same ID and bytes. Before that point, cancellation, Disconnect, stop, malformed
output and late results cannot create assessment evidence. A failed checkpoint
without a complete valid intent leaves the JSON as an incomplete draft.

The ledger's existing transaction journal makes an interrupted event commit
recoverable. The service checks any existing event for exact equality and never
assigns a replacement ID on retry. It also checks the committed snapshot and
submission before reporting committed evidence. Recovery is local storage work;
it does not resend a model request or claim remote cancellation/refunds.

## Incomplete work and reopening

Record statuses are `prepared`, `dispatching`, `failed`, `cancelled` and
`validated`. The returned view separately reports `not_started`, `uncertain` or
`completed` delivery and whether the matching evidence is committed. Dispatching
means sending may have begun; it does not establish that a remote service received
the request. A complete draft without a terminal token remains incomplete.

Draft checkpoints are bounded, normally every additional **2 KiB**, with the last
bounded in-memory draft saved on a handled failure/cancellation. Pending draft
writes settle before recovery; late callbacks cannot revive a cancelled run.
A crash can lose text since the last durable checkpoint. Drafts stay in application
records and are never inserted into lesson text, copied into errors or resent by
recovery. Existing authored notes are not touched by this service.

`inspect` is read-only. `recover` can commit an already validated attempt; all
other saved statuses remain inspectable without sending. `start` with an existing
action takes the same recovery path before any provider lookup. Restored files
cannot recreate an in-memory dispatch or completion token. The default provider
refuses new attempts before persistence/inference; there is no automatic fallback.

## Verification and next work

`npm run check` passed on Linux x64 Node26.13.1/npm12.2.2: **313 tests, zero
failures/skips, lint, strict typecheck and build**. The **24 new cases** cover
separate exact requests, terminal tokens, old teaching refusal compatibility,
pre-dispatch saves, duplicate/reopen/new-action behavior, uncertain/full drafts,
cancellation through writes, uncooperative late output, exclusive starts, torn
records, interrupted event commits, source/owner/definition mismatches and a fresh
marked Linux filesystem restart. Statistics/language outputs and all provider
activity are generated; no credential, actual model call or existing vault is used.
The original report archives are unchanged. No completed Windows/auth/GPT or other
acceptance check, or waived benchmark, was repeated. [Testing record](TESTING.md).

Next is the authorized **versioned explained mastery policy**. Read committed
attempt evidence through targeted store/ledger reads and the existing eligibility
boundary; generated/manual/legacy records remain excluded. Keep success thresholds,
confidence categories, context coverage, contradictions, policy revisions and
query-window limits explicit. Native assessment/correction controls come later:
they still need an atomic-create Obsidian adapter plus the selected personal
registration/model, credit-off review, protected revision/catalog/lease, bounded
HTTP and owned cancellation guards. Existing teaching admission cannot authorize
an assessment merely because its capture JSON is valid. No new local owner test
is needed until that complete new workflow is ready.

## Subsequent status

Milestone 3 is now complete: [explained mastery](PHASE4_MASTERY.md), with 26 new
generated cases and 339 tests/lint/typecheck/build passed. Native assessment and
correction integration is next; the historical milestone 2 evidence above remains
unchanged. No new local owner test is requested yet.

## Native integration and learning-settings follow-up

[Milestone 4a](PHASE4_NATIVE_BOUNDARY.md) implements atomic desktop attempt creation
and separately gated assessment transport/session/provider boundaries. Native
plugin controls remain unwired. Next is 4b, including the owner's explicitly
required learning settings: repetition counts, minimum elapsed spacing, sessions/
contexts and contradiction recovery, with general defaults and subject overrides.
Current v1 mastery has no elapsed-time rule; add compatible versioned semantics
before exposing spacing. Setting changes must recompute from saved evidence without
editing history or asking the model to grade again. No local owner test yet.
