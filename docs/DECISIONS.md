# Accepted architecture directions from Phase 0

The owner approved Phase 0 checklist A–H and requested a handoff for bounded
Phase 1 implementation. ADR-001 through ADR-010 below are accepted directions.
Numeric limits, runtime schema details and measured performance targets remain
implementation choices to validate. The approved Codex transport direction does
not establish current product-use suitability or production isolation.

| ID | Accepted direction | Reason and consequence |
| --- | --- | --- |
| ADR-001 | Standalone desktop plugin | Existing forks leave the central competency/evidence/session work intact and inherit broader feature surfaces |
| ADR-002 | Separate learning core, Obsidian adapters and providers | Test deterministic logic without Electron; preserve domain/provider independence |
| ADR-003 | Markdown catalog, immutable snapshots, append-only event records | Keep learning history inspectable and replayable without a database service |
| ADR-004 | Bounded per-writer JSONL segments, incremental indexes and recoverable transactions | Reduce concurrent appends and make partial cross-file writes diagnosable; complexity must be bounded in Phase 1 |
| ADR-005 | Explicit submissions with response snapshots | Ordinary edits invoke no model; assessments survive renames and later edits |
| ADR-006 | Versioned deterministic projections | Rebuild indexes first; introduce evidence-based mastery only in Phase 4 |
| ADR-007 | Required primary GPT/ChatGPT subscription integration; optional Claude Code subscription and Ollama; mock for development | Accepted provider priority. Official Codex app-server direction is accepted; bounded Windows live feasibility passed; production controls and usage review remain open. No automatic paid/provider fallback |
| ADR-008 | Native Obsidian UI and standard Bases initially | Minimize the early UI/dependency surface; dashboards remain Phase 7 |
| ADR-009 | Obsidian minimum 1.11.4, Node 24 development | Public secret storage is available; runtime/editor behavior still needs desktop validation |
| ADR-010 | Domain configuration as declarative data | Add statistics/language fixtures without changing the engines or executing untrusted pack code |

No project license was selected. No competing-plugin implementation was copied.
AGPL native engine reuse requires a separate distribution/integration review.

## ADR-015: approved Phase 3 primary-route revision

