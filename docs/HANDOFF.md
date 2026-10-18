# Phase 2 complete; Phase 3 handoff

Updated October 17, 2026 (America/New_York).

## Status and scope

Bounded Phase 2 is **complete with documented deferrals**: editable Markdown
lessons, explicit exact-answer submission, deterministic local mock, safe
continuation, cancellation and durable pause/resume/completion/restart. The owner
finds the mock functionality satisfactory. Plugin **0.2.1** and audit helper v2
are the completed implementation. No live provider, automatic grading/mastery,
Phase 3 implementation or merge has been authorized in this chat.

The [Phase 3 plan and copyable next-chat prompt](PHASE3_PLAN.md) are ready for the
next authorization: supported GPT subscription tutoring, native provider controls,
bounded inspectable context and integration with the existing lesson/recovery
engine. Phase 2 no longer has an outstanding audit discrepancy.

Use the existing `/workspace/tutor` checkout. This evidence closeout started clean
on `phase2/mock-lessons` at `b19f917`. The branch descends from completed remote
foundation `185e1cc`; old local foundation/work/review branches remain preserved.
No reset, stash, new worktree, main/review merge or force push occurred. Inspect
actual Git state on pickup. Standing authorization covers routine checks, owning
document updates, milestone commits and normal pushes; another phase needs the
owner's instruction.

## Final Windows evidence

The [raw corrected Windows report](phase2-windows-dialog-passed.json), observed at
`2026-10-18T01:56:08.375Z` (October 17, 9:56 p.m. EDT), reports Windows/Node
v24.20.0, tool 0.2.1, `auditDiagnosticVersion: 2`, `--audit`, **passed: true**.
Both groups passed: saved lesson IDs/counts/lifecycle/snapshot hashes/output and
preservation of all **215** existing learning files by path/SHA-256.

Four sessions are completed with inserted output:

- New statistics Markdown dialog `71621347-88d4-4297-ac8e-ba5b0c35c6c4`: two
  submissions/dialog turns.
- Legacy language `e1195744-37e5-4016-bc50-82e9cbda491e`: three attempts, including
  two historical attempts/input differences, with valid current input/output.
- Legacy language `54d14d1c-4783-4287-b13e-b1b226b7b9ca`: cancellation history.
- Legacy statistics `ee15483f-37f6-436b-8f6e-8fcbc08fa30c`: pause history.

All three earlier baseline IDs remain present. The audit checks saved data;
all copied-buffer flags are false. Actual Obsidian interaction is owner-observed,
not independently established by the Node report. Do not promote it to separate
math-renderer, exact-unsaved-buffer, sync/lock or performance proof.

The [earlier passing baseline](phase2-windows-acceptance.json) is retained along
with the [first failed 0.2.1 audit](phase2-windows-dialog-acceptance.json) and
[v1 diagnostic](phase2-windows-audit-diagnostic.json). The failure was reproduced
with valid legacy history: an intentional same-answer repeat followed by a revised
attempt. The old audit compared every snapshot with one latest editable region.
Helper v2 validates historical snapshots/events, explicit successor lineage and
applicable tutor blocks independently, retaining exact latest-answer and dialog
region checks. The corrected Windows pass closes this discrepancy. No note,
snapshot or prior report was rewritten to force a pass.

## Implemented contract and verification

[PHASE2_LESSONS.md](PHASE2_LESSONS.md) owns the implemented schemas, state machine,
note layout, provisional bounds and recovery behavior. New lessons use ordinary
Markdown Tutor/You/reply headings, a prepared next question/response area and no
HTML markers or wrapper code blocks. Existing marker notes/records remain readable
without conversion. Notifications contain thinking/replying status, not draft
answer text; duplicate Submit explains reuse. Each explicit new response saves
stable IDs and exact immutable exercise/answer snapshots before the mock request.

The engine preserves authored content across open buffers and closed-file writes,
refuses ambiguous targets/duplicate panes, rechecks input hashes before insertion,
retains partial/conflict drafts and recovers durable intents without duplicate
submissions or output. Completion is a lifecycle action, not assessment or mastery.
Notes, requests, drafts, records and revision history stay bounded; eight total
responses/attempts bound a short mock lesson. Old records are not migrated.

Latest application check at the audit-fix milestone: Linux Node v24.19.0,
`npm run check` passed lint, strict typecheck, **61 tests, zero failures/skips**, and
build. The new legacy regression failed before the fix and passes after it, while
still rejecting edited historical tutor output and unexpected latest-answer edits.
Native v2 read-only cloud dialog/legacy audits passed, preserving 175/131 files.
The [saved cloud acceptance](phase2-cloud-acceptance.json) covers two turns per
subject, cancellation/restart/lifecycle and preservation of a synthetic earlier
foundation installation's 21 files/effective evidence. Outer cloud `Learning` was
absent, so that existing-record check was deliberately inside the isolated root.
Cloud source/base64 checks and exact-marker deployment previously passed; Obsidian
was not opened here. Core/source checks do not certify native desktop behavior.

This closeout changes only documentation and raw supplied evidence. Validate
uploaded bytes, JSON/results, IDs/counts/statuses, local links and whitespace;
do not rerun application checks without source changes or request more Windows
acceptance, benchmarks, waived performance work or the passed GPT smoke test.

## Interaction direction

The owner prefers minimal renderable Markdown and status-only notifications.
They find `In reply to You 1` unnecessary and question numbering. Eventually they
want heading-localized follow-ups beneath feedback and a return to the parent
lesson conversation. These are recorded in [PRD](PRD.md), not implemented nested
threading. Current mock labels are retained; future changes must preserve saved
output/recovery and keep stable identity independent of visible labels. Full
threading is outside the bounded Phase 3 integration proposal.

## Machines, vaults and deferrals

Cloud disposable vault: `/workspace/tutor-dev-vault-phase0`, exact marker
`.tutor-phase0-test-vault` containing `Disposable Adaptive Learning Phase 0 vault`
plus LF. It was validated for prior tests/deployment. This documentation closeout
does not write to any vault. No primary vault was used.

The Windows machines share source/plugin files through OneDrive, with separate
local marked disposable vaults. `D:\tutor\test_vaults\phase1` is one machine's
supplied path, not a universal path. Keep settings/writer identities/history local;
deploy only the bundle/manifest. OneDrive/sync/locks remain unverified.

Phase 1 is complete with documented deferrals and its saved Windows report.
The missing benchmark attachment remains unavailable. Manual app performance and
per-limit review were waived; limits remain provisional. No repeat is requested.
The Windows GPT smoke test already passed all nine checks on official CLI 0.162.1
with `gpt-6.1-sol`; [evidence](gpt-subscription-windows-live-passed.json) is retained.
Current terms/non-coding eligibility, shared authentication lifecycle, production
tool/hook/vault-read isolation and actual subscription-failure behavior remain
unverified. The cloud managed-home restriction was not bypassed or repaired.
Linux desktop remains deferred.

## Next concrete action

No further Phase 2 owner checks are needed. In a fresh chat, use the
[updated Phase 3 prompt](PHASE3_PLAN.md#copyable-next-chat-prompt) to authorize its
bounded scope. Then create or reuse `phase3/gpt-subscription` from the actual
completed Phase 2 tip, preserving branch/local work. Verify unresolved provider
gates before live enablement; finish independent safe implementation/tests if a
gate blocks live work and report the precise blocker. No automatic paid fallback,
optional-provider implementation, grading/mastery, later phases or merge follows
from this acceptance. Do not begin Phase 3 in the current chat.
