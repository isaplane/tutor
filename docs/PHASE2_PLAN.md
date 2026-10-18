# Phase 2 handoff: explicit-submit Markdown lessons with a mock

Prepared October 17, 2026 (America/New_York); subsequently authorized by the owner
in the implementation chat. The original bounded scope and prompt are retained
below. Plugin 0.2.1 refines the core/commands into minimal Markdown dialogs. The owner
supplied a passing Windows audit for the earlier layout and now finds the mock
functionality satisfactory. The refinement's 0.2.1 Windows audit failed an
exact-input comparison. The returned diagnostic identifies an older legacy
multi-attempt lesson; a matching historical-answer audit bug is reproduced and
fixed in helper v2. Only its corrected read-only Windows run is requested, not
another checklist. Phase 2 acceptance is not
yet closed. The requested [Phase 3 plan and next-chat prompt](PHASE3_PLAN.md) are
prepared without authorizing implementation. See [the implemented contract](PHASE2_LESSONS.md) and
[short Windows checks](PHASE2_WINDOWS_ACCEPTANCE.md). No merge is authorized.

## Starting point

Phase 1 implementation and requested verification are complete with documented
deferrals. The owner reports Windows steps 1–9 passed; the
[saved Windows report](phase1-windows-acceptance.json) passes all three automated
groups. The latest application check passed 38 tests, lint, strict typecheck and
build on Linux. Its missing Windows benchmark attachment stays unavailable;
app performance/limit review was waived and limits remain provisional. Actual
Windows locks/sync and unsaved/owned-write paths remain unverified.

The Windows GPT smoke test already passed; no rerun is requested. Provider terms,
shared authentication lifecycle, production isolation and real subscription-failure
behavior remain unverified. A mock lesson does not close those gates.

Use the existing checkout. In the next chat, inspect Git and preserve local work,
then create or reuse `phase2/mock-lessons` from the completed `phase1/foundation`
tip. Do not assume main is the starting point, merge review snapshots, reset an
existing branch or create another worktree. Reconcile any existing branch before
changing it; do not overwrite its commits.

## Outcome and implementation sequence

Deliver a short, usable lesson in an ordinary editable Markdown session note:
start a lesson, write an answer, explicitly submit, see a mock tutor continuation,
then pause/resume or complete the session. Clearly label the mock as development
content; it makes no real learning-quality, grading or mastery claim.

1. **Session state and note format.** Add the minimal validated lesson/turn state
   needed around the existing session, exercise, turn and submission IDs. Define
   application-owned markers and editable response regions. Preserve Phase 1
   notes/records and unsupported data; document schema changes and recovery before
   writing them. The historical proposed model is a reference, not a replacement
   for the implemented schemas.
2. **Deterministic mock and orchestration.** Implement the existing provider seam
   locally with repeatable scripted lesson content, chunked output, cancellation
   and injectable failures. Exercise the same engine with statistics/language
   examples. Use bounded request inputs; broad context retrieval/ranking and
   production provider controls remain later work.
3. **Explicit submission.** Capture the active editor's exact unsaved exercise/
   answer into an immutable snapshot and committed submission record before
   requesting continuation. Ordinary edits do not submit. Duplicate clicks or
   retries reuse one submission; an intentional new attempt has a new identity.
   Preserve old snapshots and append invalidation when a submitted answer changes.
4. **Safe continuation and minimal commands.** Use native Obsidian commands/UI to
   start, submit, cancel and manage a lesson. Keep partial output visibly
   incomplete. Before inserting a completed turn, recheck session/turn markers
   and relevant content hashes. Retain a recoverable draft on conflicting edits,
   missing targets, cancellation or failure; preserve authored content and unrelated
   YAML. Update active buffers through the editor and closed notes through the
   repository adapter. Enforce bounded notes, drafts, records and requests without
   silent truncation or an unbounded transcript in frontmatter.
