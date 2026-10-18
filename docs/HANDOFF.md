# Phase 2 Markdown dialog handoff

Updated October 17, 2026 (America/New_York).

## Scope and current milestone

The owner authorized bounded Phase 2: editable Markdown lessons, exact explicit
submission, deterministic local mock, safe continuation, cancellation and durable
pause/resume/completion/restart. No live provider, automatic grading/mastery,
later phase or merge is authorized. Plugin **0.2.1** refines the interaction from
owner Windows feedback; its targeted Windows layout follow-up remains pending.

Use the existing `/workspace/tutor` checkout and `phase2/mock-lessons`. This
feedback milestone started clean at `6f0bd2f`. The branch descends from the
completed remote foundation `185e1cc`; the older local `work`, foundation and
review branches remain preserved. No reset, stash, new worktree, main/review merge
or force push occurred. Inspect actual Git state on pickup. Standing authorization
covers appropriate checks, documentation, milestone commits and normal pushes.

## Owner evidence and accepted interaction feedback

The supplied [raw Windows audit](phase2-windows-acceptance.json), observed at
`2026-10-18T01:00:19.671Z` (October 17, 9:00 p.m. EDT), reports Windows/Node
v24.20.0, `--audit`, `passed: true`. Both executed groups passed: saved lesson
IDs/counts/status/snapshots/output, and preservation of **160** existing learning
files. Three sessions are completed: statistics with pause history; language
with cancellation history; another language session with three attempts.
The report contains no plugin version or architecture field; do not infer those.
The owner separately described the actual lesson UI. This is accepted evidence
for the earlier layout, not proof of the subsequent 0.2.1 refinement.

The owner requested status-only notifications instead of streamed answer text,
feedback when a duplicate Submit does nothing, clearly paired question/answer/
tutor replies and a fresh response area. They considered code blocks, then
preferred minimal normal Markdown so LaTeX renders. The chosen implementation
keeps the dialog inside the session note, using numbered Tutor/You/reply headings.
No separate chat pane is introduced. See [PRD](PRD.md) and
[implemented contract](PHASE2_LESSONS.md).

## Implemented in 0.2.1

- New lessons use plain Markdown headings, with no HTML markers or wrapper code
  blocks. Existing marker-based notes/records/output remain readable without
  conversion. Math and code use Obsidian's normal renderer. Source strings,
  including CRLF, Unicode, code fences and math delimiters, remain exact.
- Each reply names its corresponding You turn and prepares the next question and
  response area. Explicit Submit on a newly filled area captures new stable turn/
  exercise/submission/snapshot IDs. Empty next areas produce an already-submitted
  message, with no additional record or tutor turn. In-flight double clicks also
  explain reuse. Eight total responses/attempts bound a short lesson.
- Only thinking/replying and short terminal status text reaches notices. Draft
  chunks remain durable and incomplete until safely inserted into the note.
- Additive optional dialog/current-next metadata and bounded prior-invalidation
  events in the strict lesson schema. New dialog records require 0.2.1; old
  records are unchanged. Next identities precede insertion, so post-insertion
  recovery preserves an already typed next answer and reuses the same headings.
- Current and earlier submitted input changes append invalidation without erasing
  snapshots or replies. Loaded input hashes detect edit/revert during pending
  work. Matching buffers across pane switches, closed-file processing, duplicate
  pane refusal, marker/heading conflicts and bounded immutable history remain.
- Automated acceptance now exercises two dialog turns per subject and audits
  earlier submitted regions/output as well as the latest one. Reports identify
  legacy versus Markdown format. Windows instructions request only the targeted
  feedback follow-up, retaining the completed baseline as reference.

## Actual verification

Linux Node v24.19.0: `npm run check` passed lint, strict TypeScript, **60 tests,
zero failures/skips**, and build. Includes all prior foundation/lesson cases plus
new dialog, paired replies, distinct exercise IDs, repeated Submit feedback,
status-only output, post-insertion recovery with a typed next answer, prior-answer
edit/revert/invalidation, finite response count and CRLF/math/code source checks.
Native Obsidian math rendering itself is not established by these source tests.

`npm run acceptance:phase2` passed in a fresh root of the exact marked cloud
vault. The [saved raw report](phase2-cloud-acceptance.json), tool 0.2.1, confirms
two submissions and two tutor replies per subject, pause/restart/completion,
cancellation recovery, and preservation of a synthetic earlier foundation
installation's **21** files and effective source-linked observation. Outer
`Learning` remains absent in this restored cloud snapshot (zero prior outer files),
so existing-record preservation is deliberately exercised inside the isolated root.

Native read-only `--audit` passed against both the earlier 0.2.0 cloud acceptance
root and the new dialog root. Base64/source comparison passed for the new dialog.
Build and deployment 0.2.1 passed; deployed bundle/manifest hashes match. Local
links, raw supplied JSON, version consistency and whitespace were checked. No
benchmark, Phase 1 vault-acceptance helper, GPT request or real provider ran for
this feedback milestone. Logs and generated histories remain outside Git except
the explicit raw cloud/Windows reports.

## Machines, vaults and deferred gates

Cloud vault: `/workspace/tutor-dev-vault-phase0`, exact existing marker
`.tutor-phase0-test-vault` containing `Disposable Adaptive Learning Phase 0 vault`
plus LF. It was validated before deployment/tests; Obsidian was not opened here.
No primary vault was used.

The two Windows machines share source/plugin files through OneDrive but each has
its own local test vault. Reuse that shared source; set `$testVault` separately on
the machine being tested. `D:\tutor\test_vaults\phase1` was supplied for one machine,
not established for the other. Deployer copies only main.js/manifest.json,
preserving local settings/writer identity/history. OneDrive behavior is unverified.
The earlier Missing script error was explained by owner-reported checkout status
`phase1/foundation`; it was not evidence of a OneDrive fault.

Phase 1 verification is complete with documented deferrals and its saved
[Windows report](phase1-windows-acceptance.json). The missing Windows benchmark
attachment stays unavailable. App performance and per-limit review were waived;
all limits remain provisional. Do not request those routines again.

The Windows GPT probe already passed all nine live checks with official CLI
0.162.1 and `gpt-6.1-sol`: [saved evidence](gpt-subscription-windows-live-passed.json).
Do not rerun it. Current terms/non-coding eligibility, shared authentication
lifecycle, production tool/hook/vault-read isolation and subscription-failure
behavior remain unverified. The cloud-home restriction was not repaired or
bypassed. Windows locks/sync and Linux desktop remain unverified/deferred.

## Next concrete action

Use only the [targeted 0.2.1 Windows follow-up](PHASE2_WINDOWS_ACCEPTANCE.md):
update/build/deploy into the same marked local vault; start one **new** statistics
lesson, observe ordinary math plus two paired dialog turns and duplicate-Submit
feedback, complete it, then generate read-only `--audit` JSON. Earlier lessons
stay in their original format. Do not repeat the completed pause/cancel baseline,
Phase 1, waived performance or GPT checks. Record the returned evidence without
promoting Node/source tests to desktop proof. Continue fixes on this branch and
commit/push under standing authorization; do not merge or begin Phase 3.
