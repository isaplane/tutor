# Phase 3 included-use path established; direct request/stream boundary implemented

Updated November 12, 2026 (America/New_York). Read `AGENTS.md`, `PRD.md`,
[the authorized plan](PHASE3_PLAN.md), [OAuth contract](PHASE3_OAUTH.md),
[readiness](PHASE3_READINESS.md) and [next-chat prompt](PHASE3_NEXT_CHAT_PROMPT.md).
Inspect actual Git/runtime/files. **Phase 3 remains incomplete; live GPT is gated.**

## Scope and checkout

Bounded Phase 3 and standing milestone check/commit/push authorization remain
active. Use the existing `phase3/gpt-subscription` checkout; preserve all work.
No merges, resets, force pushes, new worktrees, optional providers or later phases.
Phase 1/2 are complete with documented deferrals. Do not repeat their acceptance,
waived performance work or the passed nine-check GPT smoke test.

This milestone started at clean tracked `ffd6540` in `/workspace/tutor`.
Authentication was implemented at `c2883f2`; `88ffcc2` added the separate catalog
budget and `ffd6540` accepted the passing Windows report. Inspect HEAD/upstream
for the current implementation commit. Dependencies, package version, plugin
wiring, credential records and the accepted reports remain unchanged.

The approved primary route is official app-specific ChatGPT subscription OAuth/
direct Responses with fresh protected per-machine credentials. It supersedes
Codex-owned authentication for new work, while preserving the gated legacy adapter
and v1 mock/v2 Codex records. No automatic movement of old/uncertain attempts,
credential copying, private endpoints, model tools/vault reads or paid/provider
fallback. Minimal labels/heading-localized follow-ups remain future UI guidance;
no threading, assessment/mastery or old-note rewrite is included.

## Current milestone: usage controls and direct request transport

The [included-use investigation](PHASE3_INCLUDED_USAGE.md) found a documented
personal-control path, superseding the broad missing-contract blocker. The owner
confirmed a personal Go/Plus/Pro account, Tutor app limit **100%**, and app credit
use **off**. This is owner-reported configuration; no setting was changed or read
from credentials. The documented path applies while that condition holds. Do not
ask the same questions again unless account/settings change. No separate
allowance-preflight endpoint is inherently necessary; do not import the old Codex
field or guess remaining quota. The server's admission/errors enforce limits.

The [new direct request/stream boundary](PHASE3_RESPONSES.md) implements:

- Strict `subscription.responses.v1` canonical wire bytes, UTF-8 budget and hash;
  immutable selected model/context, fixed tutor instructions, no legacy conversion.
- One pinned POST with a default blocked policy; no cookies, redirects, retries,
  remote conversation, tool execution, file access or provider/billing fallback.
- Bounded UTF-8 SSE with event/item/model/order/text matching and existing safe
  tutor output validation. Success requires a matching `response.completed`.
- Fixed status/error diagnostics and an explicit private draft accessor for
  failures; header/idle/overall deadlines, cancellation and late-result refusal.

It uses fixture HTTP only. **Protected-session/model binding, v3 lessons/v2 context
manifests, native controls and actual direct inference are still unfinished.**
No production credential/inference path or Windows test is enabled. The request
component does not own durable lesson writes; its future caller must commit exact
intent before send and honor the abort signal while checkpointing partial drafts.

## Accepted consent/catalog milestone

The [v2 Windows report](phase3-windows-consent-catalog-passed.json) **passed** at
`2026-11-12T20:50:36.172Z`, Windows Node **26.13.1**, tool **0.3.2**, schema **2**:

- Consent/ID-token/returned-grant validation and protected session read-back.
- Authenticated catalog: **8 visible models**, HTTP **200**, **655,729 decoded
  bytes**, no Content-Length, within the separate **2 MiB** catalog cap.
- Disconnect preservation, local sign-out, confirmed revocation and owned cleanup.
- Exact marker and **1 Learning file unchanged**, with 0 added/changed/missing.
- **0 inference requests**, no primary/cleanup failure; live readiness **blocked**.

The original **1,437 bytes** were archived unchanged. SHA-256:
`784c4107b2448abb1b0bee350a573b790da718ea5d02ab544f4b27cc170fd3a9`.
The [check is accepted](PHASE3_WINDOWS_CONSENT_CHECK.md); **no rerun or additional
owner action is requested**. The selected registration was signed out and its
tokens cleared. The redacted report does not identify accounts or prove identity
continuity between separate reports, second-machine behavior or restart recovery.

The [first report](phase3-windows-consent-catalog-blocked.json) remains an unchanged
partial pass with `passed: false`, `oauth_http_response_bounds`, and SHA-256
`b6e9551150def9d2b051ec7c629ec779ea97c25d40eaf698819cfae0822277b5`.
It lacked response size/status/refusal detail and did not reach Disconnect
preservation. The measured retry body exceeds the old shared 256 KiB cap; it
establishes the required budget for this observed response, not the exact cause
or size of the first run. Auth/discovery/JWKS remain bounded to 256 KiB. V2 retains
fixed stage/status/byte-count diagnostics without private response text.

