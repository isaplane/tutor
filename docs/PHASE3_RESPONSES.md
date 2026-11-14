# Direct subscription request and streaming boundary

**Current 0.3.11 update:** the first [Windows live report](phase3-windows-native-live-blocked.json)
failed after one exact, durably saved request: HTTP200, Content-Type refusal before
body consumption, no inserted reply. The response header/body were not recorded;
do not infer their contents or zero remote usage. Original files and offline
recovery passed. The streaming compatibility fix follows official SDK parsing and
adds a fixed header category to reports. [A fresh bounded check](PHASE3_NATIVE_LIVE.md)
is ready; preserve the failed lesson and never resend it. General tutoring stays
blocked. See [failure analysis](PHASE3_RESPONSES.md#first-native-failure-and-streaming-correction--0311).

November 12, 2026 (America/New_York). The approved direct OAuth route now has a
fixture-tested request/transport component and a protected-session seam.
Plugin **0.3.4** adds [v3 lesson/v2 manifest and native adapter wiring](PHASE3_DIRECT_LESSONS.md),
with its default policy still refusing before protected reads/HTTP. Native
authentication remains separate; its [Windows check](PHASE3_NATIVE_AUTH.md) is
accepted. Old adapters/records and dependencies remain unchanged. No live request
was sent in this milestone.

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
The official [Node SDK stream selector](https://github.com/openai/openai-node/blob/master/src/internal/parse.ts)
and [SSE reader](https://github.com/openai/openai-node/blob/master/src/core/streaming.ts)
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
