# Bounded Phase 5: goals and explained activity planning

Authorized November 15, 2026 (America/New_York) by the owner's instruction to
begin the [Phase 5 prompt](PHASE5_NEXT_CHAT_PROMPT.md). Start: verified clean
`58cc6ce` on `phase4/assessment-mastery`, runtime **0.3.23**. Work continues in
the same checkout on `phase5/goals-planner`; prior branches remain intact.

## Scope and completion boundary

Connect explicitly selected, active goals to their target competencies. Validate
the bounded prerequisite closure and propose deterministic activities with
inspectable reasons, evidence references, blockers and limits. A learner may
choose another activity or override readiness explicitly; that choice never
changes graph facts or saved mastery and never sends a request.

Phase 5 requires a tested core followed by minimal native selection/explanation
controls. This first milestone ends with the buildable core and generated tests;
it does not expose a new plugin command or claim native acceptance. Runtime stays
0.3.23 until a native behavior milestone. FSRS/cards/due queues are Phase 6;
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

1. **Core (this task).** Catalog query/validation additions, bounded graph
   traversal, current mastery/settings consumption, deterministic explanations,
   freshness guards and explicit choice/override; generated graph, evidence,
   boundary and mutation tests. Update owning docs, check, commit and push.
2. **Native selection.** Minimal goal picker and candidate explanation/selection
   controls; implement bounded source auditing and notification invalidation,
   explicit goal editing through the existing owned-frontmatter repository, and
   a separate explicit path into lessons. Preserve all admission and submit gates.
   Design these controls before wiring; no dashboard or automatic provider action.
3. **Focused completion review.** Test new native behavior with generated cases;
   prepare only the needed Phase 5 Windows check in a new missing/empty disposable
   vault. Keep completed Windows checks accepted. Record actual owner evidence
   and remaining limits before declaring Phase 5 complete.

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
Native source auditing, notification wiring, goal editing and selection UI are
unimplemented; milestone 2 must satisfy that contract before exposing readiness.
No new owner test is requested. Phase 5 as a whole is not complete.
