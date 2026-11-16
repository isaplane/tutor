# Phase 5C: confirmed draft-reference failure; revision repair 0.5.5

Updated November 16, 2026 (America/New_York). Current runtime **0.5.5** on
`phase5/goals-planner`, from **711a363**. Read `AGENTS.md`, [PRD](PRD.md),
[the revised plan](PHASE5_STUDY_AREAS_PLAN.md) and
[the size-limit repair](PHASE5C_PLANNING_LIMITS.md).

## Confirmed revision failure and repair

After initial outline generation succeeded, Ask for changes failed with
`subscription_invalid_output` at `planning_output`: HTTP200/missing MIME, 325,414
stream bytes, 3,572 text bytes, 1,004 seen / 1,003 accepted events, last
`response.output_item.done`, rejected `response.completed`, one accepted metadata
event. The size cap was not involved. The owner then supplied the exact saved
request and draft. Request regeneration, JSON/schema and input hash pass. Six
competencies and three goals reuse IDs from the previous draft, while `approved`
is null. Reuse is restricted to approved definitions; the first competency fails.
The prompt had not clearly distinguished prior draft IDs from approved identities.

[0.5.5 revision repair](PHASE5C_REVISION_FAILURE.md) adds `study.outline.v2` for new
outline requests: before approval, return the full new definitions and temporary
key relationships; never reuse IDs only present in a previous draft. The v1
instructions and saved requests remain exact/readable; validation checks the
version/body pair. Lesson prompts, output validity, terminal proof, transport,
approval and no-resend behavior stay unchanged. Copy diagnostic now optionally
includes a locally computed, fixed `outputValidation` code with no private text
or identities. It never rewrites or upgrades a saved failed attempt.

The exact saved output still refuses, now with `unapproved_competency_reference`
available on inspection. An offline in-memory expansion into new definitions
passes parsing/normalization; no saved attempt was edited or promoted. Evidence:
`work/phase5c-revision-exact-validation.json` and
`work/phase5c-revision-exact-after.json`. Preparing v2 for the same frozen context
passes at 21,845 request bytes without sending it. The private upload is not committed.
The initial five-case ambiguity probe is historical evidence; the exact cause is
now known. Do not claim a guessed size/JSON/hash/network failure for this revision.

## Current local boundary

