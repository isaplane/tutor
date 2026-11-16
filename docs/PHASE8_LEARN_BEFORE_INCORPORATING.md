# Future Phase 8: learn before incorporating source material

Recorded November 15, 2026 (America/New_York). The owner requests this feature
as a **future development phase**, not immediate implementation. Phase 5 remains
goals/prerequisites/planning; Phase 6 remains recall reviews; Phase 7 remains
dashboard/Bases/Voice. This feature occupies Phase 8, and the previous hardening/
release phase moves to Phase 9. Runtime remains 0.3.23.

November 16 clarification: [study areas](STUDY_AREA_WORKFLOW.md) can be organized
around a document or artifact. The agreed outline/lesson/activity workflow belongs
in the revised Phase 5 planning design. This future Phase 8 still owns broader
source intake and incorporation after demonstrated understanding; it does not
postpone basic study-area planning to Phase 8. The 0.3.23 version above records
this document's original baseline, not the current runtime.

## Accepted product requirement

The knowledge vault should reflect what the learner understands. Queuing or
summarizing a document must not automatically make its contents part of that
knowledge. Support this workflow:

1. Queue existing notes, documents or other artifacts for learning.
2. Prepare lessons that review and teach relevant material, and lessons with
   understanding checks and/or quizzes that assess it.
3. Require demonstrated competency in the material being added before incorporating
   it into the knowledge vault.
4. Refactor qualifying material into useful knowledge notes, linking to relevant
   existing notes and integrating with existing knowledge instead of dumping a
   separate summary of every document into the vault.

The queue and original artifacts remain distinct from incorporated knowledge.
Material already in the vault is not retroactively deleted, moved or labeled
unlearned merely because it is offered as a source.

## Proposed workflow and defaults

These are recommended implementation choices for the future phase. Exact formats,
schemas, interface and educational thresholds still need its bounded plan.

1. **Queue and inspect.** Retain original sources and their revisions. Extract
   bounded, traceable passages; identify concepts, claims, prerequisite gaps,
   relevant existing notes, duplication and disagreements. The learner chooses
   the scope. Unassessed sources and generated drafts stay in staging, outside
   the accepted knowledge graph and mastery counts.
2. **Teach or assess first.** Offer source-linked lessons and targeted checks.
   Allow a learner who already knows the material to demonstrate it without a
   compulsory lesson. Prefer explanation and application questions over repeating
   the source verbatim. Merely reading a lesson or accepting a model summary does
   not satisfy the gate; assistance remains explicit.
3. **Qualify individual knowledge units.** Bind the exact proposed additions to
   named competencies, source passages/revisions and validated assessment evidence.
   A pass on one concept cannot qualify an entire document. Unproven portions stay
   queued; guided performance cannot masquerade as independent understanding.
   Missing, conflicting, stale or incomplete evidence cannot grant eligibility.
4. **Review a proposed integration.** Only qualifying units enter a proposed note
   change set: create a note, enrich an existing note, add a relevant link, or
   reuse an existing explanation. Show source citations, demonstrated scope and
   the exact changes for learner review. Preserve useful note granularity and
   surface disagreements instead of silently choosing a source or overwriting
   authored text. Demonstrating understanding does not establish source accuracy.
5. **Apply and retain the trail.** Before applying reviewed changes, recheck the
   source, evidence and destination revisions. Newly invented or expanded claims
   in a refactor need matching demonstrated scope. Record the applied change and
   its evidence/source links; interrupted recovery must not duplicate additions,
   overwrite edits or resend an uncertain assessment.

An activity-planner override must not bypass this incorporation gate. Later
contradictions or review results may flag knowledge for review; they must preserve
existing notes and learning history rather than silently erase them. The feature
records demonstrated understanding under stated conditions, not permanent recall.

## Dependencies and planned completion criteria

Reuse Phase 4's exact snapshots, rubric validation, explicit assistance, versioned
mastery and append-only corrections; use Phase 5's validated goals/prerequisites
and bounded candidate planning. Later UI and recall review may support the flow,
but an FSRS interval alone cannot qualify broader understanding. Existing provider
admission, bounded inspectable context and source-as-data boundaries remain.

When implementation is authorized, demonstrate that:

- An item can be queued, taught/assessed and incorporated with traceable source
  and learning evidence, while an unassessed or failed item stays staged.
- Partial understanding permits only the assessed portion to be proposed; a
  correct answer cannot unlock unrelated or subsequently expanded content.
- Relevant existing notes receive reviewed links/updates without duplicate dumps
  or silent overwrites. Source ambiguity and conflicting notes remain visible.
- Changed sources, assessment invalidation, changed destination notes and sync
  conflicts invalidate stale proposals; repeated application and interrupted
  recovery preserve originals and do not duplicate changes.
- The user can inspect what remains queued, what was demonstrated and why each
  incorporated change qualifies. No existing note is automatically reclassified.

Supported artifact formats, extraction/OCR, source-storage location, queue limits,
criteria for independent understanding, delayed checks and review UI remain design
decisions. This plan does not claim arbitrary-format support, calibrated assessment
accuracy or an implemented importer. No new local tests are requested now.

[Product requirements](PRD.md#learn-before-incorporating-source-material),
[roadmap](ROADMAP.md#subsequent-phases), [current handoff](HANDOFF.md).
