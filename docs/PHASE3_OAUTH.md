# Subscription OAuth protocol core — offline only

November 12, 2026 (America/New_York). The owner approved the
[app-specific subscription route](PHASE3_ROUTE_PROPOSAL.md); the
[Windows generated-record store](phase3-windows-store-passed.json) passed.
`src/providers/subscription-oauth.ts` now implements a bounded, offline protocol
core. It is not connected to the plugin, a listener, the browser or HTTP.

## Implemented

- New registrations use `dynamic_agent_client`, the stable opaque host ID and
  the consistent app name `Tutor`. Returning sign-ins reuse the selected issued
  client ID and an optional retained ID-token hint. Hints belong only to that
  previously validated registration. Email is never account/workspace identity.
- Each attempt generates independent random state, nonce and an S256 PKCE
  verifier/challenge. Only an exact canonical
  `http://127.0.0.1:<port>/auth/callback` URI is accepted; the exchange retains
  that exact URI, including the port. Options/registration are captured at start.
- Callbacks are bounded and consumed once. Wrong state/URI, duplicate query
  fields, missing code/client, dynamic-placeholder client, and returning-client
  mismatches refuse. OAuth errors are reduced to fixed local codes, never echoed.
  Callback scopes cannot grant plan permission.
- Cancellation, expiry and clock rollback refuse callbacks or late exchange
  completion. Private transaction fields are excluded from JSON serialization;
  cancellation drops retained hints and temporary secrets. JavaScript strings
  are not guaranteed to be erased from memory.
- Public-client code-exchange and refresh forms use the documented resource,
  with no client secret. Refresh omits scope and uses the issued client ID.
  Revocation form construction targets only the selected renewable session;
  discovering/validating its endpoint and executing it remain unimplemented.

The future listener/controller must bind before opening the authorization URL,
close owned listeners on success/cancel/timeout, and recheck attempt ownership
after every awaited exchange/validation operation. Neither a form nor a passing
state check permits account activation or credential writes. Authorization URLs
with retained hints and token-exchange forms must never enter logs/reports.

## Still required before a browser test

Implement supported bounded HTTP/discovery/JWKS handling with redirects refused,
ID-token signature/issuer/audience/expiry/nonce validation, returned grant checks,
and identity matching before activating a registration. A maintained JWT/OIDC
library should handle signature/claim validation; decoding claims is insufficient.
Then integrate protected per-registration records and lease-held rotating-token
refresh, cancellation, uncertain commits, explicit revocation/local-only sign-out
status, and restoration without hidden requests. Preserve the selected
issuer/subject/client mapping and per-machine host ID across those operations.

These are unfinished implementation and live-evidence gates, not failed browser
tests. No actual OAuth registration, token exchange/refresh/revocation, credential
access, browser or model request ran. No new local test is requested yet. Direct
inference also needs the separate authoritative included-only contract and exact
request/new durable variants. Existing Codex gates, schemas, records and plugin
0.3.2 behavior stay unchanged; no automatic transport or billing substitution.

## Verification and official sources

Six new offline tests cover independent PKCE/state/nonce, exact exchange forms,
returning identity capture, registration mismatch, callback errors/replay,
duplicate parameters, cancellation/expiry/rollback, safe URIs/host IDs and
refresh/revocation forms. Full Linux x64 Node v26.13.1/npm 12.2.2
`npm run check` passed lint, strict typecheck, **159 tests**, zero failures/skips,
and build. No sockets, browser or network are used by these new tests. Existing
Windows reports retain their own runtime versions and evidence boundaries.
Operational bounds are provisional; synthetic tests do not close live gates.

Official guides rechecked read-only on November 12:

- [OSS registration/sign-in](https://developers.openai.com/siwc/token-sharing-open-source/sign-in)
- [Account/session/refresh/revocation guidance](https://developers.openai.com/siwc/token-sharing-open-source/profiles-and-sessions)
- [OIDC validation example](https://developers.openai.com/siwc/website#6-verify-the-id-token)
  (its commercial website setup is separate from the approved OSS flow)
- [Failure handling](https://developers.openai.com/siwc/token-sharing-open-source/errors-and-recovery)

The failure guide's optional API-key suggestion does not apply to this project;
the owner's subscription-only requirement prohibits that fallback.