The owner-returned [Windows native utility check](phase3-windows-installation-passed.json)
passed version/schema, cleanup and one-file preservation with zero auth/model
requests. Source review still finds pre-start inherited config reads in the
selected Codex runtime and reviewed newer release. A
[direct subscription-OAuth design](PHASE3_ROUTE_PROPOSAL.md) gives
Tutor its own official browser consent and protected per-machine credentials,
new durable request variants and explicit preservation of old Codex records.
On November 12, 2026 (America/New_York), the owner replied “sure lets try the
alternative.” This revises ADR-007's initial transport and the plan's Codex-owned
credential contract for new primary-route work. Preserve Codex code/records and
all production gates. Approval authorizes gated implementation, not live use.
The Windows DPAPI primitive and [generated-record encrypted store](PHASE3_CREDENTIAL_STORE.md#accepted-windows-result)
passed on one machine. The [authentication boundary](PHASE3_OAUTH.md) now has
bounded official HTTP/JWKS, jose validation, owned loopback and protected machine
registrations. Pending checkpoints precede exchange/refresh under the same lease;
uncertain operations require explicit recovery rather than automatic token reuse.
Disconnect preserves records; sign-out clears selected tokens and distinguishes
confirmed from unconfirmed revocation. These are implementation choices within
ADR-015, not new scope. The first Windows consent check hit a catalog response
bound; its exact cause was not recorded. A separate provisional 2 MiB catalog
budget preserves 256 KiB auth/discovery/JWKS limits; v2 diagnostics expose only
fixed stages/status/counts/refusal reasons. The [v2 Windows report](phase3-windows-consent-catalog-passed.json)
passed validation, protected read-back, eight visible models (655,729 decoded
bytes), Disconnect preservation and sign-out/revocation, with zero inference.
Do not repeat this accepted diagnostic. That diagnostic did not establish actual
renewal, desktop lifecycle or enable any inference gate; later evidence is below.
The subsequent bounded native desktop flow is accepted below.

The owner's follow-up asked whether included-only usage was an investigation
question or an established blocker. The [focused review](PHASE3_INCLUDED_USAGE.md)
found documented personal controls and the owner confirmed the relevant current
configuration. This supersedes the blanket missing-contract statement; a
separate allowance API is not inherently required. Preserve the controls for the
selected registration and re-review changes, with no weakening of the included-only
requirement. [Direct request/streaming](PHASE3_RESPONSES.md) now has an exact new
wire format and bounded completion/error handling, now bound internally to the
selected protected session/catalog/revision. It remains default blocked for
inference; existing lesson/context formats and Codex behavior are unchanged.
Plugin 0.3.3 exposes explicit native authentication and pinned Node HTTPS for a
[new zero-inference Windows check](PHASE3_NATIVE_AUTH.md). This is an auth-only
acceptance boundary within the approved scope, with no automatic credential
restore/network work on load and no model action in that version. The owner-returned
[native report](phase3-windows-native-auth-passed.json) now passes all ten checks:
pending consent cancellation, sign-in/model selection, Disconnect, separate-instance
restore/Connect and sign-out/revocation; zero inference and prior-file preservation.
This closes that Windows check without promoting live inference. The embedded
Node 20.18.2/Electron 34.2.0 runtime is distinct from the owner's Node 26.13.1 CLI.
That native auth report does not establish renewal, identity continuity or multi-process behavior.

Plugin 0.3.4 implements the approved additive v3 lesson/v2 manifest contract and
gated native inference adapter. Exact wire/source/snapshot records precede HTTP;
a per-lesson digest binds the protected machine/registration/vault/model without
syncing raw authentication identifiers. The personal credit-use-off review is
explicit, registration-bound and memory-only; it never bypasses the production
inference policy. Owned cancellation spans draft writes and insertion, draining
pending filesystem work before recovery. Old formats/uncertain attempts never
convert or resend automatically. The zero-network Windows durability fixture
check is now accepted: seven checks/five synthetic requests, 2 original files
unchanged, no auth/model calls. It is implementation validation, not live/editor
acceptance. The separate [native renewal check](PHASE3_NATIVE_RENEWAL.md) now
passed all eight checks: one naturally due Renew, ready access/eight models,
zero inference and 2 original files unchanged. No rerun. Helper Node24.20.0/
plugin0.3.5 retains its actual runtime. Broader account/multi-process/unload and
inference boundaries remain unverified. Plugin 0.3.6 implements the owner's
requested visible settings progress/results without changing those gates.
See [the contract](PHASE3_DIRECT_LESSONS.md). Existing owner confirmations and
accepted diagnostic reports remain authoritative within their original scopes.


November 13 follow-up: the Windows process-ownership and pending-consent unload
checks are accepted within their bounded scopes. The settings picker used list
positions, which are not stable registration labels. Version 0.3.8 uses the complete
local registration UUID encoded as a compact suffix plus optional verified
email/name. Those details remain protected/local, never identity keys or synced
settings/report content. Existing records load without migration. Returning
sign-in checks committed identity/revision read-back before activation; a changed
or cancelled read-back cannot silently activate or trigger another exchange.
The [new identity check](PHASE3_NATIVE_IDENTITY.md) targets the still-unrecorded
returning-account comparison, without an expiry wait or a second account.
This is implementation of ADR-015, not new authorization or live enablement.
The [readiness review](PHASE3_READINESS.md#current-enabling-work-and-evidence-limits)
separates current enabling work from unobserved cases; it does not turn every
unobserved case into a new manual prerequisite or claim them passed.

## Phase 1 implementation choices

These routine choices implement the approved scope; they do not change provider
requirements or authorize a later phase.

- **ADR-011:** Version-1 strict runtime schemas, one owned `tutor` YAML property,
  typed graph references and minimal session records. Historical design fields
  for conversations, mastery, reviews and Voice remain deferred. Zod/YAML and the
  strict TypeScript/esbuild/ESLint/Node toolchain are pinned in package/lockfile.
- **ADR-012:** A hashed-member commit follows each validated pending transaction.
  Only complete commits make events/snapshots eligible. Per-process fresh segment
  IDs, writer binding checks and raw conflict archives avoid automatic winners;
  real Windows sync/lock behavior remains unverified.
- **ADR-013:** Provisional enforced bounds: 32 KiB events, 128 KiB snapshots,
  1 MiB/256-event segments, 2 MiB/128-event/16-snapshot fixtures, 256 KiB catalog
  notes, 2 MiB derived shards, 50-observation recent windows (max 256 plus semantic
  dependencies) and 16 memory projection entries. Cloud correctness and 10k/100k
  scale are checked. On October 17, 2026 (America/New_York), the owner waived
  manual Windows performance/limit review after reporting steps 1–9 passed.
  Limits remain provisional; the waived measurements are unverified, not passed.
- **ADR-014:** Technical effective-evidence replay only, with explicit conflicts,
  corrections, invalidation and revision checkpoints. Ordinary queries select a
  recent target window/dependencies; full replay/startup validate authoritative
  history. Caches never replace evidence. All development commands/helpers require
  the marked disposable vault. Actual desktop acceptance remains separate.

See [PHASE1_FOUNDATION.md](PHASE1_FOUNDATION.md) for the detailed runtime contract.

The official pinned Codex app-server transport is accepted as the integration
direction, with included-usage checks and explicit refusal of model/provider/API
fallback. The Windows live smoke test passed all nine checks. Current usage
suitability, shared authentication and production isolation remain gates before
live provider integration, not completed evidence. No live adapter belongs in
Phase 1. See [the feasibility record](GPT_SUBSCRIPTION_FEASIBILITY.md).
ADR-004 may be simplified if a documented single-writer prototype is explicitly
chosen, but sync conflicts must remain detectable rather than silently resolved.

## Owner review requirements

The owner’s review defers Linux and sets Windows as the initial target. Linked
Markdown definitions must support progress across concepts, competencies and
goals and a navigable web from simpler to advanced ideas. Vault growth must not
produce unbounded files or routine whole-history reads. These are accepted user
requirements; segment/checkpoint/context policies in the architecture and data
model are accepted directions; numeric limits and unimplemented details still
need validation. Those individual comments did not approve the whole design. The subsequent
explicit approval of checklist A–H accepts the directions above and prepares
the bounded Phase 1 foundation as the next implementation task.

Use the [Phase 0 decision checklist](PHASE0_DECISION_CHECKLIST.md) to approve or
revise these proposals and distinguish open evidence from Phase 1 authorization.

## Phase 2 implementation choices (October 17, 2026)

The owner authorized the bounded Phase 2 plan, preserving the completed foundation
and its deferrals. Additive immutable, content-addressed lesson revisions with
redundant intent/state copies preserve drafts and cross-file recovery without
changing existing schemas. One exercise and eight explicit attempts bound each
short lesson; users complete it and start another at the provisional limit.
The existing ledger commits exact snapshots/submission and lifecycle events; the
mock never creates assessments. Match open Markdown buffers by file identity
across panes, refuse duplicate panes, and check markers/input hashes at insertion.
See [the contract](PHASE2_LESSONS.md) for ownership, limits and fail-closed cases.
These routine choices implement the authorized scope; they do not verify Windows
performance, provider gates or authorize live integration/later phases/merging.

## Phase 2 owner feedback: minimal Markdown dialogs

The owner supplied a passing Windows audit and rejected streaming tutor text in
notifications and the single-question, unpaired continuation layout. They
considered code blocks, then preferred a minimal layout that renders LaTeX.
0.2.1 uses ordinary numbered Tutor/You/reply headings, a fresh response area after
each scripted question, status-only notifications and explicit repeated-Submit
feedback. Existing marker notes remain supported without conversion. This is a
bounded Markdown interaction refinement within Phase 2; a separate chat pane,
live providers, adaptive teaching/grading and later phases are not introduced.

## Latest mock acceptance and Phase 3 planning

The owner considers mock functionality satisfactory but now finds the repeated
`In reply to You 1` text unnecessary and questions numbering. Clear association
and stable turn identity remain required; the exact visible labels do not.
Heading-localized follow-ups and return to a parent lesson are a future design
direction, not an approved threading algorithm or authorized implementation.
Leave current notes/output intact; label changes must preserve recovery and
legacy records. Keep real-provider work independent of a full conversation UI.

The 0.2.1 Windows audit failed an exact saved-input comparison. Preserve that
report and the earlier passing report separately; neither supersedes the other's
actual results. A diagnostic-only helper update identifies the affected region
without learner text or mutations. Do not claim closure or infer a cause from
two hashes. The owner requested [Phase 3 deliverables and a next-chat prompt](PHASE3_PLAN.md),
not implementation now. Primary GPT integration remains conditional on the
unresolved provider gates; optional providers and automatic grading remain outside
the proposed bounded phase.

## Legacy historical-attempt audit correction

The returned Windows diagnostic v1 identifies the previously passing legacy
three-attempt session, with unchanged exercise and answer changes beyond line
endings. It does not identify whether the flagged snapshot is the latest attempt.
A valid same-answer repeat followed by a revised explicit attempt reproduces that
exact failure shape. The audit incorrectly required every historical legacy
snapshot to match one mutable answer region. This is a confirmed tooling bug,
not evidence that the owner's data is corrupt.

Audit v2 checks historical snapshots/events and explicit successor lineage, then
validates each applicable saved tutor block against its own draft. Only the latest
legacy attempt is compared with the current answer; dialog turns still have
separate exact region checks. No automatic invalidation, content normalization,
record rewrite or relaxed snapshot hash validation is introduced. Preserve all
Windows reports and confirm the corrected helper against the actual local data
before closing Phase 2. Plugin 0.2.1 and its storage schema are unchanged.

## Phase 2 acceptance closeout

The [corrected Windows v2 report](phase2-windows-dialog-passed.json), observed at
`2026-10-18T01:56:08.375Z`, passes both groups, preserving 215 files and validating
four completed sessions including the new two-turn dialog and old three-attempt
history. This closes the specific discrepancy; prior failures stay archived as
tooling history. Together with the accepted mock interaction and prior core/
Windows evidence, bounded Phase 2 is complete with documented deferrals. No more
owner checks or benchmark/GPT reruns are requested. Provisional limits and
unverified provider/desktop evidence retain their status. Phase 3 is the proposed
next development phase and still requires explicit authorization; no merge follows
from this acceptance.

## Authorized bounded Phase 3 (October 17, 2026)

The owner's explicit continuation authorizes the prepared Phase 3 scope despite
earlier documents saying it was not authorized. Continue from the completed
Phase 2 tip without merges, resets, force pushes or new worktrees.

Implement independent pieces while gates are investigated. Use separate version-2
GPT lesson records and exact immutable context bundles; keep the v1 mock unchanged.
Validate a reply/next-question envelope before app-owned insertion. Keep raw partial
envelopes incomplete and require explicit new attempts after uncertain delivery,
while allowing insertion recovery without a live connection. Bound small streaming
checkpoints to avoid exhausting the existing revision limit.

The production factory stays blocked before child creation. In 0.3.1 its separate
startup gate blocks connection; eligibility for this non-coding use of the pinned
route, effective turn isolation and real authentication lifecycle also block
inference. This avoids a circular authentication acceptance prerequisite. A
gated native launcher and public version/schema utilities are implemented, but
candidate CLI flags do not attest isolation. Official documentation confirms shared cached
login/logout; Disconnect must never log out shared clients. Require authoritative
included-use permission per turn and no reserve/API/provider fallback. Real quota
failures stay unverified until safely observed; do not deliberately exhaust an
account or treat exhaustion as an enabling prerequisite. The new separately
registered OAuth plan-usage route is documented but not silently adopted.

Minimal labels and heading-localized follow-ups remain the recorded design
preference. Keep the current compatible labels; full nested threading, grading/
mastery and later phases are excluded. See [readiness](PHASE3_READINESS.md) and
[the implementation contract](PHASE3_INTEGRATION.md) for evidence and boundaries.

The October 18 UTC launcher milestone resolves the official npm native executable
directly because Obsidian's executable is Electron. It preserves auth locations,
uses owned scratch outside the vault and validates actual generated experimental
schemas. Diagnostics have an independent metadata-only RPC barrier. Exact opaque
account identity supplements email for workspace changes; missing identity refuses
turns. Installation checks passed on Linux without authentication/model requests;
Windows lifecycle stays unverified. The new file baseline is captured before a
future manual flow and compared afterward; the older read-only audit alone cannot
prove cross-flow preservation. See [the launcher contract](PHASE3_LAUNCHER.md).

## Startup source follow-up (November 12, 2026, America/New_York)

Continue Phase 3 without requesting redundant owner tests. The
[pinned source audit](PHASE3_STARTUP_AUDIT.md) distinguishes the concrete inherited
config-file read gap from supported plugin warmup guards and a watcher merely
being constructed. Empty placeholder files, app-server profiles, later prompt
overrides and debug-only startup switches are not validated fixes. Preserve
all gates while implementing a supported pre-start policy. The executor was
unavailable, so this milestone changes documentation only; previous runtime
checks are historical evidence, not new validation. No primary vault, credentials,
shared config, optional provider, phase scope or authentication route was changed.

## Owned pending checks and connections (0.3.2)

After execution was restored on November 12, continue bounded Phase 3 with owned
cancellation of native installation checks and pending connections. Disconnect,
provider/path changes and unload abort and await cleanup; late metadata cannot
revive a disconnected state. Never claim clean cancellation or remove scratch
when utility exit is unconfirmed; refuse reuse and surface a fixed cleanup error.
This adds no persistent schema, retry, logout, credential storage or gate bypass.

Source inventory confirms per-layer agent-role reads precede role merging even
with multi-agent disabled. An empty merged table or final CLI override does not
prevent those earlier reads. Do not substitute three file-path overrides for a
complete startup policy. See [the source audit](PHASE3_STARTUP_AUDIT.md).

## Plugin name and bounded live acceptance (November 13, 2026, America/New_York)

The owner accepted the settings layout, requested the plugin name **tutor**, and
authorized continued Phase 3 work. The display name/settings heading/notice prefix
now use tutor. The installed ID `adaptive-learning-foundation`, package name,
marker bytes, saved records and machine-local auth locations stay stable so this
is an update of the existing installation, not a migration or new registration.

After reviewing accepted authentication evidence and current official guidance,
0.3.10 admits only [one bounded Windows live check](PHASE3_NATIVE_LIVE.md). It is
limited to one fresh lesson, the explicitly selected personal registration/model,
the local credit-use-off review and two explicit requests. The second cancels on
its first text. Exact durable checkpoints precede HTTP; errors never retry.
A 15-minute owned timer, Disconnect/unload/settings/auth changes close the permit.
The permit is memory-only and cannot be rearmed in that instance. General tutoring
and legacy Codex remain blocked. This creates evidence for compatibility/editor
acceptance; it does not claim the still-pending result or unobserved auth cases.

## Streaming selection after the first live failure (November 13, 2026, America/New_York)

The first native report shows HTTP200 rejected by tutor's MIME prerequisite,
before reading body bytes. It does not record the actual header/body. Match the
official SDK's request-driven SSE selection while keeping strict event/terminal/
output validation, pinned HTTPS, all limits and no retries. Report only a fixed
Content-Type category, never raw header parameters. Preserve the failed report
and uncertain attempt; any new acceptance uses a fresh prepared lesson. General
live readiness stays blocked. See [the analysis and sources](PHASE3_RESPONSES.md#first-native-failure-and-streaming-correction--0311).

## Identify the second stream refusal before changing acceptance (November 13, 2026)

The second native run read text with missing MIME, then failed the capability
guard. Its event/item name was not recorded and cannot be recovered from the
saved text draft. Do not infer a benign event or a tool. Keep all parser/tool
restrictions and add only fixed event/item names, stages and counts to reports.
Restrict native0.3.12 to a single new diagnostic request, even after success;
preserve both uncertain lessons. The collector retains failed full acceptance.
Official SDK event names are a diagnostic vocabulary, not permission to process
the listed capabilities. [Evidence and sources](PHASE3_RESPONSES.md#second-native-failure-and-event-diagnostic--0312).

## Preserve unknown-event evidence without widening acceptance (November 14, 2026)

The returned 0.3.12 report identifies the event-type refusal branch but exports
`unknown`; the exact name was discarded and cannot be recovered from a text
draft. Its full false result is expected. Do not relabel it, guess a benign
event or ignore metadata to finish the response. Archive its original bytes
and preserve all three uncertain lessons. The current SDK stream union is
already fully represented in 0.3.12's diagnostic list.

Version 0.3.13 adds six further names from official server/Codex definitions for
diagnosis only, plus a bounded domain-separated SHA256 of an unknown rejected
type. No raw unknown name or payload is exported. The digest supports future
offline public-source matching, not proof of safety or guaranteed identification.
No parser acceptance, tools, exact request, auth, usage or live permit limit
changes. Prepare one updated fresh-lesson capture; never repeat 0.3.12 unchanged
or replay the failed turns. General tutoring and full two-send acceptance stay
blocked. [Analysis and sources](PHASE3_RESPONSES.md#returned-unknown-event-diagnostic--0313).

## Handle the identified metadata event without granting capabilities (November 14, 2026)

The 0.3.13 diagnostic identifies `response.metadata`; its payload was not exported.
Official client source processes that event separately from text/completion,
including model and safety-related notifications. Version 0.3.14 adds strict
known-shape handling rather than ignoring arbitrary events. Response/item/model
bindings remain checked; verification/Guardian review requirements stop the turn.
First-party presentation data is opaque and never becomes authorization or tutor
output. Buffering cannot retry or select another model; final validated completion
still precedes insertion. Unknown shapes and explicit failures continue to refuse.

Retain the one-request native restriction until real first-reply compatibility is
reviewed. General tutoring and full two-send acceptance remain blocked. Add only
metadata count diagnostics and keep legacy receipts unchanged. Preserve all four
uncertain lessons; no old-turn replay, raw payload upload or completed-test rerun.
[Evidence, sources and next check](PHASE3_RESPONSES.md#identified-metadata-event-and-bounded-compatibility--0314).

## Accept first-reply evidence and isolate remaining cancellation (November 14, 2026)

The 0.3.14 Windows report proves one completed reply, saved validated insertion
and accepted metadata, with all 74 prior files unchanged. Accept that bounded
check without repeating it. Preserve its full false result: the old evaluator
requires a second cancelled request, which this diagnostic intentionally omitted.

Version 0.3.15 keeps the one-request limit and prepares a fresh cancellation-only
lesson, armed to abort automatically after the first saved text delta. Use a
distinct report kind/evaluator and saved audit for the remaining local abort,
draft/no-insertion, cleanup and no-resend recovery evidence. Do not require another
completed reply or rearm an existing lesson. No general inference promotion or
claim of live two-turn continuity from separate runs. Preserve all four failures
and the successful lesson; no completed-test rerun or remote cancellation/refund
claim. [Decision and evidence](PHASE3_RESPONSES.md#accepted-first-reply-and-cancellation-only-check--0315).

## Accept cancellation and admit marked-Windows normal lessons (November 14, 2026)

The 0.3.15 report passes all nine local cancellation/recovery checks and preserves
93 original files. With accepted first-reply insertion and prior native auth/
storage/renewal/identity evidence, the bounded Phase 3 live checks are closed.
Do not repeat them or reinterpret separate runs as live two-turn continuity.

Version 0.3.16 admits ordinary explicit-submit lessons within the existing marked
Windows test vault. Native selection/credit-off review, per-lesson binding,
fresh catalog/protected revision/lease, exact pre-HTTP authority, one owned
operation and existing request/context/output/recovery bounds remain enforced.
No persisted allow flag or automatic retry; selected-account changes/reload clear
review and old operations cannot revive after reconnect. Preserve all old lessons.
Current builds hide completed live diagnostic commands and provide normal usage
instructions with no new acceptance report. Legacy/unconfigured clients stay
blocked. Primary vaults, Linux desktop, optional providers, later phases, release
and merge remain outside scope. Broader account/crash/quality/remote-stop claims
remain unverified limits. [Explicit readiness assessment](PHASE3_READINESS.md#november-14-cancellation-acceptance-and-native-admission--0316).

## November 14 normal-use feedback and Obsidian math — 0.3.17

The owner reports answering questions and receiving reasonable responses during
ordinary use. Accept that as owner-reported usability feedback; no extra JSON or
acceptance replay is requested. It is not a recorded turn-count/quality audit.

The returned equation used non-Obsidian display delimiters. Direct prompt
`tutor.v2` now explicitly requests `$...$` inline and `$$` on separate lines for
display math in both replyMarkdown and nextQuestion, with correct JSON escaping.
This is a bounded Phase 3 output-formatting fix. Keep v1 request bytes readable
and validate the prompt/version pair; never update a saved request or replay it
to obtain better formatting. Preserve model output rather than applying a broad
regex conversion that could change learner text or code. Actual model adherence
after this prompt change is not yet observed; no new live check is requested.

The owner also specifies [a complete lesson hierarchy](PRD.md#lesson-organization-for-a-future-phase),
with level 1 Lesson/Conversation/Notes, level 2 concepts, unnumbered Q/A and nested
clarifications. Record it as the future interaction requirement. It changes turn
ownership/context/recovery, so the full design belongs in a later authorized
phase. No partial relabeling or old-note migration is included in 0.3.17.

## November 14 Phase 3 closeout and Phase 4 authorization

The owner explicitly defers the 0.3.17 Obsidian math-rendering observation to a
future test and asks to prepare a handoff and move to Phase 4 if Phase 3 is done.
The [deliverable review](PHASE3_CLOSEOUT.md) finds the bounded Phase 3 integration
complete with recorded deferrals: supported selected personal native route,
controls, exact bounded context, accepted reply/cancellation and durable recovery,
plus owner-reported normal use. No further Phase 3 request or report is needed.
No broader account/crash/quality/platform claim is inferred.

Authorize the existing roadmap's [Phase 4 assessment/mastery/correction scope](PHASE4_PLAN.md)
and create `phase4/assessment-mastery` from the closeout in the existing checkout,
preserving `phase3/gpt-subscription`. No merge, reset, worktree or release.
Standing milestone checks/commit/push authorization continues. The handoff changes
documentation only; runtime0.3.17 and the prior 272-test result remain the baseline.

The first implementation milestone is a bounded proposal/eligibility core with
generated fixtures. Existing replay provides technical applicability, not mastery;
ordinary lesson snapshots' independent-assistance default must not retroactively
certify unaided performance. New assessment requests need versioned exact context,
pinned rubrics and app-assigned provenance, preserving old bytes/no-resend rules.
Numeric policy thresholds remain explicit provisional implementation choices.
The full nested heading redesign stays separately deferred; Phase 5+, optional
providers and primary-vault use are not authorized by this transition.

## November 14 Phase 4 assessment-validation milestone

Implement the first authorized core milestone with separate `assessment.target.v1`,
`assessment.proposal.v1` and application-only `assessment.capture.v1` contracts.
Pin one explicit competency with exact domain/rubric content, require every
criterion and exact UTF-16 response spans, refuse ambiguous/unknown/oversize JSON,
and keep model text as data. Model bindings are echoes, never assigned authority.
No v1 event/snapshot/replay or teaching-request migration, native feature, provider
request, event writer or version bump is needed for this unwired core.

Layer `assessment-eligibility.v1` over technical replay with explicit app capture
facts. Legacy defaults and generated/manual provenance cannot establish independent
evidence. Capture JSON is not proof of a real action or durable completion; those
guarantees belong to the next attempt/integration milestone. Independent failures
remain potential evidence, not successful grades. The provisional configurable
confidence set defaults to moderate/high, returns a configuration hash and makes
no probability claim. Current definition changes exclude pending explicit policy,
without rewriting old records. No mastery thresholds or lifetime coverage are
invented. [Full contract, bounds and remaining work](PHASE4_ASSESSMENT_VALIDATION.md).

Linux generated checks pass 289 tests (17 new), lint/typecheck/build on
Node26.13.1/npm12.2.2. Existing runtime/package/provider contracts and all raw
archives stay unchanged. No actual vault/auth/model or completed acceptance
rerun; next is durable assessment attempts within the already authorized phase.

## November 14 Phase 4 durable-attempt milestone

Implement milestone 2 as an additive service/store and a separate exact
`assessment.responses.v1` / `assessment.v1` / `assessment-validator.v1` contract.
Fresh explicit actions use app IDs and an exclusive initial write; persisted
prepared/uncertain records cannot authorize another send. Bound each attempt to
its snapshot, target, assistance declaration, origin, model/provider binding,
writer/owner and operation. Ordinary loads are targeted to one bounded folder.

Reuse the existing strict Responses protocol through a shared reducer, with
separate teaching (8 KiB) and assessment (16 KiB) output validators. Only validated
terminal completion creates a single-use in-memory token. After it agrees with
the accumulated output and the operation is active, persist the validated
checkpoint and commit one existing-schema event with the action ID. A complete
validated intent is the local commit point: later cancellation may finish that
accepted commit, while earlier cancellation/late output cannot create evidence.
Torn final copies and interrupted ledger commits recover without a new request
or event identity. Raw drafts alone are never recovery authority for grading.

Keep the native assessment factory/commands/HTTP/authentication unwired. The
Obsidian adapter still needs true atomic exclusive creation; independent offline
sync machines are not certified as globally exactly-once. No dependency/engine,
v1 learning schema/hash, old request or lesson migration; no native version bump.
The confidence and eligibility rules from milestone 1 remain separate from
commitment and mastery. [Contract, bounds and limitations](PHASE4_DURABLE_ASSESSMENTS.md).

Linux generated checks pass 313 tests (24 new), lint/typecheck/build, including a
fresh marked filesystem restart. No existing vault/auth/model access or completed
acceptance rerun. Next is the already authorized explained mastery policy.

## November 14 Phase 4 explained-mastery milestone

Implement milestone 3 with `mastery-policy.v1` and `explained-mastery.v1`, leaving
persisted learning schemas, old hashes and `effective-evidence.v1` unchanged.
Application configuration explicitly names every accepted criterion level,
confidence set and condition, and pins current definition hashes. Opt-in example
rules require 3 independent whole-rubric successes across 2 sessions and both
named domain contexts; repair a contradiction with 2 strictly later successes in
that same condition. These are provisional evaluation defaults, not calibrated
probabilities or previously accepted pedagogical facts. No label-order inference.

Validate durable terminal attempt, committed event/submission/snapshot and current
educational eligibility before counting work. Generated/manual/legacy evidence
stays excluded; otherwise valid assisted/low-confidence work establishes only
introduction. Exact repeated prompts, exercise IDs and session/turn identities do
not inflate successes. Retain every contradiction and its later repair support;
corrections/invalidation recompute without rewriting history.

Add a bounded fresh ledger window (32 seed assessments by default, at most64;
256 dependency identities/events/snapshots). Report omitted/withheld records and
current local-index scope. A sliced cache label cannot establish completeness,
even when favorable results meet numerical rules. Known storage diagnostics and
unresolved evidence block reliability. Recheck the ledger after targeted attempt
reads; no persistent mastery cache, provider invocation, recovery or source write.
No lifetime/unsynced-history, semantic-transfer, spacing or retention claim.
[Contract and limitations](PHASE4_MASTERY.md).

Linux checks pass 339 tests (26 new), lint/typecheck/build on Node26.13.1/npm12.2.2.
All new data/provider assertions are generated in memory, including explicitly
simulated native conditions; no real grading/native capture is attested. No
completed acceptance rerun or existing vault/auth/model access. Next is the
already authorized native assessment/correction workflow, then one focused new
Windows integration check when the complete workflow is ready.

## November 14 owner clarification: editable learning settings

The owner agrees that learning settings must be exposed in the plugin, with
general defaults and subject overrides: successful independent answers, elapsed
spacing, sessions/contexts and recovery after a contradiction. Source-code-only
example configuration is not the final interface. Explicitly schedule the controls
with Phase 4 native UI (4b); prior planning had not assigned them a settings milestone.
Current v1 policy has no elapsed-time rule. Add compatible versioned semantics and
explanations before exposing spacing; do not interpret distinct sessions as elapsed
time. Changing settings recomputes from existing observations without grading again
or deleting history. Review scheduling/reminders remain separate later-phase work.
[Accepted requirement](PRD.md#user-facing-learning-settings).

## November 14 Phase 4 native-boundary milestone 4a

Split the native integration into 4a storage/transport and 4b complete user workflow.
Milestone 4a implements native fs exclusive attempt creation, exact read-only
checkpoint verification and separate assessment provider, protected-session and
HTTP entry points. Share existing strict protocol/HTTP/session lease machinery
without allowing teaching admission to enable assessment. Both native wrappers
share one owner/exact-body gate. Native assessment factory/commands remain unwired;
this is not completion of milestone4 or a newly admitted Windows workflow.

The new desktop adapter requires a canonical marked test-vault root, refuses
symlinks/arbitrary paths/existing targets, uses wx plus write/sync/close and retains
uncertain files. Assessment HTTP waits for owned body cleanup (2-second bound),
withholds completion and blocks client reuse on failure. Protected lease cleanup
must also finish before the token reaches the durable service. Independent gate,
selection/review, purpose/session/vault/model binding, revision/catalog/access and
owned cancellation remain required. No auth/renewal/retry/fallback or changed
persisted schema/prompt/hash. Native UI must recheck the exact marker before HTTP,
wire lifecycle cleanup and preserve ordinary teaching. [Contract](PHASE4_NATIVE_BOUNDARY.md).

Generated Linux validation uses fake OAuth/model data, fresh marked storage and
actual competing child processes for atomic create; it certifies no real Windows,
credential or grading behavior. No completed acceptance rerun or existing vault
access. Next is 4b's native assessment/correction controls and learning settings,
then one focused new Windows check when the complete workflow is ready.

## November 14 Phase 4b learning settings and versioned spacing — 0.3.18

Implement the owner's editable learning settings now as a bounded part of 4b.
General defaults and partial subject-ID overrides control successful answers,
whole-hour gaps, sessions, contexts, answers/context and contradiction repair.
Blank subject fields inherit current defaults. Save/reset is explicit; invalid
or failed saves retain the previous active rules and editable drafts. Serialized
settings writes preserve concurrent provider/context/folder changes and a folder
pending reload. Missing learning settings receive defaults; malformed/future
settings refuse without reset. No evidence write or provider action on rule saves.

Keep `mastery-policy.v1` and `explained-mastery.v1` source/semantics unchanged.
Separate v2 semantics use immutable submission time, earliest eligible successes
at least the configured gap apart across contexts, and a configurable number of
satisfied conditions. The initial gap is 0 to retain prior default counts without
claiming distinct sessions establish elapsed time. Values remain provisional,
with explicit bounds. A too-close answer remains visible and reserves its prompt
identity without advancing the counted-success clock. Failures remain visible
even within the gap or on repeated prompts. Repair requires counted, same-condition
successes strictly later and at least the configured gap after the failed capture.

Preferences combine with an explicit pinned rubric/context mapping; neither
rubric label order nor a requested count can create accepted levels/contexts.
Unsupported context counts refuse instead of being silently reduced. The existing
bounded fresh reader is shared via an explicit `querySpaced` entry point, with no
provider/cache/recovery/history write. Changed rules recompute on the next query.
The local submission clock is not independently attested; no scheduling/retention
algorithm is introduced. [Contract](PHASE4_LEARNING_SETTINGS.md).

Checks pass 380 tests (21 new), lint/typecheck/build with generated data only.
Native assessment/results/corrections still need composition with 4a and current
preferences, including protection against a stale rules display during reads.
This does not close 4b or activate assessment HTTP. One focused new Windows check
waits for the complete workflow; no completed acceptance or math rerun now.

## November 14 Phase 4b native workflow — 0.3.19

Complete the authorized native workflow after learning settings. Use a separate
explicit action before the current answer is sent to the tutor, with exact editor
capture and required competency/context/assistance choices. Initially expose only
the explicit statistics/language example mappings. Opening review sends nothing;
Assess discloses one additional selected-subscription request. Ordinary Submit
retains teaching behavior and old lessons are never automatically graded.

Compose the atomic assessment store, exact durable/source/marker checkpoint and
separate default-blocked assessment provider/HTTP policies in `main.ts`, retaining
marked-Windows personal-selection/credit-off scope and one owned operation.
Queued marker/preflight work must also be cancelled, not just active HTTP. Cancel,
close, Disconnect, unload and provider/context/model changes drain response/lease
ownership before completion. Recovery uses saved local evidence without provider
selection or uncertain resend. No new auth flow, paid fallback or implicit retry.

Add bounded canonical action receipts and immutable correction/invalidation
intents with exclusive creation. Receipts locate exact attempts but never grant
send authority. Source edits append invalidation; restoring source cannot undo it.
Reassessment requires a fresh explicit snapshot; corrections retain both events
and recover the exact saved change after interruption. One correction claim per
original prevents overwrite; existing replay still detects cross-writer conflicts.
No distributed global lock or silent conflict winner is claimed.

Show saved criterion evidence as inert text and compute explained progress using
current v2 learning preferences. Audit native sources in the bounded dependency
closure, compare source/evidence/rule revisions and clear stale displayed progress.
Show contributions/exclusions, spacing, contradictions and local coverage. No
persistent mastery cache or changes to v1 evidence/policy/projector interpretation.
The initial zero gap and all numeric defaults remain provisional.

[Implementation contract](PHASE4_NATIVE_WORKFLOW.md). Checks pass **403 tests
(23 new), lint/typecheck/build** using generated data and fresh marked Linux disk
fixtures. The [focused Windows workflow check](PHASE4_WINDOWS_ASSESSMENT.md) is
prepared but not run; generated plugin wiring cannot attest real assessment output
or actual desktop behavior. Do not close Phase 4 yet, repeat completed acceptance
or begin Phase 5+/release/merge. The deferred math and nested heading redesign
remain deferred.

## November 15 future source-learning and incorporation phase

The owner requests a future feature that queues existing notes/documents/artifacts,
teaches their contents through lessons and/or quizzes, and incorporates material
into the knowledge vault only after understanding is demonstrated. Qualifying
content should be refactored and linked to relevant existing knowledge. This
requirement prevents unread imports or generated summaries from being treated as
the learner's knowledge. [PRD requirement](PRD.md#learn-before-incorporating-source-material).

Schedule it as [Phase 8](PHASE8_LEARN_BEFORE_INCORPORATING.md), before hardening/
release, which moves from Phase 8 to Phase 9. This sequencing is a planning choice;
Phase 5's goals/prerequisite/planner scope and Phases 6–7 remain unchanged. Recording
the requirement does not authorize or claim an implemented importer.

Recommended future design: keep source staging separate, qualify individual
knowledge units using exact source/assessment evidence, and show proposed linked
note changes for review. A document-wide quiz pass cannot qualify untested claims.
Preserve existing authored notes and original artifacts; no retrospective purge
or automatic reclassification. Formats, extraction methods, thresholds and schemas
remain implementation decisions, not already approved educational facts. Current
runtime0.3.23, completed acceptance, reports and the open coverage diagnostic are
unchanged; this milestone runs documentation/preservation checks only.

## November 15 Phase 5 authorization and planner core

The owner invoked the prepared Phase 5 prompt. [Bounded plan](PHASE5_PLAN.md)
was written before implementation. Work starts from verified `58cc6ce` on a new
`phase5/goals-planner` branch in the existing checkout, preserving Phase 3/4.
The first milestone supplies the graph/planner core only; native goal selection,
source auditing/invalidation and explanations are separately planned. No Phase 6+,
merge, release or completed acceptance rerun. Runtime remains 0.3.23.

Reuse existing schemas and `CatalogIndex` with incoming prerequisite/diagnostic
indexes and typed prerequisite domain checks. Derive bounded iterative closures;
do not invent targets from ordinary links or `supports_goal`. Multiple declarations
of one relationship coalesce, while duplicate identities refuse. Any invalid or
truncated selected graph, or unparsed catalog note, withholds readiness.

Provisional limits: 8 selected goals, 32 competencies, 128 declarations, 16 mastery
queries (maximum 32), 32 seed assessments/query (maximum 64, existing 256-record
dependency bound), and 16 candidates (maximum 32). Evidence reads visit prerequisites
first within highest-priority goals. Rank ready candidates by goal priority,
deadline and stable competency ID. No calibrated educational or performance claim.

Use current v2 mastery with explicit policy mappings and current preferences.
Incomplete/conflicting/unknown/stale evidence cannot satisfy prerequisites;
guided work remains introduction and reliable intermediate evidence cannot hide
an unmet transitive prerequisite. No backfill or reinterpretation of v1/v2 rules.
Plans retain coverage, evidence links and numeric rules; reliable competencies
do not acquire invented due/practice activities or mutate saved goal status.

Catalog/settings/source revisions and an invalidation generation guard every
read and selection. Native integration must supply audited read-only mastery and
invalidate for all evidence/attempt/source/policy notifications; bare MasteryService
does not verify current lesson text. Overrides are explicit copied in-memory
intents retaining blockers, not permission to submit, authenticate or write facts.

The core passes 441 generated tests (30 new), lint/typecheck/build on Linux
Node26.13.1/npm12.2.2. Native controls remain unimplemented. The original Phase 4
Windows diagnostic and report-copy behavior remain unverified; accepted Windows
assessment, guided result and all earlier acceptance evidence remain unchanged.

## November 15 Phase 5 native goals and selection — 0.3.24

The owner instructed continuing after the core milestone `8cebff8`. The
[native design](PHASE5_NATIVE.md) was written first and is now implemented in the
same `phase5/goals-planner` checkout. It exposes one selected goal with paged
lists, explicit goal editing, bounded explanations and a separate chosen-lesson
action. The one-goal UI, preserved read-only deadline/domain on edits and two
existing starter/policy mappings are provisional bounds, not educational policy.
No new persisted format, planner cache, dashboard or Phase 6 work.

Planning uses a read-only native source rather than `AssessmentWorkflow.progress`,
whose source audit can append invalidations. Verify existing attempts/action
receipts, require committed events matching saved change intents, and check current
effective question/answer plus indexed session definition, including editor text.
Excluded history stays excluded without restoring its old text. Bounded checks
surround v2 projection reads and repeat at Choose/Start. No recovery/backfill or
evidence writes; missing/conflicting/stale inputs withhold readiness.

Invalidate synchronously for catalog/evidence/attempt/action/change/editor events,
rules, direct local evidence actions and lifecycle changes. Drain pending indexed
refreshes without waiting on the planner's own task; unresolved refreshes refuse.
Derived cache and folder-create noise are excluded. These generated checks do not
certify unseen files, future sync arrivals or actual Windows notification timing.

Goal saves validate current unique same-domain targets and compare the expected
entity hash inside the actual owned-frontmatter update. Preserve stable IDs,
renamed paths, dates/deadlines, unrelated YAML and authored text. A failed/conflicting
save retains the draft and original. Closing a queued action prevents its write.

Choosing or overriding changes no facts and sends nothing. **Start chosen lesson**
revalidates the plan and binds the exact goal/target with the selected provider
under existing native admission. Unconfigured ChatGPT refuses without auth or
fallback. The existing lesson service gains an optional guard before the first
durable write; accepted local creation may then finish. No teaching Submit or
assessment is automatic, and all old provider/admission/assessment rules remain.

Checks pass **477 generated tests (36 new), lint/typecheck/build** with unchanged
dependencies/engines. All 41 archived JSON reports and prior formats/rules are
preserved. The [new Windows check](PHASE5_WINDOWS_CHECK.md) is prepared and unrun,
using a new marked local Phase 5 vault and Mock for UI/local creation only. It does
not replace accepted primary-route evidence. Phase 5 completion awaits that focused
outcome/review; original Phase 4 coverage/copy behavior, math and performance limits
stay unverified. No completed Windows acceptance rerun, merge or release.

## November 16 study-area clarification and simpler planning UI — 0.3.25

The owner wants [study areas with mostly AI-led planning](STUDY_AREA_WORKFLOW.md):
describe interests/outcomes, agree to a rough outline, agree to the next detailed
lesson/activity plan, work through it, give feedback and plan follow-up, with
periodic reviews until the agreed scope is covered. This is accepted product
direction. Exact study-area/plan schemas and provider request contracts need a
bounded revised Phase 5 design; this feedback turn does not implement that lifecycle.

The original specification explicitly assigned LLM-assisted planning to Phase 5.
The recent bounded deterministic core/manual picker did not implement that part.
Do not describe the owner's desired workflow as wholly new, already delivered or
merely waiting for Phase 7. Existing goals were intended to express broad outcomes;
targets are reusable competencies supporting them, not a mandatory manual
onboarding exercise. An explicit study area above goals and approved plan revisions
are recommended architecture, with schemas/migration still undesigned.

Remove the redundant Description input but preserve saved descriptions. Put the
current planner's quantitative progress, detailed targets/prerequisites, coverage,
diagnostics and evidence into an optional **Progress and details** window. Keep
brief readiness warnings and explicit overrides. The child window uses the issued
in-memory plan and closes on invalidation/parent close; it sends/writes nothing.
The main interface still has interim goal/activity controls, not study areas yet.
No mastery thresholds or existing authoritative bytes are changed by hiding detail.

Runtime0.3.25 passes **478 generated tests (1 new), lint/typecheck/build**. Only the
two native modal files and two corresponding tests change among existing source/
tests; dependency pins/engines and all 41 archived JSON reports are preserved.
The owner inspected the new goal/planning windows, but supplied no full Windows
outcome/version. No repeated acceptance or real model request. The original Phase 4
diagnostic remains unverified. Phase 6 reviews will integrate with study-area plans;
Phase 8 still owns source intake/incorporation. No phase renumbering, migration,
later-phase implementation, merge or release is performed here.

## November 16 revised Phase 5 study-area design

The owner instructed proceeding with the revised design. The
[concrete plan](PHASE5_STUDY_AREAS_PLAN.md) now specifies milestones 5A–5F, starting
with local records/workflow. This is a documentation milestone from 6812e0a;
runtime 0.3.25 and the prior 478-test result are unchanged. The architectural bounds
below are implementation choices, not newly approved educational thresholds.

Add an authored study area above reusable definitions and separately versioned
planning attempts, proposals, approvals, policy bindings and lesson/activity state.
Normal onboarding is Name plus a learning brief, with optional sources/constraints;
AI proposes the goal/skill structure. Initial scope is one primary domain per area,
including newly proposed generic subjects, with selected local Markdown passages.
Plain-note context selection needs a new bounded descriptor/read path; current
indexed-definition-only selection is insufficient. No arbitrary artifact importer.

Outline and lesson approval are local operations on the exact reviewed revision.
Use immutable accepted intents, exact create-only definition/policy writes, a commit
and an expected-content area-reference update; do not pretend multi-file writes
are atomic. Partial application, sync forks and stale inputs cannot activate a
study plan. Local recovery never dispatches. Native path creation remains narrowly
scoped under the exact disposable marker.

Keep the deterministic planner provider-free and add a separate AI proposal service
with fixed purposes, exact saved requests, input/source revisions and distinct native
admission. Share owned HTTP/session/cancellation mechanisms without accepting new
payloads through old validators. Terminal validation produces a draft, not approval.
Explicit activity opening also needs its own request; never fabricate an empty
learner answer or a seeded pack to reuse the old lesson path. Uncertain attempts
remain saved without replay or provider fallback.

Use a new planned-lesson/activity record family while preserving legacy lessons 1–3.
All activities in one planned lesson share one catalog session, so their checks
cannot inflate v2 independent-session counts. New generic skills receive explicit
application-owned rubric/policy bindings with reviewed criterion/context meaning
and unchanged current numeric learning settings. Planned-activity capture/source
receipts require a new version; old receipts and mastery interpretation stay intact.

The everyday UI shows study area, current lesson and activities, with optional
progress/context details. Finish/feedback are local facts; Plan next lesson creates
a reviewed follow-up proposal. Active runs keep their original approved plans.
Scope covered is not mastery. Recurring scheduling remains Phase 6, broader
dashboards Phase 7, artifact intake/incorporation Phase 8 and hardening Phase 9.
No runtime implementation, model request, vault access or repeated Windows check
occurs in this design task. Prior acceptance and the open Phase 4 diagnostic remain.

## November 16 Phase 5A local workflow and phase-aligned versions — 0.5.0

The owner authorized proceeding after the revised study-area design and questioned
why the version remained 0.3.x. The development convention is now explicit:
**0.<phase>.<update>**, starting this milestone at **0.5.0**. Phase 4/early Phase 5
had continued patching 0.3.x without a recorded convention change. Preserve every
historical version/report, independent schema/prompt version and dependency pin.
The minor digit identifies work within a phase; it does not certify completion.

[5A](PHASE5A_LOCAL_WORKFLOW.md) implements the authored area, normalized local
proposal/approval/policy/run contracts, immutable bounded storage and explicit
local approval/application/recovery. Drafts accept generated-fixture or learner-edit
provenance only. Model provenance and validation require the separate 5B attempt
and request boundary. No native command or new inference is enabled in 5A.

Accepted application intents freeze exact note/policy writes; matching commits and
the area's selected reference are both necessary. Competing intents for a common
parent, invalid history, torn files and stale inputs withhold use. An explicit local
re-review may accommodate changed authored body text while preserving it; changed
owned meaning, sources, definitions or settings need a newly reviewed draft.

The existing graph and current mastery settings remain authoritative. Generic
explanation policies pin approved definition/context meaning and application-owned
passing rules. Context meanings cannot be retargeted under an existing approved
context key. Run reservations pin one session ID across activities but create no
session or teaching attempt. Actual execution and active-plan/finished-run handling
remain 5D/5E. The 128-checkpoint run lifecycle limit is provisional and independent
of the 32-checkpoint proposal budget. No authoritative history is pruned.

Generated checks pass **516 tests (38 new), lint/typecheck/build**, with no real
credential/model request, existing user vault or repeated Windows acceptance.
The dedicated study-file adapter stays unwired and shares only the reviewed
marked-vault/exclusive-create helper with the old assessment adapter. Next is 5B.

## November 16, 2026 — terminal study planning provenance

Phase5B stores the exact planning request and bounded private output separately
from proposals. A terminal validated attempt and app-minted allocation establish
v2 model provenance; learner revisions retain it without claiming model authorship.
Recovery never resends. Planning admission remains a distinct purpose under the
existing selected native owner/lease. These are implementation choices supporting
the approved study-area workflow, not new educational requirements. See
[the contract](PHASE5B_DURABLE_PLANNING.md). Development0.5.1 also restores assessment
commands across phase-version bumps using their numeric introduction floor.

## November 16, 2026 — native area/outline review and local-test boundary

Runtime 0.5.2 makes Study areas the new broad-brief planning entry point. Default
views show the area and outline; skill details and saved requests are optional.
The separate planning route is enabled only under existing selected personal
marked-Windows admission. Bounded selected-source reads and semantic progress
fingerprints permit exact review and offline resume. Generated tests precede the
[first new Windows outline check](PHASE5C_WINDOWS_OUTLINE_CHECK.md). The owner asked
to continue until a new local test or blocker; this is that stopping point, while
5D/5E and full Phase 5 completion remain. No earlier acceptance is repeated.


## November 16, 2026 — retain planning failure details without changing completion authority

The first Windows outline attempt failed with a generic provider code and uncertain
delivery. The supplied exact request and saved output validate offline; the actual
stream/native failure was not retained and remains unknown. Valid-looking text
cannot replace a terminal completion proof. Preserve the original attempt.

[0.5.3](PHASE5C_PLANNING_DIAGNOSTICS.md) adds optional bounded diagnostic data only
to failed/cancelled v1 planning states, without defaults or old-record rewriting.
Fixed codes/stages and safe transport metadata explain failures; they confer no
publication or approval authority. The UI avoids calling this learner rejection
and separately copies a small report without private prompts/output or identities.
One new explicit request in the existing area is the next local boundary. No retry,
parser/admission/timeout relaxation, completed Windows rerun or Phase 5D start.


## November 16, 2026 — separate bounded planning transport capacity

The post-diagnostic outline request crossed Tutor's inherited 512 KiB stream cap
at 525,093 bytes after 1,802 accepted events, with 8,795 bytes of text. This confirms
a planning capacity defect; missing MIME is supported and no event was rejected.
The first attempt's missing cause remains unknown. Preserve both saved attempts.

[0.5.4](PHASE5C_PLANNING_LIMITS.md) uses a fixed planning-only profile of 8 MiB total,
256 KiB per frame and 32,768 events. Planning's 64 KiB output contract needs separate
headroom for small deltas and JSON-quoted terminal text. These remain provisional
finite app budgets, not provider limits or new educational policy. The planning
HTTP method selects the profile; teaching/assessment keep their existing limits.
Planning diagnostic counters extend without altering legacy receipt validation.
No timeout, accepted event, output/provenance check, prompt, request, admission,
cleanup, retry or approval behavior changes. One new scoped local request is the
next boundary; the full native outline workflow is not yet accepted.

## November 16, 2026 — distinguish review drafts from approved reuse in planning

After the initial outline succeeded, the owner supplied a failed revision whose
JSON/schema and request hash are correct, but six skills and three goals reuse
identities only present in the prior unapproved draft. The parser correctly refuses
those references. The v1 prompt was insufficiently explicit about their status.

[0.5.5](PHASE5C_REVISION_FAILURE.md) selects new `study.outline.v2` instructions
requiring a complete new-definition outline before approval. It retains the v1
instructions exactly for reading existing requests and provenance, and leaves the
output rules unchanged. This fixes the contract given to the model without treating
unapproved identities as catalog definitions or promoting failed text. Exact
approved reuse continues to work. The app allocates identities and approval stays
explicit. A local inspection can now add a fixed output-validation reason to the
copied report without mutating saved state or sending context to a model.
One new revision in the existing area is prepared; real model compliance and
approval/reopening remain to be observed. No completed acceptance rerun or 5D start.
