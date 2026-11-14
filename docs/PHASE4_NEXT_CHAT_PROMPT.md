# Continue with Phase 4b

November 14, 2026 (America/New_York). Foundations 1–3 and native storage/transport
part 4a and 4b's learning-settings portion are implemented. Native assessment/
results/correction workflow and connecting its progress views remain.

```text
Continue isaplane/tutor in the existing checkout on phase4/assessment-mastery.
Read AGENTS.md, docs/HANDOFF.md, docs/PRD.md, docs/PHASE4_PLAN.md and
PHASE4_ASSESSMENT_VALIDATION.md, PHASE4_DURABLE_ASSESSMENTS.md,
PHASE4_MASTERY.md, PHASE4_NATIVE_BOUNDARY.md and PHASE4_LEARNING_SETTINGS.md under docs/, plus relevant
architecture/data-model/testing guidance. Inspect actual Git/files/tooling.
Phase4 assessment/mastery/correction is authorized; no repeat permission needed.

Finish 4b: native assessment capture/results/corrections and progress integration.
Learning settings are already implemented under Settings → tutor → Learning rules:
general defaults and partial subject overrides for successes, elapsed hours,
sessions, contexts, answers/context and contradiction repair. Initial gap 0 means
no elapsed requirement until configured. Strict learning-preferences.v1 lives in
the existing plugin settings envelope. Keep drafts/validation/serialized saves.
Separate mastery-policy.v2/explained-mastery.v2 use immutable submission times,
count earliest eligible spaced captures across contexts and retain too-close
answers/failures/repair support. V1 files and semantics are unchanged. Use current
preferences through configuredMasteryPolicy or configuredExampleMasteryPolicy,
then MasteryService.querySpaced. Show actual rules; refresh/refuse stale display
if preferences change during the read. No model request or history edit on changes.
Custom rubric/context mappings remain explicit; counts cannot invent contexts.
Review scheduling/reminders remain separate later work; Phase5+ is not authorized.

Runtime/package is 0.3.18, Phase3 closeout12e4ae7. Milestone 1 is 35d5338,
2 is f839ccb, 3 is 1e73de0, 4a is da0f381; inspect Git for the settings milestone.
Latest actual checks are in TESTING.md and ignored
work/phase4-learning-settings-check.log:380 tests (21 new), zero failures/
skips, lint/typecheck/build passed. The local preferred toolchain
is ignored work/toolchain/node_modules/.bin (Node26.13.1/npm12.2.2).
Preserve phase3/gpt-subscription and all branches/work. No reset/worktree/force push,
merge or release. Standing milestone handoff/checks/commit/push authorization applies.

4a supplies ObsidianAssessmentIO atomic wx/write/sync/close, exact read-only
verifyAssessmentCheckpoint, SubscriptionAssessments, separate Session/ResponseClient
assess methods and NativeSubscriptionAdmission.wrapAssessment. Teaching admission
never implicitly enables assessment HTTP. Main/plugin controls remain unwired.
Compose these with a fresh exact test-vault marker check before HTTP, actual native
fetch/storage, selected personal registration/model and memory credit-off review.
Keep purpose/session/vault/model binding, protected revision/catalog/one lease,
bounded HTTP and owned cancellation. Disconnect/unload/provider, context or folder changes must stop
and await session cleanup plus durable service work. Learning-rule saves are read-only
with respect to assessments; they must invalidate any displayed progress calculation. HTTP and lease cleanup failure
withhold completion. Generated native-condition fixtures do not attest live grading.

Add an explicit native assessment action on a fresh exact answer, chosen target,
assistance and meaningful configured condition. Make the separate request clear.
Show criterion evidence and explained state/coverage with minimal controls.
Corrections append replacement/supersession records; edited answers require fresh
snapshots and explicit reassessment. Ordinary teaching/editing stays unchanged.
No automatic grading/backfill of old lessons. Prepare one focused new Windows
workflow/settings check only when complete integration is ready; no owner test now.

Preserve exclusive fresh Start dispatch, exact immutable request/prompt bytes,
terminal-only opaque completion, validated-intent commit point and idempotent v1
assessment event identity. Duplicate/reopen/cancelled/uncertain recovery never resends.
Preserve old v1 schemas/hashes and tutor.v1/v2 pairing. Mastery rules stay explicit,
versioned/provisional; manual/generated/legacy records excluded. Retain failures
and repair support; no count inflation from repeated exact prompts/turns/exercises.
Default32/max64 seed plus 256 dependencies; favorable sliced evidence cannot assert
reliability. Completeness is current local indexed target, not lifetime/offline data.
No persistent mastery cache; existing vault notifications remain required.

Preserve all 41 docs JSON files, four failed lessons, accepted completed/cancelled
lessons and subsequent normal lessons/private drafts. No completed Windows/auth/
Phase1/2/3/GPT smoke or waived performance rerun; no uncertain replay. Actual post-fix
math adherence/rendering is owner-deferred; no standalone test or old-output rewrite.
Never access a primary vault or copy credentials/change HOME/CODEX_HOME/use paid
fallback. Keep OneDrive shared source/plugin and separate local settings/writer/auth.
The nested heading/Q/A redesign, optional providers, FSRS/planner/dashboard/Voice,
Linux desktop certification, Phase5+, merge and release remain out of scope.
Keep owning docs/handoff current; do not rerun passing suites for docs-only changes.
Use concise progress updates and GitHub links for owner instructions.
```
