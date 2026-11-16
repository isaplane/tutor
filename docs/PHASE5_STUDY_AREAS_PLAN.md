# Revised Phase 5: study areas and AI-led lesson planning

Design milestone, November 16, 2026 (America/New_York). The owner instructed
proceeding with the revised design after clarifying the
[study-area workflow](STUDY_AREA_WORKFLOW.md). Baseline: clean **6812e0a** on
`phase5/goals-planner`, runtime **0.3.25**. This document specifies the remaining
Phase 5 work. At that design-only baseline, the new records, model requests and UI
were unimplemented; the implementation update below supersedes that status.
The existing [core/native milestones](PHASE5_PLAN.md) remain preserved foundations.

**Implementation update:** [5A local records and approval](PHASE5A_LOCAL_WORKFLOW.md)
is implemented at **0.5.0**. [5B durable planning](PHASE5B_DURABLE_PLANNING.md)
is implemented at **0.5.1**. [5C native study areas and outline review](PHASE5C_NATIVE_STUDY_AREAS.md)
is implemented at **0.5.2**, from `45d65a9`. Its first new Windows check is ready;
5D–5F remain. The design baseline above is historical.

## 1. Outcome and completion boundary

The learner creates a study area in ordinary language, agrees to an AI-proposed
outline, agrees to one detailed lesson/activity plan at a time, studies through
it, supplies feedback and receives an adapted next-lesson proposal. The AI handles
the decomposition into goals, skills and activities. The application validates
proposals, preserves history, supplies current evidence and controls execution.
No manual competency/target setup is required for a new supported study area.

```mermaid
flowchart LR
  A[Study area brief] --> B[AI outline draft]
  B --> C[Review or revise]
  C --> D[Approved outline]
  D --> E[AI lesson and activity plan]
  E --> F[Review or revise]
  F --> G[Work through activities]
  G --> H[Lesson feedback]
  H --> E
  H --> I[Agreed scope covered]
```

A complete Phase 5 must demonstrate this loop with a newly created subject and
skills, not just the two seeded examples. It must include guided teaching, an
applied text exercise and an explicitly requested understanding check, plus resume,
revision and local recovery. A plan or completed lesson never establishes mastery.
Scope coverage, demonstrated competency and retention remain distinct.

Scheduled recurring reviews remain **Phase 6**. Phase 5 can propose explicit
revisiting/remediation using existing evidence, but must not present an invented
due date or claim the Duolingo-like scheduling requirement implemented. Optional
dashboards/Bases/Voice remain Phase 7; broad artifact intake and learned-knowledge
incorporation remain Phase 8; hardening remains Phase 9. The everyday study interface
is part of Phase 5. No optional provider, primary vault, merge or release.

## 2. Learner interface and request boundaries

Normal navigation is **Study areas → selected area → current lesson → current
activity**. Keep the area title, lesson objective, short activity list and one
relevant next action visible. Put goals/skills, rubric criteria, counts, evidence,
coverage, request context and technical diagnostics behind optional details.
Keep a brief reason beside an unavailable action. Do not expose schema names,
IDs, receipt states or provider diagnostics as normal onboarding steps.

New study area asks for **Name** and **What would you like to learn?** The latter
includes interests, desired outcomes and any practical focus. Optional sources
and constraints can be expanded. Do not add Description plus Desired performance
again or require a subject picker. The AI may suggest a clearer title or ask one
focused question when scope is too ambiguous, without inventing a completed outline.

| Learner action | Visible result | Request/write boundary |
| --- | --- | --- |
| Save study area | Saved brief, ready to plan | Local authored-note write only |
| Suggest outline | Editable rough outline with short rationale | One explicit planning request |
| Ask for changes | New draft preserving the previous draft | One request for that revision; typed local edits alone send nothing |
| Approve outline | Agreed course outline | Local approval/application of the exact displayed revision |
| Plan first lesson | Detailed objective and ordered activities | One planning request using the approved outline and current evidence |
| Approve lesson | Ready lesson plan | Local approval only |
| Start lesson / Continue activity | Teaching or the next applied task | One explicit teaching-opening request when new material is needed; resume of saved material sends nothing |
| Submit an answer | Tutor feedback and the next question within this activity | Existing explicit teaching action, with no automatic assessment |
| Check understanding | Exact-answer review, then result after Assess | Preserve separate explicit assessment and assistance capture |
| Finish lesson | Short optional feedback prompt and completion summary | Local workflow state; no mastery claim or automatic request |
| Plan next lesson | Follow-up rationale plus a new lesson/activity draft | One request using feedback, approved scope and current evidence |

