# Development roadmap and bounded phase plans

**Current November 16 status:** Phase 5A–5C are implemented on
`phase5/goals-planner`, now **0.5.5**. The new [Study areas interface](PHASE5C_NATIVE_STUDY_AREAS.md)
accepts a broad brief, makes an explicit AI outline/revision request and locally
applies an approved draft. The [first new Windows outline check](PHASE5C_WINDOWS_OUTLINE_CHECK.md)
failed at its first suggestion. The next diagnostic confirmed the inherited
512 KiB stream cap; [0.5.4](PHASE5C_PLANNING_LIMITS.md) fixes planning's transport
budgets. The owner now reports receiving an outline; initial generation is accepted
by owner report. The subsequent revision failed output validation; the
[saved bytes](PHASE5C_REVISION_FAILURE.md) confirm reuse of unapproved draft IDs.
Version 0.5.5 clarifies the revision prompt and adds read-only output diagnostics;
one new revision is ready to check. Approval/reopening remain pending.
The owner asked to stop at a blocker or a new local test, so 5D has not started.

The [revised design](PHASE5_STUDY_AREAS_PLAN.md) still requires 5D lesson/activity
planning and execution, 5E feedback/follow-up and 5F completion review. The full
workflow is not complete. Recurring reviews remain Phase 6. Preserve the earlier
core/native foundation and completed Windows/auth/assessment acceptance. Phase 4's
original coverage diagnostic remains unknown. [Actual validation](TESTING.md) and
[current handoff](HANDOFF.md). No migration, Phase 6+ implementation, merge or release.

Phase 0 research/design artifacts are prepared. Architecture approval, real
inference and desktop runtime validation remain distinct milestones.

**Phase 0 status:** architecture/checklist A–H approved; the bounded Windows
subscription smoke-test gate passed. Current product-use suitability and
production isolation/lifecycle evidence remain open before live integration.
Optional Claude/Ollama work is not required for the foundation.
The Windows probe 0.0.3 passed all nine live checks using official CLI 0.162.1;
managed cloud startup remains blocked by read-only home. Remaining Phase 0 review
covers current subscription suitability, production isolation, shared login and
architecture/data ownership. Windows is the initial desktop target; Linux is
deferred. The owner approved checklist A–H and requested the Phase 1 implementation handoff.
The bounded foundation below is implemented and cloud-checked on
`phase1/foundation`. The owner reports Windows steps 1–9 passed; the
[saved Windows automated report](phase1-windows-acceptance.json) passes all three
groups. Requested Phase 1 verification is complete with documented deferrals.
The benchmark attachment is unavailable; prior step 9 success remains an owner
report without archived Windows numeric measurements. Manual application performance and
numeric limit review were waived on October 17, 2026 (America/New_York), and
remain unverified/provisional rather than passing. Provider
review gates remain tracked separately, with no live adapter in Phase 1.

## Phase 1 scope

Deliver a loadable plugin with safe catalog notes and persistent evidence
infrastructure. No interactive model tutoring, automatic grading, planner, FSRS,
dashboard or Voice import UI in this phase.

1. **Initialize development tooling.** Strict TypeScript, esbuild, pinned Obsidian
   types, one test runner, npm lockfile, lint/typecheck/build scripts. Set a
   desktop-only manifest with the reviewed minimum version. Build output deployed
   only to the marked test vault via an explicit helper.
2. **Implement runtime schemas.** Domain, concept, competency, goal, session,
   snapshot, event and graph-reference types. Validate IDs, versions, timestamps,
   enums, rubric criteria and cross-entity references; invalid persisted input is
   quarantined/read-only rather than coerced into valid evidence.
3. **Implement repository boundaries.** Obsidian adapter for note creation/read,
   application-owned frontmatter updates, stable-ID index and rename handling.
   Introduce storage interfaces independent of Obsidian for core tests.
4. **Implement event and snapshot persistence.** Append/import/read/export,
   ID/content deduplication, per-writer serialization, correction/invalidation
   semantics and recoverable transactions. Keep raw conflicting data intact.
   Enforce reviewed record/segment limits and test rollover. Maintain targeted
   indexes/checkpoints without removing authoritative history; invalidate affected
   projections on corrections, missing segments and definition edits.
