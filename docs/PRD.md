# Current product requirements

November 16, 2026 status: the owner clarified the
[study-area and AI planning workflow](STUDY_AREA_WORKFLOW.md) below and authorized
the [revised design](PHASE5_STUDY_AREAS_PLAN.md). Milestones 5A–5C implement local
study-area records, durable AI planning and [native outline review](PHASE5C_NATIVE_STUDY_AREAS.md).
The first Windows suggestion failed; improved diagnostics identified an inherited
stream-size cap on the next attempt. [0.5.4](PHASE5C_PLANNING_LIMITS.md) fixes the
planning capacity mismatch. The owner now reports receiving an outline; initial
generation is accepted by owner report. The subsequent revision failed output
validation by reusing unapproved draft identities, confirmed from its saved bytes.
[0.5.5](PHASE5C_REVISION_FAILURE.md) clarifies the revision instructions and adds
read-only output diagnostics. Approval/reopening remain pending. The full workflow is still incomplete:
lesson execution and feedback remain 5D/5E. Numeric learning rules and old evidence
interpretation remain unchanged. The simpler goal editor and optional statistics
introduced in 0.3.25 remain available.
Phase 3 is complete with documented deferrals; Phase 4's
Windows workflow is accepted, with its original local coverage diagnostic still
unverified. Existing marked-Windows subscription admission remains binding;
primary vaults, Phase 6+, optional providers and release/merge are excluded.
No completed acceptance check is repeated. Math rendering and the heading redesign
remain deferred.

Updated following the owner’s Phase 0 review. This is the concise product baseline. The original
[handoff specification](reference/ORIGINAL_HANDOFF.md) preserves full detail;
later explicit user requirements take precedence over that reference and proposed
architecture. Accepted decisions are recorded in [DECISIONS.md](DECISIONS.md).

## Product

The plugin is named **tutor** (owner request, November 13, 2026).
A TypeScript Obsidian desktop plugin for a self-directed adult learning multiple
subjects. Windows is the initial target; Linux is deferred. Tutor interaction occurs in
ordinary Markdown session notes with explicit answer submission. Learning history
and state remain inspectable and portable within the vault.

The owner’s Phase 2 Windows feedback specifies a minimal conversation: labeled
Tutor/You turns, a new response area after each tutor reply, and clear association
between a submitted answer and its reply. Keep ordinary Markdown and LaTeX math
renderable; do not enclose all interaction in code blocks or visible HTML tags.
Notifications show thinking/replying status, never streamed answer text. Repeated
Submit must explain that the answer was already submitted without duplicating it.

Settings actions must acknowledge a click immediately with visible progress in
the settings pane, then show completion, cancellation or failure. This includes
Load saved sign-ins and Renew if due. Prevent duplicate actions while keeping
Disconnect available for cancellation. Messages must not expose credentials.
Settings labels and descriptions must remain readable in narrow panes. Long
account/model labels must fit the pane, and button groups must wrap without
clipping actions or squeezing descriptions into a narrow column.

November 14 owner feedback confirms that ordinary questions/answers produce
reasonable responses. No further acceptance report is requested. Equations must
use Obsidian syntax: `$...$` inline and `$$` on separate lines for display math,
with normal LaTeX backslashes after JSON decoding. Include this requirement in
the sent tutor instructions for both feedback and next questions.

### Lesson organization for a future phase

The owner specifies the following interaction direction; implementing the full
heading/thread model is outside bounded Phase 3:

1. Use level 1 headings **Lesson**, **Conversation** and **Notes**.
2. Under Conversation, begin a concept with a descriptive level 2 heading and
   the tutor's explanation.
3. Questions about that concept and learner responses use level 3 headings.
   The tutor's response also stays at level 3. A clarification about a learner
   response goes beneath that response at level 4. In general, questions about
   preceding content descend one level; ordinary continuation stays at the same
   level and can return to its parent conversation.
4. Label tutor questions **Q** and learner answers **A**, with no visible
   numbering or repeated Tutor/You/Tutor reply labels.

Turn identity and association must remain independent of display labels.
Arbitrary heading edits must not silently submit or reparent turns. A future
design must specify tutor-feedback labels and behavior at Markdown's six-level
limit, preserve old layouts/recovery and introduce explicit parent/turn identity.
These are implementation questions, not new requirements imposed on the owner.
The current layout stays compatible; no old-note rewrite is requested.

