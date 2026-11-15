# Phase 4b: native assessment, results and corrections

Implemented November 14, 2026 (America/New_York), from `c95dfff` on
`phase4/assessment-mastery`, in **tutor 0.3.19**. This composes the
[4a boundary](PHASE4_NATIVE_BOUNDARY.md), [durable attempts](PHASE4_DURABLE_ASSESSMENTS.md)
and [learning settings](PHASE4_LEARNING_SETTINGS.md) into the native workflow.
Implementation and generated integration checks are complete. The focused
[Windows assessment check](PHASE4_WINDOWS_ASSESSMENT.md) is completed by owner report
after the 0.3.21 resume steps. The screenshot shows a validated, completed, committed
guided result; Introduced / 0 independent successes is expected. The
[recorded outcome](PHASE4_WINDOWS_OUTCOME.md) retains a separate incomplete-coverage
warning for follow-up before Phase 4 closeout. Do not repeat the completed test.
No later phase, merge or release is authorized.

Follow-up **0.3.22** fixes a reproduced folder-create notification being sent to
the file ledger and incorrectly producing `missing_record_file`. Coverage now
shows withheld-assessment counts and diagnostic codes; real file errors and the
strict completeness predicate remain. Checks pass 410 tests/lint/typecheck/build
with generated data. The original Windows diagnostic remains unverified.
[Investigation](PHASE4_COVERAGE_FOLLOWUP.md) and [closeout review](PHASE4_CLOSEOUT.md).

Follow-up **0.3.20** (November 15, 2026 UTC): distinguish a Mock/legacy lesson
from an unavailable current answer and show fixed, actionable capture errors
before the modal opens. A fresh vault defaults to Mock, and both providers share
the starter question. Omitting required ChatGPT setup therefore reproduces the
owner's `assessment_current_answer_required` notice in 0.3.19. The owner's saved
lesson state was not inspected. Provider selection never converts an existing
lesson; setup must precede creation of a new ChatGPT lesson. The original answer,
lesson state, admission and no-resend rules remain unchanged.

## Model-list expiry follow-up — 0.3.21

November 14, 2026 (America/New_York): a controlled-clock native integration case
reproduces the owner's exact reconnect message after the five-minute model catalog
expires, with the sign-in still connected and the model selected. The owner's
elapsed time/session records were not inspected, so this is a reproduced cause,
not a confirmed diagnosis of that particular session.

Catalog age now has its own fixed error and memory-only settings readiness. Opening
settings reflects expiry separately from connection; session failures/disconnection
also stop the cached controls from reporting Connected. **Refresh models** uses
the existing explicit Connect operation to fetch the authenticated catalog. It
retains the same model only if still offered, clears the credit-off review, and
requires fresh confirmation before another explicit assessment. Missing models
remain unselected; failed refresh never renews tokens, signs in or picks a fallback.
Status reads perform no I/O. Settings recomputes status when rendered, without a
background refresh or timer.