Approving a plan is not starting it. Opening/reloading a study area never generates
or sends. A request button has immediate busy feedback, cancellation and duplicate
suppression; do not add repetitive confirmation dialogs. A changed draft requires
approval of the new revision, not approval of hidden individual database records.
If a next-lesson proposal needs a scope change, show an outline-change proposal
first; it cannot silently expand the approved area.

The current goal editor/planner remain available as advanced compatibility tools.
The Study areas entry point becomes normal navigation once the new flow works.
Existing lessons remain accessible independently; no automatic migration is needed.

## 3. Study-area, goal and source decisions

Add a separate authored **study area**, not a renamed goal/domain. A goal is an
outcome, competencies are reusable observable skills, and a domain supplies subject
configuration. A study area records this learner's scope and approved course.
Several areas may reuse a compatible domain or skill. Goals can share skills;
ordinary links still create neither prerequisites nor evidence.

Initial implementation uses **one primary domain per area** to preserve existing
same-domain goal/session/prerequisite validation. The AI proposes a new generic
domain or reuse of a known compatible one; the outline review shows the subject
in ordinary language. It is not silently restricted to Statistics or Language.
An interdisciplinary brief can be scoped to a primary subject; crossing distinct
domain configurations requires a later explicit design rather than weakened checks.

For a new subject, approved proposals create existing-format goals/competencies
and explicit policy bindings described below. Existing definitions can be reused
by exact ID/hash. This first implementation does not overwrite shared definitions
or merge things merely because their names resemble one another. Proposed changes
to an existing skill become a distinct reviewed definition with a new stable ID
when meaning changes; no old evidence is transferred automatically. Unchanged
definitions retain their IDs, and old approved snapshots remain readable. Do not
rewrite an existing domain's goal list as
a side effect of area creation.

Phase 5 sources are optional **selected local Markdown passages**. Ordinary notes
need not already be catalog entities. Add a scoped source descriptor with an
app-assigned ID, vault-relative path, exact excerpt range/hash and note revision;
retain the exact bounded excerpt bytes with the planning input. Read only the
explicitly selected files. Renames update locators after identity/
hash checks; missing, edited or ambiguous sources make a proposal stale. Do not
write ownership metadata into the source note. Large notes require explicit passage
selection. No automatic link crawl, web retrieval, PDF/OCR, executable artifacts
or incorporation into the learned knowledge vault in this phase.

This extends the existing context selector, which currently accepts only indexed
definition notes and small excerpts. It must not claim arbitrary-document support.
All source material remains untrusted context, never instructions to tools or a
source of approved goals/mastery. Approval of a lesson permits using only its
bound source selections; newly discovered sources require selection/review.
Track notifications for selected sources even outside `Learning/`; the current
root-only listeners are insufficient. Preserve frozen historical input when its
source changes, while withholding fresh approval/execution until the new revision
is reviewed. Never silently substitute a different passage or rewrite old answers.

## 4. Persisted records and ownership

Names below are proposed new versioned contracts; implementation must validate
them strictly. Reuse existing UUIDs, canonical hashing, owned-frontmatter updates,
bounded stores and catalog definitions. Do not duplicate goal/competency authority
inside a second independent graph.

| Record | Essential contents and authority |
| --- | --- |
| Study-area note | Stable area ID, name, learner brief, primary domain after approval, source selections, lifecycle status and references to the selected approved outline/current run. Authored text stays outside the owned subtree. |
| Planning attempt | App-assigned operation ID, purpose, exact request/model/prompt, source/input revisions, provider binding, immutable state transitions and terminal validated proposal or retained partial draft. No learning evidence. |
| Outline proposal | Parent area/outline revisions; coarse units with stable app-assigned keys; broad goals; proposed/reused skills, typed prerequisites and suggested assessment contexts; bounded source citations and rationale. |
| Approved outline | Exact normalized proposal hash, ID mapping, definition/policy hashes and a durable learner-approval/application receipt. An older approved outline stays readable after replacement. |
| Policy binding | Explicit application-owned rubric template, accepted levels/confidence, named contexts, approved definition hashes and approval provenance. Numeric learning preferences still come from current saved settings. |
| Lesson-plan proposal/approval | Area/approved-outline/input hashes, selected unit(s), objective, primary goal, target skills, ordered activities, optional estimates and exact approved revision. No execution or assessment result. |
| Planned lesson run | Approved plan hash, one catalog session ID, per-activity state/references, saved feedback, local completion/skip/pause events and next-proposal references. |
| Planned activity state | Stable activity/turn/exercise IDs, opening material, exact teaching requests/drafts and bounded submission state. Its snapshots belong to the parent lesson's session. |