The model teaches, interprets and proposes. Application code retrieves context,
validates structured output, persists evidence, derives mastery and schedules work.
The application must supply relevant learner context from persisted records; it
must not depend on the model remembering earlier sessions.

## Accepted provider requirement

- GPT through supported ChatGPT subscription integration is the **primary path**.
- Claude Code subscription integration is optional.
- Ollama is an optional local provider; a mock supports tests/early development.
- A separately billed API cannot be required or used as an automatic fallback.
- Supported authentication and explicit integration controls are required. Exact
  transport selection remains a feasibility/architecture decision.

On November 12, 2026 (America/New_York), the owner approved the
[app-specific ChatGPT subscription OAuth revision](PHASE3_ROUTE_PROPOSAL.md).
Tutor may own fresh, protected per-machine credentials for direct Responses;
all eligibility, included-use, isolation and authentication gates remain. This
supersedes the earlier Codex credential-ownership direction for new work without
permitting paid/provider fallback or rewriting existing attempts.

## Learning and data requirements

- Separate concepts, observable competencies, goals, sessions, assessments and
  review items. Support domain-configurable teaching modes and rubrics.
- Track progress against individual concepts, competencies and goals. Use separate
  linked Markdown notes at a useful granularity; do not split every small fact or
  observation into a new note. Definitions and derived progress remain distinct.
- Use Obsidian links to form a navigable knowledge graph from simpler ideas to
  advanced ones. Typed prerequisite relationships guide planning; a general link
  is not automatically a prerequisite or evidence of mastery.
- Keep storage files bounded and retrieval incremental as history grows. Avoid
  loading whole histories for ordinary tutoring or rebuilding the whole vault
  for every interaction; validate scale with representative large-vault fixtures.
- Distinguish exposure, recognition, independent recall, explanation, application
  and transfer. Track assistance, confidence, rubric version and provenance.
- Use append-only observations and auditable corrections. Preserve exact submitted
  response snapshots and detect later edits without losing old evidence.
- Maintain prerequisite relationships, derive explained activity recommendations,
  and allow user overrides.
- Use FSRS for suitable recall reviews while keeping retention separate from
  broader mastery. Start with generic/statistics/language fixtures.
- Support source-linked lessons, learning dashboards, standard Bases views and
  manual external Voice assessment import in later phases.
- Bound and disclose model context; protect credentials and user-authored notes;
  support recovery, schema versioning, idempotent imports and sync-conflict detection.

## Study areas and AI-led planning

Owner clarification, November 16, 2026: the normal entry point is a **study area**,
which can be a broad subject, a practical focus within a subject or a document/
artifact. The learner describes interests and goals; the AI handles most planning
and proposes an editable rough outline. After agreement, it proposes one detailed
lesson with teaching, applied activities and quizzes/competency checks. The learner
approves or revises the plan, works through it, then gives feedback. Use feedback
and saved progress to suggest follow-up and plan the next lesson, periodically
reviewing earlier knowledge until the agreed scope is covered.

A study area ties together broader goals. Target competencies support those goals
and may be shared; the learner should not need to construct them manually before
starting. Default UI should show the study area, current lesson plan and activity
plan. Put success counts, mastery criteria, coverage and evidence in a separate
optional window. Remove the separate goal Description input; retain Desired
performance. Preserve old saved descriptions.

[Workflow, examples and roadmap reconciliation](STUDY_AREA_WORKFLOW.md). AI-assisted
planning was already explicit in the original Phase 5; the study-area/approval/
feedback lifecycle now has a [bounded implementation design](PHASE5_STUDY_AREAS_PLAN.md).
Its one-primary-domain, selected-Markdown and initial activity limits are provisional
implementation bounds, not limits on the desired long-term product. The current deterministic
candidate picker is a foundation, not completion of that workflow. Reviews remain
Phase 6; broader dashboards Phase 7; source intake/incorporation Phase 8. Planning
approval and lesson completion alone do not establish mastery.

## Learn before incorporating source material

Owner requirement, November 15, 2026: accept existing notes, documents and other
artifacts into a learning queue. The tutor prepares lessons to review/teach that
material and uses understanding checks within lessons and/or quizzes to establish
competency. Incorporate material into the knowledge vault **only after the learner
demonstrates understanding of what is being added**. Refactor qualifying content
into useful notes and link/integrate it with relevant existing knowledge.

