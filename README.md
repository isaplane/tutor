# tutor for Obsidian

A TypeScript desktop plugin for explicit-submit Markdown tutoring and
portable, auditable evidence of learning across subjects.

**Status: Study areas and AI outline planning are implemented; current tutor is 0.5.5.**
Create an area with a broad learning brief, request an outline, ask for changes,
and approve the displayed draft locally. Goals, skills and saved requests live in
optional details. The [native implementation](docs/PHASE5C_NATIVE_STUDY_AREAS.md)
uses exact durable requests and no-resend recovery. The first new
[Windows outline check](docs/PHASE5C_WINDOWS_OUTLINE_CHECK.md) failed at its first
suggestion. A subsequent diagnostic identified an inherited stream-size cap.
[0.5.4](docs/PHASE5C_PLANNING_LIMITS.md) fixes that capacity mismatch with a bounded
planning profile. The owner now reports receiving an outline; initial generation
is accepted by owner report. The subsequent revision failed output validation;
the saved response reused skills/goals from an unapproved draft. The
[0.5.5 revision repair](docs/PHASE5C_REVISION_FAILURE.md) clarifies the new-request
instructions and adds specific read-only diagnostics. One new revision is ready
to check. Preserve the successful outline and all three failed attempts;
approval/reopening remain pending.

