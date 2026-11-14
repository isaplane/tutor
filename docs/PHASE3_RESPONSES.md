# Direct subscription request and streaming boundary

**Current 0.3.17 update:** normal-use feedback reports reasonable responses.
The direct prompt now specifies Obsidian math formatting; see below. No new
acceptance report is needed.

**0.3.16 admission:** [Windows cancellation/recovery](phase3-windows-native-cancellation-passed.json)
now passes all nine checks, with 93 prior files unchanged. Together with accepted
first-reply insertion, this completes the requested scoped live checks. No rerun.
[Normal marked-vault Windows lessons](PHASE3_WINDOWS_USE.md) now use explicit
Submit with durable/native admission; the old diagnostic commands are retired.
The legacy route and unconfigured clients remain blocked. See the dated decision.

November 12, 2026 (America/New_York). The approved direct OAuth route now has a
fixture-tested request/transport component and a protected-session seam.
Plugin **0.3.4** adds [v3 lesson/v2 manifest and native adapter wiring](PHASE3_DIRECT_LESSONS.md),
with its default policy still refusing before protected reads/HTTP. Native
authentication remains separate; its [Windows check](PHASE3_NATIVE_AUTH.md) is
accepted. Old adapters/records and dependencies remain unchanged. No live request
was sent in this milestone.

## Obsidian math instructions — 0.3.17

November 14 owner feedback reports ordinary answering and reasonable responses,
but equations using bracket-style LaTeX delimiters did not render in Obsidian.
New direct requests use prompt `tutor.v2`: both replyMarkdown and nextQuestion
must use `$...$` for inline math, `$$` on separate lines for display math, and
JSON escaping that decodes to normal LaTeX backslashes and real line breaks.
Equations intended to render must not be wrapped in code fences.

The exact old `tutor.v1` instructions remain supported for saved requests.
Version-2 context manifests accept only the two known instruction/version pairs;
hashes and byte/token estimates cover the complete corresponding wire request.
The Codex serializer, transport/lesson versions, response parser and insertion
rules are unchanged. Old requests/output are never rewritten or automatically
resent. The prompt fix applies to the next explicit new submission, including a
new turn in an existing normal lesson. It is a model instruction, not a claim
that every future response is guaranteed to render correctly.

