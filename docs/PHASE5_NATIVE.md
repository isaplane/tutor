# Phase 5 native goals and activity selection

November 15, 2026 (America/New_York). The owner instructed continuing after the
core milestone `8cebff8`. This is milestone 2 of [PHASE5_PLAN.md](PHASE5_PLAN.md),
on `phase5/goals-planner` in the existing checkout. The design below was written
before implementation; the result is recorded below. No Phase 6+, merge, release
or completed Windows acceptance rerun.

**November 16 follow-up:** the owner inspected the goal/planning UI and clarified
[study areas with AI-led planning](STUDY_AREA_WORKFLOW.md). Runtime0.3.25 removes
Description from the editor and moves progress/diagnostics into an optional window.
The design below remains the interim foundation; it is not the desired study-area
and agreed-lesson workflow. A complete Windows outcome has not been reported.
The owner subsequently instructed proceeding with the
[revised study-area design](PHASE5_STUDY_AREAS_PLAN.md), now written.
[5A](PHASE5A_LOCAL_WORKFLOW.md), [5B](PHASE5B_DURABLE_PLANNING.md) and
[5C native study areas](PHASE5C_NATIVE_STUDY_AREAS.md) are now implemented through
0.5.2. These older controls retain their 0.3.25 behavior. The first new study-area
outline check is ready; lesson execution/feedback remain 5D/5E.

## Bounded native design

1. **Plan learning goals.** Open one small native modal, choose an existing goal
   from a paged catalog list and explicitly refresh its plan. Show the goal's
   candidate activities and brief readiness explanations. A separate **Progress
   and details** window shows targets/status, prerequisite names, independent
   evidence counts/requirements, coverage, exclusions and limitations. Planning
   works disconnected and sends no model/authentication request. One selected
   goal keeps this first native interface small; the core retains its eight-goal
   bound. No dashboard or automatic recommendation on startup.
2. **Create/edit a goal.** A separate editor changes name, desired
   performance, explicit targets, priority and status. New goals choose a domain;
   existing descriptions, domains and deadlines are preserved. Lists are paged; selected targets
   are never silently truncated. Save validates stable identities and same-domain
   competency references, and uses the existing owned-frontmatter repository with
   an expected-content check. Conflicts/failed saves retain the draft and original
   note. Arbitrary Markdown, unrelated YAML and original evidence stay intact.
3. **Choose an activity.** Show its explanation before selection. An alternative
   or blocked/unknown activity requires an explicit override control. The choice
   remains in memory with its blockers; choosing does not change mastery, goals,
   graph facts or provider settings. Source/rule/definition changes clear it.
4. **Start chosen lesson.** A distinct explicit action can open a new lesson only
   for the existing statistics/language starters. Bind its session to the chosen
   competency and goal, use the currently selected provider and retain existing
   native teaching admission. Other competencies can open their definition, with
   the unsupported starter explained. Never substitute another competency/provider.
   Only the later existing Submit action sends an answer; assessment stays separate.

## Source audit and freshness

Do not call `AssessmentWorkflow.progress` from planning: its audit may append
invalidation events. Add a read-only source using the existing bounded ledger
window, durable attempts, native action receipts and immutable change intents.
Verify each relevant native receipt against its attempt. Saved invalidation or
correction intents must match committed events. Effective native evidence must
still match the exact current question/answer and indexed session definition read
through `ObsidianNoteIO`, including unsaved text; previously invalidated/superseded evidence remains excluded
without demanding that old text be restored. Missing/conflicting/edited sources,
pending recovery and malformed metadata withhold readiness without rewriting them.
Recheck the bounded window and source inputs around the v2 mastery query.

The planner shares the current saved learning preferences and explicit example
rubric policies. No policy is invented for custom rubrics. Bound audits to the
existing assessment/dependency budgets and limit source reads per query; no
lifetime-history or whole-session directory scan or automatic recovery. Individual
attempt loads retain their existing bounded history checks. Cache writes already owned
by the ledger remain derived data, not evidence or planner authority.

Invalidate synchronously for relevant vault create/modify/delete/rename and editor
events, including assessment attempt/action/change files that the evidence ledger
does not index. Ignore derived cache/folder-create noise. A pending index refresh
must not expose an old plan; flush pending indexed changes before planning and
refuse unresolved refreshes. Settings, direct local evidence actions, rebuild,
modal close and unload invalidate pending work/selections. Revalidate a bounded
plan before selection or lesson creation so unnotified source edits cannot grant
readiness from a saved screen. An accepted local write may finish after its commit
boundary; queued/closed/stale actions must refuse before that boundary.