The [study-area workflow](docs/STUDY_AREA_WORKFLOW.md) fits the original AI-planning
direction. Detailed lesson/activity execution and feedback/follow-up remain 5D/5E;
Phase 5 is not complete. Recurring reviews remain Phase 6. The earlier simplified
goal editor and optional progress window remain available. See the
[revised plan](docs/PHASE5_STUDY_AREAS_PLAN.md), [validation](docs/TESTING.md),
[version convention](docs/DEVELOPMENT_CONTEXT.md#development-build-versions) and
[current handoff](docs/HANDOFF.md). Prior Windows acceptance remains preserved;
Phase 4's original coverage follow-up is still unverified.

The selected personal subscription route has accepted Windows authentication,
first-reply insertion and local cancellation/recovery evidence. Normal lesson
commands now work in the existing marked local test vault, with explicit Submit,
credit-off review, exact durable requests, strict output validation and no automatic
retry. See [normal use](docs/PHASE3_WINDOWS_USE.md) and [readiness/limits](docs/PHASE3_READINESS.md).
No completed acceptance rerun is requested. The Phase 4 outcome is linked below.
The owner reports ordinary lessons are working. Version0.3.17 adds explicit
Obsidian math instructions; the owner defers checking rendering to a future test.
The requested
[concept/Q/A heading hierarchy](docs/PRD.md#lesson-organization-for-a-future-phase)
is recorded for a future phase.

The model teaches and proposes; application code owns context selection, note
writes and evidence. Current lessons do not perform automatic grading/mastery.
Existing lesson formats and failed attempts remain unchanged and readable.

**Provider requirement:** GPT through the supported app-specific ChatGPT
subscription OAuth/Responses route is primary. Claude Code and Ollama remain
optional, unimplemented paths. The preserved legacy Codex factory remains gated.
No paid API fallback or credential copying is used.

Scope remains the marked Windows test vault and explicitly selected personal
registration/model with app credit use off. Primary-vault use, Linux desktop
acceptance, Phase 6+, optional providers, release and merge are excluded.
Phase 4 adds validated assessment, explained mastery and evidence correction.
The [proposal/eligibility core](docs/PHASE4_ASSESSMENT_VALIDATION.md) is tested with
generated data. [Durable attempts](docs/PHASE4_DURABLE_ASSESSMENTS.md) now save exact
requests, require completed validated output and recover local evidence without
resending. [Explained mastery](docs/PHASE4_MASTERY.md) now derives a versioned state
with explicit provisional rules, evidence, contradictions and bounded coverage.
[Native storage/transport boundaries](docs/PHASE4_NATIVE_BOUNDARY.md) are implemented;
[learning settings and versioned spacing](docs/PHASE4_LEARNING_SETTINGS.md) are now
implemented. Settings → tutor → Learning rules exposes general defaults and
subject overrides; the initial gap is 0 (set 24 for a day or 168 for a week).
[Native assessment/results/correction controls](docs/PHASE4_NATIVE_WORKFLOW.md)
now use those current rules. Review the exact current answer before teaching Submit,
choose competency/context/assistance, then explicitly Assess. Saved results and
corrections recover without resending. The 0.3.23 copy follow-up passed 411 tests/lint/typecheck/build.
The [focused Windows check](docs/PHASE4_WINDOWS_ASSESSMENT.md) now includes required
ChatGPT setup before creating a lesson. Fresh vaults default to Mock; an existing
Mock lesson keeps its provider after settings change. Version0.3.20 explains this
prerequisite when assessment review is refused. The owner's pre-review error was
reproduced under Mock. Version0.3.21 separately explains model-list expiry while
connected and adds explicit **Refresh models**, preserving saved assessments.
The owner reports finishing the focused Windows workflow. The saved guided answer
correctly shows **Introduced / 0 independent successes**, with validated, completed,
committed evidence. Version0.3.22 fixes a reproduced false coverage warning from
folder-create notifications and displays actual coverage diagnostic codes. The
owner's original diagnostic is still needed to confirm that specific cause.
[Investigation](docs/PHASE4_COVERAGE_FOLLOWUP.md), [closeout review](docs/PHASE4_CLOSEOUT.md)
and [recorded outcome](docs/PHASE4_WINDOWS_OUTCOME.md). Do not repeat the test.
Version0.3.23 adds **Copy report** and selectable storage-status text after the
owner could not copy that diagnostic. [Update/copy steps](docs/PHASE4_STORAGE_STATUS_COPY.md).
The owner has now used the [Phase 5 handoff prompt](docs/PHASE5_NEXT_CHAT_PROMPT.md)
to authorize its bounded work. [Milestone 1](docs/PHASE5_PLAN.md#milestone-1-result)
and the [native milestone](docs/PHASE5_NATIVE.md) are implemented. Run **Plan
learning goals** to select/create/edit one goal, inspect its plan and explicitly
choose an activity. **Progress and details** holds counts, evidence and diagnostic
explanations. **Start chosen lesson** is a separate action for the two
configured starters; only a later Submit sends an answer. Planning works offline,
preserves evidence and requires an explicit override for a blocked/alternative choice.
Phase 1/2 remain complete with documented deferrals; performance limits remain
provisional. Separate real reply/cancellation checks and generated continued-turn
coverage do not certify teaching quality, remote stopping/refunds, other accounts
or crash behavior. Preserve all four failed lessons and both accepted lessons.

## Picking up development

Planned [Phase 8: learn before incorporating](docs/PHASE8_LEARN_BEFORE_INCORPORATING.md)
will queue source notes/documents/artifacts, teach and assess their concepts, then
integrate demonstrated knowledge with relevant existing notes. This is a future
feature; adding a source will not automatically add its contents as learned knowledge.

Start with [AGENTS.md](AGENTS.md) and [the current handoff](docs/HANDOFF.md), then
read the documents relevant to the next task. [Development context guidance](docs/DEVELOPMENT_CONTEXT.md)
explains when to start a new chat and how to update the handoff. Chat history is
not required to recover the documented decisions and project state.
The copyable [end-of-chat prompt](docs/END_CHAT_PROMPT.md) prepares that handoff.

For local PowerShell setup, see [Windows development instructions](docs/LOCAL_DEVELOPMENT_WINDOWS.md).

## Foundation build and disposable-vault acceptance

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm run check
npm run fixtures:test-vault
npm run deploy:test-vault
npm run acceptance:test-vault
```

Use an updated Node 24 or Node 26 release; the owner currently uses Node 26.13.1
and npm 12.2.2. See [toolchain evidence](docs/TESTING.md#node-26-and-npm-12-compatibility).
Helpers default to the existing marked `/workspace/tutor-dev-vault-phase0`;
pass an explicit marked path on Windows. They preserve existing notes and do not
enable the plugin automatically. [The runtime contract](docs/PHASE1_FOUNDATION.md)
documents provisional bounds and cloud scale results;
[the Windows checklist](docs/PHASE1_WINDOWS_ACCEPTANCE.md) covers actual desktop
loading, restart, preservation and automated reporting. Manual app performance/
limit review was waived; these remain unverified and limits provisional. The
[owner-supplied Windows report](docs/phase1-windows-acceptance.json) passes all
three automated groups; its benchmark attachment is unavailable. No primary vault is used.

## Phase 0 deliverables

- [Findings and validation](docs/PHASE0_REPORT.md)
- [Current product requirements](docs/PRD.md)
- [Existing plugins and reuse recommendation](docs/COMPETITIVE_ANALYSIS.md)
- [Accepted architecture and repository structure](docs/ARCHITECTURE.md)
- [Data ownership and persistence rules](docs/DATA_MODEL.md)
- [Proposed TypeScript interfaces](docs/proposed-data-model.ts)
- [Provider strategy and feasibility](docs/PROVIDERS.md)
- [GPT subscription probe and smallest local test](docs/GPT_SUBSCRIPTION_FEASIBILITY.md)
- [Portable GPT subscription probe bundle](docs/artifacts/gpt-subscription-probe.zip)
- [Accepted architecture and implementation decisions](docs/DECISIONS.md)
- [Bounded Phase 1 plan and roadmap](docs/ROADMAP.md)
- [Reproducible feasibility checks](docs/TESTING.md)

Run `bash tools/phase0/install-tools.sh`, then
`bash tools/phase0/validate.sh`. These install isolated research tooling, check
the proposed interfaces and Obsidian API usage, and exercise 10 Ollama-compatible
HTTP fixtures and 44 Codex safety/transport/filesystem fixtures. They do not start Obsidian
or prove real model inference. The isolated GPT probe is available; its cloud
startup is blocked by the managed read-only Codex home. The Windows live smoke
test already passed; no rerun is needed. Current terms, authentication lifecycle
and production isolation remain unverified.

An isolated disposable vault can be prepared with
`node tools/phase0/prepare-test-vault.mjs`. No primary vault is used.

The requested Phase 1 verification is complete with documented deferrals and
provisional limits. Phase 2 acceptance is complete with its documented deferrals.
Do not begin Phase 3,
integrate a provider or merge by implication. Phase 0 does not choose a project license or
copy third-party implementation code.
