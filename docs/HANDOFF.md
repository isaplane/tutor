# Phase 4 native workflow implemented; focused Windows check next

Updated November 14, 2026 (America/New_York). Read `AGENTS.md`, [PRD](PRD.md),
[Phase 4 plan](PHASE4_PLAN.md) and [native workflow](PHASE4_NATIVE_WORKFLOW.md).
Use the [next-chat prompt](PHASE4_NEXT_CHAT_PROMPT.md). Inspect actual Git/files.

**tutor 0.3.19** implements Phase 4 foundations, native storage/transport, editable
learning rules, explicit assessment capture/results, explained progress and
append-only corrections. Generated checks pass. The new
[focused Windows assessment check](PHASE4_WINDOWS_ASSESSMENT.md) is ready but
**not run**; real assessment output/desktop interaction remain unverified.
Phase 4 is not closed. No Phase 5+, merge, release or completed acceptance rerun.

**Latest owner feedback:** test instructions became too wordy. Use numbered
top-level stages with short descriptions, then numbered substeps containing
exactly one action each. Familiar setup and repeated reminders belong at the
bottom or are omitted. The Phase 4 check now follows that format. This is a
documentation-only revision; no runtime change or acceptance rerun.
Documentation links, substep numbering and whitespace checks pass; all source
files and archived JSON remain unchanged.

The owner creates a new test-vault folder for each
phase. Deployment to `D:\tutor\test_vaults\phase4` stopped with `ENOENT` for
`.tutor-phase0-test-vault`, before any plugin-file copy. The instructions omitted
preparation because they assumed an existing marked vault. They now prepare a
missing/empty folder with the existing helper before deployment, preserve populated
unmarked folders and earlier phase vaults, and keep setup background in end notes.
The reported shell used Node24.20.0;
that is supported and did not cause the missing marker. No runtime/version change.
The owner has not yet reported an assessment outcome.

## Git and runtime baseline

- Continued clean from **c95dfffe76afa7f1115eef7337319b1f12435df6** in
  `/workspace/tutor` on **phase4/assessment-mastery**. Earlier milestones:
  validation 35d5338, durable attempts f839ccb, mastery 1e73de0, native 4a da0f381,
  settings c95dfff. Phase 3 closeout remains 12e4ae7; runtime baseline 7a5438f/0.3.17.
  Actual final milestone commit/upstream are recorded in Git history.
- Preserve all branches/work, including `phase3/gpt-subscription` and `work` at
  bee802c. No reset, force push, worktree or merge. Standing milestone
  handoff/checks/commit/push authorization remains active.
- Package/manifest/lock root version is **0.3.19**. Dependencies/engines unchanged.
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

`npm run check` passed **403 tests (23 new), zero failures/skips, lint, strict
typecheck and build** on Linux x64 Node26.13.1/npm12.2.2. Log:
`work/phase4-native-workflow-check.log`. The new cases comprise 12 workflow, 5 modal,
5 native composition and 1 metadata filesystem case. Native composition uses
actual plugin/provider/checkpoint code with generated protected credentials and
fake HTTP; only its atomic disk-create seam is replaced by in-memory storage.
Separate fresh marked Linux directories exercise actual exclusive disk creation.
No real credentials, model request, existing vault or Windows UI was accessed.
No completed acceptance/auth/GPT command, waived benchmark or math test was repeated.
[Detailed record](TESTING.md).

Documentation links, preserved archived bytes and reviewed source scope are audited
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

Use only the [focused new Windows assessment check](PHASE4_WINDOWS_ASSESSMENT.md):
prepare the separate Phase 4 test folder, deploy 0.3.19 on this branch, use one
fresh statistics lesson and at most two explicit assessments, check edit exclusion,
correction, current learning settings and disconnected local recovery. A short
owner outcome is sufficient; no JSON collector or completed Phase 3 rerun. If an
assessment fails/has uncertain delivery, retain it and stop; diagnose without replay.
Record actual evidence and limitations before reviewing Phase 4 closeout.

Preserve shared OneDrive source/plugin and separate local settings/writer/auth
identities. Never add a marker to a primary vault or copy credentials. Keep local
instructions succinct and numbered; link them on GitHub using this working branch.
