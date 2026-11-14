# Phase 4 milestone 4a: native assessment storage and transport

Implemented November 14, 2026 (America/New_York), from `1e73de0` on
`phase4/assessment-mastery`. This is the first part of the
[native integration milestone](PHASE4_PLAN.md#bounded-implementation-sequence).
Assessment capture/results/correction controls and learning settings remain in
milestone 4b. **No assessment command is activated in the plugin yet**, and there
is no new owner test until that complete workflow is ready. Package/runtime remains
0.3.17; existing native teaching admission is unchanged.

Follow-up: [the learning-settings portion of 4b](PHASE4_LEARNING_SETTINGS.md) is now
implemented in 0.3.18 with separate v2 elapsed-spacing semantics. The settings
requirements below record the 4a boundary; native assessment workflow remains next.

## User-facing learning settings are required

The owner explicitly agreed that learning rules must be editable in plugin settings,
with general defaults and subject-specific overrides. Required controls include
successful independent answers, minimum elapsed spacing, sessions/contexts and
successes needed after a contradictory result. This was not previously assigned
an explicit settings milestone; it is now scheduled in **Phase 4b**, not left as
source-code-only configuration. [Accepted requirement](PRD.md#user-facing-learning-settings).

The existing [mastery core](PHASE4_MASTERY.md) has configurable counts/conditions,
but no elapsed-time rule or settings UI. Add compatible versioned spacing semantics
before displaying a spacing setting. Base counted spacing on capture/submission
times, not model response latency; explain too-close observations while preserving
their assessment. Old policy versions must retain their interpretation. Changing
settings recalculates from saved evidence without source edits or model requests.
Review scheduling/reminders remain separate later-phase work. No scheduling
algorithm, policy migration or invented default interval is introduced here.

## Atomic desktop attempt storage

`src/obsidian/assessment-io.ts` adds `ObsidianAssessmentIO`, extending the existing
record adapter with a narrowly scoped `create` method. It accepts only:

```text
<learning-root>/Records/Assessments/<action-uuid>/Start.json
<learning-root>/Records/Assessments/<action-uuid>/Intent/<hash>.json
<learning-root>/Records/Assessments/<action-uuid>/State/<hash>.json
```

Before creating records it verifies an actual desktop filesystem adapter, canonical
vault root, exact disposable-vault marker and ordinary non-symlink directories.
It refuses arbitrary paths, malformed IDs/hashes, over-128-KiB content, symlink
parents/markers and preexisting targets. Native Node `open(..., 'wx')` supplies
atomic exclusive creation across processes. Writes are flushed with `sync` and
the handle is closed before success. A torn/preexisting/uncertain file is retained;
there is no stat-then-overwrite substitute or deletion to regain permission.

Read/list/ordinary ledger operations retain the existing adapter contract. The
new class is not installed into `main.ts` yet. Windows filesystem/junction behavior,
hardware power-loss durability and offline OneDrive conflict resolution are not
certified by the generated Linux checks. Static path/symlink checks are not a claim
of an atomic filesystem namespace snapshot against concurrent directory replacement.

## Separate assessment admission and owned transport

`SubscriptionResponseClient.assess` accepts only the exact versioned assessment
request, snapshot/target and operation ID. It uses `AssessmentResponseStream` with
the existing strict Responses protocol and 16-KiB proposal validator. The teaching
`respond` method keeps its strict tutor envelope and 8-KiB limit. The common HTTP
engine preserves pinned endpoint/TLS, no redirects/cookies/retry/fallback, exact
bytes, time/byte budgets, model/metadata/tool/refusal checks and private drafts.
Callers cannot inject a custom prompt or parser into the shared private method.

**The assessment HTTP policy is independently default-blocked.** Configuring
teaching inference does not enable assessment. Native integration must explicitly
configure both its assessment provider and assessment transport admission.
The same client rejects concurrent teaching/assessment exchanges.

Assessment completion waits for owned stream cancellation/cleanup, bounded to two
seconds. Failed or unconfirmed cleanup withholds the token and prevents reuse of
that client. Cancellation during cleanup also withholds completion. Existing
teaching cleanup behavior remains compatible. Diagnostics keep fixed categories;
private drafts, credentials and arbitrary transport errors do not enter receipts.

`SubscriptionSessions.assess` uses the existing single-operation protected-session
boundary: selected registration, fresh authenticated model catalog, unchanged
protected revision, usable access token and one held lease. It does not authenticate,
renew or change accounts automatically. A purpose-separated assessment binding
ties the selected session/vault/model/registration to the protected machine without
placing raw registration/account identifiers in learning records. The HTTP token
is returned to the assessment provider only after protected lease cleanup succeeds;
cleanup failure overrides terminal success and cannot publish assessment evidence.

`SubscriptionAssessments` implements the assessment provider port with explicit
selected account/model and memory-only personal credit-off review. It pins selection
and operation, checks the snapshot's session binding, sends once and owns cancellation.
Its default policy refuses. Invalidation and changed selection cannot revive a run.

`NativeSubscriptionAdmission.wrapAssessment` shares the existing teaching owner and
single exact-body HTTP gate while using a separate request validator/checkpoint.
Windows/Electron readiness and the explicit reviewed selection must remain valid.
Only one exact POST may pass after checkpoint; direct calls, duplicates, changed
selection and revoked owners refuse. The provider/session/HTTP cleanup chain must
finish before its opaque completion reaches the durable assessment service.

## Exact durable checkpoint and integration obligations

`src/core/assessment-checkpoint.ts` rereads one bounded attempt and its committed
source evidence before native HTTP. It requires the same writer/owner, operation,
native provider/model binding, exact request/snapshot/target, current selected
definitions, empty `dispatching` draft and no existing assessment event. It checks
the attempt digest again after evidence reads. Missing/changed/foreign records
cannot authorize a request. It performs no recovery, credential access or writes.

This check does not recreate fresh dispatch permission from saved files. Only
the existing assessment service's successful exclusive Start invocation may reach
dispatch. Restart/duplicate/cancelled/uncertain recovery remains local and never
resends. Validated output still follows the existing durable commit-point semantics.

For 4b, compose this checkpoint with a **fresh exact marker check before HTTP**,
as existing native teaching does. Wire only the actual local marked Windows
filesystem adapter, explicit selected subscription, native fetch and owned lifecycle.
Sharing an enabled teaching client or merely constructing these classes is not
assessment activation. Plugin unload/Disconnect/settings changes must cancel the
assessment run and await session cleanup as well as durable service work.

## Validation and next work

New generated cases cover separate default gates, exact HTTP bytes, opaque tokens,
terminal/model/tool/output failures, bounded cleanup and cancellation during it,
protected lease/revision/catalog checks, exact durable checkpoint, selection and
definition changes, purpose/session/vault bindings, competing teaching/assessment
owners, interrupted drafts and fresh-service no-resend recovery. Filesystem cases
use fresh marked Linux directories, preserve an original generated note, refuse
symlinks/torn targets and run two actual child processes competing for one Start.
`npm run check` passed **359 tests (20 new), lint, strict typecheck and build**,
zero failures/skips, on Linux x64 Node26.13.1/npm12.2.2. No real credentials, real
OAuth/model HTTP, existing vault or completed Windows/
auth/GPT acceptance is accessed or repeated. [Actual check results](TESTING.md).

The [learning settings portion of 4b](PHASE4_LEARNING_SETTINGS.md) is now implemented
in 0.3.18, including separate v2 spacing and validated subject overrides. The next
task is **4b's native workflow**. Add explicit exact
answer capture, chosen target/assistance/conditions, visible separate request,
criterion evidence and bounded mastery explanations, append-only corrections and
edited-answer reassessment. Connect current saved learning preferences to the
v2 progress query and refresh a display if its rules change during the read.
Prepare one focused new Windows check when the complete workflow is ready.
