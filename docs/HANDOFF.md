# Phase 4 learning settings implemented; native assessment workflow next

Updated November 14, 2026 (America/New_York). Read `AGENTS.md`, [PRD](PRD.md),
[Phase 3 closeout](PHASE3_CLOSEOUT.md), [Phase 4 plan](PHASE4_PLAN.md),
[durable assessments](PHASE4_DURABLE_ASSESSMENTS.md), [mastery](PHASE4_MASTERY.md)
and [native boundary 4a](PHASE4_NATIVE_BOUNDARY.md), then
[learning settings](PHASE4_LEARNING_SETTINGS.md). Use the
[next-chat prompt](PHASE4_NEXT_CHAT_PROMPT.md). Inspect actual Git/files.

**Phase 3 is complete with documented deferrals; Phase 4 is authorized.**
Milestones 1–3, native boundary 4a and 4b's learning-settings portion are implemented
and fixture-validated. Plugin **0.3.18** exposes editable rules and subject overrides.
Part 4b still needs native capture/results/corrections and using the current rules
in its progress view. The complete native workflow is not activated or ready for
owner acceptance testing.
No merge, release, Phase 5+ or repeated completed acceptance is authorized.

## Latest owner requirement

Expose learning settings in the plugin, with general defaults and subject overrides:
required successful independent answers, minimum elapsed spacing, sessions/contexts
and successes after a contradiction. The owner explicitly agreed to this behavior
and allowed later scheduling if already planned. It was not assigned a settings
milestone; it is now explicitly in Phase 4b. [Requirement](PRD.md#user-facing-learning-settings).

This requirement is now implemented under **Settings → tutor → Learning rules**.
Strict `learning-preferences.v1` stores general defaults and partial domain-ID
overrides. Blank subject fields inherit current defaults; saving is explicit and
failed/invalid saves retain editable drafts. Initial values are 3 successes,
0 elapsed hours, 2 sessions, 2 contexts, 1 answer/context and 2 contradiction-repair
successes. Counts and whole-hour gaps have visible validated bounds. A positive
gap must be selected to enable elapsed spacing (24 hours = 1 day).

Separate `mastery-policy.v2` / `explained-mastery.v2` use immutable submission times,
explain too-close answers and recompute from saved observations without edits or
regrading. V1 policy/projector source and interpretation remain unchanged.
Review scheduling/reminders remain separate future work. See the
[full contract](PHASE4_LEARNING_SETTINGS.md).

## Git and runtime baseline

- This work continued clean from **da0f3818d13b1205b06860ecf8c1a6320917c90b** in
  `/workspace/tutor`, branch **phase4/assessment-mastery**. Milestone1 is35d5338;
  milestone2 isf839ccb; milestone3 is1e73de0; native 4a is da0f381. Phase3 closeout remains12e4ae7.
  Preserve all existing branches, including `work` at `bee802c`; no reset/worktree/
  merge/force push. Actual milestone commit/upstream are recorded in Git history.
- Package/runtime is **0.3.18**, with only version changes in package/lock/manifest;
  Phase3 runtime baseline remains7a5438f/0.3.17. `main.ts` adds learning controls and
  serializes settings writes; teaching/auth/protocol contracts remain unchanged.
  Assessment HTTP has a separate default-blocked policy even when teaching is
  enabled. No native assessment command or real assessment request is enabled.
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

`npm run check` passed **380 tests (21 new), zero failures/skips, lint, strict
typecheck and build**. [Testing record](TESTING.md), log
`work/phase4-learning-settings-check.log`. The 21 new cases exercise preference
validation/migration, default/subject inheritance, native settings handlers,
failed/pending saves, marker/unload/concurrent-write behavior, elapsed boundaries,
grading latency, duplicates, context coverage, contradiction repair, correction/
invalidation and v1 compatibility. All new data/provider/native-condition assertions
are generated in memory. No real credentials, HTTP/model request, existing vault
or Windows desktop acceptance is accessed or claimed. Existing synthetic desktop,
teaching/auth/transport/storage/report and no-resend regressions also pass.

Exact Node26.13.1/npm12.2.2 remain in ignored `work/toolchain`; use
`export PATH="$PWD/work/toolchain/node_modules/.bin:$PATH"` before npm commands.
Dependencies/engines/toolchain remain unchanged; package/manifest/lock root versions
only advance to 0.3.18. No completed
Windows/auth/GPT/Phase1/2/3 acceptance command or waived benchmark was repeated.
Old v1 schemas/hashes/prompts/replay/assessment attempts and all 41 docs JSON files
remain preserved. Existing code changes are `main.ts`, the shared bounded mastery
reader, an explicit example-policy v2 helper and a test fixture's optional grading
delay. V1 policy/projector, persisted evidence schemas, providers and exact prompts
are unchanged. Documentation/preservation checks are recorded separately in
`work/phase4-learning-settings-preservation-and-links.json`, without rerunning
passing code checks for documentation-only edits.
The audit preserves all 41 archived JSON files and 178 existing source/test/tooling
files, excluding only the seven reviewed code/helper/package-version files. All
379 local links and 54 anchors across 15 changed Markdown files pass, as does
Git whitespace validation.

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
work on Disconnect/unload/provider, context or folder changes. Generated tests do not certify Windows
filesystem/power-loss/OneDrive races or real grading.

## Completed learning-settings portion of 4b

`LearningSettingsEditor` renders six bounded controls, defaults/subject selection,
explicit save/reset and feedback. Existing settings gain an additive `learning`
field; malformed/future settings fail without reset. Settings writes serialize,
preserve a folder pending reload and refuse work waiting on unload. Learning-rule
changes do not open/close providers or write evidence; provider/context/folder
settings retain their cancellation responsibilities.

`configuredMasteryPolicy` combines effective preferences with a separately pinned
explicit rubric/context mapping. It refuses more required contexts than configured;
it never invents levels or clamps counts. `MasteryService.querySpaced` uses the same
fresh bounded reader with separate v2 aggregation. Count earliest eligible captures
at least the selected gap apart, across contexts. Too-close answers stay visible
without advancing the clock; failures remain contradictions. Repair needs counted
same-condition successes strictly later and at least the gap after the failure.
The local submission clock is not independently verified. V1 `query` remains intact.

## Next task: finish Phase 4b's native workflow

Compose the 4a boundaries into explicit native actions:
chosen competency/condition, assistance declaration and a fresh exact answer capture.
Make the additional model request clear; ordinary Submit/editing must retain teaching
behavior and never backfill assessments from old lessons.

Show rubric results/source evidence and explained state/coverage with minimal controls.
Build the current configured v2 policy from saved learning preferences and use
`querySpaced`; show the actual rules. Refresh/refuse a stale display if preferences
change during an asynchronous read. The settings UI is already implemented, but
native assessment/progress views are not yet connected; do not redo settings or
claim the full workflow complete. Custom rubric/context mappings remain explicit.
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