No new Windows test/report is requested. The separate
[heading hierarchy](PRD.md#lesson-organization-for-a-future-phase) is future work.

## Accepted cancellation and bounded native use — 0.3.16

The [original 0.3.15 report](phase3-windows-native-cancellation-passed.json) is
archived unchanged: **4,006 bytes**, SHA256
`216f798a19f3fe57446bcbbe008ce2e9784c7df1705f68d45bff801e170b33f0`.
Observed `2026-11-14T12:42:31.899Z` (November 14, 7:42 a.m. New York), plugin/
helper0.3.15, helperNode24.20.0, embeddedNode20.18.2/Electron34.2.0 and
Chrome132.0.6834.196. Retain actual versions and preferred Node26.13.1/npm12.2.2.

The pre-change schema/evaluator reproduces **all nine checks true** and full true;
saved audit, preservation arithmetic and baseline/preparation/native/collector
timestamps agree. One **871-byte** exact durable request received HTTP200/missing
MIME and **11,071 bytes**. All **seven events** were accepted; last output_text.delta,
no rejection, zero metadata events, subscription_cancelled with no remote code.
The first text triggered local cancellation. A nonempty cancelled draft remained,
no tutor reply was inserted, and fresh-service recovery refused resend, preserved
authored text and sent nothing. Disconnect/settled cleanup passed. All **93 original
files unchanged**, zero changed/missing, **15 added**. Helpers made zero auth/model
calls; plugin one. All 40 previous raw archives unchanged, total 41.

This closes local native stream cancellation/recovery. The 0.3.14 first-reply
acceptance remains closed; neither is repeated. Preserve both accepted lessons
and all four failures. The draft is confirmed after settled cancellation; ordinary
streaming still checkpoints at its existing 1 KiB intervals, not every tiny delta.
No remote stopping/refund or combined live two-turn claim is inferred. The raw
0.3.15 liveReadiness:blocked field remains unchanged: it described that diagnostic
build, not the later admission assessment below.

[The explicit readiness assessment](PHASE3_READINESS.md#november-14-cancellation-acceptance-and-native-admission--0316)
finds sufficient scoped evidence for the selected personal subscription path in
the marked Windows test vault: protected OS storage/process ownership, consent/
identity/catalog, native auth/renewal/cleanup, documentary included-use controls,
strict direct transport, durable submission, completed insertion and cancellation/
no-resend recovery. Other accounts, crashes and pending-auth cases remain limits;
they are not turned into automatic owner-test prerequisites.

Version 0.3.16 replaces the diagnostic permit on normal lesson commands with
`NativeSubscriptionAdmission`. No persisted enable flag is added. Native Windows,
ready selected validated sign-in/model and the local personal credit-off review
are required before creating a GPT lesson. One owned operation spans setup,
HTTP and insertion. Changes/disconnect/unload abort it and advance a generation;
a later reconnection cannot revive old work. Existing adapter/session checks
bind the lesson to this host/vault/registration/model and require a fresh catalog,
unchanged protected revision, unexpired access and exclusive lease.

Before each request, the exact marked vault is checked again and the saved v3
streaming request/snapshot/committed evidence must match the proposed bytes. The
normal context schema retains the explicit-selection/two-recent-turn bounds and
eight-attempt lesson limit. HTTPS accepts only the single owned body, POST and
Responses endpoint after that checkpoint; altered, repeated, unowned or revoked
sends refuse. No automatic retry, renewal, account/model switch or billing fallback.

Starting a lesson sends nothing. Normal Submit can continue a completed dialog;
Cancel/Disconnect retain incomplete drafts, and reopen/Resume/duplicate Submit
cannot resend uncertain attempts. Explicit new-attempt behavior and lineage remain
unchanged. Metadata/parser/model/safety/output guards and wire/auth/learning schema
stay unchanged. Historical diagnostic commands exist only for their known old
versions/tests; current builds hide them while preserving readers/collectors.
The current copied status labels inference as explicit-submit-gated rather than
claiming a permanently blocked factory.

[Normal usage](PHASE3_WINDOWS_USE.md) is ready, with no extra acceptance report.
Generated integration tests exercise selected context, continued editor turns,
manual cancellation, disconnect and reload; actual Windows continuity/teaching
quality is not inferred. Primary vaults, Linux desktop, optional providers,
later phases, release and merge remain outside scope. [Validation](TESTING.md).

## Accepted first reply and cancellation-only check — 0.3.15

The [original 0.3.14 result](phase3-windows-native-live-completed.json) is archived
unchanged: **3,918 bytes**, SHA256
`a83f72d774791518512b14e745b7ecd05ce40a35c31a338f9a283d486e24ee1c`.
Observed `2026-11-14T05:49:33.649Z` (November 14, 12:49 a.m. New York), plugin/
helper 0.3.14, helper Node24.20.0, embedded Node20.18.2/Electron34.2.0 and
Chrome132.0.6834.196. Preserve actual evidence versions and the preferred
Node26.13.1/npm12.2.2 development tooling.

The pre-change schema/evaluator reproduces all ten checks exactly (five true,
five false); saved audit, preservation arithmetic and baseline/preparation/native/
collector timestamps agree. One **871-byte** exact durable request received
HTTP200/missing Content-Type and **70,409 bytes**. All **185 events** were accepted,
including **one metadata event**; the final event is `response.completed`, with
no rejection, failure or remote code. `firstCompleted` and saved
`audit.firstReplyInserted` are true. Exact request/snapshot, committed evidence
and bounded-context audit fields are true. The owner reports “looks like it worked.”

All **74 original files unchanged**, zero changed/missing, **19 added**; disconnect,
settled work and cleanup pass. Recovery preserved authored text and sent nothing.
`recoveryRefusedResend:false` is appropriate: there was no uncertain attempt to
refuse. Helpers made zero auth/model calls; the plugin made one model request.
The full `passed:false` stays unchanged because the historical evaluator requires
two requests and cancellation; its grouped exact-durability/editor checks also
depend on that second request. This does not contradict the positive saved audit.
All 39 previous raw archives remain unchanged; total 40.

**First-reply direct Responses compatibility and saved native insertion are now
accepted for this selected Windows configuration.** Do not repeat them. Metadata
payload values and remote usage were not exported; no universal metadata/model,
teaching-quality or grading claim is made. Earlier unknown events stay unknown.
Preserve the successful lesson and all four failed lessons; never replay them.

Version 0.3.15 isolates the remaining local stream cancellation/recovery check:

- The native permit still allows **one** request in one fresh, empty-context
  lesson. Preparation arms automatic cancellation on first text, after its draft
  checkpoint. Both the dedicated cancellation command and ordinary Submit use
  that armed permit. No completed first reply or second request is required.
- The existing owned lesson controller aborts HTTP, preserves an incomplete
  draft and closes the permit. General inference, old lessons and rearming stay
  blocked. Expiry, disconnect, unload and selection changes still revoke it.
- A distinct `phase3.native-cancellation-report` requires 0.3.15 contexts and a
  `firstCancelled` audit field. The read-only collector recomputes that field and
  verifies no reply at turn 1 or 2, exactly one attempt, exact durable request/
  evidence, first-text cancellation, settled cleanup and fresh-service no-resend
  recovery. Nine checks must pass for this separate scope.
- The collector emits `phase3.native-cancellation-acceptance`; it can legitimately
  pass while `liveReadiness` stays blocked. Historical two-request and diagnostic
  reports keep their exact evaluator and absent fields. No historical false is
  rewritten; separate reports are not evidence of live two-turn continuity.

No parser, metadata, model, output, auth, usage, request or learning-record schema
changes. Only the temporary test mode, redacted report/audit and commands change;
no new browser consent, forced renewal, remote setting change or existing-vault
access occurs during development. [Validation](TESTING.md).

Next: [one fresh cancellation-only check](PHASE3_NATIVE_LIVE.md), then review its
actual evidence. No manual timing, second submit, private draft/raw stream upload
or completed-test rerun. A local abort cannot prove remote stopping/refund.
General and legacy tutoring stay gated; Phase 3 is not complete.

## Identified metadata event and bounded compatibility — 0.3.14

The [original 0.3.13 report](phase3-windows-native-live-metadata-refused.json) is
archived byte-for-byte: **3,905 bytes**, SHA256
`b325959c501461d0f028f99b2cae2098c38e1b498c26e32f9583c8a4179319b1`.
Observed `2026-11-14T05:28:26.965Z` (November 14, 12:28 a.m. New York),
plugin/helper 0.3.13, helper Node24.20.0, embedded Node20.18.2/Electron34.2.0.
Keep these actual versions and the preferred Node26.13.1/npm12.2.2 toolchain.

Original schema/evaluator validation reproduces all ten checks exactly (five
true/five false). Saved audit, preservation arithmetic and baseline/preparation/
native/collector time ordering agree. One **871-byte** exact durable request
received HTTP200, missing Content-Type, **67,336 bytes** and text deltas before
`subscription_unexpected_capability`. Trace: **199 seen / 198 accepted**, last
accepted `response.output_text.delta`, rejected `response.metadata`, no rejected
item, stage `event_type`; the unknown-name fingerprint is correctly null.
No completed/inserted reply or second send. **59 original files unchanged, none
changed/missing, 15 added.** Cleanup and recovery pass without resend or authored
text change. Helpers made zero auth/model calls; the plugin made one model call.
Full false is expected for the single-request check. All 38 previous raw archives
are unchanged, total 39. Preserve all four uncertain lessons and private drafts.

This identifies this run's event name only. Its metadata values, remote usage
and earlier runs' unidentified events remain unknown. No prior failure is
retroactively relabeled and no private draft/raw stream is needed for this change.

Official Codex source at commit `336b19ab26e0d4e36b16d8a21d668632cd800207`
was reviewed again: [SSE metadata handling](https://github.com/openai/codex/blob/336b19ab26e0d4e36b16d8a21d668632cd800207/codex-rs/codex-api/src/sse/responses.rs),
[typed notifications](https://github.com/openai/codex/blob/336b19ab26e0d4e36b16d8a21d668632cd800207/codex-rs/codex-api/src/common.rs),
and [Guardian binding](https://github.com/openai/codex/blob/336b19ab26e0d4e36b16d8a21d668632cd800207/codex-rs/codex-api/src/guardian_assessment.rs).
The client processes this event separately from text/completion, including model,
verification, first-party moderation presentation, buffering and action-bound
Guardian signals. Its existence is not proof that arbitrary metadata is harmless.
Tutor uses these public definitions without adopting private endpoints, remote
affinity, automatic retries or tools. The actual public-route receipt now confirms
the event occurs on the tested HTTP flow; it does not attest its field values.

Version 0.3.14 admits only `response.metadata` with a strict bounded envelope and
known metadata fields. Unknown event types and unknown metadata shapes still
refuse. Its sequence must increase within an already-created response. Supplied
response IDs must match, and metadata cannot carry text, items, output or terminal
success. Existing event/stream/time budgets apply.

| Signal | Tutor behavior |
| --- | --- |
| `openai-model` / `x-openai-model` in HTTP, event or nested response headers; metadata response model | Require the selected model. Malformed, contradictory or changed values refuse; no routing/fallback. Opaque other headers are discarded |
| Nonempty `openai_verification_recommendation` | Refuse with a fixed verification-required code; no automatic authentication or credit action |
| `guardian` | Require matching response ID and an existing unfinished permitted output item. `requires_review:true` refuses; false grants no tool/action permission or completion |
| `openai_chatgpt_moderation_metadata` | Treat its object as opaque first-party presentation data. Never render, persist or interpret it as authorization. Refusal/failed/incomplete events still fail |
| `safety_buffering` / metadata type `safety_buffering` | Validate bounded use-cases/reasons and optional retry-model suggestion. Tutor already withholds replies until final validation. Never retry or select the suggestion. Explicit top-level false/null takes precedence over a nested notification, as in the source |
| Unknown shape, extra control/output fields, malformed IDs or signals | Refuse with fixed metadata/protocol codes; preserve the existing private draft and send nothing else |

The body/request/auth/usage/durable boundaries do not change. A valid metadata
event returns no text, contributes no output item and cannot set completion.
Matching `response.completed`, exact final text/items and safe tutor-envelope
validation remain required before editor insertion. Metadata followed by EOF,
refusal, failure, incomplete output or an unknown event still fails. The native
request limit stays **one**, even after a valid reply. General and legacy inference
remain blocked; two-send acceptance is not reopened.

Receipts add only `metadataEventsSeen` and `metadataEventsAccepted`, required for
0.3.14 and count-checked against the overall stream/rejected event. Archived
reports keep these fields absent; no invented counts or payload export. Fixed
names and unknown-type fingerprints remain. No learning/auth/settings schema,
dependency, engine or target migration. Generated fixtures cover supported shapes,
refusals, terminal ordering and the native editor/collector flow, not the owner's
unrecorded payload. [Actual validation](TESTING.md).

Next: [one fresh 0.3.14 compatibility request](PHASE3_NATIVE_LIVE.md), then collect
regardless of outcome. Full `passed:false` is still expected because the two-send
check remains open. Inspect first completion/insertion and metadata counters
separately. Do not repeat 0.3.13 or replay any failed turn. If this shape still
refuses, review its fixed error/counters before any additional live work.

## Returned unknown-event diagnostic — 0.3.13

The [original 0.3.12 report](phase3-windows-native-live-unknown-event.json) is
archived byte-for-byte: **3,850 bytes**, SHA256
`af38275a843ba3d1a3bc5f2865a365f554f2c625420808c60b13170f3516769d`.
Observed `2026-11-14T05:08:55.120Z` (November 14, 12:08 a.m. New York),
plugin/helper 0.3.12, helper Node 24.20.0, embedded Node 20.18.2/Electron 34.2.0.
Keep those actual versions and the owner's preferred Node 26.13.1/npm 12.2.2.

The source schema accepts the report; all ten evaluator checks reproduce exactly
(five true/five false), the saved audit agrees, and baseline/preparation/native/
collector timestamps are ordered. One **908-byte** exact request was committed
with its snapshot/evidence before HTTP200. Header category `missing`, **66,433
received bytes**, and text deltas precede `subscription_unexpected_capability`.
The trace records **191 seen / 190 accepted**, last accepted
`response.output_text.delta`, rejected event `unknown`, rejected item null,
stage `event_type`. This isolates the event-type branch, not an output-item
refusal. It does not identify the name, payload or remote generation/usage.

No reply completed/inserted and no second request ran. Disconnect, settled work
and offline recovery pass without resend or authored-text change. **44 original
files unchanged, zero changed/missing, 15 added**. Helpers made zero auth/model
requests; the plugin made one model request. The full two-request acceptance
remains false by design; the diagnostic collector itself worked. All 37 earlier
raw archives remain unchanged. Preserve all three uncertain lessons and drafts.

On November 14, read-only source comparison found all **59** names in the
[official Node SDK stream union at a0719fc](https://github.com/openai/openai-node/blob/a0719fc6c835756cdf76f6c38f19a2240f0f0426/src/resources/responses/responses.ts)
already covered by 0.3.12. That source also defines server steering notifications
outside the SSE union: `response.steer.accepted`, `.failed`, `.pending`.
[Official Codex source at 336b19a](https://github.com/openai/codex/blob/336b19ab26e0d4e36b16d8a21d668632cd800207/codex-rs/codex-api/src/sse/responses.rs)
also names `response.metadata`, `codex.response.metadata`, and
`responsesapi.websocket_timing`. Some metadata is associated with model,
moderation or safety handling; its name alone is not grounds to discard it.
None of these sources identifies the owner's unknown event, nor establishes
that these names are expected on this HTTP route. They are diagnostic candidates
only. No private endpoint was contacted or adopted.

Version 0.3.13 adds those six **fixed diagnostic names only**. All still refuse
at the existing parser guard. A remaining unknown type adds
`rejectedEventTypeSha256`: lowercase SHA256 of the UTF-8 string
`"tutor.stream-event-name.v1\0" + type`, with a literal NUL separator, only for
a nonempty string of at most 100 UTF-16 code units (the envelope's existing bound).
No normalization or truncation occurs. Known/no rejected types use null;
invalid/unbounded types have no fingerprint. The hash covers only the type,
never payload, draft, identifiers, credentials, URLs or tool arguments. Unknown
names are not exported. A digest supports exact offline comparison with future
public candidate names; it is neither semantic validation nor guaranteed
identification and must not be used to guess private values.

Current reports require the fingerprint field; archived 0.3.12 retains its absent
field with no invented digest. The older 0.3.10/0.3.11 readers also remain intact.
All accepted events, completion/output checks, tool refusal, wire bytes, auth/
usage gates, budgets, durable recovery and the **one-request** native limit remain.
No general inference or two-send acceptance is reopened. A generated trace
reproduces this report's counts/stage but cannot reproduce its unknown event.

The raw name was discarded at collection, and the lesson stores text, not SSE.
Re-reading the old draft cannot recover it. The next useful owner action is the
[updated single-request capture](PHASE3_NATIVE_LIVE.md) in a **fresh** lesson,
then review its name/fingerprint before any parser change. Do not repeat a
completed acceptance, submit an old failed turn, or upload a private draft.
If still unknown, compare later public-source candidates offline before
considering further live work. Current [official direct-inference guidance](https://developers.openai.com/siwc/token-sharing-open-source/models-and-inference)
still requires streaming/storage-off and explicit completion; it does not justify
skipping unknown events to make this check pass.

## Second native failure and event diagnostic — 0.3.12

The [second raw report](phase3-windows-native-live-stream-blocked.json), observed
`2026-11-14T04:42:44.893Z` (November13, 11:42 p.m. New York), failed after **one
957-byte request**, durably saved with exact snapshot/evidence and bounded input.
HTTP200, header category `missing`, **57,087 received bytes** and a text delta
establish that the 0.3.11 header correction worked for this run. The first run's
unrecorded header remains unknown. This run then stopped at
`subscription_unexpected_capability`, before completion/insertion. No second send.
All ten checks recompute exactly (five true/five false); saved audit matches.
Disconnect/cleanup and offline recovery passed without resend/authored-text
change. **29 original files unchanged, none changed/missing, 15 added.** Helper
calls were zero; plugin model requests one. Remote generation/usage is unknown.

Plugin/helper0.3.11, helperNode24.20.0, embeddedNode20.18.2/Electron34.2.0.
Original **3,540 bytes**, SHA256
`a21177cd5f2dbfbafc92f9eafd3d9e3cd3a0b7bca6f9a4f767970748c574e776`.
The code can produce this refusal for an unsupported event or an unsupported
output item. Neither the report nor the saved lesson stores the rejected event's
name; the private draft contains text, not a replayable stream. **Do not infer a
tool call, annotation, harmless lifecycle event or a particular model behavior.**

Current [official streaming events](https://developers.openai.com/api/reference/resources/responses/streaming-events)
and the [SDK event union](https://github.com/openai/openai-node/blob/main/src/resources/responses/responses.ts)
were reviewed November13. They list both lifecycle and capability events; they
cannot identify this unrecorded event. Version0.3.12 adds an independent diagnostic
vocabulary derived from those public names. Membership in it never admits an
event, dispatches a tool or changes parser validation. Unknown strings map to
`unknown`; no raw event payload, IDs, text, URLs, names or arguments are copied.

Receipts record events seen/accepted, last accepted event, rejected event/item
category and a fixed rejection stage. The current strict reader requires this
metadata and `requestLimit: 1`; historical0.3.10/0.3.11 evidence remains readable
without invented values. Native preparation is temporarily limited to **one**
request, enforced before a second operation and again at HTTP. Even a successful
first reply cannot enable the cancellation/second-send command. The original
two-request behavior remains covered by fixtures; it is not enabled in native0.3.12.

This is diagnostic preparation, **not a fix or completed acceptance**. Follow
[the six numbered steps](PHASE3_NATIVE_LIVE.md) with a fresh lesson, submit once
and collect regardless of outcome. `passed: false` remains expected because the
full two-request check is incomplete. Preserve both uncertain attempts. No browser
consent, manual timing, private draft upload or repeated completed acceptance.

## First native failure and streaming correction — 0.3.11

The [original Windows report](phase3-windows-native-live-blocked.json), observed
November13 at 11:15 p.m. New York (`2026-11-14T04:15:35.620Z`), is a **failed live
check**, not completed provider/editor acceptance. Its ten evaluator checks were
recomputed exactly: five true, five false. One 947-byte request was durably saved
before HTTP, with exact committed snapshot/evidence and bounded context. HTTP200
was followed by `subscription_http_content_refused`, with zero body bytes consumed,
no delta and no completion. No second request ran. Disconnect/work cleanup and
fresh-service recovery passed without resend or authored-text changes. The saved
file audit matches the native report; 2 original files were unchanged, none
changed/missing and 27 files added. Helper auth/model requests were zero; the
plugin made **one** model request, whose remote generation/usage is unknown.

The report used plugin/helper0.3.10, helperNode24.20.0, embeddedNode20.18.2/
Electron34.2.0. Keep those actual versions and the preferred Node26.13.1/npm12.2.2.
Original 3,498 bytes, SHA256
`a59185c00470446f2b3df14ee12ab2c63a3da933e00d2843a197551c94b5374e`.
No header value or response body was captured; **JSON, missing MIME, valid SSE,
provider success and billing outcome cannot be inferred from this report**.

Review on November13 found that tutor required `text/event-stream` before parsing.
The official [Node SDK stream selector](https://github.com/openai/openai-node/blob/main/src/internal/parse.ts)
and [SSE reader](https://github.com/openai/openai-node/blob/main/src/core/streaming.ts)
select SSE from the requested streaming mode without requiring that header. The
[current ChatGPT plan guide](https://developers.openai.com/siwc/token-sharing-open-source/models-and-inference)
still requires the official public route, streaming/storage-off and an explicit
terminal completion. These sources justify removing the extra MIME prerequisite;
they do not prove what the failed response contained.

Version0.3.11 therefore treats Content-Type as a diagnostic category while parsing
HTTP200 bodies only as bounded SSE. Strict UTF-8/framing, event sequence, selected
model/response/item identity, capability refusal, terminal completion and safe
tutor output checks remain. JSON/HTML documents cannot become a successful reply;
there is no format/provider fallback or retry. The same body/endpoint/time/byte,
protected-session, included-use and two-request permit boundaries remain.

New receipts include only `event_stream`, `json`, `html`, `other`, `missing`, or
null before headers arrive. No raw header/parameter or learning text is exported.
Current0.3.11 receipts require this category after an HTTP status. Archived0.3.10
receipts remain readable with the field absent; absence is never relabeled as a
missing server header. New fixture coverage includes native HTTPS and the complete
native editor/cancellation/collector flow with varied headers. Real Windows
success is still pending: follow [the corrected numbered steps](PHASE3_NATIVE_LIVE.md)
for one fresh lesson, preserving the failed lesson and its records.

## Request bytes

`src/core/subscription-request.ts` prepares the new
`subscription.responses.v1` wire format. It freezes the selected model and exact
selected learner-context string under the existing fixed tutor instructions,
records SHA-256 of the canonical wire JSON and its UTF-8 size, and revalidates a
restored copy immediately before send. It performs no retrieval or conversion of
old Codex bundles. Excess input refuses without truncating the submission.

The strict body permits only model, instructions, one user text item, `store:
false`, `stream: true`, empty tools, `tool_choice: none` and disabled parallel tool
calls. No remote conversation/response IDs, uploads, service-tier changes,
background requests, hidden capabilities or unsupported output-token parameter
are added. The request hash covers exactly the bytes sent, not an approximate
messages representation. The new v2 context manifest binds this body to its
snapshot/provenance; existing v1 manifests and v1/v2 lessons are untouched.

## HTTP, streams and failure ownership

`subscription-responses.ts` sends one explicit POST to the pinned official
Responses endpoint using a supplied internal bearer credential. Cookies, redirects,
unexpected response URLs, disabled TLS verification, invalid credentials and
changed request bytes refuse. Readiness is checked before setup and at send;
concurrent requests on a client refuse. There is no retry or provider/billing
fallback. This low-level component does not expose a user-facing credential field.

`subscription-response-stream.ts` decodes bounded UTF-8 SSE across chunk and
LF/CRLF/CR boundaries. It checks event order, response/model/item identity,
assistant text and final output agreement. Reasoning items are bounded and
discarded; tools, annotations, refusal and unsupported event types cannot become
completed tutor output. Only a matching `response.completed` plus the existing
safe Markdown/JSON tutor validator succeeds. Text/done events and EOF alone do not.

HTTP errors retain status, sanitized request ID, body category and an allowlisted
provider error code. Remote error descriptions and unknown codes are never logged.
Interrupted/failed/cancelled output is available through an explicit private draft
accessor; normal error serialization excludes it. A draft observer receives the
owned abort signal and is awaited under the deadline. Observer failure stops the
operation. The lesson writer now honors that signal before each Intent/State
write and drains an in-flight write before recovery. No lesson/Obsidian write is
performed by the transport itself.

Timeout/cancellation abort the request and cancel owned readers/unread bodies;
late fetch completion is discarded. Receipt cancellation cannot prove that remote
generation or allowance consumption stopped at the same instant. Local byte/time
bounds are not a provider billing cap. See [included-use controls](PHASE3_INCLUDED_USAGE.md).

## Provisional limits and evidence

| Boundary | Limit |
| --- | --- |
| Complete wire request | 16 KiB UTF-8 |
| Response header / idle / overall deadline | 15 / 30 / 120 seconds |
| SSE event / total received stream / event count | 64 KiB / 512 KiB / 4096 |
| HTTP error body | 32 KiB |
| Raw tutor output / output items | 8 KiB / 8; one assistant text message |

Transport milestone: **199 tests**, lint/typecheck/build passed. The 0.3.3
Linux Node 26.13.1/npm 12.2.2 checks pass **209 tests** including session/native
authentication binding and report fixtures.
The 0.3.4 implementation passed **221 tests**, lint/typecheck/build, adding durable lesson,
local usage/registration binding, cancellation/recovery and filesystem-helper cases.
Its Windows v3 filesystem check is now accepted, with 2 original files unchanged
and zero auth/model calls. The separate [native renewal check](PHASE3_NATIVE_RENEWAL.md)
now passed all eight checks, including one naturally due Renew and zero inference.
Current checks pass **245 tests**; direct request/stream code and inference gates
remain unchanged. The [small UI check](PHASE3_SETTINGS_FEEDBACK.md) passed by owner
report. The [process-ownership check](PHASE3_AUTH_CONCURRENCY.md) now passed with
generated records/fake HTTP and real Windows processes/DPAPI/ACLs. The
[pending-consent unload check](PHASE3_NATIVE_UNLOAD.md) now passed and is closed.
The [returning identity check](PHASE3_NATIVE_IDENTITY.md) now passes all twelve
checks for one saved personal identity/client and protected read-back, with zero
inference and 2 unchanged original files. Next implementation is the bounded
real Responses/editor acceptance flow, with the production policy still blocked.
Twelve new cases use generated bearer strings and fixture HTTP only. They cover
exact serialization/restoration, default blocking, UTF-8/chunk/line endings,
reasoning exclusion, completion/identity/order checks, quota/admission errors,
draft privacy, unknown tools, malformed/oversized data, header/body/overall
deadlines, late arrivals, cancellation and draft-writer/concurrency failure.
No Windows diagnostic, GPT smoke, performance or earlier acceptance was rerun.

## Remaining integration

`SubscriptionSessions.respond` now requires the active registration, a model in
its authenticated catalog (at most five minutes old) and the exact protected
revision under one lease. It checks expiry without implicit renewal, never exports
a bearer, and retains private drafts across failures/lease cleanup uncertainty.
The native authentication actions never invoke this seam. The separate lesson
adapter now binds it to immutable v3 lesson identity, an explicit personal
credit-use-off review and exact durable intent/snapshot/request checkpoints.
Cancellation spans file writes and insertion after HTTP; uncertain drafts never
resend automatically. The native production inference policy remains blocked.
See [the implemented lesson contract and new Windows fixture check](PHASE3_DIRECT_LESSONS.md).
The accepted [native authentication check](PHASE3_NATIVE_AUTH.md) is not repeated.
One-machine naturally due renewal has separately passed. Real-account concurrent
refresh, account changes, inference cancellation, other pending HTTP/refresh unload and
direct tutoring behavior remain unverified.

## Official sources reviewed

- [Direct request and completion](https://developers.openai.com/siwc/token-sharing-open-source/models-and-inference)
- [Supported preview shape](https://developers.openai.com/siwc/token-sharing-open-source/preview-limitations)
- [Admission/stream errors](https://developers.openai.com/siwc/token-sharing-open-source/errors-and-recovery)
- [Responses event fields](https://developers.openai.com/api/reference/resources/responses/streaming-events)
- [Personal included-use controls](PHASE3_INCLUDED_USAGE.md)
