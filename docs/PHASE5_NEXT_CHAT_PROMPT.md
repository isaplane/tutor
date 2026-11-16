# Start Phase 5: goals, prerequisites and explained planning

**Current handoff:** 5A–5C are implemented, with the
[0.5.4 planning stream-size repair](PHASE5C_PLANNING_LIMITS.md) after the second
outline request hit the inherited 512 KiB stream cap. The owner now reports
receiving an outline; initial generation is accepted by owner report. The revision
then failed by reusing unapproved draft IDs, confirmed from the saved request/output.
[0.5.5](PHASE5C_REVISION_FAILURE.md) clarifies the revision prompt and adds fixed,
read-only output diagnostics. One new revision is prepared; approval/reopening
remain pending. Read
[HANDOFF](HANDOFF.md) for actual validation. Do not restart 5A–5C or repeat completed
Windows acceptance.

```text
Continue isaplane/tutor on phase5/goals-planner from its actual current checkout.
Read AGENTS.md, docs/HANDOFF.md, docs/PHASE5_STUDY_AREAS_PLAN.md,
docs/PHASE5C_NATIVE_STUDY_AREAS.md, docs/PHASE5C_PLANNING_LIMITS.md and
docs/PHASE5C_REVISION_FAILURE.md.
Version 0.5.4 fixes a confirmed planning capacity mismatch: the earlier report had
subscription_http_response_bounds at 525,093 bytes (old cap 524,288), 8,795 text
bytes, 1,802 accepted events and no rejected event. Planning now has finite 8 MiB
stream / 256 KiB frame / 32,768-event budgets; teaching/assessment, output limits,
deadlines, accepted events and terminal authority are unchanged. The first
attempt's discarded failure remains unknown; preserve both attempts and never
promote partial text or replay uncertain requests.
The owner reported receiving an outline after the 0.5.4 follow-up. Accept initial
generation by owner report; the installed version was not separately restated.
Do not repeat Suggest outline, the 0.5.3 procedure, area creation or completed acceptance.
The subsequent Ask for changes failed subscription_invalid_output at planning_output:
HTTP200, 325414 stream bytes, 3572 text bytes, 1004 events seen/1003 accepted,
last output_item.done, rejected response.completed, one accepted metadata event.
The supplied exact request/output confirms six competencies and three goals reuse
IDs from context.previous while context.approved is null. Request, schema and hash
pass. Current 0.5.5 uses study.outline.v2 for new requests, explicitly requiring full
new definitions before approval, while retaining exact v1 prompt/request reading.
Copy diagnostic adds a read-only fixed outputValidation reason. No output validity,
approval or terminal proof is relaxed. Preserve the successful outline and all
three failed attempts. Follow the new one-revision check, including reconnect,
then approval/reopen if successful; incorporate its outcome without repeating
initial generation or prior Windows acceptance. Then continue authorized Phase 5D detailed
lesson/activity planning and generic execution, one parent session per lesson,
explicit planned-activity assessment capture and policy/source auditing. 5E is
feedback/next-lesson planning; 5F reviews the complete new loop. Do not claim
Phase 5 complete from an outline draft. No old format/prompt/evidence rewrite,
automatic migration, old mastery promotion, Phase 6+, merge or release.
Update owning docs/HANDOFF, run appropriate checks, commit and push buildable
milestones under standing authorization. No completed Windows test rerun.
```

**November 16 continuation:** the owner clarified [study areas and AI-led lesson
planning](STUDY_AREA_WORKFLOW.md). The core/manual picker does not yet implement
the original AI-planning requirement. Runtime0.3.25 simplifies the goal editor and
moves statistics to optional details. The agreed outline/lesson/activity/feedback
workflow now has the revised design linked above;
do not treat the old UI check alone as phase completion or repeat completed tests.

**Used November 15, 2026:** the owner instructed beginning this scope, then
continuing after the core. The [core](PHASE5_PLAN.md) and [native milestone](PHASE5_NATIVE.md)
were implemented on `phase5/goals-planner` from verified `58cc6ce`, at runtime0.3.24.
The [Windows check](PHASE5_WINDOWS_CHECK.md) was prepared at that milestone. Read
[HANDOFF.md](HANDOFF.md) for the current continuation; do not recreate the branch
or restart completed milestones.
The original copyable authorization below is retained as the scope record.

Prepared November 15, 2026 (America/New_York) at the owner's request. This handoff
does not start Phase 5 implementation in the current chat. Paste the block below
to instruct the next chat to begin that work. The Phase 4 runtime is **0.3.23**;
inspect Git for the final copy-control/handoff commit after `3ebf73a`.

No local test or diagnostic is required to prepare this handoff. The completed
Windows assessment workflow stays accepted. The original coverage diagnostic is
still unknown, and the 0.3.23 report-copy control is not Windows-verified. Preserve
these limits; do not silently mark them passed or weaken incomplete-evidence rules.