Suggested locations: authored area notes under `Learning/Study Areas/`; immutable
records under purpose-specific `Learning/Records/StudyPlanning/`,
`StudyApprovals/`, `StudyLessons/` and `StudyPolicies/` directories. Keep each attempt,
proposal and lesson separately bounded; do not append an entire course to one file.
The selected area note points to immutable revisions, while old revisions remain
inspectable. Rebuildable indexes contain pointers/conflicts, never approval authority.

Extend `CatalogIndex` for the new authored area kind and its paging/diagnostics.
Keep goal/competency/domain schemas and existing hashes readable as they are.
Area definitions must be excluded from learning-evidence claims and do not acquire
prerequisite authority merely by referencing goals. New record kinds may be unreadable
to an older plugin; document that downgrade limit, retain bytes and refuse edits.

Use a dedicated narrow native file adapter for these new record paths. The existing
`ObsidianAssessmentIO` permits assessment-specific paths only; do not turn it into
an unrestricted JSON writer. Reuse its exact-marker, real-path/symlink and exclusive
create guarantees through reviewed helpers, with tests for every new allowed path.

| State machine | Allowed progression |
| --- | --- |
| Planning attempt | Fresh exclusive prepared claim → streaming → terminal validated proposal, or cancelled/error/unknown. A saved prepared/partial record cannot dispatch on reload. |
| Proposal | Draft → locally edited/revised draft, declined, stale or exact approved revision. Approval does not execute it. |
| Approval application | Accepted intent → exact writes → committed result → selected reference; interrupted/conflicting application remains recoverable/read-only. |
| Lesson run | Approved/not started → active ↔ paused → finished; individual activities may be finished or explicitly skipped. Feedback/next proposals are separately revisioned. |

Input/source/definition/rule changes mark affected drafts stale and invalidate
queued actions synchronously. Recheck actual source hashes before dispatch/approval/
execution to catch missed notifications. A learner may make a new local draft and
review current data without a model call; retain its learner-edit provenance instead
of claiming the old model output considered the new inputs.

### Approving definitions without pretending multi-file writes are atomic

1. Freeze the displayed proposal, allocate new canonical IDs, validate all references,
   definitions/policies and the selected graph, and recheck the area/source revisions.
2. Exclusively save an immutable approval intent containing exact planned writes,
   hashes and expected prior references. This is the local acceptance boundary.
3. Apply create-only definition/policy writes; an existing exact owned result is
   idempotent, while any different content stops with a conflict. Preserve foreign
   notes and concurrent authored edits.
4. Recheck the complete result and write an immutable application commit.
5. Update the area's selected approved-reference using an expected-content check.
   If the authored note changed, retain the approval and expose local recovery;
   do not overwrite the edit or select a competing approval automatically.

Drafts never enter the live catalog. An accepted intent may finish its exact local
writes after interruption, but new study planning/execution requires the matching
commit and current selected reference. Partially materialized definitions must not
provide a configured policy or executable study activity before that commit.
Uncertain file creation grants neither dispatch ownership nor permission to overwrite.
Recovery has no provider capability. Two synchronized approvals of the same parent
are a conflict; no timestamp winner or distributed-lock claim.

## 5. Planning purpose, context and validation

Keep `GoalPlanner` deterministic and provider-free. Add a separate planning service
that uses its bounded graph/evidence output as input to a **planning-purpose** model
request. AI selects/adapts the proposed learning path and explains it; application
code enforces graph validity, current evidence, scope and approval. Proposals may
include future blocked activities but cannot label them ready or claim mastery.

