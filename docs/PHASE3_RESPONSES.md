# Direct subscription request and streaming boundary

**Current 0.3.10 update:** the owner accepted the settings layout and renamed the
plugin **tutor**. The [first bounded live check](PHASE3_NATIVE_LIVE.md) is ready
under [explicit admission conditions](PHASE3_READINESS.md#bounded-live-check-admission--0310):
one prepared lesson, two explicit requests, automatic second-response cancellation,
exact durable request checks and recovery without resend. General tutoring remains
blocked. Its Windows result is pending; earlier implementation/evidence below
retains its original scope. Current checks: **251 tests**, lint/typecheck/build.

November 12, 2026 (America/New_York). The approved direct OAuth route now has a
fixture-tested request/transport component and a protected-session seam.
Plugin **0.3.4** adds [v3 lesson/v2 manifest and native adapter wiring](PHASE3_DIRECT_LESSONS.md),
with its default policy still refusing before protected reads/HTTP. Native
authentication remains separate; its [Windows check](PHASE3_NATIVE_AUTH.md) is
accepted. Old adapters/records and dependencies remain unchanged. No live request
was sent in this milestone.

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