Follow [one new revision](PHASE5C_REVISION_FAILURE.md#resume-the-revision-once):
update to 0.5.5, explicitly reconnect/select the model/review credit use off, then
Ask for changes once in the existing area using the successful initial draft.
If it succeeds, continue the still-unperformed approval and reopen checks. If it
fails, copy its new diagnostic and stop. No repeat of initial Suggest outline,
area creation, old Windows acceptance or the earlier diagnostic procedures.
Keep the original outline and all three failed attempts. The first diagnostic-free
failure remains unknown. This is the next local-test boundary; do not start 5D yet.

## Current validation

Six new generated cases pass after correcting a missing explicit reconnect in the
new sequential native test. The first focused run was 37/38; its one test attempted
a fresh request after an intentional failure had cleared existing session readiness.
Only test setup changed; runtime session behavior remains strict. The six-case
recheck passes. The full run passes **577/578**: one existing Phase 3 subprocess
signal-fallback test reported `cleanup_failed`. It passes unchanged **1/1** in
isolated recheck (2.3 seconds). This is an aggregate 578-case pass across runs,
not a clean single-run claim. All six new cases pass in the full run. Lint, strict
typecheck and the standalone 0.5.5 build pass on Linux Node26.13.1/npm12.2.2.
No timeout, old test or runtime
cleanup rule was changed. Logs: `work/phase5c-revision-targeted.log`,
`work/phase5c-revision-targeted-recheck.log`, `work/phase5c-revision-check.log`,
`work/phase5c-revision-subprocess-recheck.log`, `work/phase5c-revision-build.log`.
No real inference, credentials, user-vault writes or completed Windows rerun.

The audit against 711a363 preserves **287 non-Markdown files**, including **240
existing source/test/tooling files and all 41 archived reports**, the original
specification and protected branch tips. All old test files are unchanged. Version
roots match 0.5.5; dependencies/engines are unchanged. **578 local links / 72
anchors** and whitespace pass. Record:
`work/phase5c-revision-preservation-and-links.json`. Phase 3/4 remote tips were
independently checked unchanged. Private pasted data and local logs stay untracked.

## Previous initial-outline outcome

After the 0.5.4 follow-up, the owner reported: “I received an outline. Do I need
to do anything else?” Accept initial outline generation by owner report. The
installed version was not separately restated; no new diagnostic or saved-request
artifact was supplied. Do not infer revision, approval, persistence or full Phase 5
acceptance from this report.

The previously prepared [remaining checks](PHASE5C_PLANNING_LIMITS.md#received-outline-remaining-checks)
requested one small revision, approval and reopening of the existing area. They
are now paused at the revision failure above. No reinstall, new area or repeated
Suggest outline is needed. After resolving the concrete failure and remaining
local checks, continue the authorized 5D milestone. Detailed
lesson activities are not yet available. Preserve both failed attempts and all
earlier acceptance.

This outcome update changes documentation only. Runtime, source, tests and prior
validation below remain unchanged; no code suite or Windows check was rerun.
The documentation audit against 226c1a0 passes 381 local links / 39 anchors and
whitespace, preserving 359 tracked files outside the 11 edited Markdown files,
including all 293 non-Markdown files, 41 archived reports and the original
specification. Record: `work/phase5c-outline-outcome-preservation-and-links.json`.

## Confirmed cause of the earlier size-limit failure

After the diagnostic update, the owner reported failed / uncertain with
`subscription_http_response_bounds`: HTTP200, missing Content-Type, **525,093
stream bytes**, **8,795 text bytes**, **1,802 events seen and accepted**, last event
`response.output_text.delta`, no rejected event/item/stage and no metadata events.
This confirms the inherited **512 KiB (524,288-byte) HTTP stream cap** stopped the
request. The next received chunk exceeded it by 805 bytes and was refused before
parsing. Missing Content-Type is already supported and was not this refusal.

Planning allowed 64 KiB of output but inherited transport/framing limits designed
for shorter teaching replies. Small deltas carry JSON/SSE framing and terminal
events repeat text, so wire size substantially exceeds the outline string.
The report identifies a capacity defect, not an outline/brief-format rejection.

The original diagnostic-free attempt's cause remains unknown. Its supplied exact
request/output validated offline, but that does not reconstruct the missing stream
or native state. Do not retrospectively assign the new report to that first attempt.
Keep both attempts and private drafts unchanged. Neither has completion authority.

## Previous 0.5.4 repair and stopping point

0.5.4 selects a fixed profile only in planning HTTP: **8 MiB total stream, 256 KiB
per SSE frame, 32,768 events**. The larger frame budget handles JSON quoting of a
valid output inside terminal events. Planning diagnostics retain the larger event
counts without widening the original 4,096-event teaching/assessment receipt schema.
The UI explains transfer/frame/output bounds without suggesting automatic retries.

Planning text stays at 64 KiB; teaching/assessment retain their existing transport
and output limits. Error bodies stay at 32 KiB, items at 8, and header/idle/total
limits at 15/30/120 seconds. Accepted events, exact requests/prompts, context/model
binding, native admission, cleanup, terminal-only publication and approval remain
unchanged. No resending, fallback, renewal, old-record migration or promotion.

The [one-request local follow-up](PHASE5C_PLANNING_LIMITS.md#one-new-local-request)
has now produced an outline by owner report. Its setup and initial request are
complete; follow only the remaining revision/approval/reopen steps above. No
completed Windows/auth/assessment acceptance rerun or repeat of the superseded
0.5.3 procedure is needed.

## Previous 0.5.4 validation and preservation

Lint and strict typecheck pass. The full generated run has **572 tests: 571
passed, one existing Phase 3 helper subprocess returned a null exit status** under
its existing 20-second timeout. The termination cause was not printed. The first
isolated recheck completed its functional checks but found the generated bundle
left by that interrupted child. Its three compiled files were inspected, hashed
and moved intact to ignored `work/phase5c-stream-interrupted-helper-44WSP1`.
The unchanged test then passes **1/1** (20.4 seconds); build passes at **0.5.4**.
This is an aggregate 572-case pass across the full run and recheck, not a clean
single-run claim. No old test, timeout or validator was relaxed.

All **8 new cases** pass in the full run and the **55-case focused run**. The
fragmented-outline regression failed on 0.5.3 as expected. An initial test-only
TypeScript return annotation was corrected before the full run. Logs:
`work/phase5c-stream-before.log`, `work/phase5c-stream-targeted.log`,
`work/phase5c-stream-check.log`, `work/phase5c-stream-recheck.log`,
`work/phase5c-stream-cleanup-recheck.log`, `work/phase5c-stream-build.log`.
The preserved bundle inventory is `work/phase5c-stream-helper-preservation.json`.

Audit against 5724c5f: `work/phase5c-stream-preservation-and-links.json` passes
**283 unchanged non-Markdown files**, including **236 source/test/tooling files
and all 41 archived reports**, original specification, local branch tips, matching
version roots, unchanged dependencies/engines, Markdown links/anchors and whitespace.
Phase 3/4 remote tips were independently checked unchanged.
Package/manifest/lock roots advance together to 0.5.4; dependencies/engines remain
unchanged. Preserve the original specification, all 41 archived JSON reports,
protected branch tips, prior evidence and saved attempts. Standing authorization
covers commit/push after the checks; inspect Git for the final revision. No real
credentials, cloud inference, user-vault writes, release, merge, worktree or reset.
Initial outline generation is accepted by owner report; revision now has the
separate output-validation failure above. Approval and reopening remain unreported.

## Remaining Phase 5 scope and prior validation

5A local records/approval, 5B durable AI planning and 5C native outline review are
implemented. Detailed lesson/activity UI and generic execution/capture remain
**5D**, feedback/follow-up **5E**, completion review **5F**. Planning is not mastery
or a completed learning session. Reviews remain Phase 6; broader source intake
Phase 8. Preserve old formats/prompts/evidence and one parent session across future
planned activities. Phase 4's original coverage diagnostic and deferred math/
platform/performance limits remain unverified.

Previous 0.5.3 commit **5724c5f** passes 564 generated tests (10 new), lint/typecheck/
build; its audit preserved 278 non-Markdown files, including 231 source/test/tooling
and all 41 reports. See [diagnostic history](PHASE5C_PLANNING_DIAGNOSTICS.md).
Previous 5C **1f17aa0** at 0.5.2 had 554 tests: 553 passed in the full run, one old
Phase 3 subprocess timeout passed unchanged in isolated recheck. Keep that mixed-run
qualification. 5B is **45d65a9**, 5A **241b499**, Phase 4 **58cc6ce**, Phase 3
**12e4ae7**, and work **bee802c**. No earlier accepted Windows test is repeated.

## Previous 5B handoff (historical)

The 5B next-action wording below is superseded by the completed 5C milestone above;
its earlier mixed-run validation and preservation remain accurate.

### Phase 5B implemented; continue through native outline review

Updated November 16, 2026 (America/New_York). Read `AGENTS.md`, [PRD](PRD.md),
[the revised plan](PHASE5_STUDY_AREAS_PLAN.md), [5A](PHASE5A_LOCAL_WORKFLOW.md)
and [5B durable planning](PHASE5B_DURABLE_PLANNING.md).

The owner instructed continuing until a real blocker or a new local test is ready.
**5B is implemented at0.5.1** from clean `241b499` on `phase5/goals-planner`.
Continue immediately with **5C native study areas and outline approval**, including
bounded native sources and current-input/lifecycle notifications, then prepare its
first focused new Windows planning check. That is a useful stopping point, not
Phase5 completion: actual detailed-lesson execution and feedback remain5D/5E.
No further routine approval or completed Windows acceptance rerun is needed.

5B adds exact immutable attempts; separate outline/lesson planning prompts, output
validation and native purpose seams; app-owned definition/activity identities;
terminal-only v2 model provenance; local no-resend recovery and bounded sources.
Opening a provider requires an explicit action and fresh durable dispatch. Planning
creates no evidence, mastery, approval or session. The plugin has not yet enabled
new planning commands. Assessment commands now use their numeric0.3.19 introduction
floor, fixing their accidental disappearance after the0.5.x version change.

## Actual validation and preservation

Lint and strict typecheck pass. The full generated run exercised **539 tests**:
**537 passed**, with two existing auth fixtures failing at `oauth_http_timeout`.
Both passed unchanged in the isolated follow-up (**2/2**, no skips); all **23 new
planning tests passed in the full run**. No timeout, validator or test was relaxed.
Build passes at0.5.1. Logs: `work/phase5b-check.log`,
`work/phase5b-timing-recheck.log`, `work/phase5b-build.log`. This is an aggregate
539-case pass with the initial timing failures retained, not a clean single-run claim.

Preservation audit `work/phase5b-preservation-and-links.json` checks252 unchanged
non-Markdown baseline files, including205 existing source/test/tooling files and
all41 archived JSON reports. Original specification and protected branch tips are
unchanged; package/manifest/lock change version only. No real credentials, model,
user vault or Windows acceptance was used. Standing authorization covers the
milestone commit/push; inspect Git for its final revision. Keep Phase4 at58cc6ce,
Phase3 at12e4ae7 and work atbee802c. No reset, force push, worktree, merge or release.

## Next concrete action

Wire a native area editor and calm outline/revision/approval screen to the5A/5B
services. Bounded source reads must check the marked vault, native file size and
symlinks and unsaved buffers, including selected notes outside Learning. Separate
planning policy must share the selected personal Windows registration/model,
credit-off review and native owner/lease. Opening/reload/recovery never sends.
Index metadata incrementally; ordinary pages stay bounded. Exclude own planning
record notifications from unrelated progress invalidation while authoritative
history checks continue to detect conflicts. Ensure progress fingerprints used in
persisted contexts do not depend on an instance-local invalidation counter.

Use generated native integration before the first new scoped Windows check. The
ignored `work/phase5c` directory contains implementation drafts prepared while5B
checks ran; inspect them before applying. They are not part of the5B runtime or
validation. A new local test must reuse the existing marked Phase5 vault and keep
required provider/sign-in/model/credit-off setup before its first planning request.
Do not repeat accepted auth/Phase1–4 tests or treat this check as full5F completion.

## Previous 5A handoff (historical)

The following5A status is superseded by the5B continuation above. Its preservation
and historical validation remain accurate.

### Phase 5A implemented; continue with durable AI planning

Updated November 16, 2026 (America/New_York). Read `AGENTS.md`, [PRD](PRD.md),
[study-area workflow](STUDY_AREA_WORKFLOW.md), the [revised plan](PHASE5_STUDY_AREAS_PLAN.md)
and [5A implementation contract](PHASE5A_LOCAL_WORKFLOW.md).

## Current direction and completed milestone

The owner authorized proceeding with 5A after the study-area design and asked why
the version remained 0.3.x. Local study-area records and approval are implemented
in **0.5.0**. Development builds now explicitly use **0.<phase>.<update>**. Phase 4
and early Phase 5 had continued patching 0.3.x without a documented change of
convention; the new version restores the phase association. It does not mark Phase 5
complete or renumber historical reports/schema versions. [Version convention](DEVELOPMENT_CONTEXT.md#development-build-versions).

Implemented:

- An authored study-area kind above existing goals/competencies, preserving stable
  IDs, renamed notes, body text, unrelated YAML and CRLF. Area pages contain 32 rows.
- Strict local outline/lesson proposal, approval, commit, policy and run contracts;
  immutable bounded storage and paged diagnostic metadata. Only generated-fixture
  and learner-edit provenance is accepted at this milestone.
- Exact local approval/application and recovery: exclusive intent, create-only
  definition/policy writes, verified commit, then guarded area selection. Competing
  decisions, torn files, stale inputs and incomplete histories withhold use.
  An authored-body edit can be explicitly re-reviewed without overwriting it;
  changed owned meaning/source/settings requires a newly reviewed draft.
- Explicit generic explanation-policy bindings with approved definition/context
  meaning and current saved numeric rules. No implicit custom-skill policy or
  evidence transfer. The generated subject is practical street-tree selection.
- Local lesson approval and a ready-run reservation with one parent session ID
  across all activities. Approval/reservation does not create a catalog session,
  start teaching or assess anything. Actual execution/capture remains 5D.
- A separate narrow, unwired native study-record adapter, sharing exact-marker/
  exclusive-create helpers with the unchanged assessment allowlist and budgets.

No new model request, native command, source-import workflow or migration is enabled.
The goal editor and optional Progress and details window retain their 0.3.25 behavior.
The user's intended everyday AI-led workflow is still incomplete; implement 5B–5F.
Scheduled reviews remain Phase 6, optional dashboards/Bases/Voice Phase 7, broader
source intake/incorporation Phase 8, and hardening Phase 9.

## Git and actual validation

Started clean at **936c01832a188614f716516dc972a5e2426072aa** on
`phase5/goals-planner` in the existing checkout. Preserve Phase 4 at **58cc6ce**,
Phase 3 at **12e4ae7**, and `work` at **bee802c**. No worktree, reset, merge or
force push. The completed milestone is committed/pushed under standing authorization;
inspect Git for its final revision.

**516 generated tests (38 new), zero failures/skips, lint, strict typecheck and
build passed** on Linux Node26.13.1/npm12.2.2. Full log: `work/phase5a-check.log`.
Focused new tests also pass: `work/phase5a-targeted.log`. They include every application
write interruption point, uncertain creation, stale source/definition/settings,
renames/authored edits, forks and marked generated-filesystem checks. An initial
unknown-version diagnostic failure was corrected before the passing checks.
[Validation detail](TESTING.md#phase-5a-local-study-area-records-and-approval--050).

Preservation/link audit: `work/phase5a-preservation-and-links.json`, against 936c018.
It passes 251 preserved non-Markdown files, including 204 existing source/test/tooling
files and all 41 archived JSON reports. The original specification and existing
files outside reviewed changes are byte-exact. The only edited existing runtime
files are catalog/schemas and the shared-helper extraction from assessment IO.
Package/manifest/lock root versions advance together; dependencies/engines are unchanged.
No real credential/model request, existing user vault or Windows acceptance check
was used. Prior completed Windows tests are not repeated or reclassified.

## Next concrete action

Implement **5B — Durable AI planning**. Use generated transport first. Add separate
outline/lesson/follow-up planning purpose validators, bounded context/source reads,
exact immutable attempts and request/input/source/model/prompt bindings, terminal-only
validated proposals and no-resend recovery. The normalized local proposal APIs are
not model validators: reject model-assigned IDs/paths/authority, allocate canonical
identities and bind model provenance to a successful exact terminal attempt.

Preserve the fixed old teaching/assessment wrappers. Planning needs separate
provider/session/admission under the existing selected personal ChatGPT route and
one-operation/lease controls. Native source reads/notifications, including selected
notes outside Learning, must be bounded and current before native activation.
Continue 5C native area/outline review, 5D session/activity execution and new capture
receipts, 5E feedback/replanning, then 5F only the focused new Windows workflow.
Update owning docs/check/commit/push each buildable milestone without reconfirming.

The 5A contract documents intentional seams: no native command, no actual session
creation/teaching, current-run replacement guarded until 5D/5E, no feedback record or
planning attempt yet. Do not imply ready reservations are running lessons. Preserve
exact old requests, prompt/version pairs, failed/completed/cancelled attempts,
private drafts, settings, corrections and no-resend recovery.

Phase 4's Windows workflow remains accepted. Its original coverage diagnostic and
actual report-copy behavior, deferred math rendering and performance/platform limits
remain unverified. No primary vault, optional provider, Phase 6+, automatic migration,
merge or release. No new local user action is required for 5A.

## Previous Phase 4 handoff (historical)

The record below describes the preserved Phase 4 baseline. Its planning-only
Phase 5 status and next-action wording are superseded by the authorization above;
all prior evidence, limitations and completed acceptance remain binding.

Handoff verified November 15, 2026 (America/New_York). Read `AGENTS.md`, [PRD](PRD.md),
[Phase 4 plan](PHASE4_PLAN.md) and [native workflow](PHASE4_NATIVE_WORKFLOW.md).
Use the requested [Phase 5 next-chat prompt](PHASE5_NEXT_CHAT_PROMPT.md) for the
next phase, or the [Phase 4 continuation](PHASE4_NEXT_CHAT_PROMPT.md) for the open
diagnostic. Inspect actual Git/files.

**Latest owner request:** add a future workflow for queuing existing notes/documents/
artifacts, teaching and assessing their contents, then refactoring/linking material
into the vault only after understanding is demonstrated. The vault should reflect
learned knowledge, rather than unread imports. This is recorded in the
[PRD](PRD.md#learn-before-incorporating-source-material) and
[future Phase 8 specification](PHASE8_LEARN_BEFORE_INCORPORATING.md). Recommended
defaults include concept-level qualification, source/evidence traceability and
reviewed changes. Formats, schemas and educational thresholds remain future design.
The former hardening/release phase moves to Phase 9; Phase 5 stays unchanged.
This task changes documentation only and starts no implementation or local test.

**Previous owner request:** prepare a Phase 5 handoff and clarify whether local steps
are needed. The owner then reported that **Foundation storage status** text cannot
be selected/copied in Obsidian. **0.3.23** adds **Copy report**, selectable text and
clipboard-error handling. [Update/copy instructions](PHASE4_STORAGE_STATUS_COPY.md).
Preparing the next-chat handoff needs no local action. The historical warning's
actual diagnostic remains unavailable; it is neither passed nor silently waived.
No Phase 5 code, new branch, merge or release was started in this handoff task.

**tutor 0.3.23** implements Phase 4 foundations, native storage/transport, editable
learning rules, explicit assessment capture/results, explained progress and
append-only corrections. Generated checks pass. The owner reports completing the
[focused Windows assessment check](PHASE4_WINDOWS_ASSESSMENT.md), including the
resumed reassessment and remaining stages. [Recorded outcome](PHASE4_WINDOWS_OUTCOME.md).
Do not repeat it. The [coverage investigation](PHASE4_COVERAGE_FOLLOWUP.md) now
reproduces and fixes a folder-create notification being treated as a missing
record file. The [closeout review](PHASE4_CLOSEOUT.md) retains one unverified local
diagnostic. Phase 5 handoff preparation is now
requested; implementation begins only when the owner uses that prompt or otherwise
instructs the next phase. No merge or release is authorized.

**Accepted assessment feedback:** the revised answer shows validated/completed/committed
evidence, `reason: supported`, high evaluator confidence and **guided** assistance.
The owner asks about **0 of 3 independent successes** and otherwise reports finishing
the test. Guided work correctly shows **Introduced** without independent successes,
sessions or context counts. No grading/rule change is required.

The pre-stage-7 screenshot also shows **2 of 2 indexed assessments, 0 omitted,
incomplete coverage**. A new generated native case reproduces this: a folder
notification under `Records/Events/<writer-id>` reaches the file-only adapter and
creates `missing_record_file`, even though both assessments are readable. The
0.3.22 handler ignores folder create/modify notifications. Actual malformed and
deleted files still block completeness. Progress now shows withheld counts and
diagnostic codes. No ledger rule, mastery rule or saved record changes.

The screenshot does not identify the owner's actual diagnostic or post-correction
state. The existing read-only **Inspect storage conflicts and unresolved records**
command was requested; copying its text was blocked by the UI and no result is
available yet. Version0.3.23 fixes the copy control, not a new evidence issue.
Do not equate the generated
reproduction with a confirmed local cause. The screenshot and owner
report establish the scoped workflow outcome, not broad grading quality, independent
mastery or retention. Installed version was not separately reported; instructions
were for 0.3.21. No new local test or assessment request is needed now.

Earlier feedback concerned reassessment refusing with a reconnect/model message
despite Connected settings. A
controlled-clock native integration case reproduces that exact message when the
five-minute model catalog expires. The protected sign-in remains connected; the
old error conflated stale catalog and absent selection. The owner's elapsed time
and saved session were not inspected, so this is a reproduced cause rather than
a verified reading of that session.

Version **0.3.21** adds a distinct expiry message, memory-only model readiness and
**Refresh models** in settings. Settings also reflects underlying session
disconnection instead of retaining an inaccurate Connected label. Explicit refresh
uses existing Connect/catalog checks, keeps the same model only if still offered
and clears credit-off review. Reconfirm before a fresh explicit assessment. It
does not renew tokens, sign in, send/retry an assessment or modify learning records.
The five-minute limit, protected revision/lease and cancellation ownership remain.
[Implementation details](PHASE4_NATIVE_WORKFLOW.md#model-list-expiry-follow-up--0321).

The earlier **0.3.20** fix distinguishes non-ChatGPT lessons and unavailable
answers. Required ChatGPT setup remains before lesson creation in the full test.
Keep the accepted lesson, edited answer and both assessments; no new lesson or
assessment is requested for the coverage follow-up.

The owner requires numbered stage descriptions and numbered substeps with exactly
one action each. Keep essential ChatGPT setup in the main sequence; move filler
and background to the bottom. Use a new local test-vault folder per phase. The
prior missing-marker error was corrected with the existing preparation helper;
no repeat setup check or fresh vault is required for this feedback fix. Preserve
all previous phase vaults. The reported local Node24.20.0 remains recorded accurately.

## Git and runtime baseline

- The future-feature documentation task started clean at **11e8039** (0.3.23),
  matching the verified GitHub branch. Runtime, dependencies, tests, prompts,
  learning rules and archived reports remain unchanged. Inspect Git for this
  documentation milestone's final commit.
- The copy-control/Phase 5 handoff task started clean at **3ebf73a** (0.3.22),
  matching the verified GitHub branch. It preserves the coverage fix; inspect Git
  for the final 0.3.23 commit. The preceding coverage follow-up started from
  **d3c8553** (0.3.21) in `/workspace/tutor`
  on **phase4/assessment-mastery**, matching the verified GitHub branch. The
  resumed environment initially had `work` at bee802c; the requested branch was
  fetched and checked out without changing that branch or any prior files.
  Owner outcome: 20e5a48; previous runtime fix: 47b6457.
  Earlier milestones:
  validation 35d5338, durable attempts f839ccb, mastery 1e73de0, native 4a da0f381,
  settings c95dfff, native workflow 0b123be. Phase 3 closeout remains 12e4ae7;
  runtime baseline 7a5438f/0.3.17.
  Actual final milestone commit/upstream are recorded in Git history.
- Preserve all branches/work, including `phase3/gpt-subscription` and `work` at
  bee802c. No reset, force push, worktree or merge. Standing milestone
  handoff/checks/commit/push authorization remains active.
- Package/manifest/lock root version is **0.3.23**. Dependencies/engines unchanged.
  Preferred toolchain: ignored `work/toolchain/node_modules/.bin`, exact
  Node26.13.1/npm12.2.2. Use
  `export PATH="$PWD/work/toolchain/node_modules/.bin:$PATH"` before npm commands.
- Exclude credentials, local logs, dependency caches and generated execution
  artifacts from commits. Intentional generated repository tests are source.

## Implemented workflow

**Assess current answer (review before sending)** captures the current active
subscription lesson's unanswered turn, including unsaved editor text. The learner
reviews exact question/answer and explicitly chooses competency, context and
assistance before **Assess** sends one additional request. Initial mappings are
the statistics/language example rubrics and two contexts each. No implicit
custom-rubric mapping, retrospective teaching grade or automatic backfill.

**Inspect saved assessments and progress** shows exact snapshots, criterion
levels/citations/rationale, confidence, exclusions/corrections and progress under
current saved rules. **Recover saved evidence** works without provider selection
and never resends. **Cancel assessment**, modal close, Disconnect, unload and
provider/context/model changes cancel queued and active work and drain owned
response/lease cleanup. Native checks include cancellation before a queued marker
read finishes. An already accepted validated-intent commit may finish locally.

Edits append invalidation and retain old bytes; restoring old text does not erase
it. Explicit fresh reassessment creates a new snapshot. **Use this result as a
correction** selects an older completed result of the same turn/competency and
appends supersession. Immutable local change intents recover exact event IDs after
interruption. Conflicting sync histories remain unresolved under existing replay;
there is no distributed lock or automatic winner.

`native-assessment-action.v1` receipts and `native-assessment-change.v1` intents
are bounded canonical metadata (16 KiB, 64 actions/session) under
`Records/AssessmentActions` and `Records/AssessmentChanges`. Native exclusive
creation cannot overwrite a prior/torn file. Receipts locate attempts but grant
no send permission. Exact durable Start/checkpoint/terminal capability and old
assessment schemas/request bytes remain unchanged. [Full contract](PHASE4_NATIVE_WORKFLOW.md).

## Learning settings and explained progress

The owner's requested settings are implemented under **Settings → tutor → Learning
rules**: general defaults and partial subject overrides for successes, elapsed
hours, sessions, contexts, answers/context and contradiction repair. Defaults:
3 successes, **0-hour gap**, 2 sessions, 2 contexts, 1 answer/context and 2 repair
successes. A positive gap enables spacing. Blank subject fields inherit defaults;
invalid/failed saves retain previous active values and editable drafts.

Separate v2 policy/projection uses immutable submission times, preserves too-close
answers, repeated-prompt exclusions and contradictions, and recalculates from
unchanged evidence. Native progress consumes current preferences and clears/refuses
stale source/evidence/rule reads. Source audits cover only the bounded dependency
closure; default 32 / maximum 64 seed assessments plus 256 dependencies. Incomplete coverage
cannot assert reliability. Completeness means the current local index, not lifetime
or offline-machine history. No persistent mastery cache, FSRS or scheduler.
V1 policy/projector files and interpretation remain byte-preserved.
[Settings contract](PHASE4_LEARNING_SETTINGS.md), [mastery](PHASE4_MASTERY.md).

## Admission and prior evidence

The selected personal subscription route retains the marked-Windows-only scope:
explicit registration/model and memory credit-off review, exact marker/durable
pre-HTTP source checks, protected revision/catalog/lease, one owned operation,
strict output/terminal validation and no automatic auth/renewal/retry/fallback.
Assessment has separate default-blocked provider/HTTP policies explicitly composed
by `main.ts`; enabled teaching alone cannot enable it. Ordinary teaching Submit
continues unchanged. Legacy Codex and optional providers stay blocked/unimplemented.

[Phase 3 is complete with documented deferrals](PHASE3_CLOSEOUT.md). Accepted
Windows storage/auth/renewal/identity/first-reply/cancellation evidence remains
scoped; generated tests cannot manufacture live grading or a combined two-turn
acceptance result. The owner reports ordinary lessons work. Preserve all **41 docs
JSON files**, four failed lessons, accepted completed/cancelled lessons and subsequent
normal lessons/private drafts. No uncertain old request replay or raw draft upload.

Obsidian math instructions from 0.3.17 remain `tutor.v2`; old tutor.v1/v2 requests
and version pairs stay readable. Actual post-fix rendering is **owner-deferred**,
not passed. No standalone math check now. The full nested Lesson/Conversation/Notes
and Q/A hierarchy remains separately deferred. Primary vaults, Linux desktop
certification, broader accounts, real simultaneous grants, full crash/exit,
remote-stop/refund and pedagogical/retention claims remain outside established scope.

## Actual validation

The future Phase 8 feature/roadmap update is documentation only. Git whitespace,
366 local links / 47 anchors and byte preservation passed in
`work/phase8-planning-preservation-and-links.json`: all 244 non-Markdown files,
including 41 archived JSON reports, remain unchanged. No runtime test, build,
completed Windows acceptance, model request or existing vault access was repeated.
The latest actual code validation remains the 411-test 0.3.23 result below.

The 0.3.23 report-copy follow-up passed **411 tests (1 new), zero failures/skips,
lint, strict typecheck and build** on Linux Node26.13.1/npm12.2.2. The new command
case first failed because storage status had no Copy report button. It now verifies
exact clipboard text, unchanged records/settings, zero model requests and fixed
fallback notices for missing, throwing or rejected clipboard access. Selectable
report styling is included in the build; actual Windows selection/copy is not
verified here. Logs: `work/phase4-copy-before-fix.log`, `work/phase4-copy-check.log`.
No completed Windows acceptance was repeated. The Phase 5 prompt is documentation
only. [Details](TESTING.md#phase-4-storage-report-copy-and-phase-5-handoff--0323).
Preservation/link audit: `work/phase4-copy-preservation-and-links.json`.
All **41 archived JSON reports** and **192 other source/test/tooling files** are
byte-preserved. All **314 local links / 28 anchors** across 12 Markdown files pass,
as do Git whitespace, dependency/engine preservation and built stylesheet/version checks.

The 0.3.22 coverage follow-up passed **410 tests (2 new), zero failures/skips,
lint, strict typecheck and build** on Linux Node26.13.1/npm12.2.2. The first new
native case failed before the fix with `missing_record_file` at the generated
writer-folder path. It now preserves two guided assessments, complete coverage,
zero independent successes and all saved bytes. The second case confirms real
malformed/deleted file notifications still withhold coverage and expose reasons.
All auth/provider/vault data is generated. No completed Windows, existing vault,
real model or acceptance test was accessed/repeated. Logs:
`work/phase4-coverage-before-fix.log`, `work/phase4-coverage-check.log`.
Preservation/link audit: `work/phase4-coverage-preservation-and-links.json`.
It preserves all **41 archived JSON files** and **191 other src/tests/tools files**;
373 local links / 43 anchors across 14 Markdown files and Git whitespace pass.
[Details](TESTING.md#phase-4-coverage-notifications-and-closeout-review--0322).

The preceding November 15 handoff updated this file and the continuation prompt only.
Git whitespace and relative documentation links passed; runtime stayed 0.3.21.
No code, completed acceptance or model tests were repeated for that handoff.

The preceding task records owner evidence and explains existing rules only. No
runtime/rule/record changes and no code or completed acceptance rerun. Reviewed
guided-work eligibility/projector paths and the ledger coverage predicate; the
local warning's actual diagnostic remains unknown. The documentation audit passed
277 links / 40 anchors and preserved all 41 archived JSON files and all 200 existing
source/test/tooling files byte-exact. Git whitespace checks pass. Record:
`work/phase4-windows-outcome-preservation-and-links.json`.

For the **0.3.21** follow-up, `npm run check` passed **408 tests (4 new), zero
failures/skips, lint, strict typecheck and build**, Linux Node26.13.1/npm12.2.2.
Log: `work/phase4-model-catalog-check.log`. The new native case first reproduced
the exact reconnect message, then verifies distinct expiry, catalog-only settings
refresh, credit-off reconfirmation, one edited-answer assessment, original bytes
and offline no-resend recovery. Three session/control cases cover exact age/clock
boundaries and memory-only status, vanished models/failed catalog without fallback
or renewal, and duplicate/cancelled refresh with late-result refusal and cleanup.
All credentials/HTTP/native conditions are generated. No real account, existing
vault, Windows UI or completed acceptance check was accessed/repeated.
The preservation/link audit passes all **41 archived JSON files**, **191** unchanged
source/test/tooling files outside nine reviewed changes, and **232 links / 31
anchors** across nine Markdown files. Instruction numbering and Git whitespace
checks pass. Record: `work/phase4-model-catalog-preservation-and-links.json`.

For the 0.3.20 follow-up, `npm run check` passed **404 tests (1 new), zero failures/
skips, lint, strict typecheck and build**, Linux Node26.13.1/npm12.2.2. Log:
`work/phase4-assessment-prerequisite-check.log`. The new integration case first
reproduced the exact opaque notice, then passed with the fix. It checks zero
assessment/auth activity on default-Mock refusal, preservation after ChatGPT
setup, no implicit conversion, actionable empty-answer feedback and successful
new-lesson review with no request sent. All provider/auth data remains generated.
Old schemas/prompts, reports and completed acceptance remain untouched.
The follow-up audit preserves all 41 archived JSON files and 192 existing source/
test/tooling files outside the eight reviewed changes; 219 links and 19 anchors
across nine Markdown files pass. Record:
`work/phase4-assessment-prerequisite-preservation-and-links.json`. Substep numbering
and Git whitespace checks pass. No passing suite was repeated for documentation.

The previous 0.3.19 milestone check passed **403 tests (23 new), zero failures/skips, lint, strict
typecheck and build** on Linux x64 Node26.13.1/npm12.2.2. Log:
`work/phase4-native-workflow-check.log`. The new cases comprise 12 workflow, 5 modal,
5 native composition and 1 metadata filesystem case. Native composition uses
actual plugin/provider/checkpoint code with generated protected credentials and
fake HTTP; only its atomic disk-create seam is replaced by in-memory storage.
Separate fresh marked Linux directories exercise actual exclusive disk creation.
No real credentials, model request, existing vault or Windows UI was accessed.
No completed acceptance/auth/GPT command, waived benchmark or math test was repeated.
[Detailed record](TESTING.md).

For the 0.3.19 milestone, documentation links, archived bytes and source scope were audited
separately in `work/phase4-native-workflow-preservation-and-links.json`. Do not
repeat passing code checks for documentation-only changes. All old v1 policy,
proposal/attempt/replay contracts, exact prompts and archived reports are retained.
The audit passes 41 archived JSON files, 182 preserved existing source/test/tooling
files, 432 local links and 56 anchors across 17 changed Markdown files; Git
whitespace validation also passes.

For the setup correction, the unchanged prepare/deploy helpers were checked in
fresh temporary Linux directories: missing marker refuses before any copy, empty
folder preparation/deployment succeeds, repeated preparation preserves all files,
and a populated unmarked folder is refused unchanged. Record:
`work/phase4-fresh-vault-setup-check.json`, Node26.13.1, existing 0.3.19 build.
This is a narrow documentation-command check, not Windows acceptance; no real
auth/model/existing vault access, full suite or completed acceptance was repeated.

## Previous next action before Phase 5 authorization

The requested [Phase 5 handoff prompt](PHASE5_NEXT_CHAT_PROMPT.md) is ready. Its
scope is goals, typed prerequisites, bounded candidate activities and explanations;
FSRS/review scheduling is Phase 6. The prompt starts with a bounded plan and core
implementation in a future chat, preserving Phase 4 and treating incomplete or
unknown evidence conservatively. Preparing this prompt does not close the local
diagnostic or begin Phase 5 implementation.
The new artifact learning/incorporation workflow is separately scheduled for
[Phase 8](PHASE8_LEARN_BEFORE_INCORPORATING.md); do not pull it into Phase 5.

Read the [original local coverage diagnostic](PHASE4_COVERAGE_FOLLOWUP.md#remaining-local-evidence)
if it becomes available through the [new copy control](PHASE4_STORAGE_STATUS_COPY.md).
A writer-folder path with `missing_record_file` supports
the reproduced cause; a real file problem requires its own preservation-first
investigation. A clean current report does not prove the earlier cause. All
completed Windows stages remain accepted by owner report. Do not repeat them or
ask for another assessment to increase the independent counter. Preserve original
attempts and current learning settings. The [closeout review](PHASE4_CLOSEOUT.md)
is prepared with only that original-warning item open. No waiver or local fix
confirmation has been supplied. Later phases and merge/release require separate direction.

Preserve shared OneDrive source/plugin and separate local settings/writer/auth
identities. Never add a marker to a primary vault or copy credentials. Keep local
instructions succinct and numbered; link them on GitHub using this working branch.
