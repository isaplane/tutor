# Development context and fresh-chat handoffs

**Current November 16 status:** the owner clarified [study areas and AI-led planning](STUDY_AREA_WORKFLOW.md).
Phase 5A–5C are implemented on `phase5/goals-planner`, including durable AI planning
and the native Study areas UI. After the first outline failure, the next diagnostic
confirmed the inherited 512 KiB stream cap. Version **0.5.4** adds a bounded
[planning transport profile](PHASE5C_PLANNING_LIMITS.md). The owner now reports
receiving an outline; initial generation is accepted by owner report. The subsequent
revision failed because it reused IDs from the unapproved draft, confirmed from
the saved request/output. Current **0.5.5** [clarifies the revision prompt](PHASE5C_REVISION_FAILURE.md)
and adds read-only fixed output diagnostics while retaining exact v1 requests.
One new revision is prepared; approval/reopening remain pending.
Preserve the successful outline and all three failed attempts; the original attempt's cause
remains unknown and neither partial text nor diagnostics confer completion. Detailed lesson execution
and feedback remain 5D/5E in the [revised design](PHASE5_STUDY_AREAS_PLAN.md).
The simpler goal editor and optional statistics from 0.3.25 remain. Preserve
Phase 3/4 branches and all prior lessons/reports. The original Phase 4 coverage
diagnostic and deferred math check remain unverified. The [Phase 4 prompt](PHASE4_NEXT_CHAT_PROMPT.md)
remains historical guidance for its diagnostic, not a request to rerun tests.
Read [HANDOFF.md](HANDOFF.md) for current validation and next steps. No completed acceptance
rerun, uncertain replay, merge or release. The first [assessment-validation core](PHASE4_ASSESSMENT_VALIDATION.md)
milestone and [durable assessment attempts](PHASE4_DURABLE_ASSESSMENTS.md) are
complete, as is [explained mastery](PHASE4_MASTERY.md). Native assessment and
correction integration is implemented in **0.3.19**. [Native boundary 4a](PHASE4_NATIVE_BOUNDARY.md)
and [learning settings](PHASE4_LEARNING_SETTINGS.md) now compose into the
[complete workflow](PHASE4_NATIVE_WORKFLOW.md), with current v2 rules, source audits,
correction recovery and owned cancellation. That milestone passed 403 tests/lint/typecheck/build.
The owner has [completed the focused Windows workflow](PHASE4_WINDOWS_OUTCOME.md),
including reassessment/correction/settings/disconnected recovery. Follow-ups
0.3.20/0.3.21 resolved prerequisite and model-catalog feedback. Guided work correctly
contributes zero independent successes. **0.3.22** fixes a reproduced false coverage
warning from folder-create notifications and displays diagnostic reasons; **410
tests/lint/typecheck/build** pass. The owner's original local diagnostic remains
unknown. The [closeout review](PHASE4_CLOSEOUT.md) retains that single item, with
[read-only follow-up](PHASE4_COVERAGE_FOLLOWUP.md). Do not repeat the completed test
or infer that the generated reproduction confirms that Windows session's cause.
Version **0.3.23** adds **Copy report** and selectable status text after the owner
could not copy the diagnostic; **411 tests/lint/typecheck/build** pass. No local
test is needed to prepare the Phase 5 handoff. [Update/copy instructions](PHASE4_STORAGE_STATUS_COPY.md)
are available for that existing report, with no new assessment request.


## Development build versions

From **0.5.0** (November 16, 2026), development builds use **0.<phase>.<update>**:
the minor digit identifies the active development phase and the patch counts its
buildable updates/fixes. A phase's first aligned build uses patch zero. Documentation-only
commits need no version bump. This convention labels work in progress, not phase
completion or production readiness; completion still needs its recorded evidence.

Phase 4 and the early Phase 5 builds continued incrementing 0.3.x. No decision to
abandon phase-aligned numbering was recorded; this was versioning drift, corrected
after the owner's question. Keep those historical versions and reports as observed.
Update package, manifest and lockfile root together. Stored schema, prompt, provider
and policy versions are independent compatibility contracts, never renamed or
migrated just to match the development phase.

## Repository handoffs

Use repository documents as the durable project wiki. Chat is the working
conversation; decisions that affect future work must also be written to files.
A fresh chat can read these files and inspect the repository without needing the
old transcript. Recheck facts that depend on runtime or external services.

