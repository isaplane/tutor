# Phase 3 bounded implementation contract

Current status: [Phase 3 closed with documented deferrals](PHASE3_CLOSEOUT.md)
at tutor0.3.17 on November 14, 2026. This page retains the older Codex contract;
its blocked/incomplete status does not describe the accepted direct native route.
See [direct Responses](PHASE3_RESPONSES.md) and the [Phase 4 plan](PHASE4_PLAN.md).

Preserved Codex contract (0.3.2), November 12, 2026 (America/New_York). Phase 3 is authorized and in
progress. **Independent implementation is delivered; primary live integration is
not complete.** [Readiness](PHASE3_READINESS.md) owns the enabling blockers.

The owner approved [app-specific subscription OAuth/direct Responses](PHASE3_ROUTE_PROPOSAL.md)
for new primary work. The contract below describes the preserved 0.3.2 Codex
implementation. Plugin 0.3.3 added separate [native OAuth controls](PHASE3_NATIVE_AUTH.md)
and internal protected-session/direct-request binding. The zero-inference
Windows desktop check passed and is accepted without a rerun. Plugin 0.3.4 adds
[v3 lessons/v2 manifests and gated native inference wiring](PHASE3_DIRECT_LESSONS.md);
v1/v2 data and legacy Codex gates remain unchanged. Native OAuth
authentication does not enable inference or use this older credential contract.

## Provider boundary and native controls

Native settings offer Mock/GPT selection, Connect, Sign in, Disconnect, explicit
model selection and safe account/allowance metadata. New lessons retain the
selected provider/model. Changing settings never changes an existing lesson's
provider or silently falls back. Local Codex path and installation Check controls
are implemented; Check runs public version/schema utilities only. GPT Connect/
Sign in refuse at the unverified startup gate. Existing mock commands/records remain
usable. No connection or model turn starts on plugin load or note opening.

The `CodexProvider` implements pinned initialize/account/catalog/thread/
turn/interruption interfaces. The shipped native launcher is implemented, but its
connection policy refuses before process creation. `StdioRpc` provides bounded protocol
parsing, deadlines, fatal server/tool-request refusal and EOF/signal cleanup for
an owned child; real synthetic subprocess fixtures exercise it. The
[launcher contract](PHASE3_LAUNCHER.md) records native resolution, actual generated
schema checks, scratch/environment ownership, separate metadata/inference gates
and the unverified Windows/isolation boundary. Tests must explicitly inject a
fixture readiness policy; supplying a factory alone cannot bypass production gates.

Pending connections and native installation checks receive an owned cancellation
signal through version/schema utilities and launcher creation. Disconnect waits
for cleanup; unload initiates abort and tracks cleanup asynchronously. A cancelled
stage cannot silently start the next one. Late
metadata cannot revive a disconnected connection. Overlapping checks/connections
refuse, and unconfirmed cleanup prevents reuse. No persisted lesson/context/event
schema changes accompany this lifecycle fix. See the launcher contract for bounds.

Disconnect closes only the owned connection/process and aborts its active turn;
there is no logout method or credential storage in the plugin. Every synthetic
turn rechecks opaque account identity (including same-email workspace changes), explicit model/catalog membership, candidate
configuration and authoritative included-use permission. Unknown usage refuses;
percentages/reset times are display metadata, not permission. Unexpected account
notifications, tool/unknown items, malformed/mismatched turns, timeouts and failed/
interrupted terminal states cannot complete a reply. No automatic retry, account/
model switch, billing route, reserve credit, purchase or reset is implemented.

## Context and response ownership

`buildTutorContext` starts with the exact immutable question/answer, then the
explicitly selected indexed domain/goal/competency definitions, hash-pinned source
excerpts and at most two eligible recent completed turns from the same short
lesson. Invalidated turns are excluded. No broad search, graph expansion, whole
learner history, embedding, planner or vault scan is performed by this builder.
The existing bounded single-lesson revision chain remains its recovery source.

Native settings select definitions for new lessons. The selected-excerpt command
captures the selection offsets and hash immediately from the editor; later
changes/missing IDs/wrong domains are disclosed as omissions. Definitions come
from the existing catalog index; each selected excerpt reads only its indexed
note, including its open buffer where present. Definitions exclude arbitrary
note bodies; excerpts are explicit source disclosure. Retrieved content is
untrusted user data, separate from the fixed tutor instruction.