5. **Implement replay without mastery claims.** Rebuild evidence indexes and
   effective observation summaries from valid events; surface unresolved
   references. Projection hashes/revisions explain what was rebuilt.
6. **Add minimal commands/settings.** Configurable learning root; initialize
   generic/statistics/language examples, create and inspect a session record,
   rebuild index, import/export validated evidence fixtures. Define provider
   interfaces, but defer working provider adapters and conversation UI.
7. **Validate in the disposable vault.** Load/unload/restart tests and inspect
   preservation of manually authored body text, unrelated YAML and renamed notes.

## Required Phase 1 acceptance

- Plugin loads/unloads without leaked listeners; typecheck, tests and build pass.
- Catalog/session notes are created and retrieved through stable IDs.
- Records survive restart and caches can be deleted/rebuilt.
- Same event ID/content imports once; conflicting content is reported and retained.
- Replay is deterministic across import order and correctly resolves corrections.
- Interrupted writes recover without claiming an incomplete assessment is valid.
- Unknown schema versions and unresolved references are explicitly surfaced.
- Existing note text and unrelated properties remain intact; no primary vault used.
- Statistics and language fixtures use the same schemas and storage machinery.
- Bounded segment rollover, oversized-record handling and changed-record replay
  preserve all evidence. Scale fixtures verify ordinary targeted reads do not scan
  the full history. Full replay and incremental results must agree. The owner
  waived the manual Windows memory/startup/retrieval routine and per-limit review;
  retain these as deferred evidence and the numeric limits as provisional.

Cloud automation verifies storage/core/build behavior. A real Obsidian desktop
session verifies loading, editor integration and restart behavior; do not mark
desktop criteria passed solely on mock adapters.

## Phase 1 milestone status

Bounded implementation and requested Windows verification: complete with documented
deferrals and provisional limits. See [the implementation contract](PHASE1_FOUNDATION.md)
and [handoff](HANDOFF.md) for exact checks and limits.

| Acceptance | Evidence/status |
| --- | --- |
| Typecheck, lint, tests, build | Cloud passed; 38 tests, no failures/skips; owner reports corrected Windows check passed |
| Plugin load/unload and listeners | Mock teardown passed; owner reports Windows positive UI steps passed; internal listener counts/open-dialog unload unverified |
| Stable catalog/session IDs, renames and copied IDs | Core passed; owner reports Windows creation/renames passed; Windows audit and isolated copied-ID checks passed |
| Restart and cache deletion/rebuild | Core passed; owner reports Windows step 8 passed |
| Same-ID imports and retained conflicts | Core passed, including event/snapshot/submission conflicts; Windows event deduplication/retained-conflict checks passed |
| Deterministic corrections/invalidation | Core passed across import order and segments; no mastery policy |
| Interrupted writes | Six injected failure stages recover; Windows lock/crash behavior unverified |
| Unknown versions and unresolved references | Core passed; Windows audit resolves existing references and isolated unknown-schema rejection/retention passed |
| Authored body/unrelated YAML/unsaved text | Core passed; owner reports positive preservation check passed; unsaved/owned-write Windows paths unverified |
| Statistics/language shared machinery | Passed with the same version-1 schemas/repository |
| Segment rollover, oversize and changed/missing records | Core passed without truncation or automatic conflict winners |
| Targeted/full replay, 10k/100k scale | Cloud passed; Windows step 9 owner-reported pass, numeric report unavailable; app timings/memory/limit review waived and unverified |
| Primary vault use | None; helpers/runtime require the marked disposable vault |

The supplied Windows report completes the requested automated checks; no further
owner tests or benchmark/GPT reruns are requested. Do not request the waived
manual performance routine again. Automated core checks
do not establish actual app performance, sync/lock behavior or a completed limit
review. Phase 2 mock lessons were subsequently authorized; merging and new live probes remain outside scope.

## Subsequent phases

The [bounded Phase 2 plan and next-chat prompt](PHASE2_PLAN.md) expand the lesson
milestone below. The owner authorized this scope on October 17, 2026. Plugin 0.2.1 implements
its bounded core and Markdown dialog commands. The owner finds the revised mock
satisfactory and the [corrected v2 Windows audit](phase2-windows-dialog-passed.json)
passes both groups, including the new two-turn dialog and preservation of 215
files. Bounded Phase 2 is complete with documented deferrals; no further owner
checks are requested.
See [the contract](PHASE2_LESSONS.md), [generated cloud report](phase2-cloud-acceptance.json)
and [short Windows check](PHASE2_WINDOWS_ACCEPTANCE.md). Phase 1 evidence/deferrals remain unchanged.