The owner creates a separate local test-vault folder for each phase. Instructions
must prepare that missing/empty folder before deployment or opening it in Obsidian,
using `tools/phase0/prepare-test-vault.mjs`. The marker's Phase 0 name/text are the
unchanged shared contract. Keep previous phase vaults intact, let a fresh vault
create its own settings/writer identity, and load existing protected sign-ins on
the same PC without copying credentials. A populated unmarked folder is preserved;
choose a new empty folder if preparation refuses. [Current setup steps](PHASE5_WINDOWS_CHECK.md).

## Which document owns what

| Document | Purpose |
| --- | --- |
| `AGENTS.md` | Short startup/contributor rules, scope and reading order |
| `docs/HANDOFF.md` | Current phase, completed work, exact verification, blockers and next action |
| `docs/PRD.md` | Current product requirements, including explicit user corrections |
| `docs/DECISIONS.md` | Accepted/proposed/superseded decisions and rationale |
| `docs/ARCHITECTURE.md`, `DATA_MODEL.md`, `PROVIDERS.md` | Detailed design and relevant evidence |
| `docs/ROADMAP.md` | Milestone scope, acceptance criteria and progress |
| `docs/PHASE2_PLAN.md`, `PHASE3_PLAN.md`, `PHASE4_PLAN.md`, `PHASE5_PLAN.md` | Bounded phase scope and recorded explicit authorization; a plan alone is not authorization |
| `docs/PHASE3_CLOSEOUT.md`, `PHASE4_CLOSEOUT.md`, `PHASE4_NEXT_CHAT_PROMPT.md` | Phase 3 completion/deferrals, Phase 4 closeout review and current continuation |
| `docs/TESTING.md` | Reproducible checks and limits of what they demonstrate |
| `docs/END_CHAT_PROMPT.md` | Copyable instruction to update the handoff before switching chats |
| `docs/GPT_SUBSCRIPTION_FEASIBILITY.md` | Official transport findings, local probe instructions and safe diagnostics |
| `docs/reference/ORIGINAL_HANDOFF.md` | Original detailed specification, retained as reference |

Keep `HANDOFF.md` concise: link detailed material instead of copying the wiki into
it. Read startup rules and the handoff first, then just the documents/files needed
for the selected task. An entire old transcript is usually unnecessary.

## During a chat

