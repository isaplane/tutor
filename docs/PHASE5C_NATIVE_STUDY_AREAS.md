# Phase 5C: native study areas and outline review

Implemented November 16, 2026 (America/New_York), runtime **0.5.2**, from
`45d65a9` on `phase5/goals-planner`. Uses [5A local approval](PHASE5A_LOCAL_WORKFLOW.md)
and [5B durable planning](PHASE5B_DURABLE_PLANNING.md). The first new
[Windows outline check](PHASE5C_WINDOWS_OUTLINE_CHECK.md) reached a failed first
suggestion. [0.5.3 diagnostics](PHASE5C_PLANNING_DIAGNOSTICS.md) retained the next
failure's cause: the inherited stream-size cap. [0.5.4](PHASE5C_PLANNING_LIMITS.md)
fixes that capacity mismatch. The owner now reports receiving an outline; initial
generation is accepted by owner report. The subsequent revision failed output
validation by reusing unapproved draft identities. Follow the
[0.5.5 revision repair](PHASE5C_REVISION_FAILURE.md) for one new explicit revision;
approval and reopening remain pending.
This milestone does not complete the whole Phase 5 workflow.

## Learner flow

**Study areas** and **New study area** are the new command-palette entry points.
An area needs only a name and ordinary-language learning brief. No manual subject,
goal or competency setup is needed. Save is local. **Suggest outline** makes one
explicit request using the selected personal ChatGPT configuration; Mock does not
silently substitute. A busy indicator, cancellation and duplicate suppression
cover context capture and the model request.

The default screen shows the area, brief, rough outline and a short rationale.
**Ask for changes** sends one requested revision. **Approve outline** locally
applies the exact displayed draft and selects it only after application verifies.
**Decline draft** is local. **Details and saved work** separately shows the proposed
subject, outcomes, skills, prerequisites, practice contexts and bounded saved-work
pages. It can inspect exact requests/private drafts and explicitly recover a
validated unpublished draft or finish a reviewed interrupted approval without
another request. It does not automatically replay or recover on open/reload.

Source controls are optional. The learner chooses a vault-relative Markdown path
and an exact unique passage. At most two 4 KiB passages are accepted; no full-vault
search, importer or external URL fetch is added. Selected source notes can be
outside Learning. They must be saved, at most 256 KiB, and have no conflicting open
buffer. A changed source requires a new reviewed selection. Authored area prose,
unrelated YAML, renamed notes and existing goals/evidence remain preserved.

Approved outlines now support new generic subjects, rather than requiring the
Statistics or Language starters. Existing goal/planner commands remain compatibility
tools. Detailed lesson/activity UI, generic execution/capture and learner feedback
remain **5D/5E**; the screen states that lesson activities are not available yet.
Approval does not start a lesson, grade work, establish mastery or schedule a review.
Scheduled recurring reviews remain Phase 6 and broader source intake Phase 8.

## Native composition and persistence

The planning purpose is enabled only through the existing marked-Windows personal
registration/model/credit-off admission and shared native owner/credential lease.
The old diagnostic permit cannot enable planning. Every HTTP send checks the exact
saved dispatch, current selected context and unchanged history. No provider fallback,
automatic authentication, forced renewal or resend was added.

`NativeStudyAreas` composes the area repository, local workflow, bounded source
port, immutable stores, context builder and planning service. Cancellation has a
generation guard before a request starts, including time spent capturing context.
Closing, settings/account changes and unload cancel owned work and await provider
cleanup. The source adapter checks the exact marker, visible paths, symlinks/links,
file identity/size, strict UTF-8 and open buffers, and uses a bounded native read.
BOM, CRLF and Unicode remain exact. Selected-source notifications outside Learning
invalidate pending work. Repeated reads catch unnotified changes.

Native evidence context uses the already audited goal planner. The persisted
progress fingerprint covers its semantic fields rather than an instance-local
invalidation counter, so closing/reloading alone does not expire a saved draft.
New generic skills remain unknown where the legacy native evidence reader lacks a
supported assessment mapping; this does not satisfy prerequisites. Generic planned
activity capture and its audited policy reader belong to 5D.

A rebuildable metadata index reads start/approval-intent files in batches of 32 at
startup and updates on local writes/file notifications. Pages contain at most 32
summaries, with cached area/family lists. Ordinary actions read direct bounded
histories rather than scanning course history. Metadata never grants approval;
missing/corrupt/forked authority is rechecked by the stores. Unknown metadata is
reported as an incomplete list. Own planning-record notifications do not invalidate
unrelated evidence context, while fresh history checks still detect conflicts.
Local application rereads exact inputs at its write boundaries; no blanket event
suppression can grant a stale approval.

## Validation and next boundary

Fifteen new generated tests cover actual plugin commands and modal actions, a new
unseeded subject, outline revision/approval, offline reload approval, cancellation
during context capture and pending HTTP, interrupted approval recovery, selected
sources outside Learning, settings invalidation, renamed/authored notes, stable
progress fingerprints, paged/corrupt metadata and marked native source reads.
[TESTING](TESTING.md) and [HANDOFF](HANDOFF.md) record the actual final full check.
No real model or credentials, existing user vault or Windows acceptance was used.

The owner asked to continue until a blocker or a new local test was ready. The
focused Windows outline check is that stopping point. After its outcome, continue
5D lesson/activity planning and execution, then 5E feedback and follow-up, and 5F
completion review. Do not repeat earlier Windows/auth/assessment acceptance or
claim the whole study/feedback/review loop implemented.