| Phase | Outcome | Dependencies |
| --- | --- | --- |
| 2 | Explicit-submit Markdown lesson with deterministic mock, resume and completion | Foundation and provider seam |
| 3 | Complete with documented deferrals: required GPT subscription controls, bounded context, streaming/cancellation and durable native lessons | [Accepted scope and evidence](PHASE3_CLOSEOUT.md) |
| 4 | Implemented; [Windows workflow completed by owner report](PHASE4_WINDOWS_OUTCOME.md). The [0.3.22 coverage fix](PHASE4_COVERAGE_FOLLOWUP.md) passes 410 tests/lint/typecheck/build. [Closeout reviewed](PHASE4_CLOSEOUT.md), pending the original local diagnostic only | Completed bounded Phase 3; [implementation plan](PHASE4_PLAN.md), reliable observations and versioned rubrics |
| 5 | Core/native foundation preserved; 5A–5C implemented through 0.5.5. Initial outline generation accepted by owner report; confirmed revision failure has a prompt repair and one new local check. Approval/reopen pending. [Revised plan](PHASE5_STUDY_AREAS_PLAN.md) continues with 5D–5F | Validated goals/prerequisites/evidence, durable AI proposals, explicit outline/lesson approval, generic lessons/checks and feedback/revision handling |
| 6 | `ts-fsrs`, cards, due queues and linked review evidence, integrated into study-area activity plans | Separate review-item and competency states; recall review does not substitute for broader understanding |
| 7 | Dashboard, standard Bases, external Voice import | Complete underlying learning loop |
| 8 | [Learn before incorporating source material](PHASE8_LEARN_BEFORE_INCORPORATING.md): artifact queue, lessons/quizzes, demonstrated competency, then reviewed refactoring and links into existing knowledge | Validated assessment/mastery, goal/prerequisite planning, source traceability and safe note changes |
| 9 | Performance, recovery/migrations, sync, accessibility, release docs | Representative end-to-end workflows, including the incorporation gate |

Each phase has its own review and acceptance boundary. Phase 1 does not authorize
implementation of later phases. A minimal command/picker can support Phase 2
without bringing the polished dashboard forward.

November 16 clarification: the everyday study-area/lesson/activity interface
belongs with the learning workflow in Phase 5; optional dashboards do not postpone
it. A reviewed rough outline plus one detailed lesson at a time is consistent with
the original design, without promising automatically complete curricula in every
discipline. Keep current schemas/evidence intact while designing the new layer.
The interim [Windows procedure](PHASE5_WINDOWS_CHECK.md) is not sufficient evidence
of the missing AI-planning lifecycle; no completed test rerun is requested.

Owner request November 15: add the queued-source learning/incorporation workflow
as a future phase. Phase 8 is reserved for it; the former Phase 8 hardening/release
work moves to Phase 9. Phases 5–7 keep their existing scope and numbering. Material
must qualify through demonstrated understanding before it enters the knowledge
vault; merely importing or reading it does not qualify it. This roadmap update
does not start the feature or require a new local test.

