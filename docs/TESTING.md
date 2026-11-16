# Validation and test boundaries

## Phase 5C unapproved-draft revision repair — 0.5.5

November 16, 2026, from **711a363**. The owner supplied both the revision diagnostic
and saved request/output. Exact request regeneration, JSON/output schema and input
hash pass. The response reused six competencies and three goals from the previous
unapproved draft, while `approved` was null. The first competency fails the existing
approved-reference rule. An in-memory expansion to full new definitions passes
parsing and normalization; no saved attempt is rewritten, promoted or resent.
Records: `work/phase5c-revision-exact-validation.json` and the post-change
`work/phase5c-revision-exact-after.json`. The private upload is not committed.

[0.5.5](PHASE5C_REVISION_FAILURE.md) adds explicit v2 outline revision instructions,
retains exact v1 saved prompt/request reading, and computes optional fixed output
failure reasons on local inspection. Output validity, terminal proof, transport,
lesson prompts, approval and recovery remain unchanged.

Six new generated cases cover:

- New outline v2, unchanged v1 instructions/request regeneration, purpose/version/
  body mismatch refusal and unchanged lesson v1.
- A completed generated v1 attempt with exact request/completion proof, read-only
  offline recovery, unchanged canonical bytes and local approval after the upgrade.
- Refusal of unapproved domain/skill/goal/unit IDs with fixed diagnostic codes;
  wrong hash, invalid JSON/schema and absence of private values in diagnostics.
- Valid approved-definition/policy/unit reuse and explicit local approval.
- Native initial draft, failed revision, read-only inspection/recovery, explicit
  reconnect, a separate new v2 revision and approval with all earlier records intact.
- No invented output diagnosis for interrupted delivery and no completion authority
  from a valid-looking local parse.

The first focused run was **37/38**: the new sequential native case omitted the
explicit connection/catalog step after an intentional failure cleared readiness.
Only its setup was corrected, preserving runtime session behavior. The new-case
recheck passes **6/6**. The full run passes **577/578**, with zero skipped/cancelled
cases; the existing `real subprocess fixture: bounded signal fallback waits for
confirmed child exit` case reported `cleanup_failed`. That unchanged test passes
**1/1** in isolated recheck (2.3 seconds). This is an aggregate 578-case pass across
runs, not a clean single-run pass. All six new cases pass in the full run. Lint,
strict typecheck and the separate 0.5.5 build pass on Linux Node26.13.1/npm12.2.2.
No old test, timeout or runtime
cleanup rule was changed. Logs: `work/phase5c-revision-targeted.log`,
`work/phase5c-revision-targeted-recheck.log`, `work/phase5c-revision-check.log`,
`work/phase5c-revision-subprocess-recheck.log`, `work/phase5c-revision-build.log`.
The earlier five-case diagnostic-ambiguity probe is retained separately; the
supplied saved response subsequently established the exact cause.

The audit against 711a363 preserves 287 non-Markdown baseline files, including
240 source/test/tooling files, all old test files and all 41 archived reports.
The original specification, local protected tips, version-only package/manifest/
lock changes, dependencies/engines, 578 local links / 72 anchors and whitespace
pass. Phase 3/4 remote tips remain unchanged. Record:
`work/phase5c-revision-preservation-and-links.json`.

No actual credentials, real inference, user vault or completed Windows acceptance
was used in cloud. Initial outline generation remains accepted by owner report;
one new revision on 0.5.5 is prepared. Its real response, approval and reopening
remain untested. Phase 5D has not started. Older mixed-run qualifications below
remain historical and unchanged.


## Phase 5C planning stream-size repair — 0.5.4

November 16, 2026 (America/New_York), from **5724c5f** on `phase5/goals-planner`.
The [new diagnostic](PHASE5C_PLANNING_LIMITS.md) confirms the 512 KiB stream cap
stopped the latest Windows outline request at 525,093 bytes. This repair gives
planning a separate finite stream/frame/event profile, while preserving old
teaching/assessment budgets and all completion/admission checks.

Lint and strict typecheck pass. The full generated run has **572 tests: 571 passed,
one existing Phase 3 helper subprocess returned a null exit status** under its
existing 20-second timeout. Its exact termination cause was not printed. The first
isolated recheck completed functional checks, then detected the temporary bundle
left by the interrupted full-run helper. The three generated `audit.cjs`,
`baseline.cjs` and `live.cjs` files, with timestamps during that failed run, were
inspected, hashed and preserved intact under ignored
`work/phase5c-stream-interrupted-helper-44WSP1`. The unchanged test then passes
**1/1** (20.4 seconds) with no leftover helper bundle. Build passes at **0.5.4** on
Node26.13.1/npm12.2.2. This is an aggregate 572-case pass across runs, not a clean
single-run claim. No old test, timeout, validator or authority rule was relaxed.

All **8 new tests** pass in the full and **55-case focused run**. Coverage includes:

- A generated outline under 12 KiB fragmented into more than 4,096 events and
  over 512 KiB of wire bytes, with missing Content-Type: terminal completion
  publishes one draft, leaves approval explicit and sends nothing on recovery.
- Interrupted/unknown-event endings beyond the old byte/event limits remain
  failed with preserved diagnostics, no publication and no-resend recovery.
- A valid quoted outline under 64 KiB whose terminal frame exceeds 64 KiB.
- Declared and streamed 8 MiB limits, 256 KiB frame and 32,768-event caps,
  unchanged 64 KiB output and 32 KiB error-body limits, strict diagnostic
  relationships and unchanged old receipt count bounds.
- Teaching and assessment retaining their original byte/frame caps despite
  enabled planning, and readable size-limit UI messages without automatic retry.

The generated fragmented-outline regression failed on 0.5.3 before the repair
(`work/phase5c-stream-before.log`). Focused runtime checks then passed; an initial
TypeScript annotation for the generated event list was corrected before the full
run. Keep the full failure/recheck logs: `work/phase5c-stream-targeted.log`,
`work/phase5c-stream-check.log`, `work/phase5c-stream-recheck.log`,
`work/phase5c-stream-cleanup-recheck.log`, `work/phase5c-stream-build.log` and
`work/phase5c-stream-helper-preservation.json`.

The preservation/link audit `work/phase5c-stream-preservation-and-links.json`
verifies **283 unchanged non-Markdown baseline files**, including **236 existing
source/test/tooling files and all 41 archived JSON reports**, original specification,
protected local branch tips, version-only package/manifest/lock changes, unchanged
dependencies/engines, links/anchors and whitespace. Phase 3/4 remote tips remain
unchanged. Old test files are byte-exact. No actual credentials, real model request,
user vault or completed Windows acceptance test was used in cloud.