## Implemented authentication boundary

The [contract](PHASE3_OAUTH.md) covers pinned official HTTP/discovery/JWKS,
maintained jose ID-token validation, owned one-use IPv4 loopback, fixed protected
Windows AppData storage and a stable per-machine host ID. No Codex files are read.
Exclusive leases hold pending and final replacement checkpoints across exchange/
refresh; uncertain commits never replay HTTP. Cancellation refuses late activation.
Disconnect preserves records; explicit sign-out clears selected tokens and reports
confirmed versus unconfirmed revocation. Unknown stale locks are never broken.

Native OAuth controls, protected-session binding and v3 lesson/v2 manifest
compatibility remain unfinished. The new standalone request/stream component
does not enable the plugin factories or upgrade the accepted diagnostic scope.

## Actual validation

**Linux x64 Node 26.13.1/npm 12.2.2: `npm run check` passed lint, strict typecheck,
199 tests, zero failures/skips, and build.** Twelve new tests cover exact wire
identity and default blocking, split UTF-8/SSE line endings, terminal validation,
quota/admission failures and private drafts, unknown tools/unsafe output, byte/
event limits, header/idle/overall deadlines including progressing keepalives,
late arrivals, cancellation and draft-write/concurrency failures. No actual
provider request was sent. Earlier auth tests retain their narrower fixture scope.

Documentation links, JSON reports, package metadata and accepted report bytes
were checked separately. No dependencies were added, no Windows diagnostic or
completed acceptance was repeated, and no vault or credential files were written.
Preserve the owner's Node/npm upgrade, Node 24 helper/type target and ES2022
plugin target. The actual Obsidian runtime remains separate evidence.

The [Linux wrapper refusal](phase3-cloud-consent-blocked.json) remains historical
`windows_protection_required` evidence before credentials/browser/OpenAI access,
with exact marker and absent Learning root (0 files) preserved. No rerun is needed.

## Other accepted Windows evidence — do not repeat

- [Native utility](phase3-windows-installation-passed.json): version/schema/cleanup,
  one Learning file preserved; zero authentication/model requests. Tool 0.3.2,
  CLI 0.162.1, Windows Node 24.20.0.
- [DPAPI primitive](phase3-windows-protection-passed.json): generated-data roundtrip,
  tamper/entropy refusal, cleanup and one preserved Learning file; no credentials.
- [Encrypted store](phase3-windows-store-passed.json): all 15 generated-record
  checks, permissions/replacement/lease refusal/cleanup and one preserved file on
  Node 26.13.1; original SHA-256
  `ed1d9da939b2b3bbbe284c4e63f3e387d2f58a7be5d288ae8ac095e71e940c94`.

The [corrected Phase 2 report](phase2-windows-dialog-passed.json), Phase 1 acceptance
and [GPT smoke pass](gpt-subscription-windows-live-passed.json) remain accepted
within their documented limits. Raw reports retain their original runtime versions.

## Precise blockers and next implementation

1. Preserve the [documented included-use conditions](PHASE3_INCLUDED_USAGE.md) for
   the selected personal registration. The documentary billing question is resolved
   for the owner's reported configuration; account/settings changes need review.
   No credit purchases, setting changes, exhaustion tests or repeated sign-ins are
   required to prove the contract. This is not a global claim about every account.
2. Next implementation: bind the request transport to protected session/model
   selection; add explicit v3 lessons/v2 manifests with durable exact intent before
   HTTP and partial-draft recovery; wire native OAuth/usage controls. Do not
   silently convert old/uncertain requests. Keep plugin/live factories disabled
   until the implementation and required acceptance boundaries permit them.
3. Real renewal/rotation, Windows multi-process refresh, account/workspace
   switching, real cancellation and Obsidian lifecycle remain unverified. Do not
   repeat accepted consent/catalog/Disconnect/sign-out diagnostics or force early
   renewal. Prepare a short new plugin check only for genuinely new behavior.
4. Legacy Codex startup/turn isolation and eligibility remain blocked/unverified;
   see [readiness](PHASE3_READINESS.md) and [startup audit](PHASE3_STARTUP_AUDIT.md).
   The cloud managed-home restriction was not repaired/re-probed or bypassed.

Preserve shared OneDrive source/plugin files and separate local marked vaults,
settings/writer IDs/authentication on both Windows machines. Define `$vault` in
any future PowerShell session; do not infer its value or path. The separate cloud
vault was `/workspace/tutor-dev-vault-phase0`; inspect before use and verify its
marker is exactly `Disposable Adaptive Learning Phase 0 vault` plus LF (43 bytes)
before any write. Never use a primary vault or relocate credentials.