Owner clarification November 14: Phase 4's native interface includes user-facing
learning settings for repetitions, minimum elapsed spacing, sessions/contexts and
contradiction recovery, with general defaults and subject overrides. These controls
and compatible v2 spacing are now [implemented](PHASE4_LEARNING_SETTINGS.md).
The requirement is tracked in [PRD](PRD.md#user-facing-learning-settings); review
scheduling remains in the later review phase.

Future interaction work must include the owner's November 14
[lesson heading rules](PRD.md#lesson-organization-for-a-future-phase): level 1
Lesson/Conversation/Notes, level 2 concept explanations, unnumbered Q/A exchanges,
and nested clarifications with a return to the parent conversation. Schedule its
own design/compatibility work when a future phase is authorized; it is not part
of the current subscription or math-formatting fix.

## Phase 2 Windows feedback milestone

The owner supplied a [passing pre-feedback Windows audit](phase2-windows-acceptance.json)
for both subjects, pause/cancel history, counts and preserved saved files. 0.2.1
refines the interaction to minimal Markdown dialogs, paired replies, new response
areas and status-only notifications. The earlier report remains valid evidence
for its executed checks. The owner considers the revised mock functionality okay;
the [new report](phase2-windows-dialog-acceptance.json) fails an exact-input
comparison. The [returned diagnostic](phase2-windows-audit-diagnostic.json)
identifies an older legacy three-attempt session. A reproduced audit bug compared
historical snapshots with the latest shared answer. The v2 helper fixes that
comparison while retaining snapshot/lineage/output validation and exact current
input checks. The [corrected Windows report](phase2-windows-dialog-passed.json)
now passes: four completed sessions, including two dialog turns, two historical
legacy input differences and preservation of 215 files. This closes the discrepancy;
do not repeat the lesson flow or audit. The prior failures remain archived.
The latest UI direction removes redundant reply-parent labels/numbering as
requirements and proposes future heading-localized side conversations.
No completed baseline,
Phase 1/GPT acceptance, performance review or provider gate is rerun by implication.

## Phase 3 authorized implementation

The owner explicitly authorized [the bounded Phase 3 plan](PHASE3_PLAN.md),
superseding the earlier planning-only status. `phase3/gpt-subscription` starts at
the completed Phase 2 tip `ad3d1ae`. Plugin 0.3.2 delivers independent native
controls, bounded context/manifests, output validation, Codex protocol/stdio,
gated native launcher, cancellable owned installation/connection checks, pre-flow byte baselines and
version-2 exact-submit/recovery integration. See
[the contract](PHASE3_INTEGRATION.md) for ownership and provisional limits.

At the historical 0.3.2 milestone, **Phase 3 was not complete**: [eligibility,
production isolation and real Windows authentication lifecycle](PHASE3_READINESS.md)
were unverified. The later [closeout](PHASE3_CLOSEOUT.md) supersedes that status.
Connect/Sign in refuse before app-server startup; inference has separate gates.
The [launcher diagnostic](PHASE3_LAUNCHER.md) can check version/schemas without
auth/model requests. Diagnostic v2 adds selected-root preservation; the
[short Windows utility check](PHASE3_WINDOWS_LAUNCHER_CHECK.md)
[passed on one machine](phase3-windows-installation-passed.json): native x64
0.162.1, schema matching Linux, confirmed cleanup and 1 unchanged synthetic file,
with zero auth/model requests. No rerun is requested. It does not attest
app-server isolation/authentication. The owner approved the
[primary-route revision](PHASE3_ROUTE_PROPOSAL.md) for gated implementation:
fresh app-specific OAuth, direct Responses and protected local credentials.
The [Windows primitive check](PHASE3_LOCAL_PROTECTION.md) passed;
153 automated tests passed. The [encrypted-store candidate](PHASE3_CREDENTIAL_STORE.md)
also passed its one-machine Windows generated-record exercise: all 15 checks,
cleanup and 1 unchanged Learning file on Node 26.13.1. Do not repeat either test.
OAuth login/inference and new durable variants are not enabled; actual
multi-process renewal and live gates remain. Source-only
review of current Codex 0.167.2 found the inherited role/instruction reads still
present; the installed pin remains 0.162.1. Authoritative included-use permission remains a per-turn gate.
Synthetic subscription failures do not close real failure evidence; deliberate
exhaustion is not required or permitted. The short future Windows plugin check is
prepared but unrun. No Phase 1/2 acceptance, waived performance routine, passed
standalone GPT smoke test, optional provider, later phase or merge is included.

The [OAuth authentication boundary](PHASE3_OAUTH.md) now implements bounded
HTTP/discovery/JWKS, jose ID-token validation, owned loopback, protected machine
registrations and checkpointed refresh/cancellation/sign-out. Full checks pass
209 tests on Linux Node 26.13.1/npm 12.2.2. The [v2 Windows consent/catalog check](PHASE3_WINDOWS_CONSENT_CHECK.md)
passed validation, protected read-back, eight visible models, Disconnect
preservation and sign-out/revocation with zero inference and one unchanged
Learning file. The 655,729-byte catalog fits the separate 2 MiB bound; the prior
failure remains archived. No rerun is requested. The [included-use investigation](PHASE3_INCLUDED_USAGE.md)
establishes the documented personal-control path for the owner-confirmed
configuration. [Direct request/stream handling](PHASE3_RESPONSES.md) is now
fixture-tested and default blocked, with internal protected-session/model/revision
binding. Plugin 0.3.3 exposes native auth controls and pinned HTTPS for the
[zero-inference desktop check](PHASE3_NATIVE_AUTH.md), now passed and accepted.
The ten report checks pass with zero inference, one original Learning file
unchanged and one added; selected sign-out/revocation completed. No rerun is
requested. Plugin 0.3.4 adds [v3 lessons/v2 manifests and gated native inference
wiring](PHASE3_DIRECT_LESSONS.md), with exact pre-HTTP persistence, usage/registration
binding and abort-aware draft/insertion recovery. The [Windows v3 durability
report](phase3-windows-direct-lessons-passed.json) now passes seven checks/five
synthetic requests with zero auth/model requests and 2 original files unchanged.
That check is closed. **245 tests**, lint, typecheck and build pass on Node
26.13.1/npm12.2.2, including the new read-only [native renewal collector](PHASE3_NATIVE_RENEWAL.md).
The native renewal report now passes all eight checks: one naturally due Renew,
ready access/eight models, zero inference and 2 original files unchanged. It is
closed; no rerun. Helper Node24.20.0/plugin0.3.5 retains its actual runtime.
Plugin 0.3.5 shows that check's local date/time so the owner can close Obsidian
and return later before checkpointing; no blind polling or new consent is needed.
Plugin 0.3.6 adds immediate/persistent settings feedback; its
[small UI check](PHASE3_SETTINGS_FEEDBACK.md) passed by owner report and is closed.
The [Windows process-ownership check](PHASE3_AUTH_CONCURRENCY.md) now passed ten
checks: three child processes with DPAPI/ACLs, generated records/fake HTTP, cleanup,
zero real auth/model requests and 2 unchanged Learning files. It is closed.
The 0.3.7 [pending-consent unload check](PHASE3_NATIVE_UNLOAD.md) now passes all
eleven checks, zero inference and 2 unchanged Learning files; it is closed.
Plugin 0.3.8 adds stable sign-in labels, protected validated display metadata and
returning identity/revision read-back. Its [identity check](PHASE3_NATIVE_IDENTITY.md)
now passes all twelve checks with zero inference and 2 unchanged original files;
it is closed. Plugin 0.3.9 fixes settings clipping; the [short visual
check](PHASE3_SETTINGS_LAYOUT.md) passed by owner report. Plugin **tutor 0.3.10**
prepares [one bounded live check](PHASE3_NATIVE_LIVE.md) with two explicit
requests, automatic second-response cancellation and offline recovery. Its
first Windows result failed at response MIME handling after HTTP200 and one
request; prior files and no-resend recovery passed. Version0.3.11 aligns SSE
selection with the official SDK and prepares a fresh-lesson check. Its result
is pending; general inference remains gated.
The second0.3.11 run received text, then hit the capability guard; its exact
rejected event/item is unknown. Version0.3.12 adds redacted event diagnostics and
limits the next native check to one submission, with both prior lessons preserved.
No parser capability is enabled; full acceptance stays open.
The returned 0.3.12 report isolates an unknown event type after190 accepted events;
44 original files and no-resend recovery passed. Full false is expected. Version
0.3.13 adds diagnostic names/fingerprints only, retaining the one-request limit
and all parser refusals. All three failed lessons stay untouched; no0.3.12 rerun.
See [the review and next capture](PHASE3_RESPONSES.md#returned-unknown-event-diagnostic--0313).
The 0.3.13 result now identifies `response.metadata`, with 59 prior files unchanged
and no-resend recovery passed. Version 0.3.14 adds strict known-shape metadata
handling while preserving model/identity/safety and terminal-output checks. Only
one new compatibility request is prepared; general tutoring and two-send
acceptance remain blocked. All four failed lessons stay preserved. [Current decision](PHASE3_RESPONSES.md#identified-metadata-event-and-bounded-compatibility--0314).
Direct inference/editor behavior, other pending
HTTP/refresh unload, account changes and real-account simultaneous refresh remain
unverified. Production inference stays gated.