## Verification and preservation

Add generated read-only-audit, goal-editor, modal and actual plugin-composition
tests: saved/unsaved source edits, malformed/pending metadata, coverage/conflicts,
settings/goal/source changes during reads, ignored cache/folder noise, failed saves,
duplicate clicks, close/unload, explicit override, exact lesson goal/target binding,
no model/auth calls from planning and no assessment/backfill. Run the locked
Node26.13.1/npm12.2.2 checks and preserve all 41 archived JSON files, exact requests,
old lessons/attempts, v1/v2 mastery rules and no-resend recovery.

Prepare only a focused new Phase 5 Windows check after the native behavior is
implemented. Use a new missing/empty phase-specific disposable vault and the exact
existing marker. Do not touch a primary vault or repeat earlier acceptance/auth/
assessment work. The original Phase 4 coverage diagnostic and Windows report-copy
behavior remain unverified; math and broader performance/platform claims stay deferred.

## Implemented result — 0.3.24

`GoalEditor`, `NativeGoalPlanner`, the two native modals and plugin notification/
lesson composition implement this design. Catalog pages contain at most 32 entries
in the UI (API maximum 64); the selected targets retain the existing 128 bound.
The core's graph/evidence/candidate bounds are unchanged. The native planner checks
indexed graph definitions before/after planning, audits at most 256 observations
per evidence query and reads each effective session source once per audit pass.
It repeats the bounded window/source checks around the v2 query and at explicit
Choose/Start. Unknown/offline files and future sync arrivals are not certified.

Goal Save uses an expected entity hash inside the repository update and checks
active state/catalog revision before mutation. Renamed notes, unrelated YAML and
saved/unsaved authored text are preserved. Duplicate saves/clicks are suppressed;
closed dialogs cannot commit queued work. A failed refresh leaves readiness blocked
until a successful refresh/rebuild. Derived cache/folder-create notifications do
not invalidate plans; real attempt/action/change notifications do, even when the
ledger does not index those files.

Only the two existing statistics/language competency IDs have configured policies
and lesson starters. Custom competencies remain inspectable with missing-policy/
starter explanations; there is no invented mapping. New lessons preserve the
chosen goal/target and selected provider. Unconfigured ChatGPT refuses, with no
fallback or authentication. A configured selection uses the existing native
admission and binding. The Start guard runs at the first accepted durable write;
local creation can finish after that point without a model request or rollback.

**477 generated tests (36 new), zero failures/skips, lint, strict typecheck and
build pass** on Linux Node26.13.1/npm12.2.2. The tests include the actual plugin
with fake Obsidian/storage/auth/HTTP boundaries, not a live account or Windows app.
[Detailed evidence](TESTING.md#phase-5-native-goals-and-planning--0324).
All 41 archived JSON reports, persisted schemas, v1/v2 rules, exact prompts and
provider/admission files are preserved. Version roots advance together; dependency
pins/engines do not change.

At that milestone the [focused new Windows check](PHASE5_WINDOWS_CHECK.md) was
ready but **unrun**.
It exercises only the new goal/plan/choice/local-creation UI with Mock; it cannot
substitute for primary-route evidence. Prior scoped subscription acceptance stays
accepted. The November 16 clarification below revises the Phase 5 completion
boundary beyond this interim UI check.

## UI feedback — 0.3.25

The owner found Description redundant with Desired performance and the default
planner overwhelming. Remove that input without deleting stored descriptions.
Keep the selected goal, suggested activity, brief rationale and choice/start
actions in the main window. Put priority/targets, counts, detailed prerequisites,
coverage, diagnostics, evidence links and rule limitations into **Progress and
details**. Opening it reads the existing in-memory plan; it makes no request,
recomputation or evidence write. Invalidation and parent close close the child
window, and current readiness/explicit override guards remain unchanged.

**478 generated tests (1 new), lint/typecheck/build pass**. Tests verify optional
counts with no extra planning/writes, guided evidence/current rules through the
plugin, and child closure on invalidation/parent close. Existing lifecycle and
provider tests still pass. No Windows check or real model request was run.

The complete study-area/AI outline/lesson/activity/feedback lifecycle remains
unimplemented; [5A](PHASE5A_LOCAL_WORKFLOW.md) supplies its local record/approval core.
The [workflow reconciliation](STUDY_AREA_WORKFLOW.md) explains the original Phase 5
requirement and revised design work needed; a test of these interim controls alone
cannot complete that scope. Earlier Phase 4 acceptance and its open diagnostic
are unchanged.
