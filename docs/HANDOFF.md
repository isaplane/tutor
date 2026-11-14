# Phase 4 native assessment boundary complete; interface next

Updated November 14, 2026 (America/New_York). Read `AGENTS.md`, [PRD](PRD.md),
[Phase 3 closeout](PHASE3_CLOSEOUT.md), [Phase 4 plan](PHASE4_PLAN.md),
[durable assessments](PHASE4_DURABLE_ASSESSMENTS.md), [mastery](PHASE4_MASTERY.md)
and [native boundary 4a](PHASE4_NATIVE_BOUNDARY.md). Use the
[next-chat prompt](PHASE4_NEXT_CHAT_PROMPT.md). Inspect actual Git/files.

**Phase 3 is complete with documented deferrals; Phase 4 is authorized.**
Milestones 1–3 and native integration part 4a are implemented and fixture-validated.
Part 4b remains: native capture/results/corrections and user-facing learning
settings. The complete native workflow is not activated or ready for owner testing.
No merge, release, Phase 5+ or repeated completed acceptance is authorized.

## Latest owner requirement

Expose learning settings in the plugin, with general defaults and subject overrides:
required successful independent answers, minimum elapsed spacing, sessions/contexts
and successes after a contradiction. The owner explicitly agreed to this behavior
and allowed later scheduling if already planned. It was not assigned a settings
milestone; it is now explicitly in Phase 4b. [Requirement](PRD.md#user-facing-learning-settings).

Current v1 mastery supports counts/conditions but has no spacing rule or settings UI.
Add compatible versioned spacing semantics before offering the control. Use capture/
submission times rather than grading latency. Preserve historical interpretation,
show exclusions and recompute from saved evidence without deleting observations or
regrading through the model. Review scheduling/reminders remain separate future work.

## Git and runtime baseline

- This work continued clean from **1e73de09fe653dd2e57667b767d00f964c8e8089** in
  `/workspace/tutor`, branch **phase4/assessment-mastery**. Milestone1 is35d5338;
  milestone2 isf839ccb; milestone3 is1e73de0. Phase3 closeout remains12e4ae7.
  Preserve all existing branches, including `work` at `bee802c`; no reset/worktree/
  merge/force push. Actual milestone commit/upstream are recorded in Git history.
- Package/runtime stays **0.3.17**, Phase3 runtime baseline7a5438f. `main.ts`, native
  controls and settings are unchanged. Assessment HTTP has a separate default-blocked
  policy even when teaching inference is enabled. No native assessment command,
  learning-setting control or real assessment request is enabled by this milestone.
- Standing milestone checks/commit/push authorization remains active. Exclude auth
  files, local logs, dependency caches and generated execution artifacts from Git.
  Only intentional generated repository test fixtures belong in source control.

## What Phase 3 established

The required app-specific subscription OAuth/Responses path works through native
Windows controls in the existing marked test vault. Selected personal sign-in/
model, credit-off review, protected revision/lease/catalog checks, exact durable
pre-HTTP request/snapshot/evidence, strict stream/model/output validation and
owned cancellation remain enforced. No paid fallback, arbitrary tools/vault reads,
automatic authentication on load or automatic uncertain resend. Normal Start
sends nothing; explicit Submit continues lessons. Legacy Codex stays blocked.

Native first-reply insertion and separate cancellation/recovery checks are
accepted. The owner reports ordinary questions/answers with reasonable responses.
The [closeout matrix](PHASE3_CLOSEOUT.md#completion-review) links the accepted
storage/authentication/renewal/identity/usage/editor evidence and distinguishes
fixtures from native evidence. No completed Windows check is repeated.

Preserve all **41 tracked documentation JSON files** (40 reports plus the research
source inventory), all **four failed lessons**, the accepted
completed and cancelled lessons, and subsequent normal lessons/private drafts.
Historical diagnostic full false stays false; do not invent a combined live
two-turn pass. No old request replay, raw draft upload or remote-stop/refund claim.

Version0.3.17 adds Obsidian `$...$` / display `$$` instructions as `tutor.v2` for
new explicit submissions. Exact v1 requests remain readable, prompt/version pairs
are validated, and old output is not rewritten. Actual post-fix model adherence
and Obsidian rendering are **owner-deferred**, not passed. Include an observation
in an appropriate future interaction if useful; no standalone math test now.

## Validation and preservation

`npm run check` passed **359 tests (20 new), zero failures/skips, lint, strict
typecheck and build**. [Testing record](TESTING.md), log
`work/phase4-native-boundary-check.log`. New cases exercise separate assessment
admission, exact requests/checkpoints, HTTP/lease cleanup, cancellation and restart,
selection/model/revision/catalog bindings and atomic desktop creation. Two actual
child processes compete for one Start path. New filesystem cases use fresh marked
Linux fixtures and preserve an original generated note. OAuth/model output and
native-condition assertions are generated; no real credentials, HTTP/model request,
existing vault or Windows desktop acceptance is accessed or claimed.

Exact Node26.13.1/npm12.2.2 remain in ignored `work/toolchain`; use
`export PATH="$PWD/work/toolchain/node_modules/.bin:$PATH"` before npm commands.
Dependencies/engines/lockfile/package version remain unchanged. No completed
Windows/auth/GPT/Phase1/2/3 acceptance command or waived benchmark was repeated.
Old v1 schemas/hashes/prompts/replay/assessment attempts and all 41 docs JSON files
remain preserved. Existing source changes are the shared Responses HTTP client,
protected-session response helper, native admission wrapper and one provider-port
comment. New behavior uses distinct assessment entry points; teaching validation
and defaults remain compatible. Documentation/preservation checks are recorded
separately, without rerunning passing code checks for documentation-only edits.
The audit against `1e73de0` preserves all 41 docs JSON files and 174 existing
source/test/toolchain files, with the four reviewed source/comment changes excluded.
All 365 local links and 54 anchors across 15 affected Markdown files and Git whitespace
pass; details are in `work/phase4-native-boundary-preservation-and-links.json`.

Broader accounts, real simultaneous grants, full crash/exit, all pending-auth unload,
teaching quality and remote-stop/refund claims remain outside established evidence.
Primary vaults, Linux desktop certification, optional providers, Phase5+, planner/
FSRS/dashboard/Voice, release and merge remain excluded. Do not force refresh,
require another account or exhaust quota to manufacture evidence.

## Completed Phase 4 foundations

[Milestone1](PHASE4_ASSESSMENT_VALIDATION.md) validates exact bounded proposals,
pinned rubrics and source spans; educational eligibility is separate from technical
replay. Old teaching independent/native_text fields and manual/generated/legacy
records cannot establish new independent mastery.

[Milestone2](PHASE4_DURABLE_ASSESSMENTS.md) saves exact capture/request/model/operation
and writer/owner binding before dispatch. Only the fresh successful exclusive Start
invocation may send. Terminal-only opaque completion, exact accumulated output and
an active operation precede the validated intent commit point. Later cancellation
may finish that accepted local commit; earlier cancellation/late output cannot
create evidence. Duplicate/reopen/uncertain recovery never resends. Records retain
bounded immutable history, private drafts and idempotent v1 event identity.

[Milestone3](PHASE4_MASTERY.md) has explicit provisional policies and explained
results, including contributions, exclusions and contradictions. Example rules use
3 whole-rubric independent successes across 2 sessions/both contexts; 2 strictly later
same-condition successes repair a contradiction. Repeated prompt/exercise/turn
identities cannot inflate evidence. Current definitions must match. Queries use
32/max64 seed assessments plus 256 bounded dependencies; a favorable slice cannot
assert reliability. Completeness means current local indexed target, not lifetime/
unsynced history. No persistent mastery cache; vault-change notifications remain
required. Corrections/invalidation recompute without changing historical evidence.

## Completed native integration part 4a

[Native boundary contract](PHASE4_NATIVE_BOUNDARY.md) owns details. New
`ObsidianAssessmentIO` provides true wx creation under canonical marked desktop
paths, with symlink/path/size checks, write/sync/close and no overwrite. New
`verifyAssessmentCheckpoint` rechecks exact dispatch state, owner, request/source,
current target and committed submission before HTTP; it cannot recreate fresh send
permission or recover a saved attempt.

`SubscriptionAssessments`, `SubscriptionSessions.assess` and
`SubscriptionResponseClient.assess` preserve explicit selection/review,
purpose/session/vault/model binding, fresh catalog/protected revision, one lease
and owned cancellation. HTTP completion waits for body cleanup (2-second bound),
then session lease cleanup; either failure withholds assessment evidence. The
assessment policy is independently default-blocked. `wrapAssessment` shares the
native teaching owner and exact single-body gate. No auth/renewal/retry/fallback.

These pieces are not yet composed in `main.ts`. Native activation must additionally
recheck the exact disposable marker before HTTP, wire actual native fetch/storage,
selected personal account/model and memory credit-off review, and close/drain owned
work on Disconnect/unload/settings changes. Generated tests do not certify Windows
filesystem/power-loss/OneDrive races or real grading.

## Next task: Phase 4b

Implement user-facing learning settings and the native assessment/correction workflow.
Start with compatible versioned learning preferences/spacing rules and their native
settings controls; persist validated defaults/subject overrides, disclose rule
changes and recalculate without model requests or history edits. Keep old v1 policy
interpretations intact. Then compose the 4a boundaries into explicit native actions:
chosen competency/condition, assistance declaration and a fresh exact answer capture.
Make the additional model request clear; ordinary Submit/editing must retain teaching
behavior and never backfill assessments from old lessons.

Show rubric results/source evidence and explained state/coverage with minimal controls.
Corrections append replacement/supersession records; edited answers require a fresh
snapshot and explicit reassessment. Share owned lifecycle with teaching; enforce
marker/selection/credit-off/revision/catalog/lease/HTTP and exact durable admission.
Preserve separate known prompt versions and no-resend recovery. No model-assigned
competency/provenance or silent definition changes.

When the complete workflow is ready, prepare one focused new Windows check for the
assessment/settings/correction behavior. The owner-deferred math observation can
join a suitable future interaction; no standalone math or completed acceptance rerun.
No local owner test is requested now.

The full [Lesson/Conversation/Notes and nested Q/A hierarchy](PRD.md#lesson-organization-for-a-future-phase)
is separate future work. Preserve OneDrive shared source/plugin files and separate
local vault/settings/writer/auth identities. Inspect actual path/exact marker before
writes; never a primary vault or credential copies/HOME/CODEX_HOME changes. Use
concise numbered Windows steps and GitHub links when the new workflow is testable.
