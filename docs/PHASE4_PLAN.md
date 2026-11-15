# Authorized Phase 4: assessment, mastery and evidence correction

Authorized November 14, 2026 (America/New_York): after reviewing Phase 3, the
owner asked to prepare a handoff and move to Phase 4, with the math-rendering
check deferred. [Phase 3 is complete with documented deferrals](PHASE3_CLOSEOUT.md).
This authorizes implementation of the existing roadmap's Phase 4 scope; it does
not authorize later phases, optional providers, primary-vault use, merge or release.

Work in the existing checkout on `phase4/assessment-mastery`, from the Phase 3
closeout. The original source/runtime baseline was 0.3.17; preserve all old records
as the milestones below advance the implementation. Standing milestone
checks/commit/push authorization remains active. The original planning handoff
changed no runtime and performed no new real model request.

Milestone 1 is now complete: [strict proposal and educational eligibility core](PHASE4_ASSESSMENT_VALIDATION.md),
validated with 17 new generated tests (289 total, lint/typecheck/build passed).
Milestone 2 is also complete: [durable attempts](PHASE4_DURABLE_ASSESSMENTS.md)
connect exact capture/request saves, strict terminal parsing and idempotent v1
event commitment under generated providers. Checks passed 313 tests (24 new),
lint/typecheck/build. At that milestone native assessment controls remained unwired
and plugin0.3.17 preserved the teaching/learning contracts.
Milestone 3 is now complete: [explained mastery](PHASE4_MASTERY.md), with explicit
provisional rules, durable eligibility, contradictions/corrections and bounded
coverage. Checks passed 339 tests (26 new), lint/typecheck/build. Milestone 4 adds
native assessment and correction integration. [Milestone 4a](PHASE4_NATIVE_BOUNDARY.md)
is now implemented: atomic desktop attempt creation, exact checkpoint and separately
gated assessment HTTP/provider/session boundaries. The [settings portion of 4b](PHASE4_LEARNING_SETTINGS.md)
is now implemented in 0.3.18: validated general defaults/subject overrides and
separate v2 submission-time spacing. The [complete native workflow](PHASE4_NATIVE_WORKFLOW.md)
is now implemented in **0.3.19**: explicit current-answer capture, results under
current preferences, append-only corrections/invalidation and no-resend recovery.
Checks pass **403 tests (23 new), lint/typecheck/build**. The new
[focused Windows check](PHASE4_WINDOWS_ASSESSMENT.md) was prepared at that milestone;
its current status is below. Phase 4 closeout awaits the coverage follow-up. No completed
acceptance is repeated.

Follow-up 0.3.20: the owner reached assessment review but received
`assessment_current_answer_required`. The same notice is reproduced under the
fresh-vault Mock default after ChatGPT setup was omitted from instructions.
Required setup is restored before creating a new lesson; the old lesson remains
bound to its original provider. The app now gives an actionable prerequisite
message. Checks pass 404 tests (1 new), lint/typecheck/build. No actual native
assessment output is attested by that pre-review refusal or these generated tests.

Follow-up 0.3.21: the owner reached edited-answer reassessment but saw a reconnect
message while settings still showed Connected and a model. Generated native
coverage reproduces it when the five-minute catalog expires. Distinct expiry
feedback, current memory-only readiness and explicit **Refresh models** now permit
resuming the same edited answer. Refresh keeps only a still-offered selected model
and clears credit-off review; it sends no assessment or token renewal. Original
attempts, catalog age limits and no-resend recovery are preserved. That follow-up
prepared resuming reassessment without repeating the first assessment.
Checks pass **408 tests (4 new), lint/typecheck/build**, with generated data only.

The owner subsequently reports completing the resumed assessment and remaining
Windows workflow. The screenshot shows validated/completed/committed evidence and
a supported **guided** answer, correctly contributing introduction and zero
independent successes. Accept this scoped workflow outcome and do not repeat it.
A separate pre-correction coverage warning (2 of 2 indexed, 0 omitted, incomplete)
remains unexplained; it does not account for the guided-work counter. See the
[owner outcome and limits](PHASE4_WINDOWS_OUTCOME.md). No independent-mastery or
general grading-quality claim follows; Phase 4 closeout awaits that follow-up.