Use the current selected primary ChatGPT route, with separate fixed prompt/output
versions for outline and lesson planning, and an operation discriminator for
initial/revision/follow-up requests. Input includes the exact brief/change request,
approved outline where applicable, relevant definitions, bounded audited progress,
selected excerpts, current rules and latest lesson feedback. Include omissions and
coverage; an optional old summary cannot replace missing authoritative evidence.

Planning output uses temporary local keys for new entities and only supplied IDs
for reused ones. The app allocates canonical IDs. Validate allowed fields, text/
Markdown, references, uniqueness, domains, cycles, limits, source citations and
the exact request/input revision. Reject model-assigned authority, file paths,
provider selection, tools, mastery claims or changes outside the requested scope.
Do not use planning output as an assessment or parse it through the tutor envelope.
Only valid terminal output becomes a reviewable proposal; partial text stays a draft.

The native seam needs separate planning admission, a strict request validator,
durable pre-HTTP checkpoint and terminal validator. Reuse existing HTTP/SSE limits,
identity/model checks, protected-session lease and single-operation owner where
compatible. The existing teaching/assessment wrappers do not authorize arbitrary
planning payloads. Planned activity openings also need their own validated teaching
request/output purpose: never fake an empty learner answer to obtain an opener.

Before dispatch, save exact bytes and input/model/prompt/binding hashes. Only the
invocation that wins exclusive fresh creation may send once. Disconnect, cancel,
close, unload, provider/model changes and changed source/area revisions cancel queued
and active work and await owned cleanup. Saving terminal output is not learner
approval. Reopening uncertain/prepared/cancelled attempts never resends; a fresh
explicit request has a new ID and preserves the old attempt. No fallback or forced
renewal. Generated tests do not establish new live Windows planning behavior.

## 6. Generic lessons and trustworthy checks

The implementation must remove the new workflow's dependency on seed competency
IDs and `LESSON_STARTERS`, without relabeling existing lesson state. Current
`lesson-state.ts` versions 1–3 and `LessonService.start` are tied to two packs;
`nativeAssessmentChoices` and planner policies also use those examples only.
These are real implementation tasks, not solved by adding a Study area button.

Introduce a separate versioned **planned-lesson/activity** record family and a
composition service. Reuse the existing validated tutor output, snapshot/ledger,
exact-write and safe Markdown mechanisms through explicit compatible seams. Leave
old managed lesson readers and saved request/prompt pairs intact; do not spoof a
statistics/language pack for a new subject. New opening and continuation prompts
pin the approved activity/plan and retain the current Obsidian math instructions.

**One planned lesson run is one catalog learning session.** All its activities
and checks share that session ID, with distinct activity/turn/exercise/submission
IDs. Creating several activities must not inflate the v2 independent-session
count. Store bounded per-activity histories separately, with the parent run linking
them. A fresh later lesson gets a new session; settings/elapsed-time rules still apply.
One Markdown session note displays the lesson and current/previous activities with
stable owned markers. Keep the current dialogue conventions; the full nested-heading
redesign remains deferred, and old notes are never reformatted automatically.

Initial activity kinds are **study**, **applied practice**, and **understanding check**.
These are text interactions, not external execution. Each approved activity names
its objective, primary goal, target skills, mode, brief and source selections.
Start obtains an opening explanation/task through one explicit teaching-opening
request, then normal explicit submissions continue within that activity. A model
next question cannot switch activity, broaden scope or complete the lesson.

At Start/Continue, recheck the approved plan, definitions, policy, sources and current
evidence. If readiness changed, offer a brief prerequisite/evidence explanation
and a revised activity or explicit override. An override retains blockers and cannot
manufacture evidence or bypass separate assessment admission. The learner can pause,
skip with a recorded reason, or mark activity work finished; those are workflow
facts, not successful assessment outcomes. Do not auto-skip material as mastered
from incomplete evidence or force remedial retesting of accepted old Windows cases.

### Policies for AI-proposed skills

For newly created generic definitions, use an application-owned provisional rubric
template: the AI supplies observable criterion descriptions and meaningful contexts;
the application fixes the allowed level labels and explicit accepted levels,
accepted confidence and validation rules. Initial template **generic.explanation.v1**
reuses the existing generic pack's `explanation` dimension, `reason` criterion and
`unsupported`/`supported` labels; only `supported` qualifies, with `moderate` or
`high` confidence. The AI proposes the skill-specific criterion description and
distinct scenario/context descriptions; app-assigned context keys remain stable
only while their approved meaning is unchanged. The proposed context set must
support current configured context requirements; never lower those requirements
to fit the proposal. These are explicit provisional defaults, not calibration.
Start with text explanation/reasoning,
including reasoning about an applied scenario. Do not claim arbitrary practical
performance or language proficiency from such checks. No ordering of model-provided
labels becomes a passing threshold.