Owner instruction for Windows local tests (clarified November 14, 2026): use
**numbered top-level stages** with short bold labels describing what happens.
Under each stage, use **numbered substeps with exactly one action per substep**.
Split separate commands, clicks, selections and checks into separate substeps.
Keep the main sequence concise. Familiar setup, background and repeated reminders
(such as opening an Obsidian vault or retaining a Node version) belong at the
bottom or can be omitted unless they differ for this test. Keep relevant new
constraints beside the affected action. Apply this to future test documents and
test instructions in chat. The owner clarified that required ChatGPT setup must
stay in the main sequence: provider selection, saved sign-in/connection, model and
credit-off review precede lesson creation. Removing filler must not remove working
prerequisites; a new vault defaults to Mock. When sharing instructions
in chat, use a **GitHub file-page link on the working branch**. For example:
[settings feedback instructions](https://github.com/isaplane/tutor/blob/phase3/gpt-subscription/docs/PHASE3_SETTINGS_FEEDBACK.md).
Keep repository-internal navigation relative where appropriate.

Owner acceptance-testing preference (October 17, 2026, America/New_York): use
copy/paste terminal commands and concrete Obsidian actions. Automate ID, count,
status, folder and report comparisons; do not ask the owner to transcribe modal
contents or use Task Manager/stopwatch routines. If source data is needed, give
explicit Source mode/select-all/copy instructions and a clipboard-to-terminal
check. The owner reported Windows Phase 1 steps 1–9 without issues, then
authorized automating or skipping steps 10–12. Preserve skipped checks as
unverified; skipping manual performance review does not accept numeric limits
or authorize Phase 2, live integration or merging.

Start with one bounded objective, such as a phase, feature or bug. Inspect actual
Git/file state. Track assumptions and pending decisions. Record an important user
correction in its owning document immediately, and keep the handoff aligned.
Store useful research URLs and actual test commands/outcomes; do not store tokens
or personal account data.

At a milestone, record what changed, what was verified (with date and limitations),
what remains blocked, which decisions are accepted, and the next concrete task.
Commit reviewed project files at sensible milestones so other checkouts can use
them. Publishing environment settings and committing/pushing Git changes are
separate actions; neither should be assumed to have happened.

The user has authorized milestone commits and pushes as a standing instruction
in `AGENTS.md`. Follow it without repeated confirmation; merging and advancing
development phases still require the user's instruction.

## When to start a new chat

Use a new chat at a phase or substantial feature boundary, when changing to a
different task, or when a long thread starts repeating decisions or losing track
of constraints. There is no useful fixed message-count rule. Continue in the same
chat while a coherent investigation/fix is in progress and context remains clear.

Before switching, save the handoff and preserve relevant code/document changes.
Use the [end-of-chat prompt](END_CHAT_PROMPT.md) to request this update.
A fresh chat needs the same workspace or a checkout containing those files.
Uncommitted/untracked files are not present in a different checkout automatically.
Do not rely on remembered conversation, live processes or unsaved editor buffers.

Automatic conversation compaction can help a long chat continue, but does not
replace repository records. A fresh agent should verify tests and runtime facts
when necessary rather than treating a previous pass as a current pass.

## Fresh-chat prompt

```text
Continue isaplane/tutor in the existing checkout.
Read AGENTS.md, docs/HANDOFF.md and docs/PRD.md, then inspect current Git/files.
GPT/ChatGPT subscription integration is primary; Claude Code is optional;
Ollama is optional. Follow the documented phase boundaries.
The task for this chat is: [one concrete, authorized objective].
Update the handoff and relevant decisions when the task is complete.
```

Use the task line to authorize the work wanted in that chat. For example, "finish
Phase 0 GPT subscription feasibility" does not authorize Phase 1 implementation.

## Application model context is separate

The tutor's runtime context contains bounded learner state, relevant evidence,
selected sources and session history, as described in `ARCHITECTURE.md`. These
development documents guide coding agents; they should not automatically become
the tutor's instructions or be sent with every lesson.

## Historical Phase 3 pickup

The historical [Phase 3 continuation prompt](PHASE3_NEXT_CHAT_PROMPT.md) records the
completed app-specific authentication implementation/consent diagnostic milestone
and the current direct request/durable integration milestone. The Windows
utility, DPAPI primitive, generated-record store and [v2 consent/catalog check](PHASE3_WINDOWS_CONSENT_CHECK.md)
passed and must not be repeated. V2 validates consent, protected read-back, eight
visible models, Disconnect preservation and sign-out/revocation, with zero
inference and one unchanged Learning file. The earlier catalog failure remains
archived. The [native auth check](PHASE3_NATIVE_AUTH.md) now passed in Obsidian
with zero inference and is also closed. The initial clipboard overwrite was
resolved before the owner returned the passing report; historical instructions
now wait for the report to be copied last. No rerun or new owner action is needed. The [included-use investigation](PHASE3_INCLUDED_USAGE.md)
replaces the broad missing-contract blocker with a documented path and owner
configuration. The [direct request/stream component](PHASE3_RESPONSES.md) is now
fixture-tested with internal session/model/revision binding. Plugin 0.3.3 adds
native auth controls and pinned Node HTTPS. Their bounded Windows flow passed;
that report does not establish renewal or pending-work unload. Plugin 0.3.4 now implements
[v3 lessons/v2 manifests and the gated native adapter](PHASE3_DIRECT_LESSONS.md),
with a 221-test implementation baseline. The Windows v3 filesystem durability
report is now accepted: seven checks/five synthetic requests, zero auth/model
calls, 2 original files unchanged. No rerun is requested. The separate
[native renewal report](phase3-windows-native-renewal-passed.json) is now accepted:
eight checks, one naturally due renewal, ready access/eight models afterward,
zero inference and 2 original files unchanged. Helper Node24.20.0/plugin0.3.5
retains its actual runtime; it does not change the owner's preferred toolchain.
No renewal rerun is requested. Remaining authentication/desktop/inference gates
stay separate.

The owner requested immediate visible status when clicking settings buttons.
Plugin 0.3.6 now shows progress and persistent completion/cancellation/fixed errors,
disables conflicting controls and preserves Disconnect cancellation. Current
checks pass 245 tests/lint/typecheck/build. The [short settings UI
check](PHASE3_SETTINGS_FEEDBACK.md) passed by owner report on November 13; no JSON
was requested. This covers Load/reopen feedback, not unexercised cancellation or
pending-work unload. The [Windows process-ownership check](PHASE3_AUTH_CONCURRENCY.md)
now passed: ten checks, three child processes, fresh generated records/fake HTTP,
confirmed cleanup, no real auth/model calls, 2 unchanged Learning files. The actual
helper was 0.3.6/Node24.20.0; preserve those versions and the owner's preferred
upgrade without a rerun. The 0.3.7 [pending-consent unload check](PHASE3_NATIVE_UNLOAD.md)
now passed all eleven checks, with zero inference and 2 original Learning files
unchanged. It is closed. Plugin 0.3.8 added [returning identity continuity](PHASE3_NATIVE_IDENTITY.md):
stable local account labels and a newly validated ID token/protected read-back for
one selected saved sign-in. Its Windows report now passes all twelve checks,
zero inference and 2 unchanged original files. It is closed. The owner's
screenshots exposed squeezed descriptions/clipped buttons; plugin 0.3.9 fixes
this layout with stacked descriptions and wrapping controls. Its [short visual
check](PHASE3_SETTINGS_LAYOUT.md) passed by owner report (“Looks good”); do not
repeat it. The owner requested the plugin display name **tutor** and continued
Phase 3. Version 0.3.10 preserves the installed ID/settings and prepares the
[first bounded live check](PHASE3_NATIVE_LIVE.md). That first run failed at the
response MIME check after HTTP200, before body consumption. The raw failed report
is preserved. Version0.3.11 corrects the extra header prerequisite, adds redacted
header categories and prepares a fresh test lesson. Never resend the old failed
attempt or infer its unrecorded response body. The second run received text, then
hit the capability guard without identifying the event/item. Version0.3.12 adds
fixed event diagnostics and narrows the next native check to one request. This
is diagnosis, not a claimed fix; preserve both failed attempts. Use succinct
numbered steps, optional context at the bottom and GitHub instruction-page links
in chat. Keep the command-first/report-last clipboard sequence.

The 0.3.12 result has now been reviewed: one request, unknown event-type refusal,
191 seen/190 accepted,44 original files unchanged, expected full false. All three
failed lessons remain uncertain. Version 0.3.13 prepares expanded public-name
diagnostics and an opaque unknown-type fingerprint, leaving admission unchanged.
Do not repeat 0.3.12; see [the analysis](PHASE3_RESPONSES.md#returned-unknown-event-diagnostic--0313)
and current handoff for the updated single-request capture and offline matching.

The returned 0.3.13 capture now identifies `response.metadata`; all 59 original
files and no-resend recovery passed. Tutor 0.3.14 adds narrow metadata handling
with response/model/safety validation, preserving terminal-only insertion and
the one-request limit. All four failed lessons remain uncertain. Read the current
handoff and [metadata analysis](PHASE3_RESPONSES.md#identified-metadata-event-and-bounded-compatibility--0314)
before the new compatibility check; do not repeat the completed diagnostic.

Use `phase3/gpt-subscription` in the existing checkout and the current handoff. The
owner explicitly authorized bounded Phase 3; prior planning-only status is
superseded. The independent 0.3.2 pieces include a gated native launcher, public
cancellable CLI preflight/connection ownership and cross-flow file baselines. The default factory refuses before
app-server launch while startup isolation is unverified; inference has additional
[live gates](PHASE3_READINESS.md). A mock/synthetic pass cannot close them. Follow the
[implementation contract](PHASE3_INTEGRATION.md) and keep scopes separate.
That legacy Codex contract is preserved for old code/records; the owner's
[approved direct subscription-OAuth revision](PHASE3_ROUTE_PROPOSAL.md) governs
new primary-route work and permits fresh protected per-machine credentials.

Phase 1/2 are complete with documented deferrals. Preserve all raw evidence,
including corrected Windows v2 acceptance and prior failed tooling reports. No
more Phase 1/2 Windows checks, waived performance routines or standalone GPT
smoke-test reruns are requested. Limits remain provisional. Preserve the two
Windows machines' shared OneDrive source/plugin files and separate local marked
disposable vaults/settings/writers; never use a primary vault.