The purpose is a vault that reflects the learner's knowledge, not an accumulation
of unread imports or generated summaries. Queued source material is not itself
learned knowledge. This is a prospective incorporation workflow, not authorization
to delete or rewrite existing notes or retroactively demand quizzes for them.

[Future Phase 8](PHASE8_LEARN_BEFORE_INCORPORATING.md) records this feature and
recommended concept-level gates, source/evidence traceability and reviewed note
changes. File formats, numeric thresholds and detailed UI remain future design
choices. That request added Phase 8 without changing the then-prepared Phase 5
scope. The later study-area clarification above now requires revising Phase 5's
planning design, while source intake/incorporation implementation remains later work.

## User-facing learning settings

Owner requirement, November 14, 2026: expose learning rules in plugin settings;
users must not need to edit source code to tune required successful independent
answers, minimum time between counted repetitions, minimum sessions/contexts and
successes required after a contradictory result. Provide general defaults with
subject-specific overrides. Changing a rule recomputes explained progress from
saved evidence without deleting history or asking the model to grade again.

The [settings portion of Phase 4b](PHASE4_LEARNING_SETTINGS.md) is implemented in
0.3.18: validated defaults/partial subject overrides and a separate v2 rule based
on immutable submission times. It preserves v1 interpretation and saved evidence.
The [0.3.19 native assessment/results/correction workflow](PHASE4_NATIVE_WORKFLOW.md)
now uses the current saved rules in its progress view, with stale results cleared
on source, evidence or preference changes. Its focused Windows check is
[completed by owner report](PHASE4_WINDOWS_OUTCOME.md). The
[closeout review](PHASE4_CLOSEOUT.md) retains the original coverage diagnostic as
one open follow-up; 0.3.22 fixes a generated reproduction without changing rules.
Different session IDs alone do not
demonstrate elapsed time. Review scheduling/reminders remain separate later work;
the separate November 15 instruction now authorizes Phase 5 under the bounded
plan above, without changing learning rules or closing the coverage follow-up.

## Development boundaries

Bounded Phase 2 mock lessons, explicit submission and durable session lifecycle
are complete with documented deferrals; see [the implemented contract](PHASE2_LESSONS.md).
The owner finds the revised mock satisfactory. The
[corrected v2 Windows audit](phase2-windows-dialog-passed.json) passed saved-data
and preservation checks, closing the historical-attempt audit discrepancy.
No further Phase 2 acceptance is requested. Bounded [Phase 3](PHASE3_CLOSEOUT.md)
is also complete: native GPT subscription controls, bounded inspectable context,
exact-submit/recovery integration and the accepted scoped Windows evidence.
The legacy Codex factory remains blocked independently of the admitted direct
route. The implemented [Phase 4](PHASE4_PLAN.md) supplies validated assessment,
versioned explained mastery and evidence correction. The owner now authorizes
[Phase 5](PHASE5_PLAN.md); its core and native selection milestones are implemented.
The native UI currently selects one goal, preserves existing deadlines during
editing and offers the two existing statistics/language lesson starters. These
are bounded implementation choices, not new educational requirements. Planning
and choosing send nothing; starting a chosen lesson and submitting an answer are
separate explicit actions. The owner has inspected the goal/planning UI but has
not reported the full [focused Windows check](PHASE5_WINDOWS_CHECK.md) complete.
That check alone would not establish the missing AI study-area planning workflow.

Work in small, buildable, tested phases. Architecture/checklist A–H is approved and the Windows GPT subscription smoke
test passed. The bounded Phase 1 foundation is implemented and cloud-checked.
The owner reports Windows positive checks/core scale (steps 1–9) passed; the saved
Windows automated acceptance report passes all three groups. Its benchmark
attachment is unavailable, so no Windows numeric scale report is verified.
The requested Phase 1 verification is complete with documented deferrals.
Manual app performance/limit
review was waived, with measurements unverified and limits provisional.
Broader account/platform/release evidence remains limited as recorded in the
closeout. Phase 1 supplies the storage/data core; Phase 2 proves editable lessons
with a mock; Phase 3 supplies the scoped real subscription integration. Phase 4
builds validated assessment and mastery on that base. See [ROADMAP.md](ROADMAP.md).

Initial non-goals include mobile, native speech, classrooms, cloud databases,
advanced knowledge tracing/vector search and integrated subject-specific execution
tools. No primary personal vault should be touched during development.