Follow-up **0.3.22** reproduces the same count/warning condition when a record
folder's create notification is treated as a missing file. The notification fix
and visible coverage diagnostics pass **410 tests (2 new), lint/typecheck/build**.
Real malformed/deleted record files still make coverage incomplete; no rules or
history change. This establishes a code defect, not the owner's actual diagnostic.
The [investigation](PHASE4_COVERAGE_FOLLOWUP.md) and [closeout review](PHASE4_CLOSEOUT.md)
are complete; final phase closure retains that one local evidence item. No new
assessment or completed acceptance rerun is requested.

Owner clarification November 14: learning rules must be user-adjustable in plugin
settings, including successful repetitions and elapsed spacing. This is explicitly
scheduled with milestone 4's interface, with general defaults and subject overrides;
see [the requirement](PRD.md#user-facing-learning-settings). V1 policies have
no elapsed-time rule; the new controls explicitly opt into compatible v2 semantics.
The integration is split into 4a (atomic native storage and guarded assessment
transport) and 4b (native capture/results/corrections and learning settings).
Both parts are now implemented. Native activation is limited to the existing
marked-Windows personal-subscription scope, with separate assessment admission.
The focused new check now targets the complete workflow; generated fixtures do
not attest actual desktop assessment behavior. This adds no review scheduling.

## Outcome and accepted requirements

The model proposes an assessment of an explicitly submitted answer. Application
code validates the proposal against the exact snapshot and pinned rubric,
assigns trusted identifiers/provenance, commits evidence and derives an explained
competency state. Corrections and invalidations remain append-only and replayable.

The [PRD](PRD.md), [data model](DATA_MODEL.md#observation-and-correction-semantics)
and accepted architecture require:

- Criterion-level, source-linked evidence tied to the exact answer and rubric.
  A model cannot grant its own eligibility, write trusted events or award mastery.
- Independent, hinted, guided and solution-shown work remain distinct. Exposure
  and one favorable grade do not establish reliable performance.
- A deterministic, versioned policy derives `not_introduced`, `introduced`,
  `developing` or `reliable_under_tested_conditions`, with supporting evidence,
  reasons and limitations. Confidence categories are not calibrated probabilities.
- Preserve original evidence through edits, corrections, restarts and conflicts.
  Changed/missing rubrics or incomplete evidence cannot silently count as success.
- Reuse bounded indexes and targeted reads. No routine whole-vault/history scan,
  automatic paid fallback or hidden extra request on note edits/reload/recovery.

Numeric mastery thresholds, domain configuration and detailed UI are implementation
choices to document and validate during this phase, not already accepted facts.
Do not infer thresholds from rubric label order or invent a universal percentage.

## Existing seams and gaps

| Existing component | Phase 4 implication |
| --- | --- |
| `src/core/schemas.ts` | Already validates assessment events, rubric criteria/levels, assistance, confidence, native/manual provenance, supersession and invalidation. It is not a model-output admission or mastery policy. Preserve v1 readers. |
| `src/core/replay.ts` | Resolves technical applicability, conflicts, corrections and invalidations under `effective-evidence.v1`. It intentionally produces no mastery scores/stages. Layer educational eligibility separately. |
| `src/storage/ledger.ts` | Provides committed evidence, recovery and bounded observations with coverage labels. Do not treat a recent/sliced result as complete lifetime evidence; preserve dependencies and revision invalidation. |
| `src/core/lessons.ts` | Teaching snapshots currently set assistance to `independent`; that is not proof of unaided work. New assessment captures need explicit trustworthy assistance/context handling. Never retroactively promote teaching history or generated fixtures. |
| `src/core/subscription-request.ts`, `subscription-context.ts` | Exact known tutor.v1/v2 instructions and prompt/version pairs are validated. An assessment purpose needs its own explicit versioned contract and budget; do not accept arbitrary prompts or rewrite saved bytes. |
| `src/core/tutor-output.ts`, provider Responses client | Teaching accepts only replyMarkdown/nextQuestion. Add a separate validated assessment proposal path without loosening the existing tutor envelope or stream/model/safety checks. |
| Native admission/session controls | Preserve marked Windows scope, selected sign-in/model, credit-off review, lease/revision/catalog checks, owned cancellation, exact durable pre-HTTP authority and no-resend recovery. Reuse the guarantees for any assessment request. |

## Bounded implementation sequence

1. **Assessment proposal and eligibility core.** Start with one explicitly chosen
   competency and its pinned domain/rubric. Define a strict bounded proposal
   without trusted IDs/provenance. Validate exactly one result per criterion,
   known dimensions/levels, source excerpts, snapshot identity/hash, assistance
   and confidence. Refuse unknown/incomplete/mismatched output. Use generated
   statistics/language fixtures first; no provider or vault access is needed for
   this first milestone. Document technical applicability versus educational
   eligibility and how legacy/fixture evidence is excluded from new claims.
2. **Durable assessment attempts.** Add an explicit compatible attempt/context
   record that pins snapshot, target/rubric hash, request bytes, prompt/evaluator/
   model version and owned operation. Save before HTTP; keep incomplete proposals
   private; accept an event only after validated terminal completion. Reopen,
   duplicate actions, cancellation and uncertain delivery must never auto-resend
   or create duplicate assessments. Prefer additive records; if new event fields
   are required, version them explicitly and retain old readers/hashes.
3. **Mastery policy.** Define versioned, inspectable provisional domain rules for
   independent observations, acceptable confidence, context/condition coverage and
   contradictory evidence. Return contributing/excluded evidence and reasons,
   definition/policy revisions and window/coverage limits. A single failure does
   not erase earlier success; missing required coverage cannot assert reliability.
   Corrections, invalidation and policy/rubric changes must deterministically
   update the result without changing historical observations. Do not add FSRS,
   planner or calibrated probability claims.
4. **Native assessment and correction workflow.** Start with an explicit
   assessment action on a newly captured answer and selected target, making the
   additional model request clear. Ordinary teaching and editing retain their
   current behavior. No automatic backfill of old lessons. Show the rubric result,
   evidence and derived state using minimal native controls. Corrections append
   replacement/supersession records; edited answers require a fresh snapshot for
   reassessment. No model-selected competency, provenance or silent rubric change.
   Expose user-adjustable learning settings, general defaults and subject overrides,
   including repetitions, elapsed spacing, sessions/contexts and contradiction
   recovery. Version policy changes and recompute from unchanged observations.
5. **Validation and focused integration.** Cover malformed/injected proposals,
   omitted/duplicate criteria, source mismatch, assistance, duplicate submissions,
   cancellation, late output, interrupted commits, corrections/conflicts and
   deterministic replay across event order. Test bounded queries, coverage and
   cache invalidation. Keep old lessons, tutor prompts and all reports readable.
   When a complete new workflow is ready, prepare one focused Windows assessment
   check for the genuinely new behavior. The deferred math rendering observation
   can join an appropriate future interaction; no standalone math/Phase 3 rerun.

The sequence and explicit initial assessment action are implementation defaults
within the authorized scope. They do not redefine the owner's pedagogical policy
or imply that arbitrary generated test grades establish real teaching quality.

## Completion boundary

Appropriate lint/typecheck/tests/build pass. A newly authorized assessment goes
from exact saved answer/rubric through validated proposal to one committed event
and a reproducible explained state. Edits/corrections affect eligibility through
new evidence; old content remains intact. Failure/recovery cannot manufacture a
successful assessment or replay an uncertain request. New native behavior has
scoped evidence distinct from fixtures; limitations and provisional policy are
documented. Existing tutoring remains usable.

Do not repeat Phase 1/2/3 Windows/auth/GPT smoke checks, waived performance work or
uncertain submissions. The [heading/Q/A redesign](PRD.md#lesson-organization-for-a-future-phase)
remains separately tracked future interaction work; phase numbering alone does
not add nested threading to this plan. Phase 5+, optional providers, primary
vaults, Linux desktop certification, release and merge remain excluded.