**Subsequent local outcome (November 16):** the owner reports “I received an
outline” after the 0.5.4 follow-up. Accept initial generation by owner report;
the installed version was not separately restated and no new transport artifact
was supplied. The subsequently attempted revision failed as recorded above;
approval/reopening remain unreported and their
[remaining checks](PHASE5C_PLANNING_LIMITS.md#received-outline-remaining-checks)
are paused. The initial-outcome update changed documentation only; no code suite,
initial outline request or completed Windows acceptance was repeated. Runtime
remains 0.5.4 and the mixed-run generated validation above is unchanged. Full
Phase 5 completion remains pending.


## Phase 5C planning failure diagnostics — 0.5.3

November 16, 2026 (America/New_York), from **1f17aa0** on `phase5/goals-planner`.
The [follow-up](PHASE5C_PLANNING_DIAGNOSTICS.md) retains bounded failure details
and clarifies failure versus learner approval. It does not identify the original
Windows failure or relax completion checks.

**`npm run check` passes: 564 generated tests (10 new), zero failures/skips/
cancellations, lint, strict typecheck and build**, on Node26.13.1/npm12.2.2.
Final full log: `work/phase5c-diagnostic-check.log`.

New coverage checks actual generated native HTTP rejection, complete JSON without
terminal completion, unknown events, invalid planning output and cleanup failure;
correct local normalization/graph stages; safe diagnostic fields; immutable legacy
attempts; diagnostic inability to authorize completion; and native Copy diagnostic
with clipboard failure, no private request/draft in the report, and no resend.
The pre-existing transport, assessment, native auth and local recovery regressions
also pass. All new attempts remain subject to exact request/terminal provenance.

The initial focused run passed 62/63 (`work/phase5c-diagnostic-targeted.log`). Its
one new unknown-event fixture used a name invalid under SSE framing, so the parser
correctly refused it earlier than the test expected. The fixture name was corrected;
no validator or accepted event changed. The first full run was interrupted by the
workspace restart; retain `work/phase5c-diagnostic-check-interrupted.log` without
claiming it completed. The fresh full run above covers the final code and passes.

The supplied request was inspected offline: exact request regeneration and context
hash match, saved output parsing and normalization pass, and the same content passes
in a generated workflow with a fresh fixture context. Log:
`work/phase5c-offline-inspection.log`. This cannot attest the actual stream/native
state, terminal event or original cause. Uploaded private text is not committed.

Preservation/link audit: `work/phase5c-diagnostic-preservation-and-links.json`.
Against 1f17aa0 it verifies **278 unchanged non-Markdown files**, including **231
source/test/tooling files and all 41 archived JSON reports**, original specification,
protected local branch tips, version-only package/manifest/lock root changes,
dependencies/engines, Markdown links/anchors and whitespace. Phase 3/4 remote tips
were independently checked unchanged. No real credentials, model request, user
vault or completed Windows acceptance test was used. One new scoped Windows
request is prepared in the existing area; the original outline check remains blocked.

## Phase 5A local study-area records and approval — 0.5.0

November 16, 2026 (America/New_York), from clean **936c018** on
`phase5/goals-planner`: [5A local workflow](PHASE5A_LOCAL_WORKFLOW.md) implements
strict area/proposal/approval/policy/run records, authored-note preservation,
immutable bounded stores and explicit local application/recovery. No model purpose
or native study-area command is enabled. Only generated proposals are used.

**`npm run check` passed: 516 tests (38 new), zero failures/skips, lint, strict
typecheck and build** on Linux Node26.13.1/npm12.2.2. Full log:
`work/phase5a-check.log`; focused new checks: `work/phase5a-targeted.log`.

New coverage includes:

- Renamed area/definition identities, CRLF/body/unrelated YAML preservation, full-text
  edit conflicts, paged catalogs/record metadata and duplicate/future-version diagnostics.
- Strict fields/versions/references, canonical hashes, UTF-8/serialization bounds,
  bounded immutable histories, forks, missing parents, unknown files and terminal states.
- Stale brief/source/definition/settings/typed-prerequisite checks, local learner-edit
  provenance, exact reuse, cycle/domain/scope refusal and explicit generic-policy
  compatibility with current saved rules. Changed context meaning requires a new ID.
- Every one of seven application write interruption points, uncertain intent creation,
  exact local recovery, changed authored-body re-review, conflicting/torn definitions,
  policies and commits, synchronized competing decisions, and pending/missing/forked
  records withholding plan/policy/run activation. No provider exists in this workflow.
- Separate outline/lesson approval, ready-run reservation with one parent session ID,
  bounded per-activity answers, pinned plan/activity identities, no actual session
  creation and no activation from a forged/missing session.
- New generated marked directories testing the dedicated native adapter's allowed
  paths, exclusive concurrent creation, marker/symlink refusal, bounded reads/listings,
  invalid encoding and exact reopened workflow. Existing assessment adapter regression
  tests pass after extraction of its marked-vault/exclusive-create helper.

The initial focused run found one diagnostic defect: the unknown version was
rejected but the nested union error was labeled generically. The diagnostic was
corrected and all 38 focused tests passed before the complete 516-test check.
No passing code suite is repeated for the documentation/preservation follow-up.

Audit against 936c018: `work/phase5a-preservation-and-links.json` checks existing
files outside reviewed changes, all **41 archived JSON reports**, the original
specification, dependency/engine preservation, matching 0.5.0 package/manifest/lock
root versions, prior branch tips, local Markdown links/anchors and whitespace.
It passes **251 preserved non-Markdown files**, including **204 existing source/test/
tooling files** and all 41 archived reports. Links/anchors are checked across all
17 changed Markdown files; the final counts are retained in the audit artifact.
Runtime changes to existing files are limited to catalog/schemas and the assessment
IO helper extraction; old tests, prompt versions and stored evidence contracts stay
byte-exact. The new code/tests are additive.

No real model request, credential access, existing user vault or Windows acceptance
check was run. This does not certify the unimplemented AI/native study-area loop,
Windows execution, grading quality or Phase 9 performance. Prior acceptance,
the open Phase 4 diagnostic and other deferred checks retain their actual status.

## Revised Phase 5 study-area design — documentation only

November 16, 2026 (America/New_York), clean **6812e0a** on `phase5/goals-planner`:
the owner instructed proceeding with the [revised design](PHASE5_STUDY_AREAS_PLAN.md).
This milestone writes the concrete workflow, ownership/approval/request contracts,
initial bounds and milestones 5A–5F. It changes no source, test, dependency, schema,
runtime version or archived report, and makes no live/model request or vault access.

Repository inspection verified the design must address current seed-only lesson
state/start, example-only native assessment choices/mastery policies, indexed-note
context restrictions and the assessment file adapter's narrow path allowlist. The
new execution design uses one session per planned lesson across activities, so the
existing v2 session-count rule is preserved. Those designs are not implemented or
certified by this documentation check.

Preservation/link audit against 6812e0a:
`work/phase5-design-preservation-and-links.json`. It checks every existing
non-Markdown file byte-for-byte, all 41 archived JSON reports, unchanged version/
dependency/engine files, original specification, branch tips, local Markdown
links/anchors and whitespace. The last actual code check remains **478 tests,
lint, strict typecheck and build passed** for 0.3.25, recorded below; it was not rerun.
No completed Windows/auth/assessment acceptance, deferred math or waived benchmark
was repeated. The original Phase 4 diagnostic and new 0.3.25 Windows UI outcome
remain unverified. 5A implementation starts with new generated record/workflow tests.
The audit passes **257 preserved non-Markdown files**, including all **41 archived
JSON files** and **207 source/test/tooling files**, plus **514 local links / 69 anchors**
across 17 changed Markdown files and whitespace checks. The original specification
is separately verified byte-for-byte as well.

## Phase 5 UI feedback and study-area clarification — 0.3.25

November 16, 2026 (America/New_York), Linux x64 Node26.13.1/npm12.2.2:
`npm run check` passed **478 tests (1 new), zero failures/skips, lint, strict
typecheck and build** on the first run. Log: `work/phase5-feedback-check.log`.
The new modal case checks that invalidation/parent close remove optional progress,
so stale details cannot remain displayed. Existing modal/plugin cases now verify
counts through the optional window, unchanged guided/current-rule interpretation,
no extra plan reads or writes from opening it, and separate choose/start actions.

Description is removed from the goal UI only; the saved field and editor/core
preservation rules remain unchanged. Quantitative progress, targets/priority,
graph/storage diagnostics, evidence and limitations move to a separate child modal.
Readiness warnings/explicit overrides remain in the main workflow. Existing core,
schemas, providers, admission, prompts, evidence and lesson logic are untouched.
Version roots move 0.3.24→0.3.25; dependency pins/engines stay fixed.

Preservation/link audit against clean 38f8028 is saved in
`work/phase5-feedback-preservation-and-links.json`. It checks all existing files
outside reviewed UI/tests/version files and Markdown, archived JSON bytes, version
changes, branches, documentation links/anchors and whitespace. No real credential,
model request, existing vault, completed Windows acceptance, deferred math test
or waived benchmark was accessed/repeated. A passing suite was not rerun for docs.
The audit passes **250 preserved non-Markdown files**, including all **41 archived
JSON files** and **203 source/test/tooling files** outside reviewed changes, plus
**469 local links / 63 anchors** across 16 changed Markdown files and whitespace.

The owner reviewed the goal/planning UI and supplied product feedback; no full
Windows pass or installed version was reported. New 0.3.25 UI behavior remains
Windows-unverified. No repeat is requested for this clarification. The
[study-area reconciliation](STUDY_AREA_WORKFLOW.md) records the original Phase 5
AI-planning requirement and missing workflow; neither these tests nor the interim
Windows procedure certify an implemented AI curriculum/lesson planning lifecycle.
Original Phase 4 coverage/report-copy follow-up stays unverified.

## Phase 5 native goals and planning — 0.3.24

November 15, 2026 (America/New_York), Linux x64 Node26.13.1/npm12.2.2:
`npm run check` passed **477 tests (36 new), zero failures/skips, lint, strict
typecheck and build**. Full log: `work/phase5-native-check.log`. Focused runs passed
23 audit/editor/modal cases and 10 plugin cases before the final two audit cases
and configured-subscription case were added. Initial test-fixture union typing
errors were corrected before the full passing run; no Windows app was used.

- **7 goal-editor cases:** create only the selected goal; preserve renamed paths,
  CRLF, body, unrelated YAML, identity and deadline; reject saved/in-process
  conflicts, invalid/duplicate/cross-domain targets and changed definitions;
  preserve drafts on failed/closed saves; bound defensive catalog pages.
- **12 native-source cases:** complete native receipts versus guided introduction,
  changed saved/unsaved answers and session definitions, absent sources/receipts,
  malformed/misbound metadata, pending invalidations/corrections, committed exclusions,
  unnotified definition edits, changes during queries, stop/invalidation, stricter
  settings and conflicts. Existing evidence bytes stay exact; no recovery, provider
  action or whole-session enumeration occurs during planning/choice.
- **6 modal cases:** separate inspect/choose/start, explicit alternative override,
  unsupported starter, text-only authored labels, stale/late results, duplicate
  clicks, close and goal draft/save failures.
- **11 actual-plugin composition cases with stubs:** no auth/automatic work on open,
  exact goal/competency binding for Mock and explicitly configured fake ChatGPT,
  unconfigured-subscription refusal, renamed open goal edits, read-only guided
  evidence and stale unsaved source, attempt/action/change notifications, ignored
  folder/cache noise, pending refresh, learning-rule invalidation, queued close
  before the first lesson write and unload during a read. Configured ChatGPT lesson
  creation sends no model or additional auth request; its setup uses generated
  identity/HTTP fixtures and does not attest a live account.

Existing catalog, lesson and planner seams plus plugin wiring/styles change; four
new implementation files provide editor/audit/modals. Existing tests are unchanged;
new tests and their generated fixture helper exercise the added behavior.
Package/manifest/lock versions advance together to 0.3.24. Dependency pins, engines,
persisted schemas, assessment/mastery policies/projectors, exact prompts, provider
implementations/admission and no-resend recovery remain unchanged.

Preservation/link audit: `work/phase5-native-preservation-and-links.json`, against
the clean verified core tip `8cebff8`. It checks every existing non-Markdown file
outside the eight reviewed implementation/style/version files, all 41 archived JSON
reports, version-only package changes, branch tips, local Markdown links/anchors
and whitespace. The audit passes **240 preserved non-Markdown files**, including
all **41 archived JSON files** and **194 source/test/tooling files** outside the
reviewed changes, plus **451 local links / 57 anchors** across 14 changed Markdown
files. No real credential/model request, existing vault, completed Windows
acceptance/auth check, deferred math check or waived benchmark was used.

The [focused Phase 5 Windows check](PHASE5_WINDOWS_CHECK.md) is prepared and
**unrun**: a new marked local vault, Mock for only the goal/plan/choice/local-creation
UI, no Submit or assessment. It cannot certify the primary subscription route,
grading accuracy, performance, unseen sync history or Windows source-audit races.
Previous accepted subscription/assessment evidence remains scoped and unchanged.
Phase 5 completion review awaits actual owner evidence; the original Phase 4
coverage diagnostic and Windows report-copy behavior remain unverified.

## Phase 5 planner and graph core

November 15, 2026 (America/New_York), Linux x64 Node26.13.1/npm12.2.2:
`npm run check` passed **441 tests (30 new), zero failures/skips, lint, strict
typecheck and build**. Log: `work/phase5-core-check.log`. A focused 28-case run
passed before the final transitive-prerequisite and indexed-query cases were
added; all 30 new cases are included in the full result. An initial typecheck
caught a widened version literal, corrected before the passing check.

The 11 graph cases cover inline/typed prerequisites, ordinary-link exclusion,
missing/wrong-kind references, duplicate competency/edge/goal identities,
cross-domain prerequisites, cycles, diamonds, stable arrival order, truncation,
invalid notes, goal status, malformed bounds, renames and removed edges.
The 19 planner cases exercise actual generated ledger/attempt/v2-mastery fixtures:
guided introduction, independent support, transitive gates, settings and subject
overrides, incomplete windows, conflicts/refused attempts, invalidation,
contradictions, generated-evidence exclusions, missing policies, projection binding,
read/candidate limits, deterministic ranking, explicit overrides, mutation refusal
and changes during the second of multiple evidence reads. Unrelated catalog
definitions are not enumerated by a plan. Selection leaves saved records and
provider counters unchanged. Revision notifications are generated fixture input;
they do not certify native source auditing or Obsidian notification coverage.

Only `src/core/catalog.ts` changes among pre-existing source files. New core files
are `planning-graph.ts` and `planner.ts`; the two new test files are generated-data
tests. Learning schemas, v1/v2 projectors/policies, exact requests/prompts, provider
admission and no-resend recovery remain unchanged. Runtime/package/manifest/lock
stay 0.3.23 with unchanged dependency pins/engines. The preferred toolchain was
restored only under ignored `work/toolchain`; installation uses a workspace npm
cache because the initial home-cache path was unavailable.

Preservation/link audit: `work/phase5-preservation-and-links.json`, against
verified Phase 4 tip `58cc6ce`: **243 existing non-Markdown files** are byte-exact,
including all **41 archived JSON files** and **193 source/test/tooling files**
outside the reviewed catalog change. All **422 local links / 55 anchors** across
12 changed Markdown files and Git whitespace pass. Phase 4 and `work` tips are
unchanged. No real account, model request, existing vault,
standalone acceptance command, completed Windows acceptance, waived benchmark
or deferred math check was accessed/repeated. At the core milestone, native controls
and their source-audit composition were still unimplemented. The original Phase 4
coverage diagnostic remained unverified. No owner action was needed for that milestone.

## Future Phase 8 source-learning requirement — documentation only

November 15, 2026 (America/New_York), from clean `11e8039`: recorded the requested
[future incorporation workflow](PHASE8_LEARN_BEFORE_INCORPORATING.md) in the PRD,
roadmap, decisions and handoff. Phases 5–7 are unchanged; hardening moves to Phase 9.
No runtime changes, model request, existing vault access, build, automated-code
suite or completed Windows acceptance rerun. Latest code validation remains
**411 tests/lint/typecheck/build** for 0.3.23. Documentation/byte audit:
`work/phase8-planning-preservation-and-links.json`.
The audit preserves all **244 non-Markdown files**, including **41 archived JSON
reports** and **195 source/test/tooling files**. All **366 local links / 47 anchors**
across 10 Markdown files and Git whitespace checks pass.

## Phase 4 storage report copy and Phase 5 handoff — 0.3.23

November 15, 2026 (America/New_York), Linux x64 Node26.13.1/npm12.2.2:
`npm run check` passed **411 tests (1 new), zero failures/skips, lint, strict
typecheck and build**. Log: `work/phase4-copy-check.log`.

The owner could not select/copy the **Foundation storage status** text. The new
plugin-command regression first failed because that report lacked **Copy report**;
log: `work/phase4-copy-before-fix.log`. Storage status now opts into the existing
copy control. Reports have focusable, selectable preformatted text with scoped
CSS. Clipboard success copies the exact displayed JSON; missing clipboard support,
synchronous exceptions and rejected writes produce the fixed fallback notice.

The new generated case checks those outcomes, retained report text, unchanged
record bytes/settings and zero model requests. Actual Windows text selection or
clipboard behavior was not exercised. [Local instructions](PHASE4_STORAGE_STATUS_COPY.md)
update only the plugin and copy status; no assessment or completed acceptance rerun.
The report shape, ledger, coverage predicate, assessment rules and 0.3.22 fix remain
unchanged. Package/manifest/lock root advance to 0.3.23; dependencies/engines stay fixed.

The requested [Phase 5 next-chat prompt](PHASE5_NEXT_CHAT_PROMPT.md) is documentation
only. No Phase 5 code, branch, new model request or completed Windows test was run.
The original Windows coverage diagnostic remains unknown after the failed copy
attempt. Preservation/link audit: `work/phase4-copy-preservation-and-links.json`.
It passes **41 archived JSON reports**, **192 unchanged source/test/tooling files**
outside the three reviewed changes, and **314 local links / 28 anchors** across
12 Markdown files. Git whitespace, dependency/engine preservation, version
agreement and the built stylesheet/manifest checks also pass.

## Phase 4 coverage notifications and closeout review — 0.3.22

November 15, 2026 (America/New_York), Linux x64 Node26.13.1/npm12.2.2:
`npm run check` passed **410 tests (2 new), zero failures/skips, lint, strict
typecheck and build**. Log: `work/phase4-coverage-check.log`.

The first new native integration case failed before the fix with
`missing_record_file` at `Learning/Records/Events/<generated-writer-id>`.
Log: `work/phase4-coverage-before-fix.log`. Two committed guided assessments remain
readable; an Obsidian folder-create notification was being sent to a file-only
ledger adapter. The fixed handler ignores folder create/modify notifications.
The case verifies complete local coverage, zero independent successes, byte
preservation and no additional model/auth request after the notification/refresh.

The second case sends real file notifications for a malformed commit and a
deleted event segment. It verifies incomplete coverage with every assessment
counted, visible diagnostic codes, preservation of malformed bytes and original
records, then missing-file refusal with no additional request. Coverage predicates,
ledger storage, prompts, schemas, v1/v2 mastery rules and no-resend recovery are
unchanged. The view also reports the withheld-assessment count.

All new evidence is generated: actual plugin/adapter/ledger/progress composition,
in-memory vault records, a folder-stat/notification fixture and fake HTTP/auth
responses. No real account, existing vault, Windows UI, completed acceptance,
live model test or waived benchmark was accessed/repeated. The owner's exact
diagnostic remains unverified; the [investigation](PHASE4_COVERAGE_FOLLOWUP.md)
and [closeout review](PHASE4_CLOSEOUT.md) retain that single open item.

Tooling was restored locally under ignored `work/toolchain` at the exact preferred
versions. Dependencies/engines are unchanged; package/manifest/lock root advance
to 0.3.22. Documentation and preservation checks follow separately without another
passing-suite rerun. Audit: `work/phase4-coverage-preservation-and-links.json`.
The audit passes **41 archived JSON files**, **191 unchanged files under
src/tests/tools** outside the three reviewed source/test changes, and **373 local
links / 43 anchors** across 14 Markdown files. Dependency/engine preservation,
package/manifest/lock version agreement and Git whitespace checks pass.

## Phase 4 Windows workflow outcome — owner report

November 14, 2026 (America/New_York): the owner reports completing the resumed
reassessment and remaining focused Windows stages. The pre-stage-7 screenshot
shows validated/completed/committed evidence, a supported reason and guided
assistance. **Introduced / 0 of 3 independent successes** is expected; rubric
success with assistance does not count as independent mastery. The instructions
were for 0.3.21; the installed version was not separately reported.

Accept the scoped workflow by owner report without repeating it. The screenshot
also shows 2 of 2 indexed assessments, 0 omitted and incomplete coverage. That
separate warning's underlying diagnostic and post-correction state are unknown.
[Evidence and follow-up](PHASE4_WINDOWS_OUTCOME.md).

This task changes documentation only. Existing eligibility/projector and coverage
code were reviewed; no runtime, rules, records or prompts changed, and no code,
completed acceptance, auth or model test was rerun. The latest code validation
remains the 408-test check below. The audit passes 277 links / 40 anchors across
11 Markdown files, preserves all 41 archived JSON files and all 200 existing
source/test/tooling files byte-exact, and passes Git whitespace checks. Record:
`work/phase4-windows-outcome-preservation-and-links.json`.

## Phase 4 model-list expiry and reassessment — 0.3.21

November 14, 2026 (America/New_York), Linux Node26.13.1/npm12.2.2:
`npm run check` passed **408 tests (4 new), zero failures/skips, lint, strict
typecheck and build**. Log: `work/phase4-model-catalog-check.log`.

The owner reported a reconnect/choose-model refusal on an edited answer despite
Connected settings and a selected model. A generated native integration first
reproduced that exact message after a controlled five-minute catalog expiry.
The owner's actual elapsed time/session was not inspected. With the fix, it checks
distinct expiry feedback before any receipt or assessment HTTP, accurate settings,
one explicit catalog-only refresh, retained same-model selection, cleared credit-off
review, one completed edited-answer assessment after reconfirmation, unchanged
original attempt/answer and offline no-resend recovery.

Three new session/control cases cover memory-only readiness at the exact expiry
boundary, backward/invalid clocks and underlying disconnection; a removed model
and rejected catalog without fallback or token renewal; and duplicate/cancelled
refresh with late-result refusal, protected-record preservation and released lease.
The existing expiry refusal test now expects the specific catalog-expired code.
No acceptance schema, archived report, token lifecycle, request bytes or age bound
changed. All credentials, HTTP responses and native conditions are generated.
No real account, existing vault, Windows UI or completed acceptance test was used.

The owner should [resume only the blocked reassessment](PHASE4_WINDOWS_ASSESSMENT.md#resume-the-blocked-reassessment)
in the existing Phase 4 lesson, then continue remaining correction/settings/recovery
stages. Actual grading and full Windows workflow remain unverified.
Preservation/link audit against `c793203`: **41 archived JSON files** and **191**
existing source/test/tooling files outside nine reviewed changes remain byte-exact;
**232 links / 31 anchors** across nine Markdown files pass. Instruction numbering
and Git whitespace checks pass. Record:
`work/phase4-model-catalog-preservation-and-links.json`. No passing code checks
were repeated for documentation-only edits.

## Phase 4 assessment prerequisite feedback — 0.3.20

November 15, 2026 (UTC), Linux Node26.13.1/npm12.2.2: `npm run check` passed
**404 tests (1 new), zero failures/skips, lint, strict typecheck and build**.
Log: `work/phase4-assessment-prerequisite-check.log`.

The owner showed an authored answer and the pre-review notice
`tutor: assessment_current_answer_required`, and reported the missing ChatGPT
setup steps. The new plugin integration regression first reproduced that exact
notice with the fresh-vault Mock default and shared starter question. This is a
reproduced explanation; the owner's actual lesson state was not accessed.

With the fix, the same case checks actionable non-ChatGPT feedback, no auth/model
request or receipt on refusal, unchanged original note/lesson/answer after ChatGPT
setup, no implicit conversion, an actionable empty-answer message, and successful
review of a new ChatGPT lesson without sending. Existing core refusal coverage now
checks both Mock and legacy lesson versions. All credentials, responses and native
conditions are generated; no real account, existing vault or desktop was accessed.

The [instructions](PHASE4_WINDOWS_ASSESSMENT.md) restore provider, sign-in,
connection/model and credit-off review before lesson creation, using one action
per substep. The owner's failed pre-review command sends no assessment request;
the pending check can resume after setup even in 0.3.19. Version0.3.20 improves
the message without changing evidence eligibility, transport, schemas, prompts
or no-resend recovery. No completed acceptance test is repeated.
The preservation/link audit against `a5d3829` passes all 41 archived JSON files,
192 unchanged existing source/test/tooling files outside the eight reviewed
changes, and 219 links/19 anchors across nine Markdown files. Log:
`work/phase4-assessment-prerequisite-preservation-and-links.json`. Stage/substep
numbering and Git whitespace checks also pass.

## Phase 4 fresh-vault setup instruction correction

Owner feedback: deployment of 0.3.19 to the new
`D:\tutor\test_vaults\phase4` folder stopped with `ENOENT` for the shared legacy
`.tutor-phase0-test-vault` marker, before plugin files were copied. The owner uses
a separate vault folder per phase; the instructions had omitted preparation.
The reported helper runtime was **Node24.20.0**, within the supported majors;
the missing marker is unrelated to Node version. Preserve this reported version.

Corrected [setup instructions](PHASE4_WINDOWS_ASSESSMENT.md) run the existing
`tools/phase0/prepare-test-vault.mjs` before deployment/Obsidian opening, retain
populated unmarked folders and earlier phase vaults, and distinguish new local
settings from existing protected machine-local sign-ins. Runtime remains 0.3.19;
no source, package, helper, authentication or evidence contract changed.

A narrow check on Linux Node26.13.1 with the existing 0.3.19 build passed in fresh
temporary directories: missing marker refuses before copying anything; preparation
of an empty folder and deployment succeed with byte-exact build files; repeated
preparation preserves every existing file; a populated unmarked folder refuses
unchanged. Log: `work/phase4-fresh-vault-setup-check.json`. No real auth/model call,
existing vault access, full-suite rerun or completed acceptance test. Actual
Windows preparation and assessment outcomes remain pending owner feedback.

## Phase 4b complete native workflow — 0.3.19

November 14, 2026 (America/New_York), Linux x64 Node26.13.1/npm12.2.2:
`npm run check` passed lint, strict typecheck, **403 tests, zero failures/skips**,
and build. Log: `work/phase4-native-workflow-check.log`. The **23 new cases**
cover the [native assessment/results/correction workflow](PHASE4_NATIVE_WORKFLOW.md):

- Twelve workflow cases cover exact current capture/explicit choices, duplicate
  and reopened actions, source edits/restoration, final pre-HTTP freshness,
  pre-dispatch cancellation and uncertain delivery, interrupted Start/change
  writes, correction recovery/fork refusal, bounded/missing/corrupt receipts,
  current rule/source read checks and provider cleanup draining.
- Five modal cases cover no send before review/selections, persistent busy
  feedback and duplicate suppression, exact evidence/current-rule refresh,
  explicit corrections, close/late output, cancellation while queued and a
  removed/conflicting lesson identity leaving no active send controls.
- Five native composition cases exercise actual plugin commands, provider,
  session/checkpoint and response code using generated protected credentials,
  fake HTTP and a simulated native platform. They verify unsaved editor capture,
  exact saved HTTP bytes, original lesson preservation, disconnected inspection/
  recovery, source invalidation/reassessment/correction, learning-setting refresh,
  subsequent ordinary teaching and no automatic assessment on Submit. Cancellation,
  Disconnect, model change and unload wait for held response cleanup; a fresh
  protected-store lease succeeds afterward. Separate default assessment admission
  and marker changes refuse dispatch. Cancel during a queued marker read creates
  no receipt or request. Only atomic disk creation is replaced with the generated
  in-memory fixture; this is not actual Windows/Obsidian acceptance.
- One additional filesystem case uses a fresh marked Linux directory to verify
  exclusive action/change metadata creation, no overwrite, strict paths/16-KiB
  bounds and original-note/marker preservation. Existing two-process atomic-Start,
  symlink and interrupted-write regressions remain in the ordinary suite.

Focused workflow/modal/native/filesystem checks passed before the full suite.
An early focused filesystem invocation bundled esbuild incorrectly; rerunning
with the repository runner's `external: ['esbuild']` fixed the test invocation.
The initial full check stopped on a test-helper `prefer-const` lint error; it was
fixed before the complete passing run. These are development checks, not repeated
owner acceptance. No real auth/model HTTP, credential, existing vault or Windows
desktop was accessed. No completed standalone Phase 1/2/3/auth/GPT acceptance,
waived benchmark or owner-deferred math test was repeated.

Package/manifest/lock root version is **0.3.19**; dependencies/engines/toolchain are
unchanged. The new [focused Windows assessment check](PHASE4_WINDOWS_ASSESSMENT.md)
is prepared but **not run**. Its at-most-two-request scope does not establish
grading quality, longer-term learning, crash/OneDrive behavior or remote stopping.
Phase 4 closeout awaits scoped native evidence.

Preservation and local Markdown link/anchor checks run separately against
`c95dfff`, recorded in `work/phase4-native-workflow-preservation-and-links.json`.
All 41 archived documentation JSON files and old v1 schemas/policies/projectors,
exact prompts, durable attempt/checkpoint/replay contracts remain byte-preserved.
Reviewed changes to existing files are main wiring, assessment IO/provider/control
composition, scoped styles, the metadata IO test, the UI test stub and three
package-version files. No passing code suite is repeated for documentation edits.
The audit passes **41 archived JSON files, 182 preserved existing source/test/tooling
files, 432 local links and 56 anchors across 17 changed Markdown files**. Git
whitespace validation also passes.

## Phase 4b learning settings and elapsed spacing

November 14, 2026 (America/New_York), Linux x64 Node26.13.1/npm12.2.2:
`npm run check` passed lint, strict typecheck, **380 tests, zero failures/skips**,
and build. Log: `work/phase4-learning-settings-check.log`. The **21 new cases**
cover [learning preferences, native settings handlers and separate v2 mastery](PHASE4_LEARNING_SETTINGS.md).
The focused 21-case run passed before the complete project check.

- Old settings gain defaults while preserving writer/provider/folder/context;
  unknown versions and invalid values refuse without reset or overwrite.
- Partial subject overrides inherit current defaults; invalid combinations,
  bounds, duplicate subjects and unknown fields refuse.
- Native settings handlers retain unsaved drafts, show immediate feedback,
  suppress duplicate saves and preserve edits after failure. Saves/reload retain
  the values with zero provider openings or evidence writes.
- Queued provider/folder/learning writes preserve each other; pending folder
  changes survive later saves while the active ledger keeps its root. The exact
  marker is rechecked and unload refuses work still waiting at that boundary.
- V2 uses immutable submission times despite grading delays/order, checks exact
  hour boundaries and equal-time ties, explains too-close answers and preserves
  duplicate/assistance exclusions. Context thresholds count only spaced successes.
- Contradictions survive short gaps/repeats; repair needs later same-condition
  counted success sufficiently far from the failure. Zero-gap equal-time repair
  is refused. Corrections/invalidation recompute identities and spacing anchors.
- Existing v1 results/hashes, generated-evidence exclusions, definition binding,
  corruption/conflicts, bounded completeness and concurrent-read checks remain.

New fixtures are memory-only with generated provider output and simulated native
conditions; no real assessment/model/authentication/Windows UI behavior is claimed.
The full ordinary suite also checks existing teaching/auth/protocol/storage/report
and recovery regressions. No completed standalone Windows/auth/GPT/Phase1/2/3
acceptance command, waived benchmark or deferred math check was repeated. No real
credentials, existing vault or model endpoint was accessed. Plugin/package/lock
root versions advance to **0.3.18**; dependencies and toolchain remain unchanged.
Native capture/results/corrections and their progress integration are next;
no new owner acceptance test until that complete workflow is ready.

Documentation/preservation checks run separately after the passing code suite.
The audit against `da0f381` is recorded in
`work/phase4-learning-settings-preservation-and-links.json`; all 41 archived
documentation JSON files remain byte-exact. V1 policy/projector files, learning
schemas/hashes, providers, exact prompts and old tests remain intact except the
test helper's explicitly optional grading delay. Four existing source/helper
files and three package version files have reviewed changes.
The audit confirms 178 preserved existing source/test/tooling files, 379 local
links and 54 anchors across 15 changed Markdown files, with zero errors; Git
whitespace validation also passes.

## Phase 4 native assessment boundary (4a)

November 14, 2026 (America/New_York), Linux x64 Node26.13.1/npm12.2.2:
`npm run check` passed lint, strict typecheck, **359 tests, zero failures/skips**,
and build. Log: `work/phase4-native-boundary-check.log`. The **20 new cases** cover
[the native boundary](PHASE4_NATIVE_BOUNDARY.md): separate default-blocked assessment
HTTP, exact request/terminal token, owned stream cleanup and its timeout/failure,
cancellation during headers/drafts/cleanup, model/tool/output/HTTP refusals,
protected lease/revision/catalog/session/vault bindings, exact checkpoint and source/
definition changes, reviewed Windows selection and shared native operation ownership.
Failed protected cleanup cannot commit a completed assessment. Duplicate/reopened
or cancelled attempts recover without inference. An active run copies selected
values so mutating a shared caller object cannot change its account mid-operation.

Filesystem cases use the new desktop adapter in fresh marked Linux fixtures,
preserve an original generated note, reopen durable evidence, refuse arbitrary
paths/bounds/symlinks/torn targets and run two actual child processes competing for
one Start. Marker and path checks precede assessment creation. These are no real
Windows/Obsidian, DPAPI/ACL, hardware power-loss or offline OneDrive certifications.
The protected-store fixtures contain only generated credentials; auth and model
HTTP are fake. No existing vault or real credential/model/remote setting is accessed.

The initial focused 16 cases passed, followed by the expanded 358-test full run.
Final review added the shared-selection mutation guard and its regression; the
359-test run above verifies the final implementation. Existing teaching, auth,
native controls, report evaluation, exact prompts, mastery and no-resend recovery
regressions all pass. Package/runtime0.3.17, dependencies/lockfile and toolchain
versions remain unchanged. No completed standalone Windows/auth/GPT/Phase1/2/3
acceptance command or waived benchmark was repeated. The plugin assessment factory
and controls remain unwired. User learning settings and versioned elapsed spacing
are explicitly scheduled for 4b; neither is available yet. No new owner test now.
Documentation/preservation checks run separately after code verification.

The audit against `1e73de0` confirms all 41 documentation JSON files and 174 existing
source/test/toolchain files are byte-exact. Only the four reviewed existing files
(three provider modules and a provider-port comment) are excluded from that set.
All 365 local links and 54 anchors across 15 affected Markdown files and Git whitespace
pass. Details: `work/phase4-native-boundary-preservation-and-links.json`.

## Phase 4 explained mastery

November 14, 2026 (America/New_York), Linux x64 Node26.13.1/npm12.2.2:
`npm run check` passed lint, strict typecheck, **339 tests, zero failures/skips**,
and build. Log: `work/phase4-mastery-check.log`. The **26 new cases** cover
[the mastery contract](PHASE4_MASTERY.md): explicit rubric/confidence rules,
statistics/language examples, all stages, assistance/low-confidence introduction,
repeated prompt/exercise/turn exclusion, required contexts/sessions, contradictions
and strictly later repair, equal-time ambiguity, append-only corrections and
invalidation of repair evidence, conflicting IDs, manual/generated/legacy exclusion,
policy/definition revisions, order-independent replay, cached/recent slices,
dependency expansion/bounds, withheld commits, damaged attempts/sources,
concurrent corrections and fresh-service reconstruction. A favorable sliced window
still cannot assert reliability; normal reads write nothing or call a provider.

The focused first 23 cases passed; early typecheck found TypeScript did not retain
an optional-attempt narrowing through a boolean expression. The branch now checks
the attempt directly. The full check above includes that fix and three further
cases for manual corrections, invalidated repair and an omitted older contradiction.
Existing tests, pack definitions, v1 schema/hash/replay, teaching/assessment requests,
stream/auth/native contracts, durable recovery and archived-report evaluation pass.

All new data and provider work are generated in memory. Positive native-condition
cases explicitly simulate app-owned assertions; they do not attest real capture,
model grading or learner mastery. No existing vault, credential, real HTTP/model
request, completed Windows/auth/GPT/Phase1/2/3 acceptance command or waived benchmark
was accessed/run. Runtime/package0.3.17, engines, dependencies and lockfile remain
unchanged; exact Node26/npm12 remain in ignored work/toolchain. No local owner test
yet; native assessment/correction integration is next. Documentation links and
preservation are checked separately after code verification, without repeating the
full regression run for documentation-only edits.

Preservation/link audit passed against `f839ccb`: all 41 documentation JSON files
and 170 existing source/test/toolchain files remain byte-exact. The only reviewed
existing runtime change is `src/storage/ledger.ts`. All 335 local links and 48
anchors across 13 affected Markdown files resolve; Git whitespace passes. Details:
`work/phase4-mastery-preservation-and-links.json`.

## Phase 4 durable assessment attempts

November 14, 2026 (America/New_York), Linux x64 Node26.13.1/npm12.2.2:
`npm run check` passed lint, strict typecheck, **313 tests, zero failures/skips**,
and build. Log: `work/phase4-attempts-check.log`. The exact local toolchain remains
under ignored `work/toolchain/node_modules/.bin`, with project dependencies,
engines and lockfile unchanged. An early static check found an empty-array
inference issue in the new store's missing-folder handler; it was corrected
before running the focused 19-case suite and final expanded 24-case coverage.
Final review tightened cancellation through the store’s asynchronous history reads
before the first validated-intent write; the added regression passes in that full run.

The **24 new cases** cover [the durable contract](PHASE4_DURABLE_ASSESSMENTS.md):
separate known request/prompt versions, exact answer/rubric/model bytes and budget,
operation-bound single-use terminal tokens, shared stream refusals, pre-transport
source/request persistence, duplicate/reopen/new-action behavior, full but
unterminated drafts, cancellation/Disconnect/stop, pending draft writes and late
uncooperative output, the validated commit point, competing exclusive starts,
unconfirmed/torn records, failed pre-dispatch/validated checkpoints, interrupted
ledger commits, source/owner/definition mismatches, schema/fork bounds and a fresh
marked Linux filesystem restart. The latter checks the exact marker before
records are written and preserves an original generated note through restart.
All new provider/SSE output and data are generated; there is no real HTTP/auth
or model call, native Obsidian operation or existing vault access.

The full existing suite also passes: old teaching output limits and tutor.v1/v2
requests, provider safety/metadata, lessons/recovery, v1 hashes/replay and archived
report evaluation. The shared stream reducer is the only changed old runtime
component, with a fixed additional assessment diagnostic stage; the teaching
validator and admission remain unchanged. All 41 documentation JSON files stay
byte-exact. No completed Windows/auth/GPT/Phase1/2/3 acceptance command or waived
benchmark was run. Native assessment controls and atomic-create Obsidian storage
still need integration; no new owner test is requested. Documentation links and
preservation passed separately without repeating the suite: 338 local links and
48 anchors across 13 affected Markdown files; all 41 documentation JSON files and
162 existing source/test/toolchain files are byte-exact against `35d5338`, with
only the two reviewed shared-stream files excluded from that unchanged set.
Git whitespace also passes. Details: `work/phase4-attempts-preservation-and-links.json`.

## Phase 4 assessment-validation core

November 14, 2026 (America/New_York), Linux x64 Node26.13.1/npm12.2.2:
`npm run check` passed lint, strict typecheck, **289 tests, zero failures/skips**,
and build. Log: `work/phase4-assessment-check.log`. This environment initially
provided Node24.19.0/npm11.9.0; exact preferred Node26.13.1/npm12.2.2 were installed
only under ignored `work/toolchain`, leaving project engines/dependencies/lockfile
and the user's installed tooling unchanged. Use that local bin directory on PATH
to reproduce in this checkout; normal configured Node26/npm12 also works.

The 17 new generated statistics/language tests cover the [proposal and eligibility
contract](PHASE4_ASSESSMENT_VALIDATION.md): strict/ambiguous JSON, authority-field
injection, exactly one known result per criterion, exact Unicode/CRLF source spans,
byte/field/nesting bounds, snapshot and target hash mismatches, indexed selection,
explicit capture/assistance/confidence, legacy/manual/generated exclusion, event
matching, definition changes and dependency-resolved corrections/conflicts.
Positive native-condition cases supply generated app assertions; they do not
attest real native capture, model grading quality, terminal completion or mastery.
An initial check stopped at a TypeScript cast in a new malformed-event fixture;
the boundary now accepts unknown event input for its runtime schema check. The
completed check above passed all cases after that fix.

The existing regression suite passed, including old exact tutor.v1/v2 request,
lesson/recovery, schema/hash, provider and archived-report fixture coverage.
All 41 tracked documentation JSON files (40 reports and the research source
inventory) and all 159 existing source/test/toolchain files were compared
byte-for-byte with closeout12e4ae7 and remain unchanged. Historical "41 raw
archives" counts included the inventory. No actual vault/authentication/model access, standalone acceptance
command, completed Windows/Phase1/2/3/GPT check or waived benchmark was performed.
No new Windows action is needed for this core-only milestone. The deferred math
observation and other Phase 3 limits remain deferred. Documentation links and Git
whitespace passed separately after the code checks: 323 local links and 48 anchors
across the 12 affected Markdown files. Documentation-only edits do not trigger
another full regression run.

## Phase 3 closeout and Phase 4 handoff

November 14, 2026 (America/New_York): documentation-only transition from runtime
commit `7a5438f` (tutor0.3.17). Review the [closeout](PHASE3_CLOSEOUT.md) and
[Phase 4 plan](PHASE4_PLAN.md). The owner explicitly defers actual post-fix math
rendering to a future test. No new acceptance report, live request or completed
Windows/auth/Phase1/2/3/performance/GPT smoke check is requested or performed.

The unchanged runtime's last full result remains **272 tests, zero failures/skips,
lint/typecheck/build passed** on Node26.13.1/npm12.2.2. It was not rerun for this
documentation change. Handoff validation checks changed Markdown links/anchors,
Git whitespace, unchanged tracked runtime/toolchain/package/test files and all
41 original JSON archives. No Phase 4 implementation or model-quality result is
claimed. Phase 4's genuinely new validation is defined in its implementation plan.

## Obsidian math prompt and existing lessons — 0.3.17

November 14, 2026 (America/New_York), Linux x64 Node26.13.1/npm12.2.2:
`npm run check` passed lint, strict typecheck, **272 tests, zero failures/skips**,
and build. Log: `work/obsidian-math-check-final.log`.

The exact-submit integration case now sends the Obsidian math instructions and
inserts the owner's equation example plus an inline-math next question through
generated JSON/SSE, retaining normal backslashes and the note's CRLF convention.
A new regression seeds generated `tutor.v1` completed/failed revision chains,
proves reopen/resume/duplicate Submit send nothing and preserve old records and
authored bodies, then submits a new `tutor.v2` turn while preserving those old
records. The manifest checks reject a v1 version paired with v2 instructions.
The initial run had two test-assumption failures (LF-only insertion and an
app-owned timestamp updated by Reopen); correcting the expectations required no
production behavior change. All 41 original JSON archives remain byte-exact.

The owner reports normal lessons and reasonable responses. This is usability
feedback, not an independently audited turn count or teaching-quality claim.
Post-update model adherence/Obsidian rendering has not been observed. No new
Windows report, real inference, auth access or acceptance rerun is requested or
performed. The future [heading hierarchy](PRD.md#lesson-organization-for-a-future-phase)
is documented only; no parser/layout/migration test claim is made for it.

## Accepted cancellation and normal native admission — 0.3.16

November 14, 2026 (America/New_York), Linux x64 **Node26.13.1/npm12.2.2**:
`npm run check` passed lint, strict typecheck, **271 tests, zero failures/skips**,
and build. Log: `work/native-admission-check.log`. Four additional cases cover
native ready/reviewed selection refusal before provider access; owned exact body
admission only after checkpoint, including failures/selection changes/revocation;
owned HTTP abort/late-body disposal and no run revival after reconnect; and the
actual normal native command/editor/session path.

The native fixture starts no model request during lesson creation, refuses before
writes when selection/review is missing, sends exact committed snapshots/requests,
completes two editor turns with one selected definition and zero/one prior turn,
then cancels a third with two prior turns during a draft Intent checkpoint. It
retains the incomplete draft, inserts no third reply, disconnects, and refuses
Resume/duplicate resend. Reload starts no auth/model work. Earlier generated
bounded diagnostic flows and all six original live reports retain their exact
results. Defaults and the legacy Codex route remain blocked. All auth/HTTP/native
availability is generated or explicitly injected; this is not an actual Windows
continued-turn test. Only fresh marked fixtures/temp credential stores are used.

The [original owner cancellation report](phase3-windows-native-cancellation-passed.json)
was reviewed first with the pre-change schema/evaluator: **all nine checks true**,
full true, exact saved audit, preservation arithmetic and ordered timestamps.
Original **4,006 bytes**, SHA256
`216f798a19f3fe57446bcbbe008ce2e9784c7df1705f68d45bff801e170b33f0`.
Observed `2026-11-14T12:42:31.899Z` (November 14, 7:42 a.m. New York), plugin/
helper0.3.15, helperNode24.20.0, embeddedNode20.18.2/Electron34.2.0. One 871-byte
exact durable request, HTTP200/missing MIME, 11,071 bytes, seven accepted events,
first-text local cancellation, retained cancelled draft/no reply, settled cleanup
and fresh-service refusal to resend. All **93 original files unchanged**, zero
changed/missing, **15 added**. Helpers zero auth/model calls; plugin one. The draft
is proved after settled cancellation, not a disk write for every small delta.

This closes the requested cancellation/recovery scope. Keep its historical
liveReadiness:blocked unchanged; the later [0.3.16 admission assessment](PHASE3_READINESS.md#november-14-cancellation-acceptance-and-native-admission--0316)
is separate. All **40** prior raw archives unchanged; total **41**. Preserve both
accepted lessons and all four failures. No completed Windows/auth/Phase1/2/
performance/GPT smoke check was rerun, no real inference was sent here, and no
existing cloud vault/authentication was accessed. No dependency/engine/target or
learning/auth/request schema change. The stream parser/model/output guards remain.

[Normal use](PHASE3_WINDOWS_USE.md) is ready with no new acceptance report. Separate
real reply/cancellation runs do not attest live two-turn continuity, teaching/
grading quality, remote stopping/refunds, other accounts or crash behavior.


## Accepted first reply and separate cancellation check — 0.3.15

November 14, 2026 (America/New_York), Linux x64 **Node26.13.1/npm12.2.2**:
`npm run check` passed lint, strict typecheck, **267 tests, zero failures/skips**,
and build. Log: `work/cancellation-check.log`. Three additional cases cover the
one-request cancellation permit (first delta callback before owned abort,
single callback/send and no rearm); the separate evaluator's positive/negative
conditions; and actual native preparation/command/editor/protected-session/
collector cancellation. The latter preserves a draft without editor insertion,
blocks further submit/new/cancel commands, disconnects, refuses a fresh-service
resend and passes a read-only saved audit. A changed native audit fails comparison
with saved files. The default plugin permit is one request with cancellation
armed; legacy two-send and one-request compatibility fixtures remain explicit.

The [original 0.3.14 owner report](phase3-windows-native-live-completed.json) was
reviewed before implementation against the pre-change schema/evaluator. All ten
checks reproduce exactly (five true/five false), saved audit agrees, preservation
arithmetic and baseline/preparation/native/collector timestamps agree. Original
**3,918 bytes**, SHA256
`a83f72d774791518512b14e745b7ecd05ce40a35c31a338f9a283d486e24ee1c`.
Observed `2026-11-14T05:49:33.649Z` (November 14, 12:49 a.m. New York), plugin/
helper0.3.14, helperNode24.20.0, embeddedNode20.18.2/Electron34.2.0. One 871-byte
exact durable request, HTTP200/missing MIME, 70,409 bytes, 185 accepted events
including one metadata event, explicit completion and saved validated reply.
All **74 original files unchanged, zero changed/missing, 19 added**. Cleanup,
authored-text preservation and no new recovery send pass. No uncertain attempt
existed for recovery to refuse. Helpers made zero auth/model calls; plugin one.

First-reply compatibility/insertion is accepted; the owner reports it worked.
Its historical full false remains correct because two-send/cancellation groups
were not exercised. All five live reports recompute exactly without adding
fields to old receipts. All **39** previous raw archives remain unchanged; total
**40**. Preserve the successful lesson and all four failed lessons. No repeat of
completed Windows/auth/Phase1/2/performance/GPT smoke checks. Development auth/HTTP
and Windows metadata are generated; filesystem fixtures use fresh marked temp
files. No real inference or existing cloud vault/auth access occurred here.

The [new one-request cancellation check](PHASE3_NATIVE_LIVE.md) has its own nine
checks and can pass only that scope. No actual 0.3.15 Windows result yet. General
inference remains blocked; separate reports do not attest live two-turn continuity,
remote stopping/refunds or teaching quality. No parser/dependency/engine change.

## Identified metadata and bounded compatibility — 0.3.14

November 14, 2026 (America/New_York), Linux x64 **Node 26.13.1/npm 12.2.2**:
`npm run check` passed lint, strict typecheck, **264 tests, zero failures/skips**,
and build. Log: `work/metadata-compatibility-check.log`. Four new transport cases
cover supported metadata without premature completion; model/response/item,
verification, Guardian and malformed-field refusal; terminal/EOF/sequence guards;
and HTTP/event model headers plus buffering. The native command/editor/protected-
session/collector fixture now covers both unknown-event refusal and successful
metadata handling, adding the fifth case. The successful fixture inserts only
after validated completion, preserves data, and blocks further sends. Its first
completion/insertion checks pass while full acceptance remains false. Metadata
payloads and header values never enter the receipt; only counters are added.

The [original 0.3.13 diagnostic](phase3-windows-native-live-metadata-refused.json)
was reviewed before implementation using the original schema/evaluator. All ten
checks reproduce exactly (five true/five false), saved audit agrees, preservation
arithmetic and baseline/preparation/native/collector timestamp order pass.
**3,905 bytes**, SHA256
`b325959c501461d0f028f99b2cae2098c38e1b498c26e32f9583c8a4179319b1`.
Observed `2026-11-14T05:28:26.965Z` (November 14, 12:28 a.m. New York), plugin/
helper 0.3.13, helper Node 24.20.0, embedded Node 20.18.2/Electron 34.2.0.
One 871-byte exact durable request, HTTP200/missing MIME, 67,336 received bytes
and text deltas, then `response.metadata` rejected at event_type: 199 seen /
198 accepted, last accepted output_text.delta, rejected item/fingerprint null.
No completed/inserted reply or second send. **59 original files unchanged, none
changed/missing, 15 added**; cleanup and no-resend recovery passed. Helpers made
zero auth/model calls; the plugin made one model request. Full false is expected.
Payload and remote usage remain unknown; earlier unknown events stay unknown.

The archive compatibility case recomputes all four failed live reports without
adding invented fields to historical receipts. All **38** prior raw archives
remain byte-identical; total **39**. Official Codex source at 336b19a supports the
[narrow metadata handling](PHASE3_RESPONSES.md#identified-metadata-event-and-bounded-compatibility--0314).
All auth/HTTP is generated, Windows runtime metadata is synthetic, and filesystem
tests use fresh marked temporary files. No real inference or existing cloud
vault/authentication was accessed. No completed Windows/auth/Phase 1/2/performance/
GPT smoke check was rerun. The [one-request 0.3.14 compatibility check](PHASE3_NATIVE_LIVE.md)
is ready, with no actual Windows result yet. Preserve all four failed lessons;
general tutoring and full two-request acceptance remain blocked.

## Reviewed unknown event and fingerprinted capture — 0.3.13

November 14, 2026 (America/New_York), Linux x64 **Node 26.13.1/npm 12.2.2**:
`npm run check` passed lint, strict typecheck, **259 tests, zero failures/skips**,
and build. Log: `work/unknown-event-check.log`. One new test reproduces the
observed 191/190 count/stage with a generated unknown name and verifies the
fingerprint is independent of payload, matches the documented public-candidate
algorithm, remains bounded, and never exports unknown strings/private values.
Updated transport cases keep all six newly recognized diagnostic names rejected.
Current report fields are required; old evidence is not assigned an invented
digest. The native commands/editor/protected-session/collector fixture now runs
the unknown-name path through copied JSON and saved-file auditing, with no resend,
authored/draft preservation and full acceptance still false. Historical two-send
fixtures remain covered but are not enabled in native 0.3.13.

The [original 0.3.12 diagnostic](phase3-windows-native-live-unknown-event.json) was
reviewed before implementation against the original source schema/evaluator.
All ten checks reproduce exactly (five true/five false), saved audit agrees,
preservation arithmetic and baseline/preparation/native/collector timestamp order
pass. **3,850 bytes**, SHA256
`af38275a843ba3d1a3bc5f2865a365f554f2c625420808c60b13170f3516769d`.
Observed `2026-11-14T05:08:55.120Z` (November 14, 12:08 a.m. New York),
plugin/helper 0.3.12, helper Node 24.20.0, embedded Node 20.18.2/Electron 34.2.0.
One 908-byte exact durable request, HTTP200/missing MIME, 66,433 received bytes/text,
then unexpected-capability refusal. Trace 191 seen / 190 accepted, last accepted
output_text.delta, rejected event unknown, item null, stage event_type. No
completion/insertion or second send. **44 original files unchanged, none changed/
missing, 15 added**; cleanup and no-resend recovery passed. Helpers 0 calls, plugin 1.
Full false is expected; the collector worked. Exact event and remote usage remain
unknown. The archive compatibility case recomputes all three live reports.
All 37 earlier raw archives are byte-identical; total 38.

Read-only official-source comparison pinned Node SDK a0719fc and Codex 336b19a;
all 59 SDK stream-union names were already in 0.3.12. The six extra names are
diagnostic candidates only, not the known cause or approved events. See
[source review](PHASE3_RESPONSES.md#returned-unknown-event-diagnostic--0313).
All auth/HTTP is generated; Windows metadata is synthetic; filesystem tests use
fresh marked temporary files. No existing cloud vault/auth or real inference
was accessed. No completed Windows/auth/Phase 1/2/performance/GPT smoke check was
rerun. The [new 0.3.13 capture](PHASE3_NATIVE_LIVE.md) is ready; no result received.
General tutoring remains blocked, and all three failed lessons stay preserved.

## Second live refusal and single-request diagnostic — 0.3.12

November13, 2026 (America/New_York), Linux x64 **Node26.13.1/npm12.2.2**:
`npm run check` passed lint, strict typecheck, **258 tests, zero failures/skips**,
and build. Log: `work/live-stream-diagnostic-check.log`. Three added cases verify
redacted event/item classification while refusing capabilities, the one-request
limit even after success, and actual native command/editor/protected-session/
collector handling of a generated unsupported event after text. The latter
preserves the private draft, refuses all further submit commands, exports only
fixed names/counts, performs no-resend recovery and writes a failed full-acceptance
report whose saved audit agrees. Its event is illustrative, not a claim about the
owner's unrecorded event. Unknown names/private fields fail redaction/schema tests.
The previous two-request fixture stays covered explicitly; native0.3.12 allows
one. The archive compatibility case now checks both original failed reports.

All auth/HTTP is generated, Windows metadata is synthetic, and only fresh marked
temporary files were used. No existing cloud vault/auth or real inference was
accessed. No completed Windows/auth/Phase1/2/performance/GPT smoke check was rerun.

The [second original report](phase3-windows-native-live-stream-blocked.json) was
source-recomputed exactly (ten checks, five true/five false), saved-audit equality
and timestamp order verified. **3,540 bytes**, SHA256
`a21177cd5f2dbfbafc92f9eafd3d9e3cd3a0b7bca6f9a4f767970748c574e776`.
Observed2026-11-14T04:42:44.893Z (November13,11:42p.m.NewYork), plugin/helper0.3.11,
helperNode24.20.0, embeddedNode20.18.2/Electron34.2.0. One exact957-byte request,
HTTP200/no Content-Type,57,087 consumed bytes/text delta, then
subscription_unexpected_capability. No completed/injected reply or second send.
Exact durable request/evidence and bounded context pass; cleanup/recovery pass
without resend/authored-text change. 29 prior files unchanged,0 changed/missing,
15added. Helpers0calls,plugin1model request. Event/item identity and remote usage
remain unknown. All **36** earlier raw archives are unchanged; total now **37**.

[The shortened local diagnostic](PHASE3_NATIVE_LIVE.md) requires one fresh submit
and collection, with both failed lessons preserved. It identifies the refusal;
it does not claim a fix or complete Phase3. General tutoring remains gated.


## First live failure and streaming compatibility fix — 0.3.11

November13, 2026 (America/New_York), Linux x64 **Node26.13.1/npm12.2.2**:
`npm run check` passed lint, strict typecheck, **255 tests, zero failures/skips**,
and build. Log: `work/live-content-check.log`. Four new cases cover successful
SSE under varied/missing media headers with fixed-category privacy, rejection of
JSON/HTML/malformed/tool/incomplete bodies regardless of headers, the native HTTPS
bridge with JSON/missing headers, and exact recomputation of the archived failed
0.3.10 report without inventing its header. The existing native editor/controls/
protected-session/collector fixture now completes its first response with a JSON
header and cancels the second with no Content-Type header. Current receipts require
the new category; old receipts remain readable. All network/auth content is
generated; Windows metadata is explicitly synthetic. No real inference or existing
cloud vault/authentication was used.

The owner's [raw failed report](phase3-windows-native-live-blocked.json) is
preserved byte-for-byte: **3,498 bytes**, SHA256
`a59185c00470446f2b3df14ee12ab2c63a3da933e00d2843a197551c94b5374e`.
Observed `2026-11-14T04:15:35.620Z` (November13, 11:15 p.m. New York), plugin/helper
0.3.10, helperNode24.20.0, embeddedNode20.18.2/Electron34.2.0. All ten checks were
recomputed exactly: five true, five false; saved audit matches. Its one947-byte
request was durably committed, received HTTP200, then failed the MIME prerequisite
with zero consumed body bytes. No delta/completed reply/second request. Prior
files: 2 unchanged, none changed/missing, 27 added. Cleanup and recovery passed
without resend/authored-text change. Zero helper calls are separate from the
one plugin request. Header/body values and remote generation/usage are unknown.

All **35** earlier JSON archives remain byte-identical; this report brings the
total to **36**. No completed Windows diagnostic/auth/Phase1/2/performance/GPT
smoke was rerun. [The corrected local check](PHASE3_NATIVE_LIVE.md) uses a fresh
lesson and preserves the failed attempt. General readiness remains blocked until
real output/editor/cancellation evidence is reviewed.


## Bounded live preparation and plugin rename — 0.3.10

November 13, 2026 (America/New_York), Linux x64 **Node26.13.1/npm12.2.2**:
`npm run check` passed lint, strict typecheck, **251 tests, zero failures/skips**,
and build. Log: `work/native-live-check.log`. The six added cases cover native/
review refusal, expiry/clock rollback/selection invalidation, lesson/exact-body
ownership, pre-HTTP durable checks, closed-permit cancellation with late body
cleanup, strict report negatives, and the full native command/editor/collector
flow. An initial focused run exposed a collector path assumption; the collector
now scans the actual selected-root note folders, with read-only adapters.

The full native fixture uses generated OAuth/ID-token/protected records and SSE,
the actual controls, session lease, lesson engine, editor adapter and commands.
It proves unsaved editor capture, exact saves before HTTP, one validated insertion,
duplicate refusal, second-request refusal outside its explicit cancellation step,
automatic first-text cancellation, third-request refusal, fresh-service recovery
without resend and a redacted report. The real read-only CLI then audits generated
files in a fresh marked temporary vault, preserving an original binary file and
refusing malformed/private input. Synthetic Windows runtime metadata is explicit;
this is **not** a real Windows/account/Responses test. All generated scratch and
helper outputs were removed. No existing cloud vault or authentication was used.

The plugin display name is now **tutor**. The installed ID/package name, marker,
authentication locations, settings and historical records remain stable. No
schema/dependency/engine/runtime-target migration. Build outputs include the
existing scoped stylesheet. The owner reported **“Looks good”** for the 0.3.9
layout; that check is closed without a JSON report or another sign-in.

[The first Windows live check](PHASE3_NATIVE_LIVE.md) is ready under the dated
[admission decision](PHASE3_READINESS.md#bounded-live-check-admission--0310).
It allows one lesson, two explicit requests and an owned 15-minute permit. The
second response cancels automatically on text; Finish disconnects and checks
recovery. Its real result/rendering/usefulness remain pending. General tutoring
is blocked, and no completed Windows diagnostic/acceptance, performance work or
standalone GPT smoke was rerun. All 35 existing raw JSON archives are unchanged.


## Accepted returning identity and settings layout fix — 0.3.9

November 13, 2026 (America/New_York), Linux x64 **Node26.13.1/npm12.2.2**:
`npm run check` passed lint, strict typecheck, **245 tests, zero failures/skips**,
and build. Log: `work/settings-layout-check.log`. No dependencies, engines or
runtime targets changed. Completed identity commands remain available only for
historical 0.3.8 builds/tests; their strict evaluator/collector are unchanged.

The owner's screenshots reproduced a flex layout problem: long controls squeezed
descriptions and pushed buttons beyond the pane. The new scoped settings stylesheet
stacks descriptions above controls, wraps button groups and bounds dropdown/input
widths. A headless **Chromium154.0.8037.57** fixture rendered actual settings output
through the existing Obsidian stub with representative native flex CSS and generated
labels. It reproduced the pre-fix overflow, then passed **24 combinations**:
three saved/account/long-label states × widths **280/360/620/900 px** × normal/
enlarged text (**14/20 px**). All controls stayed within the pane, descriptions
retained width and controls sat below descriptions. Normal/narrow screenshots
were visually inspected. This is not the owner's actual Obsidian theme or Windows
runtime; the [three-step visual check](PHASE3_SETTINGS_LAYOUT.md) was prepared
at that milestone and is now accepted by owner report.
Ignored artifacts: `work/settings-layout-browser.json` and generated screenshots.

Build/deployment in a newly generated marked fixture copied byte-identical
`main.js`, `manifest.json` and `styles.css`, preserved existing local settings,
and refused a stylesheet symlink before overwriting any plugin files. Generated
scratch was removed; no existing cloud vault/authentication was accessed.
Log: `work/settings-layout-deploy.json`. No browser sign-in or model request ran.

The [original identity report](phase3-windows-native-identity-passed.json) is
accepted: **twelve checks recomputed from its strict raw report**, one returning
selected identity/client match, registration reuse, protected read-back,
ready eight-model catalog, one listener opened/closed, settled work and zero
inference. Exact marker and **2 original Learning files unchanged; 0 changed/
missing/added**. Observed `2026-11-14T03:01:28.599Z` (**November 13, 10:01 p.m.
New York**), plugin/helper0.3.8, helper **Node24.20.0**, embedded
**Node20.18.2/Electron34.2.0**, Chrome132.0.6834.196. Preserve those actual versions.
The original **4,007 bytes** are unchanged, SHA256
`78420a57a666016de071df7aa2d546661a555445b7457cbe282f6ed6aa2a2518`.
Exact evaluator equality, outer fields/counts and baseline→prepare→native report→
collector timestamp order were checked. Zero helper auth does not mean the plugin
made no authentication requests; it completed one explicit returning sign-in.

Only one registration was present, so the other-registration comparison is not
real multi-account preservation evidence. Included-use review was false both
before and after; no true-to-false invalidation was observed. This closes the
selected returning-identity check, not different-account/workspace switching,
simultaneous remote grants, crashes or live inference. All **34** earlier raw JSON
archives remain byte-identical; this report brings the total to **35**. No accepted
Windows check, Phase1/2 acceptance, performance work or GPT smoke was rerun.

## Accepted native unload and returning identity preparation — 0.3.8

November 13, 2026 (America/New_York), Linux x64 **Node26.13.1/npm12.2.2**:
`npm run check` passed lint, strict typecheck, **245 tests, zero failures/skips**,
and build. Seven new cases cover verified display metadata/invalid or spoofed
claims, distinct stable registration labels, unchanged other records, legacy
profile-free records, selected-identity refusal, native commands with a real Linux
loopback and no private report/settings fields, lost checkpoints on reload,
read-back revision/cancellation refusal, strict report negatives and the actual
read-only collector with generated Windows metadata/raw-byte preservation.
The focused auth/settings/identity run passed 46 tests before the full check.
Log: `work/native-identity-check.log`.
Dependencies/engines, Node24 helper/types and ES2022 plugin targets are unchanged.
No existing cloud vault/authentication was accessed; only new generated marked
fixtures and the owner's uploaded evidence. The [Windows identity check](PHASE3_NATIVE_IDENTITY.md)
was ready at this milestone; its result is now accepted in the 0.3.9 entry above.
No inference gate was promoted.

The [original Windows unload report](phase3-windows-native-unload-passed.json)
is accepted: all **eleven checks recomputed from its strict raw report**, including
pending consent at unload, native cancellation, one listener closed, work settled,
no exchange checkpoint and a separate untouched plugin instance. Exact marker and
**2 original Learning files unchanged; 0 changed/missing/added**, zero inference,
zero helper authentication requests. The plugin did start the official browser/
discovery flow; zero helper auth is not a claim of zero plugin network traffic.
Observed `2026-11-14T01:27:39.834Z` (**November 13, 8:27 p.m. New York**), helper/plugin0.3.7,
helper **Node24.20.0**, embedded **Node20.18.2/Electron34.2.0**, Chrome132.0.6834.196.
The original **5,411 bytes** are unchanged, SHA256
`ce4bce98e399f97e7bad8eee244c21820cefb5fa80e5c2a8b42e2dd289586fbd`.
Outer keys/counts/preservation and baseline→prepare→unload→cleanup→collection
order were checked. Cleanup timestamps differ by 6 ms, not a performance guarantee.
This closes same-renderer pending-consent disable/re-enable, not app exit/crash,
pending refresh/HTTP, account switching or inference. No rerun is requested.
All 33 previous JSON archives remain byte-identical; this brings the total to 34.
Preserve actual runtime evidence and the owner's preferred upgrade.

## Accepted Windows process ownership; pending-consent unload preparation — 0.3.7

November 13, 2026 (America/New_York), Linux x64 **Node26.13.1/npm12.2.2**:
`npm run check` passed lint, strict typecheck, **238 tests, zero failures/skips**,
and build. Six new cases cover bounded memory receipts, strict lifecycle evidence
evaluation, premature/private/stale/unfinished refusal, the real collector and
original-byte preservation, actual plugin disable/re-enable with a Linux loopback
socket, receipt-write failure without skipping cleanup, and unconfirmed listener
close that blocks reuse. The collector also preserves a reported unexpected
nonzero model count while failing the check. Synthetic Windows/runtime fields in
report tests are explicitly fixtures, not Windows evidence. Log:
`work/native-unload-check.log`. Version roots advance together to 0.3.7; dependency
graph/engines, Node24 helper/type target and ES2022 plugin target stay unchanged.
No existing cloud vault/authentication was used. No completed Windows check,
waived performance work or GPT smoke was rerun.

The [original Windows process-ownership report](phase3-windows-auth-concurrency-passed.json)
is accepted: ten checks true, three child processes and three generated token
responses, confirmed close/probe cleanup, no probe retained, zero real auth/model
requests, exact marker and **2 original Learning files unchanged; 0 changed/
missing/added**. Observed `2026-11-14T00:53:19.645Z` (**November 13, 7:53 p.m.
New York**), tool0.3.6/**Node24.20.0**. Original **1,487 bytes**, SHA256
`61b5ab44da7ddd12e454c460b2e1881e01e1e6e3ae5a3d9a0ea8d89760014407`.
Exact keys, expected source result flags/counts, preservation and timestamp order
were validated without replaying the diagnostic. Its timestamp is the start;
there is no recorded finish time/duration. File identities are omitted; do not
equate counts across reports. Preserve this actual runtime and the owner's
preferred Node26.13.1/npm12.2.2 upgrade. All 32 earlier JSON archives remain
byte-identical; the new archive brings the total to 33.

This closes generated-record Windows process ownership with actual DPAPI/ACLs,
not real-account simultaneous refresh, crash/power-loss recovery or Obsidian
unload. The separate [pending-consent unload check](PHASE3_NATIVE_UNLOAD.md) has
since passed; see the 0.3.8 evidence entry above. Its official browser/discovery
flow starts without completing consent. The plugin records only redacted memory receipts/counters;
the collector never authenticates or opens credentials. Live inference stays gated.

## Generated process ownership and accepted settings feedback — November 13

Linux x64 **Node26.13.1/npm12.2.2**: `npm run check` passed lint, strict typecheck,
**232 tests, zero failures/skips**, and build. Five new cases exercise the new
helper's full generated lifecycle across three actual Node child processes,
normal-auth-path/challenge refusal before decryption, retained probe on unknown
child cleanup even after a committed checkpoint, failed pre-HTTP cancellation
checkpoint without waiting forever, and Linux wrapper refusal with marked-root
byte preservation. Fixture AES/access policies do not certify Windows DPAPI/ACLs.
The helper imports explicit generated auth fixtures and never uses a real HTTP
transport. The production Windows child has no fixture-key/access-policy option.

The actual CLI produced an ignored `work/phase3-auth-concurrency-….json` report
on a newly created marked Linux fixture: `windows_protection_required`, exact
marker/absent selected-root preservation, zero real auth/model requests, no
probe allocation. A preliminary temporary fixture with an incorrect marker was
also refused before the helper ran; it was removed. No existing vault/auth store
was used. Full-check log: `work/auth-concurrency-check.log`. All 32 archived JSON
reports remain unchanged. Plugin/package0.3.6 and dependencies/engines are unchanged.

The [Windows check](PHASE3_AUTH_CONCURRENCY.md) subsequently passed, as recorded above.
It uses real DPAPI/ACLs and child processes with generated sessions/fake HTTP and
clock. Its result will not certify real-account simultaneous refresh, crash or
power-loss recovery, Obsidian pending-work unload or live Responses/teaching.

The owner separately reported **“It worked”** for the [0.3.6 settings feedback
check](PHASE3_SETTINGS_FEEDBACK.md). Accept the requested Load/reopen feedback
check as passed without a JSON report; do not infer unexercised cancellation or
unload. No settings/renewal/earlier Windows acceptance rerun is requested.

## Settings feedback and accepted native renewal — 0.3.6

November 13, 2026 (America/New_York), Linux x64 **Node26.13.1/npm12.2.2**:
`npm run check` passed lint, strict typecheck, **227 tests, zero failures/skips**,
and build. Three settings fixtures exercise actual button handlers with a DOM
stub: immediate pending feedback, duplicate suppression, completion/fixed failure/
cancellation, local save feedback, a stable status region, hide/reopen, unload
ignoring late updates, and Disconnect during the pre-auth vault-marker read.
That last case verifies no credential factory opens after cancellation. These
fixtures use generated/deferred operations. The separate owner-reported Windows
Load/reopen pass is now recorded above; it is not inferred from those fixtures.

The [owner's native renewal report](phase3-windows-native-renewal-passed.json)
was accepted separately: all eight checks recompute true, one successful Renew,
access not ready/due before and ready/not due afterward, eight visible models,
zero inference, exact marker and **2 original files unchanged; 0 changed/missing/
added**. Observed `2026-11-13T23:55:19.478Z` (6:55 p.m. New York). Original
**4732 bytes**, SHA256
`6d738f663622ae07e3b11e514d88830ac107c6daa11e333e4023b976a7f7df9c`.
Plugin/helper0.3.5; helper **Node24.20.0**, embedded Node20.18.2/Electron34.2.0/
Chrome132.0.6834.196. Node24 is admitted by the existing engines; do not relabel
this report as Node26 or change the owner's preferred upgrade. npm is not recorded.

Structure, recomputed checks, timestamps and preservation counts were validated
before archiving exact bytes. The helper made zero auth requests; the native
Renew performed authentication/catalog access. Original file identities are
omitted; do not connect counts to prior reports. This closes one-machine native
renewal/rotation, not newly issued ID-token evidence, account changes, multiple
Windows processes, pending-work unload or inference. No rerun is requested.
All 31 earlier JSON reports remain unchanged; this brings the archive to 32.

## Visible renewal time and bounded owner check — 0.3.5

November 13, 2026 (America/New_York), Linux x64 **Node26.13.1/npm12.2.2**:
`npm run check` passed lint, strict typecheck, **224 tests, zero failures/skips**,
and build. One new generated-session fixture checks both expiry and a later
server refresh boundary, the exact due transition, early local loads/early
refresh refusal with unchanged credential bytes and no extra HTTP, explicit
restore after restart, renewed timing and sign-out clearing it. The existing
report fixture now accepts matched 0.3.4/0.3.5 pairs, refuses mixed versions,
allows pre-checkpoint loads, refuses extra post-checkpoint loads and checks the
32-entry history limit. The filesystem collector fixture passes with helper0.3.5.

The derived renewal time appears only in the local settings summary, using the
PC's locale/time zone; the copied report shape remains unchanged. The
[instructions](PHASE3_NATIVE_RENEWAL.md) allow closing Obsidian before the
checkpoint and returning at the displayed time. Capture a fresh short baseline
then; preserve earlier files. No existing vault/credentials, Windows acceptance
or real auth/model requests were used for this milestone. All 31 raw reports and
dependency versions remain unchanged. Actual Windows rendering and renewal stay
unverified; no live gate is opened.

## Accepted Windows durability and new renewal collector — November 13

The [owner-returned v3 durability report](phase3-windows-direct-lessons-passed.json)
passes all seven expected helper checks, with five synthetic requests, zero
authentication/model requests and the exact disposable marker. **2 original
selected-root files unchanged; 0 changed/missing/added.** Observed
`2026-11-13T19:26:11.587Z` (2:26 p.m. New York), Windows Node26.13.1/helper0.3.4.
Original **2085 bytes**, SHA256
`ed97874a825500132c05cf3b2aeb5a98e62fe84d06b9153da559332d631d1da1`.
Structure, labels against the checked-in helper, counts/statuses/timestamps and
preservation consistency were validated; original bytes are archived unchanged.
The fixture root is outside the compared Learning root; zero added files applies
to that selected root. No file identity or relationship to older counts is inferred.
This check is closed. It does not certify an editor, real process crashes, token
renewal or real inference, and live readiness remains blocked.

The new [native renewal collector](PHASE3_NATIVE_RENEWAL.md) changes no production
auth/source behavior. **`npm run check` passed on Linux x64 Node26.13.1/npm12.2.2:
lint, strict typecheck, 223 tests, zero failures/skips, and build.** Two cases beyond
the 221-test application baseline cover fresh naturally-due status, exactly one
Renew, unchanged selected-context/action history, same instance/vault/runtime,
ready catalog afterward, early/historical/repeated checkpoint refusal, private
clipboard refusal without echo, and actual temporary-file byte preservation.
Windows/runtime/session metadata in these tests is explicitly synthetic; the
collector subprocess performs no authentication/network/model requests. The
owner's real renewal result remains pending. No old Windows diagnostic was rerun.
The raw 30 earlier reports, application source, manifest, lockfile/dependencies and
runtime targets remain unchanged; a package script exposes the new collector.

## Phase 3 direct durable lessons — 0.3.4

November 12, 2026 (America/New_York), Linux x64 **Node26.13.1/npm12.2.2**:
`npm run check` passed lint, strict typecheck, **221 tests, zero failures/skips**,
and build. Dependencies and Node24 helper/type/ES2022 plugin targets are unchanged.

Twelve cases beyond the 209-test native-auth baseline cover v3 exact editor input,
snapshot/event/intent persistence before synthetic HTTP, exact full-wire hashes,
bounded context/history, malformed private drafts/no automatic resend, cancellation
during an Intent write and after HTTP, native Disconnect waiting for that writer,
offline insertion recovery, edited-target/new-attempt follow-up ownership,
source/binding/schema tamper refusal, per-machine/
vault/registration/model binding, included-use review invalidation, and a new
filesystem-helper subprocess with original raw-byte preservation/unmarked refusal.
The first run found a test-helper LF-only answer replacement; the helper now
accepts CRLF and the exact-input/multi-turn case passes. No application data was
changed to obtain a pass.

The [new Windows durability helper](PHASE3_DIRECT_LESSONS.md) ran in the automated
Linux subprocess case against a newly created temporary marked vault. All seven
v3 checks passed with five synthetic streams, zero authentication/real model
requests and one binary Learning file preserved byte-for-byte. Temporary fixtures
were removed by their owning test. Existing cloud vault/authentication was not
used. This does not certify Windows, Obsidian editor behavior, actual process
crashes, renewal or real Responses. **The Windows result is now accepted above;
live inference stays blocked.** No accepted Phase1/2, waived performance, GPT smoke or OAuth diagnostic
was rerun. All 30 earlier tracked raw JSON reports remain unchanged.

## Node 26 and npm 12 compatibility

On November 12, 2026 (America/New_York), the owner reported upgrading Windows to
**Node v26.13.1 / npm 12.2.2** for security patches. Keep that upgrade. Isolated
copies of those exact versions passed **`npm run check` on Linux x64: lint,
strict typecheck, 153 tests, zero failures/skips, and build**. The managed cloud's
default Node v24.19.0/npm 11.9.0 installation was not replaced.

The isolated tools came from the official [Node release](https://nodejs.org/dist/v26.13.1/)
and [npm package metadata](https://registry.npmjs.org/npm/12.2.2). The Node archive
was checked against the release SHA-256 list and npm against its published SHA-512
integrity before extraction. Only package/root lock engine metadata changes to
`>=24 <25 || >=26 <27`; the pinned dependency graph and plugin bundle are unchanged.
Node 24 remains the helper/type compilation baseline; Obsidian's Electron runtime
is separate. This checks compatibility, not vulnerability remediation or Windows
acceptance. Historical Windows reports keep their actual Node 24 versions.
The [accepted generated-record store test](PHASE3_CREDENTIAL_STORE.md#accepted-windows-result)
now records Windows Node v26.13.1. It does not report npm version. No completed
acceptance, utility, DPAPI primitive, store or GPT smoke test is requested again.
Provider gates remain unverified.

## Phase 3 independent checks — live remains gated

Plugin 0.3.2, November 12, 2026 (America/New_York), Linux Node v24.19.0:
**`npm run check` passed lint, strict typecheck, 153 tests, zero failures/skips,
and build.** The reattached executor first restored the older checkout; Phase 3
was fetched in place without discarding work. The earlier 120-test 0.3.1 result
and source-only review remain dated evidence, not substitutes for this run.

New ownership/cancellation cases cover cancelled-before-start, cancellation during
synthetic version and schema utilities, pending native connection cleanup, native
settings Disconnect/unload/path changes, duplicate refusal, late initialize/account
replies and blocked reuse after unconfirmed cleanup. They assert dead owned PIDs,
removed scratch after confirmed exit, no next utility/app-server stage, no vault
mutation and no late modal. No shared-client logout or credential copy is added.
POSIX executable/symlink cases are explicitly skipped on Windows; synthetic Windows
package resolution does not establish official Windows execution/lifecycle.
Standalone terminal interruption remains separate from native-control coverage.

Diagnostic v2 adds four tests: exact-byte preservation with counts-only reports;
refusal of additions/changes/removals; invalid marker/hidden or escaping root
refusal before utilities; and combined utility/preservation results, including
independent utility failure. Its CLI accepts `--root Learning` (or this vault's
configured visible root), refuses output inside the vault or symlinked output,
and saves a fixed error rather than file contents if preservation cannot be
checked. Unlike the future lesson baseline, this diagnostic permits no added
learning files. The plugin bundle/version remain unchanged at 0.3.2.

The [real v2 Linux utility report](phase3-cloud-installation-preservation.json)
passed pinned 0.162.1, the same generated experimental schema and confirmed cleanup,
preserving all 65 files in the fresh restored-runtime fixture root. No new fixture
or vault writes were needed for this run. A
[short Windows installation-only check](PHASE3_WINDOWS_LAUNCHER_CHECK.md) now
[passed on one owner-reported machine](phase3-windows-installation-passed.json).
At `2026-11-12T17:54:39.202Z`, Windows x64/Node 24.20.0/tool 0.3.2 ran official
native CLI/package 0.162.1. Its generated schema hash and required method list
match the saved Linux report. Cleanup was confirmed, the exact marker checked,
and the 1 synthetic Learning file stayed unchanged (0 added/changed/missing).
No app-server connection/authentication/refresh/model request occurred. This
result is accepted without a rerun; it cannot establish Windows cancellation, Obsidian
controls, app-server startup/turn isolation or actual authentication lifecycle.

The uploaded JSON was validated against its fixed diagnostic fields and compared
with the saved Linux schema/method evidence, then archived byte-for-byte. Its
SHA-256 is `80b07ee6867c969707a1cf085ca4972507d39fc865164bd2778a0dc782c19f3a`.
No application source changed and no runtime test was rerun to accept this report.
The existing 137-test result above retains its date/scope; report/link/JSON checks
are the new validation. The [route revision](PHASE3_ROUTE_PROPOSAL.md) is now approved for implementation,
not a new authenticated provider result.

Existing coverage remains: default gate refusal; account/model/ordinary-usage and
candidate-config refusal; CLI/API/custom-route mismatches; bounded RPC parsing,
unknown tools, cancellation/partial drafts, EOF/signal cleanup; exact context
selection/hashes/budget/omissions; output validation; immutable v2 records; explicit
attempts and recovery without resending; byte baselines with addition/change/
removal/wrong-vault/symlink cases; and mock/foundation regressions.

The [fresh official utility diagnostic](phase3-cloud-preflight-0.3.2.json) passed
pinned version/experimental schema and cleanup without app-server/auth/refresh or
model requests. The [fresh disposable fixture run](phase3-cloud-fixtures-0.3.2.json)
passed three synthetic turns with 16 seeded prior v1 files preserved. On restore,
outer Learning and all prior Phase 3 fixture/plugin directories were absent;
October's 65-file checks remain historical. The new helper allocated
`GptIntegrationFixtures/e3247a40-7476-4cbe-9ac6-1bd75f93fc16`; outer preservation
covers 0 files. Only bundle/manifest were deployed and byte/hash compared after
exact-marker/real-path validation. No Obsidian desktop was opened.

The Phase 3 helper is independent of completed Windows acceptance:

```sh
npm run acceptance:phase3 -- /workspace/tutor-dev-vault-phase0
```

It validates the exact marker, allocates a fresh `GptIntegrationFixtures/<run-id>`,
uses a synthetic RPC factory (never Codex, network, authentication or inference),
and compares old files, exact snapshots, contexts, IDs/counts/statuses and output.
Reports are unique metadata-only JSON files under `work/`. `--audit ROOT` and
`--source-base64 ROOT` inspect saved GPT records read-only and preserve all root
paths/hashes. The latter compares copied source without answer normalization.
No raw snapshot/model text or assertion diffs enter reports.

`--baseline ROOT` saves immutable path/length/SHA-256 metadata outside the vault;
`--compare ROOT work/phase3-baseline-<id>.json` compares it after the future manual
flow. These are bounded byte reads (16,384 entries, 16 MiB/file, 128 MiB total;
all provisional), not the older UTF-8 fingerprint helper. New files are allowed;
old changed/missing files fail. Disable/re-enable the plugin around capture to
start a new writer segment, and use only a new lesson. The read-only audit's own
before/after assertion cannot substitute for that pre-flow baseline.

The actual installed Linux CLI passed the new
[version/experimental-schema diagnostic](phase3-cloud-preflight.json), including
scratch cleanup. The [gated connection diagnostic](phase3-cloud-connection-blocked.json)
returned `startup_isolation_unverified` with exit 1, before app-server/auth/refresh;
both sent zero model requests. A [baseline CLI roundtrip](phase3-cloud-baseline-compare.json)
preserved all 65 existing synthetic fixture files (0 added; no manual flow ran).
Native settings expose the same preflight. See [launcher details](PHASE3_LAUNCHER.md).

The saved [cloud fixture report](phase3-cloud-fixtures.json) passed: zero model
requests, three synthetic turns and preservation of 16 prior fixture files. Outer
`Learning` was absent, so that outer comparison covers 0 files; the nonempty v1
compatibility check is explicitly inside the isolated root. The native
[read-only audit](phase3-cloud-audit.json) and [source check](phase3-cloud-source.json)
passed, preserving 65 files. Source input came from saved synthetic bytes, not a
real Windows clipboard or unsaved editor. Exact-marker deployment and independent
bundle/manifest byte/hash comparison passed in the separate cloud test vault;
Obsidian was not opened here.

These results do not close [real provider/desktop gates](PHASE3_READINESS.md).
No completed Windows Phase 1/2 acceptance, waived performance routine, benchmark
command or standalone GPT smoke test was rerun. Actual subscription failures remain
unverified; never deliberately exhaust an account. The
[short future Windows plugin check](PHASE3_WINDOWS_ACCEPTANCE.md) is prepared but
unrun. The installation-only Windows diagnostic passed independently;
no repeated Windows utility/acceptance or new live interaction is requested while startup is blocked.
Historical checks below retain their original evidence boundaries.

## New primary-route protection checks

The owner approved the alternative route; [the new local check](PHASE3_LOCAL_PROTECTION.md)
uses generated bytes and Windows DPAPI, never existing OAuth credentials. Seven
new automated tests bring the total to 144 with zero failures/skips. They cover
private pipes instead of argv, strict bounds/encoding, raw-error redaction,
timeout/cancellation, refusal after uncertain cleanup, overlap/symlink refusal,
owned ciphertext scratch cleanup and refusal to count timeout as tamper rejection.
The explicit fixture cipher is AES-GCM, not a claim of Windows DPAPI execution.

[The real cloud wrapper](phase3-cloud-protection-blocked.json) returned expected
`windows_protection_required`, exit 1, after exact-marker validation and before
Windows protection/probe-directory creation. No real credentials or OpenAI/model
requests occurred. Current plugin main/manifest hashes are unchanged from 0.3.2.
At that primitive milestone the Windows generated-data result was pending.
The primitive and store results are now accepted below; actual renewal/identity,
OAuth, direct inference, new records and desktop remain unverified.

## Encrypted store candidate and accepted Windows primitive

The [owner's Windows primitive report](phase3-windows-protection-passed.json)
passes roundtrip, tamper/wrong-entropy refusal, ciphertext-only storage and
cleanup, preserving 1 Learning file at `2026-11-12T18:39:18.839Z`. It accessed no
real credentials and sent no authentication/OpenAI/model requests. Its SHA-256 is
`87c7d0ba365df4fb22b047e04e29dd0a581c38f947d0c7f3787fd2b299b5b787`.
No primitive or earlier Windows acceptance rerun is requested.

The [new store candidate/check](PHASE3_CREDENTIAL_STORE.md) adds nine tests,
bringing the full suite to 153 passed, zero failed/skipped, plus lint/typecheck/build.
They exercise encrypted bytes/reopen, context binding, private ACL transport,
lease-held callbacks, stale CAS/locks, replacement faults, plaintext/alias/size
refusal and captured-root immutability. Fixtures do not attest Windows ACLs or
real token renewal. [The cloud wrapper](phase3-cloud-store-blocked.json) refuses
Linux before allocation. The Windows generated-record report is now accepted
below; actual multi-process renewal/OAuth/desktop acceptance remain unverified.
A generic preservation-report label now says diagnostic operation instead of
installation utilities; historical raw report strings/bytes remain untouched.

## Accepted Windows encrypted-store result

The [owner-returned report](phase3-windows-store-passed.json) at
`2026-11-12T19:32:23.420Z` passed on Windows/Node v26.13.1, tool 0.3.2, native
DPAPI/current-user owner-only ACL backend. All 15 result booleans are true:
permissions, encrypted save/reopen, replacement, stale/competing store refusal,
injected pre/post-replace recovery, scope/tamper refusal, deletion, stable host
metadata, no pending files and cleanup. Exact marker verified; 1 Learning file
unchanged with 0 additions/changes/removals. No real credentials, authentication,
OpenAI or model requests occurred; live readiness remains blocked.

The uploaded report was checked against its schema/fixed fields and the helper's
result keys. Preservation counts/root/marker match the earlier Windows primitive
report. Archived bytes are exact; SHA-256:
`ed1d9da939b2b3bbbe284c4e63f3e387d2f58a7be5d288ae8ac095e71e940c94`.
Report acceptance alone changes documentation/evidence; application checks were
run for the new offline OAuth source below. No completed Windows test is rerun.
Two store instances in one process do not certify actual multi-process token
rotation, OAuth, crash/power-loss recovery or Obsidian lifecycle. None is claimed.

## Native authentication and protected request binding — current milestone

Plugin 0.3.3: Linux Node **26.13.1/npm 12.2.2**, lint/strict typecheck/**209 tests**/
build pass, zero failures/skips. Ten new cases cover protected catalog/revision/
lease binding without credential exposure, private cancelled drafts, native HTTPS
TLS/destination/header/body/late-result handling, explicit session/model selection,
no implicit restore, pending consent/late factories, real fixture loopback cleanup
on plugin unload, and strict redacted-report/clipboard/byte-preservation handling.
No actual credential/OpenAI access or existing vault write occurred. The report
helper's Windows/Electron metadata is explicitly synthetic fixture input.

The [Windows native auth report](phase3-windows-native-auth-passed.json) passed at
`2026-11-12T23:42:21.591Z`, helper Node 26.13.1/plugin 0.3.3. Its ten checks
recompute true: zero-inference pending consent cancellation, sign-in/catalog/model
choice, Disconnect, separate-instance restore/Connect and sign-out with confirmed
revocation. One original Learning file unchanged, none changed/missing, one added
(identity omitted). No busy/cleanup/last-failure/dropped-observation indicators.
Obsidian reported embedded Node 20.18.2/Electron 34.2.0/Chrome 132.0.6834.196;
these are separate from the owner's installed toolchain. The raw 5,528 bytes have
SHA-256 `1e84e1101d21d8c6353a2707cfb3038bdc1e6f063d2f8edbd80f4c6ed5df3242`.

The [check is accepted](PHASE3_NATIVE_AUTH.md), with no rerun. The initial
checkpoint clipboard overwrite was resolved by the owner; copy-order guidance is
corrected. Acceptance validated schema/result/timestamps/counts/hash and updated
docs only, preserving the prior 209-test application baseline without rerunning
it. V3 lessons/v2 contexts, real renewal, account identity continuity, Windows
multi-process/pending-unload behavior and direct inference remain unverified/gated.

## Direct subscription requests and included-use review — prior milestone

Full Linux x64 Node **26.13.1 / npm 12.2.2**: `npm run check` passed lint, strict
typecheck, **199 tests with zero failures/skips**, and build. Twelve new tests cover
the [direct request/stream boundary](PHASE3_RESPONSES.md): exact supported wire
bytes/hash/restoration and no legacy conversion; default gate refusal before HTTP;
UTF-8/chunk and LF/CRLF/CR decoding; strict completion/item/model/text agreement;
reasoning exclusion; quota/admission errors and private partial drafts; unexpected
tools/unsafe output; byte/event limits; header/idle/overall deadlines, including
continued keepalives; late arrivals, cancellation, draft-write failure and
concurrent-request refusal. All bearer strings/HTTP responses were generated
fixtures. No real inference, auth renewal or Windows/plugin acceptance ran.

The [billing-control investigation](PHASE3_INCLUDED_USAGE.md) distinguishes
documented provider behavior from the owner's reported configuration. The owner
confirmed personal Go/Plus/Pro, Tutor limit 100%, app credit use off. No settings
were changed, credentials read, or account exhaustion test requested. This
supersedes the earlier missing-contract claim for that configuration; it does
not verify real desktop behavior or unfinished durable/inference integration. Existing
accepted report bytes remain unchanged and all passed diagnostics stay closed.

## Subscription OAuth authentication boundary — prior application baseline

Full Linux x64 Node **26.13.1 / npm 12.2.2**: `npm run check` passes lint,
strict typecheck, **187 tests, zero failures/skips**, and build. The original 23
cases cover signed JWT claims/keys/grants, bounded official HTTP/discovery/JWKS,
loopback ownership, selected registrations, refresh rotation/checkpoints, late
cancellation, local/remote sign-out and helper redaction/ownership. A real separate
synthetic process refuses refresh while the lease is held. Fixture cryptography,
HTTP and generated RSA tokens do not certify real OAuth or Windows concurrency.
The test bundler keeps esbuild external for the contender build; Node 24 targets
and ES2022 plugin output remain unchanged.

Five catalog follow-up cases reproduce a rich response beyond the old 256 KiB
budget, accept a 2 MiB catalog only within the new cap, retain the smaller limit
for every auth endpoint, distinguish header/body refusal without remote text,
cover timeout/cancelled bodies and retain failure diagnostics through sign-out.
Saved-registration reauthorization uses a new browser flow, with no refresh or
hidden retry. No provider requests run in these fixtures.

The [real Linux wrapper](phase3-cloud-consent-blocked.json) refuses
`windows_protection_required` before credential/browser/OpenAI access. Exact
marker and absent Learning root (0 files) are preserved. No completed Windows
diagnostic/acceptance, performance work or GPT smoke test was repeated.

## Accepted Windows consent/catalog report — prior evidence milestone

The [schema-2 report](phase3-windows-consent-catalog-passed.json) passes, observed
`2026-11-12T20:50:36.172Z` on Windows Node 26.13.1/tool 0.3.2. The exact uploaded
1,437 bytes are archived unchanged; SHA-256:
`784c4107b2448abb1b0bee350a573b790da718ea5d02ab544f4b27cc170fd3a9`.
Consent/ID-token/grant validation, protected read-back, authenticated catalog,
Disconnect preservation, local sign-out, confirmed revocation and cleanup all
passed. The catalog has 8 visible models and returned HTTP 200 with 655,729 decoded
bytes, no Content-Length and no size refusal. It is larger than the old 256 KiB
limit and within the separate 2 MiB cap. All failure fields are null.

Exact marker and one Learning file were preserved, with 0 added/changed/missing.
Inference is zero and readiness remains blocked. The helper signed out its
selected registration. Its redacted report does not attest identity continuity
between runs, restart recovery, real renewal, multiple Windows processes,
account/workspace switching, actual login cancellation or Obsidian controls.

The [consent/catalog check is accepted](PHASE3_WINDOWS_CONSENT_CHECK.md); no rerun
or additional owner action is requested. This milestone changes only documentation
and archived evidence: uploaded schema/fixed fields and status/count relationships,
exact bytes/SHA-256, Markdown targets, JSON reports, package metadata and unchanged
earlier report bytes were checked. The unchanged 187-test application baseline
above was not rerun. No real credentials, OpenAI requests or vault writes ran in
cloud. Catalog success cannot clear included-only usage enforcement.

### Retained earlier failure

The [raw schema-1 report](phase3-windows-consent-catalog-blocked.json) is archived
unchanged (1,245 bytes), observed `2026-11-12T20:31:40.835Z`, Windows Node 26.13.1,
tool 0.3.2. SHA-256:
`b6e9551150def9d2b051ec7c629ec779ea97c25d40eaf698819cfae0822277b5`.
It passes consent/ID-token/grant validation, protected read-back, local sign-out,
confirmed remote revocation and cleanup. Exact marker and one Learning file were
preserved, with no added/changed/missing files. Inference is zero; readiness is
blocked. Overall `passed: false` is retained.

`oauth_http_response_bounds` occurred at catalog access. The report cannot
distinguish invalid/oversized Content-Length from streamed-body overflow or give
actual response size/status. Its zero visible-model count means the catalog was
not read; Disconnect preservation was not reached. These are not failed model
eligibility or session-preservation assertions.

The successful retry establishes its observed catalog size; it cannot reconstruct
the exact body/status/failing guard in the first run. V2 checks Disconnect before
the catalog and retains fixed HTTP stage/size diagnostics. Auth stays bounded to
256 KiB, catalog to a provisional 2 MiB. Unread model count is null; original and
cleanup failures are separate. Neither run performs inference or forced refresh.

Commands used the isolated npm-12 bin directory before the isolated Node-26 bin
directory in PATH, so nested `npm run` scripts also used npm 12.2.2. A first
contender test exposed bundled-esbuild loading, fixed by the external declaration;
the final suite above passes. Actual renewal, multiple Windows processes and
desktop evidence remain unverified; the returned consent/sign-out report has the
narrower scope above. See [the contract](PHASE3_OAUTH.md) for all bounds.

## Offline subscription OAuth protocol — prior milestone

The [new module](PHASE3_OAUTH.md) adds six security-boundary tests: fresh
PKCE/state/nonce and exact public-client forms; selected registration capture;
wrong state/client, duplicate/error/replayed callback refusal; cancellation,
expiry/clock rollback and late exchange refusal; canonical loopback/host checks;
and renewal/revocation forms. Full `npm run check` on isolated Linux x64
Node v26.13.1/npm 12.2.2 passed lint, strict typecheck, **159 tests**, zero
failures/skips and build. The new tests use no listener/browser/network or real
credentials. ID-token validation, actual renewal and desktop/live gates remain
unverified. Bundle/manifest are byte-identical to deployed 0.3.2.

## Phase 2 checks

Current 0.2.1 cloud check: lint, strict typecheck, **61 tests with zero failures/
skips**, and build passed on Linux Node v24.19.0. All earlier foundation/lesson
cases remain. New dialog tests cover paired multi-turn responses, exact Markdown/
math/code/CRLF strings, status-only progress, duplicate-submit feedback, distinct
exercise identities, earlier-answer edits/reverts, finite responses and recovery
preserving an already typed next answer. These are core/source/mock checks.

`npm run acceptance:phase2 -- VAULT` validates the exact disposable marker,
allocates a fresh root, exercises two dialog turns for each subject plus
cancellation/restart, and compares original paths/SHA-256. A synthetic prior
foundation installation's 21 files and effective source-linked evidence remain
unchanged. Native `--audit` passed against both legacy and new dialog cloud roots;
base64 source mode passed on the new dialog. Reports identify their tool version
and lesson format. See [the contract](PHASE2_LESSONS.md) and
[raw current cloud report](phase2-cloud-acceptance.json).

The [owner-supplied Windows audit](phase2-windows-acceptance.json) at
`2026-10-18T01:00:19.671Z` (October 17, 9 p.m. EDT) passed its two groups:
lesson IDs/counts/lifecycle/snapshots/output and preservation of 160 existing files.
It reports Windows/Node v24.20.0 and three completed sessions covering both subjects,
pause/cancel history and a three-attempt session. The owner also supplied UI
feedback. The report has no plugin-version field; it does not establish the later
0.2.1 layout.

The [subsequent Windows report](phase2-windows-dialog-acceptance.json), tool 0.2.1,
observed at `2026-10-18T01:33:17.396Z`, reports `passed: false`. Its only group
failed on an exact submitted-input hash mismatch before result rows/preservation
checks; it identifies neither the lesson nor the changed region. The owner now
finds mock functionality satisfactory and suggests future heading-based threads.
That observation does not override the failed audit or independently certify
math rendering. At that point only a corrected read-only audit was requested;
its passing result below now closes the discrepancy without another checklist.

For this diagnostic/planning milestone, `npm run check` again passed lint,
strict typecheck, **60 tests, zero failures/skips**, and build on Linux Node
v24.19.0. The acceptance regression now verifies that mismatched earlier answers
identify the correct completed session/turn without learner text; line-ending-only
changes remain failures; both successful and failed audits leave every file
unchanged. Reports add `auditDiagnosticVersion: 1` and a structured `auditIssue`
on this failure. No plugin behavior/schema changes or live requests were made.
The native CLI also passed saved dialog/legacy read-only audits, preserving 175/
131 files. A synthetic clipboard-only mismatch exited 1 as expected and serialized
the correct prior-turn `auditIssue` without answer text/ANSI; independent path/
SHA-256 comparison confirmed all 175 saved dialog files stayed unchanged. This
checks diagnostic plumbing, not the cause of the supplied Windows failure.

The [returned Windows v1 diagnostic](phase2-windows-audit-diagnostic.json), observed
at `2026-10-18T01:47:06.859Z`, fails on saved completed legacy session
`e1195744-37e5-4016-bc50-82e9cbda491e`: unchanged exercise, changed answer beyond
line endings. The earlier passing report records three attempts. No latest-versus-
historical flag/result rows/preservation check is present in this failure report.

A new regression creates valid legacy history: submit, explicitly repeat the same
answer, revise the shared answer and submit a third attempt, then complete. It
failed before the fix with the exact diagnostic shape. The bug was comparing an
older snapshot with the latest mutable region. Audit v2 checks historical legacy
snapshot/event integrity, explicit successor lineage and applicable tutor blocks,
while keeping latest-answer and dialog-region comparisons exact. Reports count
historical attempts/differences and identify the latest snapshot on a real mismatch.
The regression passes and still rejects edited historical replies and unexpected
latest-answer edits. It verifies read-only behavior. `npm run check` passed lint,
strict typecheck, **61 tests, zero failures/skips**, and build on Linux Node
v24.19.0. Native v2 dialog/legacy read-only audits passed, preserving 175/131 files.
The actual corrected Windows result below now passes. Neither the original data
nor the reports were rewritten to obtain a pass. No plugin/schema change or live call.

The [final owner-supplied Windows report](phase2-windows-dialog-passed.json),
observed at `2026-10-18T01:56:08.375Z` (October 17, 9:56 p.m. EDT), reports
Windows/Node v24.20.0, tool 0.2.1, audit diagnostic v2, `--audit`, `passed: true`.
Both groups pass: saved IDs/counts/lifecycle/snapshot hashes/output and preservation
of **215** existing files. Four completed/inserted sessions include the new
statistics Markdown dialog with two submissions/turns, both legacy language
sessions (one with cancellation; one with three attempts/two historical input
differences), and the legacy statistics session with pause history. All three
earlier baseline IDs remain present. This resolves the audit discrepancy and
closes bounded Phase 2 acceptance with documented deferrals. All copied-buffer
flags are false; saved-data results do not independently prove unsaved editor
capture or math rendering. No further Windows checks are requested.

This closeout changes only documentation/raw evidence. Validation checks the
uploaded bytes, JSON structure/results, baseline/new session IDs/counts/statuses,
documentation links and whitespace. Application checks are not rerun without a
source change; the latest application result remains 61 passing tests, lint,
strict typecheck and build.

Limits stay provisional; performance review was waived, provider
gates and sync/locks remain unverified. Do not repeat Phase 1 Windows acceptance,
benchmarks or the passed GPT smoke test. Historical results below are retained.
The proposed [Phase 3 acceptance](PHASE3_PLAN.md) is planning, not executed evidence.

## Phase 1 checks

Use Node 24 from the checkout root:

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm run check
npm run fixtures:test-vault
npm run deploy:test-vault
npm run benchmark
```

On October 11, 2026 (America/New_York), lint, strict typecheck, build and 32
application cases passed with zero failures/skips. Recovery tests inject six
distinct interrupted-write stages. Core tests cover author-preserving YAML,
unsaved buffers through a mock adapter, renames/copied IDs, unknown versions,
references/rubrics, lineage, conflict retention, writer/sync copies, cache failure/
deletion, bounds and deterministic targeted/full replay. Node's runner uses
`--test-isolation=none` so actual cases are reported in this managed runtime.

On October 17, 2026 (UTC), `npm run check` passed again on Linux Node v24.19.0:
lint, strict typecheck, **34 tests with zero failures/skips**, and build. This
includes the original 32 application cases plus two test-runner regressions for
Windows/POSIX path separators and filenames with spaces. The runner now uses
native path operations to locate compiled tests under `work/tests`, replacing a
forward-slash-only substitution that failed in the user's Windows step 4.
Windows path behavior is simulated through `node:path.win32`; an actual Windows
rerun was pending at that fix; the owner subsequently reported steps 1–9 passed.
No live provider test was run.

Later on October 17, 2026 (America/New_York), the owner reported Windows steps
1–9 without issues, supplying a new session/target pair and one `331 MB` reading
for the 10,000-event Obsidian root. Treat these as owner observations; no complete
measurement series, baseline or full app-performance pass was supplied. The
owner authorized automating or skipping the remaining work. Manual Task Manager/
stopwatch/per-limit worksheets are waived; app performance and numeric review
stay unverified/provisional.

`npm run acceptance:test-vault -- VAULT` now checks the existing fixture evidence
and cache without writing under `Learning`, exercises conflicts/rejections in a
fresh isolated root, and produces a unique JSON report with explicit skipped/
unverified gates. Targeted modes check copied session Source YAML, authored
markers, cache presence and actual export paths. See the revised
[Windows commands](PHASE1_WINDOWS_ACCEPTANCE.md#11-replace-the-remaining-checks-with-one-terminal-command).

Current cloud verification: lint, strict typecheck, **38 tests with zero failures/
skips**, and build passed. Four acceptance-tool tests cover read-only behavior,
actual conflict/rejection assertions, automatic ID/status/snapshot matching,
copied-session validation, renamed authored notes and snapshot-only export parts.
CLI source/audit/cache/export modes and two complete runs passed against new
fixtures inside the marked vault. File-path/SHA-256 comparisons confirmed every
existing `Learning` file and every audited fixture file stayed unchanged; the
unmarked checkout was refused. The Windows run was pending at this point. The
existing scale report was included, without rerunning the benchmark or GPT.

The owner subsequently supplied the [passing Windows report](phase1-windows-acceptance.json)
observed October 17, 2026 at 4:31 p.m. EDT (`2026-10-17T20:31:22.219Z`). On
Windows x64/Node v24.20.0, all three groups passed: existing fixture audit,
existing rebuilt cache and isolated filesystem acceptance. This verifies the
default helper on Windows; it does not separately validate every targeted mode
or clipboard loop. The report's benchmark attachment is `NOT_AVAILABLE` because
the stored report or referenced fixtures were missing. Step 9 remains an owner
report without archived Windows numbers; no benchmark rerun is requested.
`passed: true` covers only the executed automated groups. The requested bounded
Phase 1 verification is complete with its documented deferrals and provisional
limits. This documentation-only update validated JSON contents, local links and
whitespace; application checks were not rerun without a source change.

The marker-guarded fixture/deployment helpers passed and repeated initialization
preserved existing fixture data. Cloud 10k/100k fixture results are in
[phase1-cloud-scale.json](phase1-cloud-scale.json), with measurement limitations
and provisional limits in [PHASE1_FOUNDATION.md](PHASE1_FOUNDATION.md). A
concentrated 10k target additionally verifies bounded recent-window retrieval.
No Linux desktop acceptance is implied by Node core measurements.

Windows load/unload/restart and positive UI/storage flow are now **owner-reported
pass**. Actual unsaved/owned-write paths, open-dialog unload and sync/locks remain
unverified. Obsidian memory/startup/retrieval and numeric limit review are
**waived/deferred**, rather than passing. Use
[PHASE1_WINDOWS_ACCEPTANCE.md](PHASE1_WINDOWS_ACCEPTANCE.md). No Windows GPT
smoke-test rerun is required; no live provider ran during implementation.

## Reproduce the checks

From `/workspace/tutor`:

```sh
bash tools/phase0/install-tools.sh
bash tools/phase0/validate.sh
node tools/phase0/prepare-test-vault.mjs
```

The first command installs exact research-tool versions outside the checkout in
`/workspace/.tutor-phase0-tools`. No application dependencies or lockfile are
created by these Phase 0 installers; Phase 1 now has its own locked dependencies.
The validator compiles the historical design interfaces and a usage probe against
Obsidian 1.11.4's public types, then runs Node HTTP contract tests.
It also runs 44 Codex protocol/safety/filesystem fixtures; these exercise refusal
of API authentication, unknown/exhausted included allowance, changed models/routes,
unexpected tools, invalid output, cancellation races, timeouts, redaction and
scratch cleanup. Filesystem failures are injected to verify safe stage/code
reporting and preservation of completed results. Diagnostic fixtures verify that
existing files are preserved and no client/model requests occur. They do not
authenticate or call a real model; injected failures do not reproduce Windows locks.

The HTTP tests use an in-process local fixture shaped like Ollama's documented
API. They exercise streaming, UTF-8/chunk boundaries, structured answer checking,
provider errors, incomplete responses, cancellation and refusal of remote model
metadata. They are not real model
inference or a functional Obsidian lesson. Servers close after tests.

The vault preparer only accepts a fresh path or a directory carrying its exact
marker. It preserves existing marked files and refuses an arbitrary existing
directory. The default is `/workspace/tutor-dev-vault-phase0`, separate from the
checkout and any primary vault. No plugin is installed in it during Phase 0.

## Required GPT subscription probe

See [official-interface findings and the smallest local test](GPT_SUBSCRIPTION_FEASIBILITY.md).
On October 11, 2026 UTC, the public CLI 0.162.1 reported cached ChatGPT login,
but real app-server startup failed with `runtime_read_only` before initialization.
Tutoring, structured output, streaming and cancellation remain unrun against GPT.
The [sanitized result](gpt-subscription-probe-result.json) records each stage.

For cloud tooling reproduction, `bash tools/phase0/install-codex.sh` installs the
pinned official CLI outside the checkout. Installation does not sign in or make
inference requests. The validator does not run the live probe automatically.

Latest full validation: strict compile passed; 10 HTTP fixtures and 44 Codex
fixtures passed, with 0 failures/skips. Desktop/live checks remain separate gates.

The overseer's Windows run used Node v24.20.0 and PowerShell and returned the
old ambiguous `report_write_failed` message. Probe 0.0.2 adds a filesystem-only
`--diagnose` mode. Its real Linux check passed. The user returned a Windows x64
Node v24.20.0 result observed at `2026-10-11T18:25:28.056Z`: all five filesystem
checks passed, with no Codex startup/authentication, credential reads or model
requests. The subsequent user-reported Windows status-only result at
`2026-10-11T18:29:33.243Z` passed with CLI 0.162.1: ChatGPT authentication,
app-server protocol, subscription account (plan type unknown), included usage
permission, authenticated model catalog selection and cleanup. It returned
`metadata_only`; tutoring, streaming, assessment and cancellation remain unrun.
The next check is the documented local live probe.
Use the [Windows diagnostic instructions](GPT_SUBSCRIPTION_FEASIBILITY.md#windows-failure-diagnose-before-another-live-run)
before repeating a live run. The named diagnostic report is not created;
sanitized JSON is printed to the terminal.

## Optional real Ollama probe

This optional probe does not validate the required GPT subscription path. That
path needs official-client authentication, a real tutoring turn, structured
assessment, integration controls, cancellation and quota/billing behavior checks.

Once a local Ollama service and a suitable model are installed:

```sh
node tools/phase0/ollama-live-probe.mjs --model YOUR_INSTALLED_MODEL
```

The script only accepts a loopback service and an explicitly selected model;
it checks model metadata for local weights and rejects remote-model metadata. It
does not pull models, sign in, start a service or call a cloud endpoint. It tests
a real streaming instructional turn and schema-constrained arithmetic output.
Pass status requires provider completion and a validated answer. A missing service
or missing model exits nonzero. This script was not run successfully in Phase 0.

## Desktop acceptance still required

Open the disposable vault in Obsidian on Windows; Linux acceptance is deferred. Phase 1 must test
actual plugin load/unload and restart. Phase 2 must test live editor edits, explicit
submission, interrupted streaming, closed-note updates and resuming sessions.
Phase 7 must test generated `.base` files with Bases enabled and disabled.

## Application test plan

- Core: runtime schema rejection, reference integrity, graph cycles, deterministic
  replay, assistance/confidence eligibility and rubric versioning.
- Storage: repeated imports, same-ID conflicts, torn writes, recovery, renames,
  copied IDs, malformed YAML, unknown schema versions and sync conflicts.
- Sessions: submit races, edited assessed responses, unsaved buffers, provider
  failures, interrupted turns and resume after restart.
- Providers: contract tests plus explicit optional real integrations; never equate
  a mock result with account authorization or teaching quality.
- Learning quality: fixed statistics/language response sets reviewed against
  rubrics; assess false mastery and assisted versus independent performance.

Use the selected runner's actual counts/exit status. Disabled/skipped/live-unrun
checks remain distinct from passing deterministic tests.

Probe 0.0.3 regression checks additionally accept normal user-message lifecycle
notifications and preserve rejection/redaction of command and unknown item types.
The user-reported Windows live run of 0.0.2 stopped with `unexpected_tool_attempt`;
its missing item-type diagnostics prevent confirming which event triggered it.
See the handoff and saved sanitized report. No live acceptance pass is claimed.

## Verified Windows live smoke test

The user-supplied sanitized report observed at `2026-10-11T18:35:05.679Z`
passed with probe 0.0.3, official CLI 0.162.1, Node v24.20.0 and Windows x64.
All nine checks passed: ChatGPT authentication, app-server protocol, subscription
account, included usage permission, authenticated catalog model selection,
tutoring, streaming, structured assessment and cancellation. The selected model
was `gpt-6.1-sol`; plan type remained unknown. The tutoring response had 135
characters and one practice question, with 36 text-delta events. Assessment JSON
passed schema and known arithmetic-answer validation. Interruption was acknowledged
and ended with terminal status `interrupted`. Cleanup passed; zero tools/rejected
items, credential copies, purchases/resets or provider/paid API fallback were
reported. See [the passing sanitized report](gpt-subscription-windows-live-passed.json).

This demonstrates the bounded primary subscription transport on this Windows
account/runtime, not general teaching or grading quality, production isolation,
quota exhaustion behavior, Linux desktop behavior, shared connect/disconnect
semantics or approval under current non-coding product-use terms. No further live
rerun is needed for this smoke-test gate. A–H and the bounded storage-only Phase 1
implementation were subsequently authorized. Current terms, authentication
lifecycle and production isolation remain unverified.

## Growth and context-selection acceptance

The owner requires bounded files and responsive retrieval as the learning vault
grows. Before accepting the storage/context implementation, test segment and
session rollover, oversize handling without silent truncation, incremental/full
replay equivalence, source-revision cache invalidation and bounded graph expansion.
Use synthetic catalogs/history at increasing sizes (proposed starting fixtures:
10,000 and 100,000 events), measuring Windows memory, cold/warm startup and targeted
retrieval. Choose actual limits/latency targets from measured results. Verify
ordinary interactions do not scan/send all history, and deleting derived caches
preserves authoritative evidence. No scale result is claimed yet.

## Phase 5B durable planning — 0.5.1

Lint and strict typecheck pass. The full generated run exercised **539 tests**:
**537 passed**, with two existing auth fixtures failing at `oauth_http_timeout`.
Both passed unchanged in the isolated follow-up (**2/2**, no skips); all **23 new
planning tests passed in the full run**. No timeout, validator or test was relaxed.
Build passes at0.5.1. Logs: `work/phase5b-check.log`,
`work/phase5b-timing-recheck.log`, `work/phase5b-build.log`. This is an aggregate
539-case pass with the initial timing failures retained, not a clean single-run claim.

[Contract and coverage](PHASE5B_DURABLE_PLANNING.md). Preservation audit passes252
unchanged baseline non-Markdown files,205 source/test/tooling files and41 archived
reports. No Windows/auth acceptance or real model request was repeated.

## Phase 5C native study areas — 0.5.2

Lint and strict typecheck pass. The full generated run exercised **554 tests**:
**553 passed**, with one existing Phase 3 UTF-8 subprocess fixture failing at its
one-second `timeout`. It passed unchanged on isolated recheck (**1/1**, 105 ms).
All **15 new tests passed in the full run** and in the focused run. No timeout,
validator or old test was relaxed. Build passes at **0.5.2**. This is an aggregate
554-case pass across the full run and targeted recheck, not a clean single-run claim.
Logs: `work/phase5c-check.log`, `work/phase5c-targeted.log`,
`work/phase5c-timing-recheck.log`, `work/phase5c-build.log`.

[Contract and coverage](PHASE5C_NATIVE_STUDY_AREAS.md). The preservation/link audit
passes 272 unchanged baseline non-Markdown files, 226 source/test/tooling files and
all 41 archived reports, plus the original specification and protected branch tips.
The [new Windows outline check](PHASE5C_WINDOWS_OUTLINE_CHECK.md) is prepared and
unrun; no previous Windows acceptance was repeated or promoted to broader scope.