```text
Begin bounded Phase 5 for isaplane/tutor: goals, prerequisites, candidate activity
planning and explanations, as scoped in docs/ROADMAP.md. This message authorizes
that phase's work; do not implement Phase 6+, merge or release.

Read AGENTS.md, docs/HANDOFF.md, docs/PRD.md, docs/ROADMAP.md,
docs/PHASE4_CLOSEOUT.md and docs/PHASE5_NEXT_CHAT_PROMPT.md. Load the relevant
architecture, data model, decisions and testing guidance. Inspect actual Git,
files and tooling; preserve all prior work and uncommitted changes.

Start from the verified phase4/assessment-mastery handoff tip, runtime0.3.23.
Use the existing checkout. Preserve the Phase 3 and Phase 4 branches; create
phase5/goals-planner for new Phase 5 work without merging, resetting, force-pushing
or making a worktree. Inspect any existing branch before reusing it.

First write docs/PHASE5_PLAN.md with the bounded design, milestones and completion
boundary, then implement the first buildable milestone. Use existing goal and
competency schemas, CatalogIndex and validated prerequisite relationships;
inspect their actual behavior before adding parallel representations.

Phase 5 should:
- Connect explicit learning goals to target competencies.
- Validate typed prerequisite graphs, including missing references, duplicate
  identities, cycles and incompatible domains. Ordinary links are not prerequisites.
- Derive a bounded, deterministic set of candidate activities with understandable
  reasons, evidence, blockers and limitations. State ranking defaults as provisional
  implementation choices rather than user-approved educational policy.
- Consume current explained mastery and learning settings. Unknown, incomplete,
  stale or conflicting evidence must not satisfy a prerequisite silently. Guided
  work remains introduction, not independent mastery. No old-history backfill.
- Let the learner explicitly choose or override the recommendation without
  changing saved mastery or graph facts. Recommendations never submit answers,
  request assessments, authenticate or send a model request automatically.

Keep the first milestone focused on the planner/graph core with generated tests.
Plan minimal native selection/explanation controls separately; a dashboard is
later work. Bound graph traversal and evidence reads, report truncation, and
invalidate stale results when goals, definitions, evidence or settings change.
Preserve exact requests, prompt/version pairs, v1/v2 mastery interpretation,
append-only corrections, immutable assessment bytes and offline no-resend recovery.

Phase 4 status: explicit answer capture, validated assessments, learning rules,
explained progress and corrections are implemented. The owner completed the
focused Windows reassessment/correction/settings/disconnected-recovery workflow.
The guided result's Introduced / 0 independent successes is correct. No rerun.

Version0.3.22 fixed a generated reproduction of the separate coverage warning:
folder-create notifications were classified as missing record files. True storage
problems still withhold completeness. Version0.3.23 adds Copy report and selectable
text after the owner could not copy Foundation storage status. The owner's original
diagnostic has not been supplied. Carry that follow-up as unverified; do not
claim the particular Windows warning resolved or require another assessment.
See docs/PHASE4_COVERAGE_FOLLOWUP.md and docs/PHASE4_STORAGE_STATUS_COPY.md.

GPT via supported ChatGPT subscription integration remains primary. Preserve the
marked-Windows personal-registration/model/credit-off scope and separate teaching
and assessment admission. No credential copying, paid/provider fallback, forced
renewal or uncertain replay. Optional providers remain excluded.

No FSRS/cards/due queues (Phase 6), dashboard/Bases/Voice (Phase 7), nested lesson
heading redesign, primary-vault deployment or Linux desktop certification. The
owner-deferred math rendering and waived performance work stay unverified.
Do not repeat completed Windows/auth/Phase1/2/3/4/GPT acceptance checks.

The owner separately requested future Phase 8: queue source notes/documents/artifacts,
teach and assess them, then incorporate only demonstrated knowledge with relevant
links and reviewed refactoring. See docs/PHASE8_LEARN_BEFORE_INCORPORATING.md.
Do not fold that importer/incorporation workflow into Phase 5. Hardening moves to
Phase 9; this does not change the current planner milestone.

Preserve all 41 archived JSON reports and all original lessons, failed/completed/
cancelled attempts, private drafts and learning settings. When new native Phase 5
behavior eventually needs a focused check, use a new phase-specific local test
vault, prepared only if missing/empty, with the existing exact disposable marker.
Keep OneDrive source/plugin sharing separate from local settings/writer/auth IDs.
Local instructions need numbered stages and numbered substeps, one action each.

Use the preferred ignored work/toolchain/node_modules/.bin toolchain,
Node26.13.1/npm12.2.2; do not downgrade. Read TESTING.md for the latest actual checks.
Run appropriate checks for new changes; do not repeat passing suites for docs.
At each milestone update owning docs and HANDOFF, check, commit and push the
working branch under standing authorization. No routine confirmation is needed.
```
