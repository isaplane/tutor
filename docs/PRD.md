# Current product requirements

November 14, 2026 implementation status: tutor 0.3.16 admits normal explicit-submit
ChatGPT lessons in the existing marked Windows test vault after accepted native
reply/cancellation and authentication evidence. [Scope and limits](PHASE3_READINESS.md#november-14-cancellation-acceptance-and-native-admission--0316)
remain binding; primary-vault use, later phases, optional providers and release/
merge are not included. No completed acceptance check is repeated.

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

Latest owner feedback: the repeated `In reply to You 1` blurb is unnecessary, and
visible numbering is probably unnecessary. Association and stable identity must
not depend on those presentation choices. Eventually heading hierarchy should
allow a follow-up localized beneath feedback, then a return to the parent lesson
conversation. This is a future interaction direction; arbitrary heading edits
must not silently submit or reparent turns. The accepted mock keeps its current
layout for now; no nested-thread implementation or old-note rewrite is requested.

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

## Development boundaries

Bounded Phase 2 mock lessons, explicit submission and durable session lifecycle
are complete with documented deferrals; see [the implemented contract](PHASE2_LESSONS.md).
The owner finds the revised mock satisfactory. The
[corrected v2 Windows audit](phase2-windows-dialog-passed.json) passed saved-data
and preservation checks, closing the historical-attempt audit discrepancy.
No further Phase 2 acceptance is requested. The owner explicitly authorized the
bounded [Phase 3 plan](PHASE3_PLAN.md): GPT subscription controls, inspectable
context and exact-submit/recovery integration. Independent 0.3.2 pieces include
the gated native launcher, cancellable owned checks/connections and zero-auth/model installation diagnostic. Separate
[connection/inference gates](PHASE3_READINESS.md) remain open, so the shipped
factory cannot launch app-server. This authorizes neither automatic grading/mastery,
later phases, optional providers nor a merge.

Work in small, buildable, tested phases. Architecture/checklist A–H is approved and the Windows GPT subscription smoke
test passed. The bounded Phase 1 foundation is implemented and cloud-checked.
The owner reports Windows positive checks/core scale (steps 1–9) passed; the saved
Windows automated acceptance report passes all three groups. Its benchmark
attachment is unavailable, so no Windows numeric scale report is verified.
The requested Phase 1 verification is complete with documented deferrals.
Manual app performance/limit
review was waived, with measurements unverified and limits provisional.
Production provider gates remain outstanding. Phase 1
builds the reliable storage/data core; Phase 2 proves editable lessons with a mock;
Phase 3 implements the required real subscription integration. See [ROADMAP.md](ROADMAP.md).

Initial non-goals include mobile, native speech, classrooms, cloud databases,
advanced knowledge tracing/vector search and integrated subject-specific execution
tools. No primary personal vault should be touched during development.
