# Subscription OAuth authentication boundary

November 12, 2026 (America/New_York). The approved
[app-specific route](PHASE3_ROUTE_PROPOSAL.md) now has an independently tested
HTTP/listener/session implementation and a [Windows consent check](PHASE3_WINDOWS_CONSENT_CHECK.md).
It is **not wired into plugin controls or live tutoring**. The 0.3.2 plugin,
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
responses, 16 keys, five-minute caches, 30-second key-refresh cooldown and 256
catalog entries. Existing [protection](PHASE3_LOCAL_PROTECTION.md) and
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

Full Linux x64 **Node 26.13.1 / npm 12.2.2**: lint, strict typecheck, **182 tests
(zero failures/skips)** and build pass. New tests use generated RSA tokens,
fixture cryptography/HTTP, real loopback sockets and a separate synthetic contender
process. They cover bad claims/grants/signatures, endpoint/size/deadline refusal,
key rotation, selected identity, late cancellation, checkpoint faults, terminal/
uncertain refresh, sign-out and helper redaction/ownership. They are not real
Windows OAuth or DPAPI reruns.

The [real Linux wrapper](phase3-cloud-consent-blocked.json) refuses with
`windows_protection_required` before credentials/browser/OpenAI access. Exact
marker and zero Learning files were preserved; Learning was absent on restoration.
The accepted Windows utility, primitive and store reports remain unchanged.
The new [consent/catalog check](PHASE3_WINDOWS_CONSENT_CHECK.md) is ready but
**unrun**. Actual eligibility, consent/renewal/revocation, multi-process Windows
refresh and Obsidian lifecycle remain unverified.

No reviewed official contract establishes authoritative **included-only permission
before each turn**. Scopes, catalog access, preferences and successful inference
are insufficient. Live tutoring stays blocked. Direct serialization/streaming,
v3 lessons/v2 manifests and native OAuth controls also remain unfinished.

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