The five-minute bound, protected revision/lease checks, cancellation/cleanup,
separate assessment admission and no-resend rules remain unchanged. Refreshing
sends no assessment and writes no lesson/evidence records. The expiry refusal
occurs before native action creation or assessment HTTP. After explicit refresh,
the existing edited answer can be reviewed and assessed once; the original
assessment stays intact. [Resume instructions](PHASE4_WINDOWS_ASSESSMENT.md#resume-the-blocked-reassessment).

## Explicit capture and request

Three commands are available in 0.3.19:

- **Assess current answer (review before sending)** opens a local review.
- **Inspect saved assessments and progress** reads this lesson's saved results.
- **Cancel assessment** cancels owned assessment work and waits for cleanup.

Fresh capture requires the current, unanswered teaching turn in an active direct
subscription lesson. Write the answer before running ordinary **Submit lesson
answer**. Capture reads the unique current editor buffer, including unsaved text,
and preserves the exact question and answer. It rechecks the lesson revision and
source immediately before dispatch. Prior teaching snapshots and their hardcoded
assistance fields are never reused for grading.

The review requires explicit competency, context and assistance selections. The
initial interface supports the statistics and language example competencies and
their two configured contexts each. Custom rubrics need a separately specified
acceptance/context mapping; label order is not a grading rule. Assistance is
learner-declared, not independently observed. All four assistance categories are
saved; assisted work cannot count as independent success.

**Assess** clearly discloses one additional model request using the selected
ChatGPT sign-in/model. It sends the exact question/answer, selected context and
assistance, and pinned competency/rubric. It does not send the full lesson history.
Ordinary teaching Submit remains a teaching request; opening, editing, inspecting,
changing learning rules and recovering never start an assessment request.

The existing marked-Windows admission applies: exact marker, explicit personal
registration/model, current memory credit-off review, supported native transport,
protected revision/catalog/lease and one owned operation. Assessment provider and
HTTP policies remain independently default-blocked; `main.ts` explicitly supplies
the assessment policy. Enabling teaching alone still cannot enable assessment.
No authentication, renewal, model switch, paid fallback or retry is automatic.

## Durable source receipts and local changes

The app adds immutable, canonical, at-most-16-KiB metadata:

```text
<learning-root>/Records/AssessmentActions/<session-uuid>/<action-uuid>.json
<learning-root>/Records/AssessmentChanges/<action-uuid>/Invalidation.json
<learning-root>/Records/AssessmentChanges/<action-uuid>/Correction.json
```

`native-assessment-action.v1` associates one action with the lesson's exact
session/domain/turn/exercise, input hash, chosen competency/context/assistance and
writer/owner. Its action ID is the existing durable attempt/event ID. It stores
no credentials, provider selection identifiers or duplicate answer body. Session
lists are bounded to 64 receipts. Existing attempt record bounds remain unchanged.

The desktop adapter uses the same canonical marked path checks and atomic
`wx`/write/sync/close as 4a. Existing, torn or uncertain files are retained.
A receipt is **not send authority**: only the successful fresh exclusive attempt
Start can dispatch. Duplicate/reopened receipts inspect saved state without
resending, even if no attempt was successfully saved. Explicitly choosing
**Review current answer**, then **Assess**, is a new reviewed request; a repeated
question/turn cannot inflate independent success counts.

`native-assessment-change.v1` stores one exact existing-v1 invalidation or
supersession event before ledger commitment. Recovery reuses its ID/bytes and
imports only a missing event. Failed writes never overwrite a prior change.

Editing or removing the captured question/answer appends invalidation, preserving
the original snapshot, proposal and result. Restoration of old text does not
erase that recorded invalidation. Editor notifications cancel stale active work
synchronously; bounded source audits run afterward and on result reads. Ambiguous
editor reads or unverifiable metadata refuse the calculation. Offline edits are
checked when the relevant evidence is read; no whole-vault assessment scan runs.

For a correction, explicitly assess the current answer again, then select the
older result and enter a reason under **Use this result as a correction**. Both
must be completed, committed assessments of the same lesson turn/exercise and
competency. A context correction is allowed. The current replacement must be
effective and no older than the original. One immutable correction is claimed
per original; a different replacement cannot overwrite it. Pending corrections
withhold the progress view until their original result is locally recovered.
Existing replay detects conflicting/forked histories, including cross-writer
sync races; this is not a global distributed lock or automatic conflict resolution.
**Exclude from progress** appends an explicit exclusion without a model request.

## Results and current learning rules

The modal shows saved status/delivery, exact source, each criterion's description,
level, cited answer excerpt and rationale, and evaluator confidence. Confidence is
not a mastery probability. Model/source content uses inert text nodes; it cannot
open links, images, tools or active HTML. Private incomplete output is retained in
attempt records and does not become a rubric result.

Progress uses the current saved default/subject rules through
`configuredMasteryPolicy` and `MasteryService.querySpaced`. It shows the actual
success/session/context requirements, elapsed gap, contradiction repair, each
contribution/exclusion, too-close gaps, contradictions and coverage. The initial
gap remains 0; choosing a positive number of hours enables spacing.

Before calculating, the workflow audits native source receipts in the bounded
evidence dependency closure. Missing/mismatched native receipts refuse the view.
The query retains 32 default / 64 maximum seed assessments and 256 dependencies.
Completeness means the current local index, not lifetime or offline-machine
history; incomplete evidence cannot establish reliability. Ordinary teaching,
manual, generated and legacy evidence still cannot establish independent mastery.

Source, evidence and learning-setting notifications clear displayed progress.
Reads compare rule/source/evidence revisions and coverage before showing a result;
**Refresh result** recomputes locally. Learning-rule saves neither send requests nor
rewrite assessment history. There is no persistent mastery cache, FSRS, reminder
or review scheduler. V1 policy/projector files and historical interpretations remain
unchanged; new display uses the separate v2 policy and explanation.

## Cancellation, recovery and evidence limits

Busy status is immediate and persistent; duplicate clicks are suppressed. Cancel,
modal close, Disconnect, unload and provider/context/model changes cancel owned
work. Cancellation also covers work queued behind marker/preflight reads. Cleanup
waits for response-body and protected-lease ownership to end; unconfirmed transport
cleanup retains the existing blocked-client behavior. No late result reopens UI.
An already validated durable commit point may finish local evidence commitment;
earlier cancellation cannot manufacture completion.

**Recover saved evidence** only finishes saved local intent/event work. It works
without selecting a provider and never sends an uncertain request again. Existing
writer/owner recovery checks remain. Unknown delivery is not proof of remote stop
or refund. Old requests, prompt/version pairs, v1 events and all archived reports
remain byte-preserved.

Generated tests exercise the core workflow, native modal handlers, actual plugin
composition with fake HTTP/generated credentials, and metadata creation in fresh
marked Linux directories. They cover preflight and streaming cancellation,
disconnect/model/unload cleanup, stale sources/rules, correction recovery and
offline result inspection. They do not establish real Windows assessment quality,
filesystem/junction behavior, OneDrive conflict resolution, power-loss durability
or clinical/pedagogical effectiveness. [Actual check record](TESTING.md).

The [focused Windows workflow](PHASE4_WINDOWS_OUTCOME.md) is completed by owner
report. Next is only the existing read-only diagnostic for the separate coverage
warning, as recorded in the [closeout review](PHASE4_CLOSEOUT.md). Do not prepare
another vault or repeat completed Phase 1/2/3/4/auth/GPT acceptance or the
owner-deferred math check.