5. **Resume and completion.** Persist enough state to reopen the correct lesson
   after restart, distinguish completed/interrupted/pending work, and resume
   explicitly without duplicate snapshots or tutor turns. Completion is a session
   lifecycle action, not successful assessment or mastery.
6. **Automated acceptance and handoff.** Test the flow and recovery, preserve the
   foundation checks, and supply a generated acceptance report plus a short Windows
   interaction checklist. Update schemas/contracts, the roadmap and handoff as
   implemented decisions become concrete.

## Acceptance

- A statistics and a language example each support start → editable answer →
  explicit submit → deterministic mock continuation → completion through the
  same engine.
- The exact unsaved response is durably captured. Repeated submits/retries do not
  duplicate a submission or tutor turn; a new attempt is distinguishable.
- Editing, renaming, switching/closing notes and marker changes during an async
  operation preserve user text and cannot insert output into the wrong session.
- Cancellation, mock errors and interrupted writes retain recoverable state and
  do not claim successful completion. Restart/resume preserves committed work.
- Phase 1 records remain readable and prior tests pass. Tests distinguish core/
  mock results from actual Windows editor behavior.
- Lint, strict typecheck, tests and build pass. Automate comparisons of IDs,
  counts, statuses, folders and persisted output. The owner only performs a short
  real Obsidian lesson interaction and copy/paste terminal commands; no modal
  transcription, Task Manager readings, stopwatch runs or manual report forms.
- Use only the exact marked disposable vault. No network model calls, provider
  authentication, automatic assessment/mastery, planner, FSRS, dashboard or Voice
  integration. Live providers belong to Phase 3 and automatic assessment to Phase 4.

Do not repeat completed Phase 1 Windows checks, waived performance testing or
the GPT smoke test. Do not merge or start Phase 3 as part of this work.

## Copyable next-chat prompt

```text
Implement bounded Phase 2 for isaplane/tutor: editable Markdown lessons with
explicit answer submission, a deterministic local mock, resume and completion.
I authorize this Phase 2 scope only.

Use the existing checkout and preserve local changes. Read AGENTS.md,
docs/HANDOFF.md, docs/PRD.md, docs/ROADMAP.md and docs/PHASE2_PLAN.md first,
then the relevant architecture, data-model, provider and testing guidance.
Inspect actual Git/files. Create or reuse phase2/mock-lessons from the completed
phase1/foundation tip, preserving existing branch work. Do not merge main or
review snapshots, reset work, or create another worktree.

Implement the plan and its acceptance checks: owned lesson/answer regions and
stable IDs; exact unsaved-answer snapshots on explicit Submit only; idempotent
submission; mock streaming, safe insertion, cancellation and errors; durable
pause/resume/completion and restart recovery. Preserve authored content,
Phase 1 records and bounded storage. Mock output must be clearly labeled;
automatic grading/mastery and production context retrieval remain deferred.

Windows is the initial target. Use only a marked disposable vault. My Windows
test vault is D:\tutor\test_vaults\phase1; validate its exact marker before use.
The cloud vault is a separate machine/path; inspect it rather than assuming the
Windows path exists there. Never use a primary vault.

Automate ID/count/status/folder checks and generate the acceptance report.
Keep Windows manual work to a short Obsidian interaction flow and exact terminal
commands. If source data is needed, give Source mode/select-all/copy instructions
and a clipboard-to-terminal command. Do not require copying modal text or manual
comparisons, timing/memory measurements or report forms.

Phase 1 is complete with documented deferrals. Do not rerun its Windows acceptance
or the passed GPT smoke test. The missing Windows benchmark stays unavailable;
limits stay provisional and skipped checks stay unverified. Provider terms,
authentication lifecycle, isolation and subscription-failure gates remain
unverified. Do not implement live providers, begin Phase 3 or merge anything.

Make routine implementation choices within this scope. Update the handoff and
owning docs, run appropriate checks, commit completed milestones and push the
working branch under the standing authorization.
```
