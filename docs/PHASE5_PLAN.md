# Bounded Phase 5: goals and explained activity planning

Authorized November 15, 2026 (America/New_York) by the owner's instruction to
begin the [Phase 5 prompt](PHASE5_NEXT_CHAT_PROMPT.md). Start: verified clean
`58cc6ce` on `phase4/assessment-mastery`, runtime **0.3.23**. Work continues in
the same checkout on `phase5/goals-planner`; prior branches remain intact.

**Current remaining work:** [PHASE5_STUDY_AREAS_PLAN.md](PHASE5_STUDY_AREAS_PLAN.md)
is the revised design, written November 16 after the owner instructed proceeding.
It defines milestones 5A–5F and the overall study-area/AI-planning completion boundary.
[5A local approval](PHASE5A_LOCAL_WORKFLOW.md), [5B durable planning](PHASE5B_DURABLE_PLANNING.md)
and [5C native area/outline review](PHASE5C_NATIVE_STUDY_AREAS.md) are implemented
at **0.5.2**. The first new Windows outline check is ready; 5D/5E remain. The milestones below retain the completed
deterministic foundation and its historical validation; do not restart them.

**November 16 clarification:** the owner wants [study areas and AI-led planning](STUDY_AREA_WORKFLOW.md).
Original Phase 5 already included AI-assisted planning; the bounded slice below
has not implemented it. The study-area layer, reviewed outline, detailed lesson/
activity plan and feedback/replanning loop are now specified in the revised design
above; 5A–5C now implement area/outline planning, while lesson execution and feedback remain.
Milestones 1–2 remain useful completed foundations;
the interim Windows check is not sufficient to close Phase 5. This supersedes the
earlier completion boundary, without changing saved rules or authorizing Phase 6+
implementation, migration, merge or release.

## Scope and completion boundary

Connect explicitly selected, active goals to their target competencies. Validate
the bounded prerequisite closure and propose deterministic activities with
inspectable reasons, evidence references, blockers and limits. A learner may
choose another activity or override readiness explicitly; that choice never
changes graph facts or saved mastery and never sends a request.

The initial bounded slice required a tested core followed by minimal native
selection/explanation controls. Milestone 1 ended with the buildable core and generated tests at 0.3.23.
Milestone 2 implemented the [native design](PHASE5_NATIVE.md) at 0.3.24, with the
focused Windows outcome not yet reported in full. The owner inspected the UI and
requested simpler controls; 0.3.25 supplies that small follow-up. FSRS/cards/due queues are Phase 6;
dashboard/Bases/Voice are Phase 7; source learning/incorporation is Phase 8.
No merge, release, optional provider, primary vault, Linux certification, heading
redesign, math rerun or waived performance work is included.

## Design and provisional choices

- Reuse existing goal, competency and typed-edge schemas and `CatalogIndex`.
  `competency.prerequisiteIds` and `prerequisite_of` edges both mean prerequisite
  before dependent. Multiple declarations of the same relationship coalesce;
  duplicate entity identities never coalesce. Ordinary links, `related_to` and
  `supports_goal` do not silently create prerequisites or goal targets.
- Add rebuildable incoming-prerequisite and diagnostic indexes to the catalog,
  with bounded query slices. Extend typed-edge domain validation. Resolve IDs,
  schema errors, missing/wrong-kind references, conflicts, domains and cycles
  before any prerequisite is considered satisfied. No new persisted graph format.
- Select at most 8 explicit goals; traverse at most 32 competencies and 128
  prerequisite declarations. Return truncation counts and refuse readiness if
  the selected graph cannot be fully validated. Bounds may be lowered for tests
  or callers, never raised above these caps. Invalid input bounds refuse.
- Read at most 16 mastery projections by default (maximum 32), with 32 seed
  assessments each (existing maximum 64 and 256 dependency records). Query only
  the selected graph; report unqueried nodes. Never scan history or backfill old
  teaching/manual/fixture evidence. Existing ledger byte/record limits still apply.
  Display at most 16 candidates by default (maximum 32), with an omitted count.
  Evidence reads prioritize the highest-ranked goal while visiting prerequisites
  before dependents. Failed reads count toward the read budget; unavailable
  projections and genuinely unqueried competencies are reported separately.
- Consume `explained-mastery.v2` under explicitly pinned rubric policies and
  `configuredMasteryPolicy` with current saved learning preferences. No inferred
  accepted levels. Only complete, current, unblocked reliable evidence can satisfy
  a prerequisite; transitive prerequisites must also satisfy. Guided work stays
  introduction. Missing policies, refused reads, conflicts and stale definitions
  stay unknown. Retain projection revisions, coverage and event IDs for explanation.
- Provisional ranking: ready activities first, higher goal priority next, earlier
  explicit deadline next, then stable competency ID. Study unintroduced material,
  practice introduced/developing material, or inspect unavailable evidence. Reliable
  targets need no activity; no automatic goal completion or due date. These are
  implementation defaults, not owner-approved educational thresholds.
- Plans are ephemeral. Capture catalog, settings and source revisions; refuse
  results changed during reads or selections made from stale plans. The read-only
  mastery source must invalidate its revision for evidence, durable attempts,
  source edits and policy changes. Native composition must supply that source
  audit/invalidation contract before displaying readiness. No persistent cache.
- Selection is an in-memory intent referencing the plan and its unchanged
  blockers. Choosing a nonrecommended/blocked activity requires an explicit
  override flag. Neither normal selection nor override grants teaching,
  authentication, assessment, graph editing or evidence-writing capability.

## Milestones

