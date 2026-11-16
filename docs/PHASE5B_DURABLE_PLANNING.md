# Phase 5B: durable AI planning

Implemented November 16, 2026 (America/New_York), runtime **0.5.1**, from
`241b499` on `phase5/goals-planner`. This is the separate planning foundation for
[the study-area workflow](STUDY_AREA_WORKFLOW.md). Native UI activation follows in
5C; lesson execution and feedback remain 5D/5E. No completed Windows test is rerun.

## Request and draft authority

Outline and detailed-lesson planning have distinct fixed prompts and strict JSON
validators. Requests include a bounded frozen area brief, explicit selected
Markdown passages, approved outline when present, prior draft for a requested
revision, current saved learning rules and audited progress/coverage. Follow-up
operation vocabulary is reserved; finished-run feedback is not yet implemented.
No new evidence, approval, session or activity is created by a planning request.

The model supplies temporary keys and prose. The app allocates canonical identities,
resolves references, checks prerequisite cycles and scope, and supplies the existing
generic explanation rubric and saved numeric rules. Reuse requires supplied exact
existing definitions; changed unit meaning cannot keep its identity. Unknown refs,
extra authority fields, model-assigned new IDs, paths and grades are refused.
Selected passages remain untrusted input. Only their supplied IDs can be cited.

`StudyAttempts/<action-id>/Start.json`, `Intent/<hash>.json` and `State/<hash>.json`
are immutable under `Learning/Records`. A fresh exclusive start and durable
dispatching checkpoint precede HTTP. Frozen context, exact request body and hash,
model/purpose/prompt, writer/owner and operation ID remain pinned. Successful terminal
SSE validation produces a private one-use completion token. Only then are the final
draft, completion receipt and app identity allocation durably recorded. A v2 local
proposal derives from those bytes and carries that provenance. Old v1 proposals
remain fixture/learner records; neither a partial draft nor a structural fake token
can establish model provenance. Learner revisions retain the root proof and identify
themselves as learner edits. Approval stays a separate local action.

Recovery reads exact saved state, never opens a provider or resends. A valid terminal
intent survives a torn final copy. Publishing an unpublished validated result
requires its inputs still to be current. Stale completed output remains inspectable;
it cannot silently be rebound. Forks, missing starts, uncertain claims and foreign
owners withhold continuation. Cancellation retains bounded private text and late
callbacks cannot publish a proposal. Once a terminal immutable intent is accepted,
its matching local final copy may finish without sending further work.

## Separate native boundary

`SubscriptionPlanning`, `SubscriptionSessions.plan`, the planning response stream,
and `NativeSubscriptionAdmission.wrapPlanning` form a separate purpose. Teaching
or assessment configuration alone cannot enable it. The same selected personal
registration, model, credit-off review, one-operation owner and protected credential
lease apply. The final HTTP checkpoint verifies the exact saved dispatch, current
context and unchanged head. No authentication, forced renewal, provider/paid fallback
or automatic retry is added. Plugin planning remains unwired until 5C supplies
bounded native sources and lifecycle invalidation. Existing teaching/assessment
requests, prompt versions and validators retain their contracts.

Also fixes the assessment feature gate: introduction at 0.3.19 is a numeric version
floor, so moving to 0.5.x no longer hides assessment commands.

## Bounds and validation

Provisional limits: two selected passages of 4 KiB each, source files 256 KiB,
48 KiB serialized context, 64 KiB request/output, 32 attempt revisions and 256 KiB
records. Initial records are capped at 96 KiB to reserve output space. Draft
checkpoints coalesce at 4 KiB and reserve a terminal revision. Serialized escaping
also has a bound. At most 8 goals, 32 skills, 16 outline units and 6 lesson activities.
All refusals preserve earlier records. Native filesystem source reads remain 5C.

Later [0.5.4 transport repair](PHASE5C_PLANNING_LIMITS.md): planning's separate
64 KiB output contract now has 8 MiB total stream, 256 KiB per-frame and 32,768-event
budgets for framing and repeated terminal text. Earlier teaching/assessment limits,
planning output limits, deadlines and terminal provenance remain unchanged.

Later [0.5.5 revision repair](PHASE5C_REVISION_FAILURE.md) clarifies that IDs only
in a previous draft are not eligible for reuse. New outline requests use v2
instructions; exact v1 saved requests and lesson v1 remain valid. No completion,
approval, output-validity or recovery rule is relaxed.

Generated tests cover request/purpose/reference bindings, cycles, source range and
pre-read bounds, native exact-checkpoint HTTP, one-operation ownership, default
closure, changed inputs, cancellation/late completion, duplicate requests, uncertain
creation, terminal write interruption, forks, provenance, learner revisions and
outline-to-lesson approval without execution. No real credential, model request or
existing vault was used. See [TESTING](TESTING.md) and [HANDOFF](HANDOFF.md) for the
actual final check result and next action.
