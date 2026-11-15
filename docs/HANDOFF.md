# Phase 4 Windows workflow completed; coverage follow-up remains

Handoff verified November 15, 2026 (America/New_York). Read `AGENTS.md`, [PRD](PRD.md),
[Phase 4 plan](PHASE4_PLAN.md) and [native workflow](PHASE4_NATIVE_WORKFLOW.md).
Use the [next-chat prompt](PHASE4_NEXT_CHAT_PROMPT.md). Inspect actual Git/files.

**tutor 0.3.21** implements Phase 4 foundations, native storage/transport, editable
learning rules, explicit assessment capture/results, explained progress and
append-only corrections. Generated checks pass. The owner reports completing the
[focused Windows assessment check](PHASE4_WINDOWS_ASSESSMENT.md), including the
resumed reassessment and remaining stages. [Recorded outcome](PHASE4_WINDOWS_OUTCOME.md).
Do not repeat it. A separate coverage warning remains open before Phase 4 closeout.
No Phase 5+, merge or release is authorized.

**Latest owner feedback:** the revised answer now shows validated/completed/committed
evidence, `reason: supported`, high evaluator confidence and **guided** assistance.
The owner asks about **0 of 3 independent successes** and otherwise reports finishing
the test. Guided work correctly shows **Introduced** without independent successes,
sessions or context counts. No grading/rule change is required.

The pre-stage-7 screenshot also shows **2 of 2 indexed assessments, 0 omitted,
incomplete coverage**. Coverage checks storage diagnostics as well as counts;
the screenshot does not identify the underlying diagnostic or its post-correction
state. Record this separately from the expected guided-work result. Do not claim
lost records or complete reliability without evidence. The screenshot and owner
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

- Handoff preparation started clean at **20e5a48** (0.3.21) in `/workspace/tutor`
  on **phase4/assessment-mastery**, matching the verified GitHub branch. That
  commit records the completed owner test; the previous runtime fix is 47b6457.
  Earlier milestones:
  validation 35d5338, durable attempts f839ccb, mastery 1e73de0, native 4a da0f381,
  settings c95dfff, native workflow 0b123be. Phase 3 closeout remains 12e4ae7;
  runtime baseline 7a5438f/0.3.17.
  Actual final milestone commit/upstream are recorded in Git history.
- Preserve all branches/work, including `phase3/gpt-subscription` and `work` at
  bee802c. No reset, force push, worktree or merge. Standing milestone
  handoff/checks/commit/push authorization remains active.
- Package/manifest/lock root version is **0.3.21**. Dependencies/engines unchanged.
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

The November 15 handoff updates this file and the continuation prompt only.
Git whitespace and relative documentation links pass; runtime remains 0.3.21.
No code, completed acceptance or model tests were repeated for the handoff.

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

## Next concrete action

Investigate only the [separate coverage warning](PHASE4_WINDOWS_OUTCOME.md#separate-coverage-follow-up)
using local read-only diagnostics if further evidence becomes available. All
completed Windows stages remain accepted by owner report. Do not repeat them or
ask for another assessment to increase the independent counter. Preserve original
attempts and current learning settings. Review Phase 4 closeout after the coverage
follow-up is understood; later phases and merge/release require separate direction.

Preserve shared OneDrive source/plugin and separate local settings/writer/auth
identities. Never add a marker to a primary vault or copy credentials. Keep local
instructions succinct and numbered; link them on GitHub using this working branch.
