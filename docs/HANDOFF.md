# Phase 3 authentication boundary implemented; Windows consent check ready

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

This executor restored clean `/workspace/tutor` on old `work` at `bee802c`.
Fetched the exact Phase 3 branch and switched in place to its actual tip
`09a3139` (implementation baseline `d8354d5`), adding the narrow tracking mapping.
Old branches/history were preserved. Inspect HEAD/upstream for this milestone;
no reset, stash, alternate checkout or main/review merge was used.

The approved new primary route is official app-specific ChatGPT subscription
OAuth/direct Responses with fresh protected per-machine credentials. It supersedes
Codex-owned authentication for new work, while preserving the gated legacy adapter
and v1 mock/v2 Codex records. No automatic movement of old/uncertain attempts,
credential copying, private endpoints, model tools/vault reads or paid/provider
fallback is authorized. Minimal labels/heading-localized follow-ups remain future
UI guidance; no threading, assessment/mastery or old-note rewrite is included.

## Current milestone

The [authentication boundary](PHASE3_OAUTH.md) now implements:

- Bounded pinned official HTTP/discovery/JWKS and maintained `jose` 6.2.17
  signature/issuer/audience/time/nonce/authorized-party validation; returned grant
  and selected issuer/subject/client checks; bounded key rotation/caching.
- Owned IPv4 loopback bound before browser launch, one-use callbacks, fixed browser
  response, bounded sockets and cancellation/expiry/late-completion refusal.
- Fixed Windows AppData store, stable per-machine host ID, protected separate
  registration records and private-pipe system-browser launch. No Codex files read.
- Multiple flushed checkpoints under the existing exclusive store lease: pending
  state before exchange/refresh, validated replacement afterward, CAS/competitor
  refusal, uncertain commits without HTTP replay and request-free restoration.
- Distinct Disconnect versus explicit sign-out; local token clearing with retained
  mapping/host, confirmed versus unconfirmed revocation, no shared-client logout.

The [short Windows consent/catalog check](PHASE3_WINDOWS_CONSENT_CHECK.md) is now
**ready but unrun**. This is the only new owner action. It uses the existing local
marked vault, sends zero inference requests, compares Learning bytes and signs out
its selected registration afterward. Keep native plugin OAuth controls/live
factories disabled. Direct request serialization/streaming and v3 lesson/v2
manifest compatibility are still unfinished.

## Actual validation

**Linux x64, exact Node 26.13.1 / npm 12.2.2: `npm run check` passed lint, strict
typecheck, 182 tests, zero failures/skips, and build.** Twenty-three added cases
use generated RSA tokens, fixture HTTP/crypto, real loopback sockets and a separate
synthetic process contending for the refresh lease. They cover wrong identities/
claims/grants, bounded HTTP/key handling, checkpoint faults, cancellation, token
rotation and sign-out/helper ownership. Synthetic evidence does not establish
real Windows OAuth, DPAPI refresh races, remote revocation or Obsidian lifecycle.
Documentation validation checked 308 relative Markdown targets, parsed saved JSON,
matched package/lock/manifest metadata and verified accepted reports byte-for-byte.

The first full contender test found that esbuild cannot itself be bundled; test
builds now mark it external. The final check passed. The Node-26 archive was
verified against official SHA-256 metadata; npm 12 was installed separately and
placed first in PATH so nested scripts use it too. Cloud default Node 24.19.0/
npm 11.9.0 was not replaced. Preserve the owner's Windows Node 26.13.1/npm 12.2.2
upgrade; helper/type targets remain Node 24 and plugin target ES2022.

The [new actual Linux wrapper report](phase3-cloud-consent-blocked.json) records
`windows_protection_required` before credential allocation/access, browser or
OpenAI requests. Exact marker passed; Learning is absent (0 files, no changes).
It is a refusal check, not Windows/provider acceptance. No real credentials,
OAuth registration/exchange/refresh/revocation or model requests ran here.

## Accepted Windows evidence — do not repeat

- [Native utility](phase3-windows-installation-passed.json): version/schema/cleanup,
  one Learning file preserved; zero authentication/model requests. Tool 0.3.2,
  CLI 0.162.1, Windows Node 24.20.0.
- [DPAPI primitive](phase3-windows-protection-passed.json): generated-data roundtrip,
  tamper/entropy refusal, cleanup and one preserved Learning file; no credentials.
- [Encrypted store](phase3-windows-store-passed.json): all 15 generated-record
  checks, permissions/replacement/lease refusal/cleanup and one preserved file on
  Node 26.13.1. SHA-256 remains
  `ed1d9da939b2b3bbbe284c4e63f3e387d2f58a7be5d288ae8ac095e71e940c94`.

Raw reports retain their original bytes/runtime versions. Real multi-process
Windows renewal, crash/power-loss and desktop behavior remain unverified. The
[corrected Phase 2 report](phase2-windows-dialog-passed.json), Phase 1 acceptance
and [GPT smoke pass](gpt-subscription-windows-live-passed.json) remain accepted
within their documented limits. No further completed diagnostic rerun is requested.

## Precise blockers and next action

1. Return the one new [Windows consent/catalog report](PHASE3_WINDOWS_CONSENT_CHECK.md).
   It will establish only the checks actually reported; no forced refresh or
   tutoring is included. Treat fixed errors as evidence before proposing another
   run, and never request tokens/browser URLs/account screenshots.
2. **Included-only enforcement remains unresolved.** Current official guides,
   discovery, devkit source and plan/credit guidance do not establish an
   authoritative permission check before each direct-route turn. Scopes, model
   lists, credit preferences and successful inference cannot clear this gate.
3. Actual selected-account eligibility/auth lifecycle, renewal/revocation,
   Windows multi-process refresh and Obsidian controls remain unverified. Independent
   direct request/durable variants can follow; do not enable tutoring yet.
4. Legacy Codex startup/turn isolation and eligibility remain blocked/unverified;
   see [readiness](PHASE3_READINESS.md) and [startup audit](PHASE3_STARTUP_AUDIT.md).
   Neither the new route nor a utility pass silently clears those gates. The old
   cloud managed-home restriction was not repaired/re-probed or bypassed.

Preserve shared OneDrive source/plugin files and separate local marked vaults,
settings/writer IDs/authentication on both Windows machines. Define `$vault` in
any new PowerShell session; do not infer its current value or path. Cloud's actual
separate vault is `/workspace/tutor-dev-vault-phase0`; before writes verify the
marker is exactly `Disposable Adaptive Learning Phase 0 vault` plus LF (43 bytes).
This restored root had no Learning files; no historical file preservation is
claimed. No primary vault or plugin deployment was used in this milestone.