The saved context bundle contains exact messages and a versioned manifest:
snapshot ID/input hash, payload hash, source IDs/hashes/revisions/reasons/ranges,
omissions, prompt/provider versions, byte budget/usage and a disclosed token
estimate. Required input is never truncated. Optional items that exceed the
budget are omitted with a reason. A local unsent preview is available; it omits
recent turns and says so. **Inspect exact saved GPT request** shows the actual
persisted payload, including selected history, for an existing submission.

The model returns only `{replyMarkdown, nextQuestion}`. Local strict validation
rejects extra grading/provenance fields, empty/oversize output, structural headings
of level 1–3 outside fenced examples/math, owned markers, active HTML/resource embeds and unclosed fences/math.
Normal Markdown, LaTeX and level 4 subheadings remain renderable. The application
assigns all IDs, owns insertion and persists the next question/identity before
writing it into the lesson note. Collisions/edited targets retain a conflict
draft. No assessment or mastery event is created.

## Durable compatibility and recovery

Old version-1 `mock.lesson` records, snapshots/events and both marker/0.2.1 dialog
layouts are unchanged. New GPT lessons use **version 2 `tutor.lesson`** in the same
content-addressed Intent/State chains, with immutable provider/model/CLI metadata,
explicit selection, and an exact context bundle per submission. Validated output
is separate from the raw partial envelope. Context/output cannot change within
an existing submission; a new attempt has a new immutable snapshot and lineage.
An older reader rejects new records rather than coercing them into mock lessons.

Intent and exact snapshot/submission evidence precede the request. Raw streaming
JSON remains an incomplete draft; durable checkpoints coalesce small deltas at
1 KiB for GPT, with a final checkpoint before validation. Cancellation/errors
retain the available bounded partial; a crash may lose the uncheckpointed tail.
A completed validated reply is inserted only after existing hash/identity/buffer
checks, with status-only notifications. Model output never chooses paths/headings.

Opening/reopening/resuming never resends an uncertain GPT request. Resume may
finish an already validated insertion without a provider connection. For pending,
streaming, cancelled or errored GPT attempts, inspect the draft and explicitly
choose **Submit as new attempt (may send GPT again)** to send another request.
The old draft/context/snapshot remain in history. This does not claim remote
exactly-once inference. Pause/completion retain existing lifecycle semantics.

Visible numbering/reply-parent prose is retained for compatibility. The owner
prefers minimal labels and future heading-localized follow-ups with return to the
parent lesson. Durable identity is independent of labels; full nested threading,
heading navigation and automatic reparenting remain outside Phase 3.

## Provisional bounds and validation

| Item | Limit |
| --- | --- |
| Exact messages including instruction and JSON envelope | 16 KiB UTF-8; refuse required-input excess |
| Definitions / excerpts / recent turns | 4 / 2 / 2 |
| Each selected excerpt | 2 KiB UTF-8 |
| Sources / omission entries | 9 / 8 |
| Raw tutor envelope / reply / next question | 8 KiB UTF-8 / 6144 characters / 1024 characters, also bounded by the envelope |
| RPC line / queued data / notices / pending requests | 256 KiB / 512 KiB / 512 / 8 |
| RPC idle/request deadline / turn or login overall deadline | 30 s / 120 s |
| Owned child shutdown | EOF, 2 s signal fallback, 0.5 s exit confirmation; failed confirmation surfaces cleanup failure |
| Notes / state / attempts / revisions | Existing Phase 2 bounds unchanged |

These limits remain provisional. Checks and reports are documented in
[TESTING](TESTING.md) and the [short Windows guidance](PHASE3_WINDOWS_ACCEPTANCE.md).
The helper additionally captures an immutable `--baseline ROOT` outside the vault
and compares it with `--compare ROOT BASELINE_FILE` after a future manual flow.
The comparison hashes raw bytes, binds the report to this machine's vault/root,
permits new files and refuses any changed/missing prior file. Disable the plugin
before capture, then reload to start a new event segment; do not edit old lessons
during that focused check. This is separate from the read-only audit's own
before/after preservation assertion. No report claims the manual flow happened.
Fixtures, Linux filesystem checks and saved-data audits do not close real provider,
Windows desktop, teaching quality, sync/lock or performance gates.
