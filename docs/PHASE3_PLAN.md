# Authorized bounded Phase 3: GPT subscription tutoring

**Closed November 14, 2026:** bounded Phase 3 is complete with documented
deferrals at tutor0.3.17. The owner defers the math-rendering check and authorizes
Phase 4. [Deliverable review and remaining limits](PHASE3_CLOSEOUT.md),
[Phase 4 plan](PHASE4_PLAN.md), [current handoff](HANDOFF.md).
The earlier dated implementation status and prompts below are retained as history;
their "Phase 3 is not complete" and later-phase exclusions are superseded by this
closeout and the new authorization. No completed acceptance is rerun.

**Current November 14 update:** Windows first-reply insertion and cancellation/
recovery are accepted; the latter passed all nine checks with 93 prior files
unchanged. No rerun. Tutor 0.3.16 enables normal explicit-submit lessons in the
existing marked Windows test vault with native selection, credit-off review,
exact durability and existing request/output/recovery guards. Both accepted
lessons and all four failures stay intact. No new JSON report or later phase.
[Admission and limits](PHASE3_READINESS.md#november-14-cancellation-acceptance-and-native-admission--0316)
and [normal use](PHASE3_WINDOWS_USE.md).


November 12, 2026 (America/New_York) revision: the owner approved the
[app-specific ChatGPT plan OAuth/direct Responses design](PHASE3_ROUTE_PROPOSAL.md).
For new primary-route work this supersedes the app-server/official-client-owned
credential requirements in deliverables 2–3 below. Use fresh official browser
consent and protected per-machine credentials; preserve Codex readers/adapter
and all connection/inference gates. No automatic provider/billing fallback or
movement of old attempts is authorized. Historical plan text remains below.

November 12 implementation clarification: the [included-use investigation](PHASE3_INCLUDED_USAGE.md)
establishes a documented personal-control path for the owner's confirmed
configuration. Provider-enforced controls can apply to every request without a
separate allowance-preflight endpoint. This preserves the included-only/no-fallback
requirement; it does not authorize live use before session, durable request and
desktop integration are ready. The old Codex allowance field remains specific to
that preserved adapter. [Direct request/stream handling](PHASE3_RESPONSES.md) is
now fixture-tested with a default blocked policy.

The subsequent 0.3.3 milestone binds the internal request seam to the protected
session/catalog/revision and exposes native authentication controls. A
[zero-inference Windows desktop check](PHASE3_NATIVE_AUTH.md) passed and is
accepted. No rerun is requested. It does not enable tutoring. Plugin 0.3.4 adds
[v3 lessons/v2 manifests and gated native inference wiring](PHASE3_DIRECT_LESSONS.md),
with exact pre-HTTP persistence and abort-aware draft/insertion recovery. A new
zero-network Windows v3 durability fixture check is now accepted: all seven
checks, five synthetic requests, zero auth/model calls and 2 original files
unchanged. No rerun is requested. The separate [native renewal check](PHASE3_NATIVE_RENEWAL.md)
now passed all eight checks: one naturally due Renew, ready access/eight models,
zero inference and 2 original files unchanged. Do not repeat it. Actual live
integration and remaining authentication/desktop evidence remain gated.
Plugin 0.3.5 displays the next check's local date/time so the owner can close
Obsidian and return later before the saved checkpoint. Only the brief checkpoint/
Renew/report sequence must share an instance; the refresh policy is unchanged.
Plugin 0.3.6 adds the owner's requested immediate/persistent settings feedback.
The [short UI check](PHASE3_SETTINGS_FEEDBACK.md) passed by owner report on
November 13; no rerun is requested. The [Windows process-ownership
check](PHASE3_AUTH_CONCURRENCY.md) now passed all ten checks with generated records,
three child processes, DPAPI/ACLs and fake HTTP/clock, zero real auth/model calls
and 2 unchanged Learning files. It closes that bounded check, not real-account
simultaneous grants. The 0.3.7 [pending-consent unload check](PHASE3_NATIVE_UNLOAD.md)
now passed all eleven checks, zero inference and 2 unchanged Learning files; it is
closed. Plugin 0.3.8 supplies stable account labels, protected display metadata and
returning identity/revision read-back. Its [identity check](PHASE3_NATIVE_IDENTITY.md)
now passes all twelve checks, zero inference and 2 unchanged original files;
no rerun. Plugin 0.3.9 fixes the reported settings clipping with stacked
descriptions and wrapping controls; its [short visual check](PHASE3_SETTINGS_LAYOUT.md)
passed by owner report. Version 0.3.10 adopts the display name **tutor** and
prepares [one bounded live check](PHASE3_NATIVE_LIVE.md): a completed reply and
an automatically cancelled second request, with durable/editor/recovery checks.
Its first live run failed at the response MIME check after HTTP200, before body
consumption. [Version0.3.11 corrects that check](PHASE3_RESPONSES.md#first-native-failure-and-streaming-correction--0311)
and prepares a fresh-lesson test; the old failed attempt stays preserved.
The second0.3.11 run received text, then hit the capability guard; its exact
rejected event/item is unknown. Version0.3.12 adds redacted event diagnostics and
limits the next native check to one submission, with both prior lessons preserved.
No parser capability is enabled; full acceptance stays open.
The returned 0.3.12 diagnostic now validates exactly: unknown event type after
190 accepted events,44 original files unchanged and no-resend recovery passed.
Full false is expected. Version 0.3.13 expands only diagnostic public names and
adds an unknown-type fingerprint for future offline matching. Preserve all
three failed lessons; do not repeat 0.3.12. One updated fresh-lesson capture is
prepared, with the same one-request restriction and no admission change.
See [analysis](PHASE3_RESPONSES.md#returned-unknown-event-diagnostic--0313).
The returned 0.3.13 diagnostic identifies `response.metadata`, with 59 original
files unchanged and no-resend recovery passed. Version 0.3.14 adds bounded
known-shape handling with model/identity and safety checks; completed live output
remains unverified. Preserve all four failed lessons. The native limit stays one,
general inference stays blocked, and no completed diagnostic is repeated. See
[the compatibility decision](PHASE3_RESPONSES.md#identified-metadata-event-and-bounded-compatibility--0314).
General inference stays gated; real different-account switching and simultaneous remote grants
remain unverified, with no deliberate race or second-account test requested.

Authorized October 17, 2026 (America/New_York) by the owner's explicit continuation
instruction, superseding earlier documents' authorization status. No merge is
authorized. Independent 0.3.1 implementation is described in
[the contract](PHASE3_INTEGRATION.md); [readiness](PHASE3_READINESS.md) records
remaining live blockers at that historical milestone. The [current closeout](PHASE3_CLOSEOUT.md)
records the completed bounded scope and the remaining deferrals.

The [gated launcher and diagnostic](PHASE3_LAUNCHER.md) now exist. Connection
requires startup isolation; inference additionally requires eligibility, turn
isolation and actual authentication lifecycle evidence. Public version/schema
utilities are safe independent work and do not clear those gates. Before/after
byte baselines are available for the future focused Windows plugin check.

## Readiness and starting point

Bounded Phase 2 is complete with documented deferrals. The owner considers the
mock satisfactory. The [corrected v2 Windows report](phase2-windows-dialog-passed.json),
observed at `2026-10-18T01:56:08.375Z`, passes both groups: four completed sessions,
including a two-turn Markdown dialog and legacy three-attempt history, and
preservation of 215 files. The historical-answer audit discrepancy is closed;
earlier failed reports remain archived. No further Phase 2 Windows checks or
audit reruns are requested. Latest application checks passed 61 tests, lint,
strict typecheck and build. See [the handoff](HANDOFF.md) for evidence boundaries.

The initial primary transport was official Codex app-server over stdio; the
approved revision above supersedes it for new work. The Windows CLI 0.162.1
smoke test already passed all nine checks with
`gpt-6.1-sol`; do not repeat it. Current non-coding/product-use eligibility,
shared authentication lifecycle, production tool/hook/vault-read isolation and
real subscription-failure behavior remain unverified. The cloud managed-home
restriction remains a blocker for live cloud use; do not relocate/copy credentials
or alter HOME/CODEX_HOME to bypass it. See [provider strategy](PROVIDERS.md) and
[feasibility evidence](GPT_SUBSCRIPTION_FEASIBILITY.md).

The authorized continuation created `phase3/gpt-subscription` from the actual
completed `phase2/mock-lessons` tip `ad3d1ae` in the existing checkout. Inspect actual branches and preserve existing work; no main/review
merge, reset, force push or new worktree. Phase 1 is complete with its documented
deferrals; limits remain provisional and waived performance work stays waived.

## Deliverables

1. **Supported integration and a readiness record.** Check current official
   subscription eligibility/terms and the supported interface/configuration for
   embedding this non-coding tutor. Pin the actual CLI/protocol version and
   validate compatibility before connecting. Record dated official sources and
   each gate as verified, unverified or blocked. Build inactive adapters/fixtures
   while investigating independent gates; do not enable live tutoring when terms,
   included-use permission or production isolation cannot be established.
2. **GPT provider adapter and process lifecycle.** Implement the provider boundary
   through the official local app-server, with bounded protocol buffers, deadlines,
   text streaming, output validation, explicit interruption and deterministic
   shutdown/cleanup. No tools, hooks, arbitrary plugins/MCP servers, inherited
   project instructions or autonomous vault reads. Use supported controls and an
   isolated synthetic working directory, and verify their effective behavior;
   read-only sandboxing alone permits reads. Unexpected tool/server requests stop
   the turn. Keep provider errors separate from storage/session failures and
   preserve incomplete drafts. No hidden retry after restart or uncertain delivery.
3. **Native provider controls.** Explicit Mock/GPT selection, supported connect/
   sign-in, authentication status, disconnect, authenticated model selection and
   available subscription/quota information. Official-client authentication owns
   credentials; none go in notes, plugin data, reports or Git. Disconnect stops
   this plugin's process/connection; it must not silently log out other Codex
   clients or revoke shared credentials. Never change account/model/provider or
   billing route silently. Require authoritative included-usage permission before
   each turn; unknown is not unlimited. No API-key route, reserve credit purchase,
   reset or separately billed API fallback. Surface actionable refusal/errors.
4. **Bounded, inspectable context.** Assemble the exact submitted question/answer,
   a small relevant conversation window, explicitly selected domain/goal/
   competency definitions and optional selected source excerpts. Record a bounded
   manifest of source IDs, hashes/revisions, selection reasons, omissions,
   prompt/provider versions and budget usage. Resolve sources through existing
   indexes; no full-vault/history read per turn, broad search, embeddings or
   planner. Retrieved notes are untrusted content. Never silently truncate the
   submitted snapshot; refuse an oversize request or disclose omitted optional
   context. Token estimates are estimates when no supported tokenizer is available.
5. **Real turns through the existing lesson engine.** Preserve explicit unsaved
   capture, stable IDs, idempotent submission, safe Markdown/math insertion,
   cancellation, pause/resume/completion and crash recovery. Remove mock-script
   assumptions from shared orchestration without rewriting old records. Validate
   a bounded tutor response/next-question envelope locally; the app assigns IDs
   and owns note writes. A model cannot choose trusted provenance, insert into
   arbitrary headings, or create assessments/mastery. Use an explicit compatible
   schema/read path for new provider metadata and context manifests; retain both
   legacy marker and 0.2.1 dialog lessons unchanged. Detect collisions with owned
   headings and preserve the draft rather than corrupting the note.
6. **Automated acceptance and a short Windows integration check.** Add protocol,
   account/quota, isolation/refusal, context selection, malformed output, timeout,
   interruption, process cleanup and persistence/restart fixtures. Generate safe
   reports comparing IDs, counts, statuses, folders, exact snapshots, context
   manifests and prior-file hashes. Distinguish fixtures from real desktop/provider
   evidence. Once the live gates permit it, request only a small new Obsidian GPT
   interaction covering connect/select/submit/cancel/recover/disconnect, using the
   marked local vault and exact copy/paste commands. It is plugin acceptance,
   not a repeat of the passed standalone smoke test. Never deliberately exhaust
   an account; actual subscription-failure evidence stays unverified until observed
   safely. Supply Source-mode/clipboard instructions if source capture is needed.

## Conversation direction and exclusions

November 14 follow-up: the owner reports normal answers and reasonable tutor
responses; no further acceptance report is needed. Correct Obsidian math syntax
in sent instructions is a bounded Phase 3 fix. The owner's complete
[Lesson/Conversation/Notes and nested Q/A hierarchy](PRD.md#lesson-organization-for-a-future-phase)
is recorded for a future interaction phase, without changing existing notes or
the current turn parser. This refines the earlier direction below.

The owner now considers `In reply to You 1` unnecessary and visible numbering
probably unnecessary. Turn identity/association is required; those labels are not
a product requirement. Eventually headings should support a localized follow-up
under feedback and a return to the parent lesson conversation. Preserve that
design direction without treating arbitrary heading edits as submission or
reparenting commands. Do not couple new durable identity to visible numbering.

Keep the accepted mock stable during this handoff. A small future label cleanup
needs compatibility for saved output/recovery; do not rewrite old notes. A full
heading/thread navigation model, nested conversation context, separate chat pane
and polished UI are outside this bounded integration plan. Document their seam
and open questions rather than implementing them by implication.

Also excluded: Claude Code/Ollama implementations, automatic assessment/grading/
mastery (Phase 4), planner (Phase 5), FSRS, dashboard/Bases/Voice, primary-vault
testing, Linux desktop acceptance, performance/limit certification, merges and
release publication. Optional providers remain roadmap options.

## Completion boundary

Lint, strict typecheck, relevant tests and build pass. Old notes/records remain
readable and unchanged. The required GPT path and controls work through the
plugin on Windows with only bounded disclosed inputs, verified supported
isolation and no billing fallback. Automated fixtures do not close real-account
or desktop gates. Document any remaining unverified evidence explicitly; a mock
pass or disabled adapter cannot count as completed primary integration. If a gate
blocks live work, finish independent safe implementation/tests and report the
specific blocker without a workaround or a claim of Phase 3 completion.

## Copyable next-chat prompt

```text
Continue isaplane/tutor in the existing checkout. I authorize bounded Phase 3 in
docs/PHASE3_PLAN.md: supported GPT/ChatGPT subscription tutoring, native provider
controls, bounded inspectable context, and integration with exact explicit-submit
lessons and durable recovery. Read AGENTS.md, docs/HANDOFF.md, docs/PRD.md,
docs/ROADMAP.md and docs/PHASE3_PLAN.md first, then relevant provider, architecture,
data-model and testing guidance. This instruction authorizes that phase despite
earlier documents recording that Phase 3 had not yet been authorized.

Phase 2 is complete with documented deferrals and a passing corrected Windows
audit. Inspect actual Git/files. Create or reuse phase3/gpt-subscription from the
completed phase2/mock-lessons tip without losing branch work. No main/review
merges, resets, force pushes or new worktrees.

Verify unresolved terms/eligibility, authentication lifecycle, isolation and
subscription-failure gates accurately. Build/test independent pieces while gates
are investigated. Enable live tutoring only when its required gates permit it;
otherwise report the precise blocker. Use official interfaces/authentication,
no copied credentials, arbitrary tools/vault reads or paid API/provider fallback.

Windows is initial. The two Windows machines share source/plugin files via
OneDrive and have separate local marked disposable vaults; preserve that layout.
Validate the exact marker and inspect the cloud's actual separate vault path.
Never use a primary vault. Automate comparisons/reports and keep new Windows
actions short with exact terminal commands and Source-mode/clipboard instructions.

Do not repeat completed Phase 1/Phase 2 Windows acceptance, waived performance
work or the passed GPT smoke test. Limits stay provisional; unresolved gates stay
unverified.
Record the preference for minimal labels and future heading-localized follow-ups;
do not implement full nested threading, automatic grading/mastery, later phases,
optional providers or merges. Make routine choices within scope, update the handoff
and owning docs, run appropriate checks, commit milestones and push the working
branch under the standing authorization.
```