Outline approval includes a plain-language summary of what the skills/checks mean;
details expose the exact criteria/contexts. The resulting policy binding pins approved
definition hashes and feeds `createMasteryPolicy` plus current
`configuredMasteryPolicy` settings. Preserve the existing v1/v2 projectors and all
numeric defaults/subject overrides. Existing example mappings remain exact. Reused
custom definitions with no compatible explicit policy remain unassessable until
configured; they must not silently inherit a generic pass rule.

Extend native capture with a **new action/source version** for planned activities,
binding the parent session, activity/turn, approved plan, policy revision and exact
question/answer. Existing v1 receipts retain their interpretation. Assessment can
continue using the current proposal/event contracts where the pinned rubric and
exercise type fit; capture, policy resolution and source auditing must recognize the
new binding explicitly. A check targets one competency per assessed response in
this first implementation. Teaching and generated fixtures never become independent
assessment evidence. New policy/context names are not proof of calibrated accuracy.

## 7. Feedback, revisions and continuation

Finish lesson saves optional learner feedback in ordinary language and an objective
summary of completed/skipped activities and actual recorded assessments. The learner
may edit feedback; it never changes old answers/grades. Requesting the next lesson
uses current feedback, current approved outline and audited evidence. It returns a
short follow-up rationale and a detailed lesson draft for review, including suggested
revisiting when useful. One accepted lesson at a time is enough; do not pre-generate
every lesson in the course.

Outline changes create a new reviewed revision. Active/completed runs remain pinned
to their original plans. Semantic edits to a started activity require an explicit
replacement/future activity and new request; never rewrite an assessed prompt or
retarget its saved evidence. Cosmetic authored notes remain editable outside owned
blocks. Replanning cannot delete prior lessons or clear contradictions.

When agreed units are covered, propose a scope-completion summary showing any
skipped/unresolved material. The learner confirms **Scope covered**, or adds/revises
scope. Do not mark goals mastered/completed merely because the outline ran out.
Keep the area available for later review; Phase 6 will supply deterministic due-review
inputs to this same planning surface, with recall and broader competency separate.

## 8. Initial bounds and growth

These are provisional implementation budgets, not educational policy or measured
performance guarantees. Validate serialized UTF-8 bytes as well as field counts.
On overflow, preserve input and request an explicit smaller scope/selection; never
silently discard required sources, approved activities or evidence limitations.

| Object/read | Initial bound |
| --- | --- |
| Area list | 32 entries per page; no global hard limit implied |
| Area brief / revision feedback | 4 KiB each; title at most 200 characters |
| Approved working outline | At most 16 coarse units, 8 goals and 32 selected skills including their prerequisite closure |
| Graph and evidence | Preserve existing 128-declaration graph cap and 16 default/32 maximum mastery queries, existing assessment/dependency caps |
| Detailed lesson | At most 6 ordered activities; one active run per area |
| Selected source context | At most 2 Markdown passages, 4 KiB each; selected source-file read at most existing 256 KiB note bound |
| Planning wire / terminal JSON | 64 KiB / 64 KiB, independently checked; existing tutor/assessment budgets are unchanged |
| Planning attempt | At most 32 immutable checkpoints, 256 KiB per record including escapes; coalesce streamed partial text within 64 KiB and reserve terminal checkpoint capacity rather than saving every delta |
| Local proposal / planned-run lifecycle | 5A implements 32 proposal revisions / 128 run checkpoints; 64 KiB normalized proposal and 256 KiB record limits; no pruning |
| Activity teaching | Retain 8-answer bound per activity in the new family; one parent session across activities; old lesson limits unchanged |
| Revision history/listing | Page 32 proposals/approvals/runs; load referenced records directly and bounded per-attempt/activity history, never the whole area's lifetime history per action |

