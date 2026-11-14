# Subscription OAuth authentication boundary

**Current 0.3.11 update:** the first [Windows live report](phase3-windows-native-live-blocked.json)
failed after one exact, durably saved request: HTTP200, Content-Type refusal before
body consumption, no inserted reply. The response header/body were not recorded;
do not infer their contents or zero remote usage. Original files and offline
recovery passed. The streaming compatibility fix follows official SDK parsing and
adds a fixed header category to reports. [A fresh bounded check](PHASE3_NATIVE_LIVE.md)
is ready; preserve the failed lesson and never resend it. General tutoring stays
blocked. See [failure analysis](PHASE3_RESPONSES.md#first-native-failure-and-streaming-correction--0311).

November 12, 2026 (America/New_York). The approved
[app-specific route](PHASE3_ROUTE_PROPOSAL.md) now has an independently tested
HTTP/listener/session implementation and a [Windows consent check](PHASE3_WINDOWS_CONSENT_CHECK.md).
Plugin 0.3.3 now wires explicit [native authentication controls](PHASE3_NATIVE_AUTH.md)
whose zero-inference Windows check now passed and is accepted without a rerun. **Live tutoring remains disabled**; the
gated Codex adapter and v1/v2 learning records remain unchanged.

## Implemented boundaries

- `subscription-oauth.ts`: fresh PKCE/state/nonce, exact loopback URI, one-use
  callbacks, selected client matching, cancellation/expiry/clock rollback and
  public-client forms. Interrupted first exchanges retain an issued client
  separately from verified identity, without reusing the old code.
- `subscription-http.ts`: only pinned official discovery, JWKS, token, revocation
  and model-catalog endpoints. Redirects, unexpected response URLs, cookies,
  arbitrary origins and disabled TLS verification refuse. Whole-request/body
  deadlines, byte limits, strict response shapes and fixed errors exclude private
  remote text. No inference endpoint, API-key path or automatic token retry exists.
- Maintained `jose` **6.2.17** (MIT, exact lockfile dependency) verifies RS256
  signatures, issuer, audience, expiry, issued-at, nonce and authorized party.
  Selected issuer/subject/client must match. Embedded JWT keys/URLs, ambiguous
  key IDs and unsupported algorithms refuse. Discovery values/capabilities are
  pinned; bounded JWKS caching and rate-limited unknown-key refresh handle rotation.
- The returned grant must contain `openid`, `offline_access`, `resource.invoke`
  and `chatgpt.tokens.use.direct`. Callback scopes cannot grant permission. On
  refresh, omitted scopes retain only the validated protected grant; an omitted
  ID token retains the prior identity/hint. A returned ID token is validated again.
  An expired retained hint is never treated as fresh authentication.
- `subscription-loopback.ts`: binds an owned IPv4 listener before browser launch;
  checks Host/GET/path/body, bounds sockets/headers, serves fixed non-reflective
  text and closes owned sockets on success/cancel/timeout. No callback/hint logging.
- `subscription-windows.ts`: fixed `%LOCALAPPDATA%\Tutor\SubscriptionAuth`, outside
  source/vault/known sync roots, owner-only ACLs and DPAPI. The persisted marker
  supplies a stable host ID per machine across registrations/sign-out. Invalid
  existing roots/markers refuse rather than being adopted or repaired. Fixed
  PowerShell/.NET code opens the system browser with the URL on private stdin,
  never shell interpolation or bridge argv. The controller omits optional ID-token
  hints from browser URLs; the browser owns its own URL/history handling.

Provisional bounds: ten-minute attempts, 15-second HTTP requests, 256 KiB
authentication/discovery/JWKS responses, **2 MiB model-catalog responses**, 16 keys,
five-minute caches, 30-second key-refresh cooldown and 256 catalog entries. The
catalog has a separate budget because it can contain richer metadata than the
three fields projected by Tutor. Both declared size and decoded streamed bytes
are bounded, including when a compressed response declares a smaller wire size.
Invalid length headers still refuse. This is an application budget, not an
official provider limit or a measurement of the owner's response.

Catalog diagnostics expose only fixed stage/refusal enums, HTTP status, byte
limit and declared/received byte counts. They retain no response/header text,
identity, model names or credentials. Sign-out cannot overwrite this diagnostic;
unread bodies are cancelled even when a response is refused at its headers.
Existing [protection](PHASE3_LOCAL_PROTECTION.md) and
[store](PHASE3_CREDENTIAL_STORE.md) bounds also apply. JavaScript strings cannot
be guaranteed erased from memory. Power-loss durability and protection against
malicious processes already running as the same OS user are not claimed.

## Protected sessions and recovery

`SubscriptionSessions` stores one validated encrypted record per issued client,
bound to the host. Email is never identity. Tokens, issuer/subject/client, scopes,
expiry and nonce stay local, separate from learning data and synced settings.
Status/reports expose no credentials or personal identity; no Codex files are read.

The exclusive store lease supports multiple flushed replacement checkpoints. A
pending record commits **before** an exchange/rotating refresh request; the lease
covers HTTP, validation and final replacement. A competitor refuses before HTTP.
Pre-checkpoint failure cannot send the request. Uncertain final commits never
replay the callback. Cancellation is checked immediately before rename and before
activation. If atomic rename already won the cancellation race, protected state
may remain, but the cancelled operation cannot activate it; later use requires
explicit selection/reconciliation.

Restoration/listing makes no requests. Pending records cannot supply metadata or
refresh automatically. An explicit fresh sign-in can reuse their issued client.
Unknown stale locks are never broken automatically. Lost responses or interrupted
validation can require fresh consent. A fully committed verified record can be
inspected after an uncertain commit without repeating its exchange.

Refresh is explicit near expiry and no earlier than the returned refresh time.
Numeric Unix seconds and bounded ISO strings follow the official devkit's
interpretation; malformed times refuse. Access/refresh tokens, expiry and grant
replace together. Missing/unchanged replacement tokens and identity changes refuse.
Documented terminal refresh errors clear unusable tokens and retain registration;
ambiguous failures leave it pending/inactive without automatically reusing a token.

Disconnect cancels and awaits owned work and clears active selection while
preserving records. Explicit sign-out checkpoints revocation, makes one bounded
attempt, then clears access/refresh/ID tokens while retaining host/account/client
mapping. `confirmed` requires empty HTTP 200 for a known ready session. Network
failure or an interrupted exchange/rotation reports `unconfirmed`: revoking an old
invalid token cannot prove an unseen replacement ended. The user can disconnect
Tutor in ChatGPT Settings. No shared-client logout or unbounded retry occurs.

## Evidence and remaining gates

Full Linux x64 **Node 26.13.1 / npm 12.2.2**: lint, strict typecheck, **187 tests
(zero failures/skips)** and build pass. New tests use generated RSA tokens,
fixture cryptography/HTTP, real loopback sockets and a separate synthetic contender
process. They cover bad claims/grants/signatures, endpoint/size/deadline refusal,
key rotation, selected identity, late cancellation, checkpoint faults, terminal/
uncertain refresh, sign-out and helper redaction/ownership. They are not real
Windows OAuth or DPAPI reruns. Five additional cases cover the separate catalog
budget/projection, unchanged auth limits, header/body refusal diagnostics,
cancellation/deadlines and helper cleanup plus fresh consent with a saved client.

The [real Linux wrapper](phase3-cloud-consent-blocked.json) refuses with
`windows_protection_required` before credentials/browser/OpenAI access. Exact
marker and zero Learning files were preserved; Learning was absent on restoration.
The accepted Windows utility, primitive and store reports remain unchanged.
The [first Windows report](phase3-windows-consent-catalog-blocked.json), observed
`2026-11-12T20:31:40.835Z` on Node 26.13.1, verifies consent/ID-token/grant validation,
protected read-back, local sign-out, confirmed revocation and owned cleanup on one
machine. Its one Learning file and exact marker were preserved; inference was
zero. Catalog access failed `oauth_http_response_bounds`. The v1 report cannot
distinguish malformed/oversized Content-Length from streamed-body overflow or
establish actual response size/status. `visibleModelCount: 0` and
`disconnectPreservedSession: false` were unrun checks, not negative model/session
findings. The original 256 KiB bound was shared with authentication responses.

The [v2 Windows report](phase3-windows-consent-catalog-passed.json) passed at
`2026-11-12T20:50:36.172Z`, Node 26.13.1/tool 0.3.2: consent, protected read-back,
catalog access (8 visible models), Disconnect preservation, local sign-out,
confirmed revocation and cleanup. HTTP 200 returned 655,729 decoded bytes, with
no Content-Length: above the old 256 KiB cap and within the new 2 MiB budget.
This measures the retry response, not the earlier failure. Exact marker and one
Learning file were preserved; inference was zero. The raw 1,437-byte report is
archived unchanged; SHA-256:
`784c4107b2448abb1b0bee350a573b790da718ea5d02ab544f4b27cc170fd3a9`.

The [consent/catalog check is accepted](PHASE3_WINDOWS_CONSENT_CHECK.md); do not
repeat it. V2 checks Disconnect before catalog access and preserves primary
versus cleanup failures; all failure fields are null in this run. This is not
renewal, multi-process Windows refresh, account switching, real cancellation,
restart/power-loss or Obsidian acceptance. Its redacted report does not expose
identities or attest identity continuity between separate reports. Full route
eligibility and included-only permission remain separate gates.

The subsequent [included-use investigation](PHASE3_INCLUDED_USAGE.md) establishes
a documented personal-control path for the owner-confirmed configuration; it
supersedes the earlier missing-contract conclusion. The [direct request/stream
component](PHASE3_RESPONSES.md) now passes fixtures. V3 lessons/v2 manifests and
gated native inference wiring were implemented in 0.3.4; the [Windows synthetic
durability check](PHASE3_DIRECT_LESSONS.md) is now accepted. Live tutoring stays
blocked pending real direct-integration evidence; the returning identity result
is now accepted below within its single-registration scope.
Current full checks pass 245 tests; the 187-test authentication baseline above
retains its original scope. Plugin 0.3.3 now adds an internal selected-session/model
request seam and explicit native authentication controls with pinned Node HTTPS;
the [zero-inference desktop check](PHASE3_NATIVE_AUTH.md) now passed all ten
checks. It establishes the tested native cancellation/sign-in/selection/restore/
Connect/sign-out flow on one Windows machine, not actual renewal, identity
continuity, pending-work unload, multiple processes or inference.

The [native renewal check](PHASE3_NATIVE_RENEWAL.md), prepared November 13,
uses the existing Renew if due control only after a fresh local status read shows
the selected ready session naturally due. Its read-only helper requires one
successful renewal observation without selection/instance changes, ready access
and catalog afterward, settled work, zero inference and original-file preservation.
It cannot change authentication timing or read credentials. The production refresh
path still refuses an uncertain or early refresh. The [Windows result](phase3-windows-native-renewal-passed.json)
now passes all eight recomputed checks: one native Renew, ready access/eight
models afterward, zero inference and 2 original files unchanged, none changed/
missing/added. Plugin/helper0.3.5, helper Node24.20.0, embedded Node20.18.2/
Electron34.2.0. Observed November 13 at 6:55 p.m. New York; exact bytes/hash are
in [TESTING](TESTING.md). This closes one-machine natural renewal/rotation with
no rerun. An omitted ID token must not be reported as newly verified; account
changes, multiple processes, pending-work unload and inference remain separate.

Plugin 0.3.5 exposes a derived `renewAt` only in the explicitly loaded local
session summary: the maximum of receipt time, server earliest refresh time and
access expiry minus 60 seconds. Settings formats it in the PC's local time zone;
no token/identity or new timing field goes into copied reports. There is no timer,
startup read, automatic refresh or change to the actual eligibility check. Early
local loads leave credentials/timing unchanged. Obsidian can close before the
renewal checkpoint; on return, explicit load/select/load restores the saved
registration without new consent. The collector accepts matched 0.3.4/0.3.5
report pairs, preserving the historical 0.3.3 auth reader.

Plugin 0.3.6 adds immediate and persistent settings feedback, disables conflicting
actions and preserves Disconnect cancellation. Its per-click signal is checked
after marker reads/lesson settling so cancellation before auth starts cannot
launch it later. No automatic auth, token retry, protected-format or refresh
timing change is introduced. Late/cancelled actions cannot overwrite a newer
UI result or update an unloaded plugin. The [UI check](PHASE3_SETTINGS_FEEDBACK.md)
passed by owner report: Load/reopen feedback, with no JSON or inference. It does
not establish unexercised cancellation/unload behavior.

The [Windows process-ownership check](PHASE3_AUTH_CONCURRENCY.md) now passed.
It uses a new generated store, real child processes and the existing DPAPI/ACL
backend. The parent pauses under its lease after the durable refresh checkpoint,
before fixture HTTP, so child startup does not consume the HTTP deadline. A child
must refuse before decrypting/requesting. Separate children then verify rotated
read-back/early and stale refusal, and refusal of a cancelled pending renewal
after a late fake response. A private generated clock avoids waiting for real
expiry. Child input is bounded private stdin; only the generated probe path and
its parent challenge are accepted. Broken child transport/uncertain cleanup
retains the owned directory, including when the store normalizes an error after
a checkpoint. The helper has a three-minute operation deadline and fixed reports.
The [original result](phase3-windows-auth-concurrency-passed.json) passes all ten
checks, three child processes and cleanup, with zero real auth/model requests,
exact marker and 2 original files unchanged. Helper0.3.6/Node24.20.0; no rerun is
requested. Generated HTTP does not establish real-account simultaneous grants,
crash recovery, desktop unload or live tutoring.

Plugin 0.3.7 adds memory-only consent lifecycle counters (waiting for callback,
listeners opened/confirmed closed and whether a sign-in checkpoint was written),
plus a factory-start count. These are read without opening credentials or sending
requests; the ordinary auth-report shape remains unchanged. Only explicit
**Prepare ChatGPT unload check** writes a bounded redacted receipt in renderer
memory. It requires a new pending sign-in after browser launch, without a callback
or prior auth actions. Unload records before/after its existing native cancellation
and tracked cleanup. Receipt failure cannot skip cleanup or masquerade as success.

After disable/re-enable, **Copy ChatGPT unload report (no inference)** waits at
most ten seconds for the old cleanup, then reports the new untouched instance.
The helper recomputes eleven checks and original-file preservation. Missing,
unfinished, stale, mismatched, checkpointed or resumed flows cannot pass. No tokens,
account/registration IDs, auth URLs, session objects or callbacks enter this memory
receipt; no localStorage, settings or vault persistence is used. Full app exit
loses it. The [Windows pending-consent unload check](PHASE3_NATIVE_UNLOAD.md) now
passes all eleven checks, with zero inference and 2 unchanged Learning files.
It is closed; no rerun. It does not exercise process exit/crash, account changes,
pending refresh/HTTP or inference.

Plugin 0.3.8 addresses the account-picker gap: an ordinal such as Saved 1 could
change when registrations were added. Optional bounded email/name comes only from
a newly verified ID token, is protected with the local record, and is displayed
with a stable registration suffix. Missing/malformed display claims fall back to
the stable label; email/name never participates in identity checks. A refresh
without an ID token retains the prior profile and is not fresh identity evidence.
Old records need no migration or automatic credential read.

Returning sign-in now also decrypts its committed record and checks the exact
revision/status and selected issuer/subject/client before activation. A failed or
cancelled read-back keeps committed records for explicit reconciliation, never
replays the exchange and cannot produce successful continuity evidence. The
[Windows identity check](PHASE3_NATIVE_IDENTITY.md) requires one explicit saved
sign-in and validates twelve reported boundaries with original-file preservation.
Its private checkpoint is lost on reload; labels/account details never enter
reports, URLs, learning records or synced settings. The Windows result now passes
all twelve checks, zero inference and 2 unchanged original files. It closes one
returning selected personal registration only. There were no other registrations
to compare, and the review flag was already false. No rerun or second account,
workspace change, expiry wait or model request is requested by that check.

Plugin 0.3.9 fixes the reported narrow settings layout and includes its scoped
stylesheet in build/deploy. The completed identity commands remain only in
historical 0.3.8 builds/tests; collectors and report schemas stay pinned. The
[short visual check](PHASE3_SETTINGS_LAYOUT.md) does not authenticate. Auth/session
formats, identity checks and the blocked inference policy are unchanged.

Official registration/account/preview/inference and personal-control guidance was
rechecked November 13. The documented registration binds a user/workspace, and
returning identity must match before replacing credentials. This supports the
selected-registration continuity check; it does not make an email a workspace
identifier or establish different-account switching. Inference remains blocked.

## Official sources checked November 12

- [Registration](https://developers.openai.com/siwc/token-sharing-open-source/sign-in)
- [Sessions/refresh/revocation](https://developers.openai.com/siwc/token-sharing-open-source/profiles-and-sessions)
- [Token reference](https://developers.openai.com/siwc/token-sharing-open-source/token-reference)
- [ID-token validation](https://developers.openai.com/siwc/website#6-verify-the-id-token)
- [Production discovery](https://auth.openai.com/.well-known/openid-configuration)
- [Catalog](https://developers.openai.com/siwc/token-sharing-open-source/models-and-inference)
- [Errors](https://developers.openai.com/siwc/token-sharing-open-source/errors-and-recovery)
- [Plan/credit distinction](https://help.openai.com/en/articles/20001542-using-your-chatgpt-plan-in-other-apps-and-sites)
- [Official devkit OAuth](https://github.com/openai/sign-in-with-chatgpt-devkit/blob/main/packages/local/src/oauth.ts),
  inspected blob `090fe7c547d4f9e8950a90ea8fb2c6731e68b94b`, and
  [refresh scheduling](https://github.com/openai/sign-in-with-chatgpt-devkit/blob/main/packages/local/src/index.ts),
  blob `24301e6f4f48f9757d4ab49fc57766b4d0873d70`. Source corroboration, not a
  dependency adoption or live test; the documented host-ID flow is retained.
- [jose](https://github.com/panva/jose)
