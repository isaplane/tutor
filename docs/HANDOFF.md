# Phase 2 mock lesson handoff

Updated October 17, 2026 (America/New_York).

## Authorized scope and actual Git state

The owner authorized the bounded [Phase 2 plan](PHASE2_PLAN.md): editable Markdown
lessons, explicit exact-answer submission, deterministic local mock, cancellation,
pause/resume/completion and restart recovery. Plugin 0.2.0 implements this scope.
Actual Phase 2 Windows interaction is pending. No live provider, automatic
assessment/mastery, later phase or merge is authorized.

Existing checkout: `/workspace/tutor`, working branch `phase2/mock-lessons`.
Startup had a clean `work` branch at `bee802c`; the local `phase1/foundation` ref
was stale at `515ff45`. Explicitly fetched the completed remote foundation at
`185e1ccfe8e898cfd8ac6fdb6cdedc20d7314b07` and created Phase 2 from that tip.
The older local branches/commits remain intact. No reset, stash, worktree or
main/review merge occurred. Verify current HEAD/status/remote on pickup.
Standing authorization covers milestone checks, commits and normal branch pushes.

## Implemented

- Statistics and language lesson start commands share one provider-independent
  session service, using only the in-process scripted mock. No network/model
  authentication or tool execution. Continuations explicitly disclaim grading.
- Stable owned markers and editable exercise/answer regions; synchronous command
  capture of the active editor includes exact unsaved strings. Durable immutable
  submission intent precedes committed ledger snapshot/event, then the request.
  Duplicate clicks/retries reuse IDs; explicit new attempts retain lineage.
- Changed submitted content appends invalidation without erasing snapshots.
  Coalesced editor auditing detects edit/revert for loaded lesson state; explicit
  submission/resume/insertion also check current hashes.
- Bounded, visibly incomplete streaming notice and durable draft revisions.
  Insertion rechecks identity/markers/input hash, updates the matching open buffer
  across pane switches, uses Vault.process for closed notes, and refuses duplicate
  panes, copied IDs, missing targets and conflicting edits. No authored overwrite.
- Cancellation independent of the command queue; error/premature-stream handling,
  durable pause/completion, explicit restart/resume and idempotent post-insertion
  recovery. Prior lifecycle/submission intents commit before a new action replaces
  the current state's fields.
- Additive version-1 lesson records under `Records/Lessons/<session>/Intent|State`.
  Existing catalog/snapshot/event schemas are unchanged. Content-hash chains and
  redundant intent copies recover known torn final writes. Unknown/unrecoverable
  input or forks remain retained/read-only. No migration or destructive repair.
- Marker-guarded automated acceptance, saved-data audit and exact clipboard modes.
  Reports compare IDs, counts, lifecycle, snapshot hashes, output and folders;
  no modal transcription, manual metrics or comparisons. See
  [implementation contract](PHASE2_LESSONS.md) and
  [short Windows actions/commands](PHASE2_WINDOWS_ACCEPTANCE.md).

## Actual verification

October 17, 2026: Linux Node v24.19.0, `npm run check` passed lint, strict
TypeScript, **53 application tests, zero failures/skips**, and desktop build.
All 38 prior foundation cases remain; 15 added cases cover lesson/command/report
behavior, exact unsaved capture, pane switches, closed-note writes, duplicate
clicks/new attempts, cancellation/errors, async edits/markers/renames/copies,
bounds, unknown/forked data and interruption/restart at submission/ledger/draft/
insertion/lifecycle stages. These are core/mock checks, not Windows runtime proof.

`npm run acceptance:phase2` passed against the exact marked cloud vault, with
fresh isolated roots. [Saved raw cloud report](phase2-cloud-acceptance.json): both
packs complete with exactly one submission/output each; cancellation remains
incomplete until explicit restart/resume reuses its snapshot. A synthetic prior
foundation installation's **21 files**, snapshot/event/provenance and effective
observation status stay intact. The outer `Learning` folder was absent in this
restored cloud environment, so its report correctly counts zero prior files;
existing-record preservation is exercised inside the isolated root instead.
No Phase 1 fixture/acceptance helper or benchmark was rerun against the old vault.

Native CLI `--audit` and base64 clipboard/source comparison passed on that saved
root, read-only. The unmarked checkout was refused. A nested synchronous-child
verification wrapper returned EPERM in this managed runtime; direct terminal CLI
runs supplied the actual passing evidence. No Windows clipboard execution is
claimed. Reports/logs and disposable histories remain outside Git, except the
explicit saved cloud JSON. Documentation links/whitespace and package/manifest/
lockfile/build/deploy consistency were checked for this milestone.

Cloud vault actual path: `/workspace/tutor-dev-vault-phase0`; exact marker
`.tutor-phase0-test-vault` contains `Disposable Adaptive Learning Phase 0 vault`
followed by LF. Built 0.2.0 was deployed there; bundle/manifest hashes match.
It was not opened in Obsidian here. Windows is a separate machine; the owner's
vault is `D:\tutor\test_vaults\phase1`. Its marker must be validated by the supplied
commands before any Windows deployment/testing. No primary vault was used.

The owner clarified that the two Windows machines share source/plugin/app files
through OneDrive, with a separate local test vault on each machine. Reuse that
shared source folder; the fresh-clone path suggested in chat is unnecessary for
this topology. Set `$testVault` separately in each machine's PowerShell session.
The deployer copies only main.js/manifest.json, preserving local settings and
writer identity. Actual shared-folder path, current branch/package and OneDrive
runtime behavior have not been observed. The owner reported npm's `Missing script:
acceptance:phase2`; diagnose the current folder, Git status/branch and package
scripts read-only before changing anything. This does not establish a sync fault.
The Windows guide now distinguishes the pre-interaction isolated check from the
post-interaction `--audit`. This documentation-only clarification checked local
links and whitespace; application/Windows/GPT/performance tests were not rerun.

## Existing completed gates and deferrals

Phase 1 requested verification is complete with documented deferrals. The owner
reported Windows positive steps 1–9 passed; the saved
[Windows automated report](phase1-windows-acceptance.json) passes its three groups.
Missing Windows benchmark evidence stays unavailable. Manual app performance and
numeric-limit review were waived; all limits remain provisional. Do not repeat
that acceptance or request Task Manager/stopwatch/limit worksheets. Actual Windows
sync/locks and some foundation editor/unload paths remain unverified.

The Windows GPT probe 0.0.3 already passed all nine live checks with CLI 0.162.1,
Node v24.20.0 and `gpt-6.1-sol`: [saved evidence](gpt-subscription-windows-live-passed.json).
Do not rerun it. Provider terms/non-coding eligibility, shared authentication
lifecycle, production tool/hook/vault-read isolation and real subscription-failure
behavior remain **unverified**. The managed cloud-home restriction was not fixed
or bypassed. Mock success establishes none of these gates. Linux desktop is deferred.

## Next concrete action

Use the short [Phase 2 Windows check](PHASE2_WINDOWS_ACCEPTANCE.md) on the marked
disposable vault: deploy 0.2.0, complete a statistics lesson with pause/restart,
complete a language lesson with cancellation/resume, then generate `--audit` JSON.
It automates all ID/count/status/output comparisons. Record the returned evidence
without promoting core/mock checks to desktop proof. No Phase 1/GPT/performance
rerun or new provider work is requested. Fix Phase 2 issues on this branch,
update owning docs and commit/push under standing authorization; do not merge or
begin Phase 3 by implication.
