# Phase 3 native authentication check ready; live tutoring gated

Updated November 12, 2026 (America/New_York). Read `AGENTS.md`, `PRD.md`,
[the authorized plan](PHASE3_PLAN.md), [readiness](PHASE3_READINESS.md),
[native authentication/check](PHASE3_NATIVE_AUTH.md) and [next-chat prompt](PHASE3_NEXT_CHAT_PROMPT.md).
Inspect actual Git/runtime/files. **Phase 3 remains incomplete.**

## Scope, checkout and milestones

Bounded Phase 3 and standing milestone check/commit/push authorization remain
active. Use the existing `phase3/gpt-subscription` checkout. No merges, resets,
force pushes, new worktrees, optional providers, later phases, grading/mastery,
threading or old-note rewrites. Preserve shared OneDrive source/plugin files and
separate local marked vaults/settings/writers/authentication on each Windows PC.
Never use a primary vault or relocate/copy HOME/CODEX_HOME/credentials.

This continuation began at clean `ffd6540` in `/workspace/tutor`. Authentication
was implemented at `c2883f2`; `88ffcc2` added the separate catalog budget;
`ffd6540` accepted the passing Windows report. **`e3eb37d`** committed/pushed the
included-use investigation and default-blocked request/SSE component (199 tests).
The subsequent **0.3.3 native authentication milestone** described here is the
current work; inspect HEAD/upstream for its commit. Existing accepted JSON reports
and v1/v2 lesson/context records remain unchanged. Dependencies are unchanged.

## Included-only question resolved for the confirmed configuration

The [official-controls investigation](PHASE3_INCLUDED_USAGE.md) found a documented
personal-plan path. The owner confirmed **personal Go/Plus/Pro; Tutor limit 100%;
app credit use OFF**. That supports included-only use while the condition holds;
100% alone does not enable credits. This is owner-reported configuration, not an
OAuth field or automatic observation. No setting was changed. Do not ask those
questions again unless the account/settings change. A separate allowance-preflight
endpoint is not inherently required; remaining allowance may be unknown without
being called unlimited. No credit purchase, deliberate exhaustion, private API,
API-key billing or provider fallback is allowed. Future live integration must bind
the selected registration to the reviewed configuration.

## Current implementation

The [OAuth boundary](PHASE3_OAUTH.md) covers bounded official HTTP/discovery/JWKS,
jose ID-token verification, owned IPv4 loopback bound before browser launch,
protected per-registration records and a stable machine host ID. Pending/final
checkpoints share an exclusive lease across exchange/refresh. Uncertain operations
never replay a token; unknown stale locks are retained. Disconnect preserves
records; explicit sign-out clears selected tokens and distinguishes revocation
confirmation. No Codex authentication files are read.

The [direct request/stream boundary](PHASE3_RESPONSES.md) freezes/hashes exact
bounded canonical wire JSON. Pinned Responses/SSE enforces byte/event/time limits,
response/model/item/order/text agreement, strict tutor output and no tools/storage/
remote continuation/retry. Partial failures have an explicit private draft accessor.
`SubscriptionSessions.respond` now binds the selected registration, a fresh
five-minute authenticated catalog and exact protected revision under one lease;
credentials remain internal, with no implicit refresh or fallback. The default
inference policy refuses before protected reads/HTTP. This seam is not invoked
by native auth controls or the lesson engine.

**Plugin 0.3.3 now exposes native authentication controls.** Load saved sign-ins,
selection, browser Sign in, Connect/catalog, explicit model choice, Disconnect,
Sign out and naturally due renewal are implemented. Construction/reload/status do
no authentication work. Selections stay in memory and clear on reload; no shared
credential/session setting is added. Disconnect/unload cancel pending work, await
cleanup and refuse late activation. A pinned `node:https` adapter avoids Electron
renderer fetch: verified TLS, no cookies/redirects, identity encoding, 16 KiB
headers, backpressure and owned cancellation, with existing body/deadline guards.
Legacy Codex controls remain separately gated. Choosing ChatGPT for a new lesson
refuses before lesson writes; **no native inference action is enabled**.

## Next owner action — a genuinely new Windows desktop check

The [short native auth check](PHASE3_NATIVE_AUTH.md) is ready, **unrun**. It covers
pending consent cancellation, native sign-in/model selection, Disconnect, reload,
explicit local restore/Connect and selected sign-out, with **zero inference**.
It does not repeat the accepted standalone diagnostic or force early renewal.
Use its exact PowerShell commands in the existing shared checkout, set `$vault`
in that terminal, and retain this machine's existing marked local vault/layout.

