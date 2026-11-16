# Phase 5 native goals and planning implemented; focused check pending

Updated November 15, 2026 (America/New_York). Read `AGENTS.md`, [PRD](PRD.md),
[Phase 5 plan](PHASE5_PLAN.md), [native contract](PHASE5_NATIVE.md) and relevant
core/data/test guidance.

## Current scope and implementation

The owner instructed beginning bounded Phase 5, then continuing after milestone 1.
The core was committed/pushed as **8cebff8**. Milestone 2's native design was written
before implementation and is now implemented in **tutor 0.3.24**:

- **Plan learning goals** selects one goal from a paged list and explicitly reads
  its bounded prerequisite graph/current v2 evidence. Candidate explanations show
  requirements, counts, coverage, exclusions, prerequisites and definition/evidence links.
- **Create a learning goal** / **Edit the active learning goal** edit owned goal
  fields with same-domain validation and an expected-hash save guard. Stable IDs,
  renamed paths, existing domain/deadline, unrelated YAML and authored text survive.
- **Choose activity** / explicit override are in-memory intents. **Start chosen
  lesson** separately creates a lesson for the chosen goal/competency using one of
  the two existing starters and the selected provider. Existing admission/Submit/
  assessment gates remain; no automatic auth, model call or fallback.

`NativeGoalPlanner` audits native action/change receipts and effective lesson text/
definitions, including unsaved edits, around bounded v2 queries. Pending intents
need matching committed events. It never calls mutating assessment audit/recovery.
Notifications invalidate immediately, including attempt/action/change files outside
the ledger index; unresolved refreshes withhold readiness. Choose and Start re-read
the bounded inputs. Close/unload/stale work refuses before the first durable write;
already accepted local lesson creation may finish afterward.

Only current, complete, reliable evidence with satisfied transitive prerequisites
can satisfy a prerequisite. Unknown, stale, incomplete or conflicting evidence
stays explicit; guided work remains introduction. Invalid/truncated selected
graphs withhold readiness. Results explain goal/definition paths, declarations,
numeric requirements, evidence IDs, coverage and blockers. Ranking/bounds remain
provisional. Choosing/overriding returns an in-memory intent preserving blockers;
it cannot submit, authenticate, assess, schedule or change graph/mastery facts.

**Milestones 1 and 2 are implemented; Phase 5 as a whole is not complete.** The
[new focused Windows check](PHASE5_WINDOWS_CHECK.md) is prepared and **unrun**.
Native UI is one goal at a time; core limits remain unchanged. Only the existing
statistics/language competency IDs have configured policies/starters; custom
definitions remain inspectable with explicit limits. No persisted schema, mastery
rule or provider/admission implementation changed. Package/manifest/lock roots
advance together to 0.3.24; dependencies/engines stay fixed.

## Current Git and validation

Startup found clean `work` at `bee802c`. Remote Phase 4 tip **58cc6ce** was fetched
and verified; `phase4/assessment-mastery` was preserved there and the new
**phase5/goals-planner** branch created from it in `/workspace/tutor`.
No reset, force push, merge or worktree. Milestone 2 started clean at **8cebff8**,
matching GitHub. Inspect Git for its final commit/push; Phase 3 and all earlier
branches remain unchanged.

Linux Node**26.13.1**/npm**12.2.2**, using ignored
`work/toolchain/node_modules/.bin`: **477 generated tests (36 new), zero failures/
skips, lint, strict typecheck and build pass**. Log: `work/phase5-native-check.log`.
[Detailed check record](TESTING.md#phase-5-native-goals-and-planning--0324).
`work/phase5-core-check.log` retains its earlier 441-test result. Generated tests
cover source edits, receipts/recovery, conflicts,
settings, goal saves, UI choice/override, notifications and plugin lifecycle. A fake
configured ChatGPT case checks exact lesson binding with zero model/additional-auth
requests; this does not claim new live subscription acceptance.

Preservation and documentation links are audited against `8cebff8` in
`work/phase5-native-preservation-and-links.json`: **240 existing non-Markdown
files** are byte-exact, including all **41 archived JSON reports** and **194
source/test/tooling files** outside the reviewed changes. All **451 local links /
57 anchors** across 14 changed Markdown files and whitespace checks pass. No completed
Windows/acceptance/auth/GPT test, model request, existing vault access, deferred
math check or waived benchmark was repeated. Only generated fixture data was used.

## Next concrete action

Run only the [focused Phase 5 Windows check](PHASE5_WINDOWS_CHECK.md) in a new
missing/empty local Phase 5 vault prepared with the exact existing marker. It uses
Mock to inspect the new goal editor/plan/choice and create one local lesson; no
Submit, assessment or sign-in. Record the actual owner outcome and resolve any
new issue, then perform milestone 3's completion review. Do not declare native
Windows behavior or Phase 5 complete before that evidence. Do not restart the core
or recreate the branch. Preserve shared OneDrive source/plugin files and local
settings/writer/auth identities.

Preserve all 41 archived JSON files, original lessons/attempts/private drafts,
learning settings, exact prompt/request versions, v1/v2 mastery interpretation,
append-only corrections and offline no-resend recovery. Phase 4's completed
Windows workflow remains accepted; its original coverage diagnostic and actual
report-copy behavior remain unverified. No new assessment or acceptance rerun.
Read its existing read-only diagnostic only if supplied. Phase 6+, optional
providers, primary-vault deployment, Linux certification, deferred math/heading
work, merge and release remain outside scope. Future source incorporation stays
Phase 8 and hardening Phase 9.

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
