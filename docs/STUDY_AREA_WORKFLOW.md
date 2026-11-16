# Study areas and AI-led lesson planning

Owner clarification, November 16, 2026 (America/New_York). This records the desired
product workflow and reconciles it with the implemented Phase 5 foundation. The
clarification turn implemented only the requested small UI simplifications.
The owner subsequently instructed proceeding with the
[revised implementation design](PHASE5_STUDY_AREAS_PLAN.md), now written with
milestones 5A–5F. [5A local approval](PHASE5A_LOCAL_WORKFLOW.md),
[5B durable planning](PHASE5B_DURABLE_PLANNING.md) and [5C native area/outline review](PHASE5C_NATIVE_STUDY_AREAS.md)
are now implemented, at runtime **0.5.2**. The first new Windows outline check is
ready; detailed lesson execution and feedback remain 5D/5E.

## Relationship to the original plan

The [original design principle](reference/ORIGINAL_HANDOFF.md#primary-design-principle)
says **“The LLM interprets, teaches, and plans.”** Its
[Phase 5 tasks](reference/ORIGINAL_HANDOFF.md#phase-5--adaptive-planning) explicitly
include **LLM-assisted planning and rationale generation**. Its
[next-activity workflow](reference/ORIGINAL_HANDOFF.md#workflow-c-choose-the-next-learning-activity)
uses the LLM to rank/adapt candidates. The requested workflow therefore fits the
original direction; it is not a switch to an unrelated product.

The recent [bounded Phase 5 plan](PHASE5_PLAN.md) implemented a narrower foundation:
validated prerequisites, rule-based candidate selection, audited mastery and manual
goal/target controls. It never invokes a model to plan, and only starts the two
fixed example lessons. It does **not** fulfill the original AI-planning requirement.
The revised design now defines the study-area and approval/replanning lifecycle;
passing the interim Windows UI check cannot by itself complete Phase 5.

The original exclusion of automatically generated complete curricula for every
discipline does not forbid an editable rough outline followed by one detailed
lesson at a time. Do not promise a fully detailed or exhaustive curriculum from
one request.

## Accepted learner workflow

1. Create a **study area** around a broad subject, a subject with a practical focus,
   or a specific document/artifact. Describe interests and desired outcomes in
   ordinary language.
2. The AI proposes a rough course outline. The learner discusses changes and
   agrees to the outline.
3. On the learner's request, the AI plans the first lesson in detail, including
   teaching/study, practical application and quizzes/competency checks as appropriate.
4. The learner approves or revises that lesson and its activities.
5. Work through the lesson. After completion, gather learner feedback; use it and
   saved learning evidence to propose follow-up and plan the next lesson.
6. Include periodic reviews of earlier knowledge while progressing through the
   study area. The learner's Duolingo comparison describes recurring review, not
   a requirement for streaks, gamification or a particular scheduling algorithm.
7. Repeat until the agreed scope is covered. Scope completion, demonstrated
   competency and ongoing retention are distinct; a completed lesson alone does
   not establish mastery, and review may continue afterward.

The AI should handle most planning and skill decomposition. The learner should
not have to build a prerequisite graph or select competency IDs to begin studying.
Keep plans inspectable and editable; preserve the learner's control over scope,
approval and changes.

## Goals, targets and the proposed study-area layer

Today, a **goal** is a desired outcome. Its **targets** are references to observable
competencies, such as explaining sampling variability. A goal can target several
competencies; several goals can share one. Goals are not currently linked into a
goal hierarchy. Prerequisites connect competencies, and a subject/domain supplies
their shared configuration. A domain does not currently hold an agreed course
outline, lesson sequence or feedback/replanning state.

The small example goals made goals appear synonymous with individual skills.
Broader goals were always intended; the original examples include learning enough
statistics to design and interpret experiments. Targets are the finer-grained
structure used to support that outcome and track evidence.

The requested study area sits above those goals. For example:

| Layer | Example |
| --- | --- |
| Study area | Statistics for evaluating A/B tests |
| Goal | Judge whether an experiment supports a product decision |
| Target skills | Explain sampling variability; interpret uncertainty; identify confounding |
| Agreed outline | Variation → experiment design → uncertainty → interpreting results |
| Current lesson | Why apparent conversion improvements can occur by chance |
| Activities | Explanation, worked comparison, practical exercise, understanding check |

Recommended design: add an explicit study-area record referencing reusable subject,
goal and competency definitions, plus versioned outline/lesson plans. A study area
is the learner's particular scope; a subject/domain is reusable configuration.
The revised design specifies initial contracts, one primary subject per area and
one learning session across a planned lesson's activities; these are implementation
choices. The local records/approval portion is implemented in 5A; actual teaching
across those activities follows in 5D. Do not rename a current goal or domain and
imply that the full planning lifecycle already exists.

AI proposals should be validated, shown for review at the outline/lesson level,
and applied only to the approved revision. Detailed skill mappings can remain
available on demand. Proposed prerequisites and model claims are not automatically
trusted evidence. Reuse the existing graph checks, current mastery, provider
boundaries and immutable history; no automatic migration/reclassification of old
goals or lessons is authorized by this clarification.

## Default interface

Show the active **study area**, **current lesson plan**, **activity plan/current
activity**, and the relevant next action. Let the learner ask for changes or give
feedback there. Success counts, mastery criteria, coverage, evidence and diagnostics
belong in a separate optional progress/details window. Keep a brief explanation
when an action is unavailable; detailed statistics need not dominate normal study.

The goal editor should have no separate **Description** input alongside **Desired
performance**. Version **0.3.25** removes that input and moves current planner
statistics/diagnostics into **Progress and details**. Existing saved descriptions
remain preserved. This simplifies the interim interface; it does not supply the
study-area/AI-generated lesson-plan interface yet.

## Roadmap consequences and next design

| Capability | Place in the plan |
| --- | --- |
| AI-assisted planning | Already in original Phase 5; still missing from the bounded implementation |
| Study area, agreed outline, detailed lesson/activity plan, feedback and replanning | Explicitly required by this clarification; revise the Phase 5 design before completion |
| Periodic reviews | Phase 6 already covers scheduling/due queues; integrate them into study-area plans, with FSRS for suitable recall and separate broader competency checks |
| Calm everyday study interface | Part of the learning workflow; do not defer it entirely to Phase 7 dashboards |
| Optional broader progress/dashboard/Bases/Voice views | Phase 7 remains later work |
| Document/artifact-based learning | Existing selected-note context is a foundation; Phase 8 adds source intake, teaching and demonstrated-knowledge incorporation, with format support still to design |

The [bounded revised Phase 5 plan](PHASE5_STUDY_AREAS_PLAN.md) now specifies study-area
intent, reviewable outline revisions, one detailed lesson at a time, explicit activity
execution, end-of-lesson feedback and next-lesson proposals, including persistence,
request boundaries, invalidation and no-resend recovery. Its 5A record/local-workflow
foundation is implemented; next is 5B durable AI planning. Preserve current
evidence/admission contracts.
Keep Phase 6 scheduling and Phase 8 import/incorporation implementations separate;
link their future outputs into this workflow. No phase renumbering is needed yet.

The owner's UI feedback establishes that the goal/planning windows were inspected;
it is not a report that all Windows check stages passed. No completed Windows
acceptance rerun is requested, and the original Phase 4 diagnostic stays unverified.