The helper combines two owner-copied redacted plugin reports with a bounded
raw-byte Learning baseline/comparison. It validates separate plugin instances,
same vault/root and ordered control outcomes. Reports contain host versions,
fixed statuses/counts, a random instance ID and vault hash; no account/registration
IDs, credentials, callback URLs, model names, private paths or learner text.
The report does not establish account identity continuity or Windows renewal/
multi-process behavior. No new Windows result is yet accepted. Return the final
`work/phase3-native-auth-<id>.json` or fixed error plus unexpected desktop behavior.

## Actual validation

**Linux x64 Node 26.13.1/npm 12.2.2: `npm run check` passed lint, strict typecheck,
209 tests, zero failures/skips, and build.** Ten cases beyond the 199-test transport
milestone cover protected session/catalog/revision/lease binding, private partials,
native HTTPS controls and cancellation, explicit selection/restoration, late
factory refusal, actual fixture loopback cleanup on plugin unload, and strict
report/clipboard/preservation checks. Windows host metadata in report fixtures is
explicitly synthetic. No actual credentials, OpenAI/model request, Windows check,
Phase 1/2 acceptance, waived performance work or GPT smoke was run.

Documentation links, JSON/report byte preservation, metadata/dependency changes
and whitespace were checked separately. The version bump is 0.3.3; Node engine
range, Node 24 helper/type target and ES2022 plugin target stay unchanged. Preserve
the owner's Node/npm security upgrade. Obsidian's embedded runtime is reported
separately by the new check. Only generated temporary fixture vaults were written;
no existing cloud/Windows vault or authentication store was accessed.

## Accepted evidence — do not repeat

- [V2 consent/catalog](phase3-windows-consent-catalog-passed.json), observed
  `2026-11-12T20:50:36.172Z`, Windows Node 26.13.1/tool 0.3.2: validation, protected
  read-back, 8 visible models (HTTP 200, 655,729 decoded bytes, no Content-Length,
  within 2 MiB), Disconnect preservation, local sign-out, confirmed revocation and
  cleanup. Exact marker/1 Learning file preserved; zero inference, no failure.
  Original 1,437 bytes, SHA-256
  `784c4107b2448abb1b0bee350a573b790da718ea5d02ab544f4b27cc170fd3a9`.
- [Earlier catalog failure](phase3-windows-consent-catalog-blocked.json) stays
  unchanged, SHA-256 `b6e9551150def9d2b051ec7c629ec779ea97c25d40eaf698819cfae0822277b5`.
  Its response size/status/refusal guard were not recorded; the retry's measured
  size does not prove the first run's exact cause. Auth/discovery/JWKS remain
  bounded to 256 KiB. Neither redacted report establishes account continuity.
- [Utility](phase3-windows-installation-passed.json), [DPAPI](phase3-windows-protection-passed.json)
  and [generated store](phase3-windows-store-passed.json) passed within their
  documented scopes. Store SHA-256
  `ed1d9da939b2b3bbbe284c4e63f3e387d2f58a7be5d288ae8ac095e71e940c94`.
- Phase 1/2, [corrected dialog audit](phase2-windows-dialog-passed.json), waived
  performance work and [GPT smoke](gpt-subscription-windows-live-passed.json) stay
  closed. Their original runtime versions/evidence limits are retained.
- [Linux wrapper refusal](phase3-cloud-consent-blocked.json) remains historical
  `windows_protection_required` evidence; no rerun or cloud credential workaround.

## Remaining work after the new check

Review the native Windows report within its scope; retain failures without
inferring private identities or lost observations. Real renewal/rotation,
Windows multi-process refresh, account/workspace changes and direct inference
remain unverified. Do not force renewal or deliberately exhaust usage.

Next implement explicit **v3 lessons/v2 context manifests**, selected-registration
usage binding and native inference controls: immutable snapshot/intent/wire hash
before HTTP, abort-aware durable draft checkpoints, exact output insertion and
no automatic resend. Preserve all old/uncertain Codex attempts; never translate
or switch them silently. The new auth check is a stopping point for owner feedback,
not Phase 3 completion. Live tutoring stays gated until required implementation/
evidence boundaries permit a separate small tutoring test.

The separate cloud vault was `/workspace/tutor-dev-vault-phase0`; inspect before
any future access and verify `.tutor-phase0-test-vault` is exactly
`Disposable Adaptive Learning Phase 0 vault\n` (43 UTF-8 bytes, LF, no BOM) before
writes. Current work did not touch that vault. Legacy Codex startup/eligibility/
isolation blockers remain recorded in [readiness](PHASE3_READINESS.md).