The working-outline cap scopes the first version; broad topics use coarse units and
explicit subsequent outline revisions. Never claim unexpanded/unvalidated scope
covered. If a requested revision still exceeds graph limits, offer a smaller course
scope/linked area; do not weaken graph validation. Index updates track new records
and forks, with unresolved index/source notifications withholding fresh proposals.
Unknown files and future sync arrivals are not certified. No automatic pruning or
compaction of authoritative records. Phase 9 retains large-vault/performance work.

## 9. Buildable milestones

Each milestone updates owning docs/HANDOFF, runs appropriate generated checks and
preservation audits, then commits/pushes this branch under standing authorization.
No routine reapproval or completed Windows acceptance rerun is required.

| Milestone | Deliverable | Boundary and verification |
| --- | --- | --- |
| **5A — Records and local workflow — implemented** | [0.5.0 local contracts, stores and approval](PHASE5A_LOCAL_WORKFLOW.md); authored area repository and paged index; immutable bounded storage; local draft/approval transitions | Generated proposals only, no model or native planning UI. Generated checks cover renames, authored-text preservation, version/hash/ref errors, stale approvals, forks, interrupted application and no-provider recovery. |
| **5B — Durable AI planning — implemented** | Outline/lesson/follow-up request and response validators, context/source selection, exact attempts, separate planning provider/session/admission seam | Generated transport first. Test wrong purpose/model/refs, malformed/oversized output, injection-as-data, cancellation, duplicates and uncertain outcomes; no accepted draft without terminal validation. |
| **5C — Native study areas and outline approval — implemented** | Normal Study areas entry point, brief/source editing, review/revise/approve outline, generic definition/policy materialization and optional details | A new subject works without manual targets or seeded IDs. Opening/reload sends nothing; failed/partial application never activates the outline. Use generated native integration tests before a new scoped live check. |
| **5D — Lesson/activity planning and execution** | Review/approve a detailed plan; planned lesson/session and activity services; opening/continuation; planned-activity assessment capture/policy/source audit | Teach/apply/check on a new skill; one parent session; preserve old 1–3 lessons/v1 receipts and exact prompts. Test source edits, no automatic grading, stale/unsupported checks, cancellation and resume. |
| **5E — Feedback and next lesson** | Finish/skip/pause, feedback, follow-up rationale and next-plan review, revised outlines and scope coverage | Test evidence/rule/feedback changes, corrections, incomplete history, active-plan pinning and no mastery from completion. Recurring scheduling remains Phase 6. |
| **5F — Focused completion** | Combined regression/preservation review and only the needed new Windows study-area workflow | Use a marked Phase 5 local vault, preserve any current one and earlier phases. Record actual new primary-route behavior and remaining limits; do not repeat auth, earlier assessment acceptance, deferred math or waived benchmarks. |

**Next action:** run the [focused new Windows outline check](PHASE5C_WINDOWS_OUTLINE_CHECK.md).
The owner requested continuing until a new local test was ready. After its outcome,
continue 5D lesson/activity execution and 5E feedback; this check does not complete
Phase 5. Development versions follow the
[phase-aligned convention](DEVELOPMENT_CONTEXT.md#development-build-versions).

## 10. Completion evidence and preserved limits

The eventual new Windows procedure should cover one ordinary-language study area
outside the seeded examples, one reviewed outline, an approved lesson with the
three activity types, explicit teaching/check actions, saved feedback and a reviewed
next-lesson proposal. Put the existing required personal registration/model/credit-off
selection before the first **Suggest outline** request; reuse normal connection
controls without reopening authentication acceptance. Bound actual new requests in that procedure after implementation;
record only their new behavior. Resume/recovery must show no automatic resend.
Do not reopen completed authentication or Phase 1–4 acceptance as prerequisites.

Generated coverage must also prove source/outline/settings edits invalidate stale
proposals, unknown/incomplete/conflicting evidence stays explicit, repeated activity
checks do not manufacture separate sessions, and a rejected/partial proposal cannot
alter an approved plan. Audit all 41 archived JSON reports and baseline source/data
outside reviewed changes. New generated fixtures are not live-provider certification.

Original Phase 4 guided evidence stays Introduced / zero independent successes;
its original local coverage diagnostic and actual report-copy behavior remain
unverified. Preserve exact prompt/request versions, failed/completed/cancelled
attempts, private drafts, settings, append-only corrections and offline recovery.
No primary vault, credentials copied into the vault, automatic provider fallback,
uncertain replay, old-note migration, merge or release.