1. **Core (implemented).** Catalog query/validation additions, bounded graph
   traversal, current mastery/settings consumption, deterministic explanations,
   freshness guards and explicit choice/override; generated graph, evidence,
   boundary and mutation tests. Update owning docs, check, commit and push.
2. **Native selection (implemented).** Minimal goal picker and candidate explanation/selection
   controls; implement bounded source auditing and notification invalidation,
   explicit goal editing through the existing owned-frontmatter repository, and
   a separate explicit path into lessons. Preserve all admission and submit gates.
   Design these controls before wiring; no dashboard or automatic provider action.
3. **Focused completion review (pending owner evidence).** Test new native behavior with generated cases;
   prepare only the needed Phase 5 Windows check in a new missing/empty disposable
   vault. Keep completed Windows checks accepted. Record actual owner evidence
   and remaining limits. After the November 16 clarification, this reviews the
   bounded foundation only; the missing AI study-area workflow also needs its
   revised design/implementation/validation before overall Phase 5 completion.

## Preservation and verification

Keep all 41 archived documentation JSON files, exact requests/prompt versions,
v1/v2 mastery interpretation, append-only corrections, immutable assessment bytes,
private drafts, learning settings and offline no-resend recovery. Preserve native
marked-Windows personal registration/model/credit-off scope and separate teaching
and assessment admission. No real credentials, model requests or existing vaults
are needed for milestone 1.

Use ignored `work/toolchain/node_modules/.bin` at Node26.13.1/npm12.2.2. Run focused
new tests during development, then lint, typecheck, full generated regression suite
and build once code is ready. Audit archived bytes, source scope and documentation
links separately; do not rerun a passing code suite for documentation changes.

The owner's completed Phase 4 workflow remains accepted. Its guided result and
zero independent successes are correct. The original Windows coverage diagnostic
and actual report-copy behavior remain unverified; the generated folder-event fix
does not prove that particular local cause. Continue the read-only follow-up only
if the original diagnostic is supplied. No new assessment or acceptance rerun.

## Milestone 1 result

Implemented November 15, 2026. `planning-graph.ts` derives an ephemeral closure
from the existing catalog index; `planner.ts` provides `GoalPlanner.plan`,
`isCurrent`, `invalidate` and `choose`. The source interface accepts only a
revision, an explicit rubric policy and a read-only v2 mastery query. Results
include goal/definition note paths, prerequisite declarations, policy/projection
revisions, current numeric requirements, evidence IDs/dispositions, readiness,
blockers and coverage. Reliable intermediate evidence cannot conceal an unmet
transitive prerequisite, and does not create an invented practice need.

Any invalid/truncated selected graph withholds readiness for the whole plan.
Unparsed catalog notes also withhold readiness because their missing definitions
or edges cannot safely be inferred. An unrelated valid definition is not traversed.
Catalog reindexing still occurs on updates as before; this milestone does not
claim incremental catalog-update performance or lifetime evidence completeness.

Plans are issued in memory and checked for mutation as well as input revisions.
An explicit override returns a separate copied choice retaining blockers; it
cannot modify the plan, prerequisite satisfaction, goal status or source data.
No automatic goal completion, scheduling, authentication or model requests.

**441 generated tests (30 new), lint, strict typecheck and build pass** on Linux
Node26.13.1/npm12.2.2. [Validation details](TESTING.md#phase-5-planner-and-graph-core).
Package/manifest/lock remain 0.3.23 with unchanged dependencies and engines.
At that milestone native source auditing, notification wiring, goal editing and
selection UI were unimplemented; no owner test was requested.

## Milestone 2 result

Implemented November 15, 2026 after the owner instructed continuing from `8cebff8`.
The [native design](PHASE5_NATIVE.md) was written before implementation. Runtime
**0.3.24** adds **Plan learning goals**, **Create a learning goal** and **Edit the
active learning goal**, with paged lists, guarded owned-frontmatter saves and
audited current v2 explanations. Choose/override sends nothing; **Start chosen
lesson** separately binds the exact goal/target under the existing provider gates.
Notifications invalidate immediately and pending/stale work refuses before writes.

**477 generated tests (36 new), lint, strict typecheck and build pass** on Linux
Node26.13.1/npm12.2.2. No provider/assessment/mastery schema or learning-rule change;
no real account, model request or existing vault access. Dependencies/engines stay
fixed. [Validation](TESTING.md#phase-5-native-goals-and-planning--0324).
At that milestone the [focused Phase 5 Windows check](PHASE5_WINDOWS_CHECK.md) was
prepared and **unrun**,
using a new marked local vault and Mock for the new UI/creation behavior only.
The completion boundary was subsequently revised by the November 16 clarification
above. Completed Windows acceptance remains accepted; do not repeat it.

## November 16 feedback and revised next step

Runtime0.3.25 removes Description from the goal editor and moves quantitative
progress, target/graph detail and diagnostics into an optional **Progress and
details** window. Existing descriptions, plan/evidence data and readiness/override
rules remain unchanged. **478 generated tests (1 new), lint/typecheck/build pass**.
The owner reviewed the goal/planning UI; this is not a report of a completed
Windows check, and no rerun is requested for the product clarification.

The owner then instructed proceeding with the
[revised study-area design](PHASE5_STUDY_AREAS_PLAN.md), now written. It defines
persisted intent, reviewed outlines, one detailed lesson/activity plan at a time,
generic subject/assessment support, explicit execution and feedback-driven follow-up.
5A's record/local-workflow contracts are now implemented; next is 5B durable planning.
No manual target management is
required in the planned onboarding. Phase 6 reviews and Phase 8 source handling
remain separate implementations that will feed this workflow.
