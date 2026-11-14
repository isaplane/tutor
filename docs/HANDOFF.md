# Phase 3 settings feedback accepted; process-ownership check ready

Updated November 13, 2026 (America/New_York). Read `AGENTS.md`, `PRD.md`,
[the authorized plan](PHASE3_PLAN.md), [readiness](PHASE3_READINESS.md) and
[next-chat prompt](PHASE3_NEXT_CHAT_PROMPT.md). Inspect actual Git/runtime/files.
**Phase 3 remains incomplete; live tutoring is gated.**

## Scope and current milestone

This milestone began at clean **`114a6b9`** in `/workspace/tutor` on
`phase3/gpt-subscription`. Bounded Phase 3 and standing check/commit/push
permission remain active. No merges, resets, force pushes, new worktrees,
optional providers or later phases. Preserve shared OneDrive source/plugin files
and separate marked local vaults/settings/writers/authentication on each PC.
Never use a primary vault, copy credentials or relocate HOME/CODEX_HOME.

The owner reported **“It worked”** for the [0.3.6 settings feedback
check](PHASE3_SETTINGS_FEEDBACK.md) and asked to continue Phase 3. That check is
closed by owner report: Load/reopen feedback, no JSON requested. Do not infer
unexercised cancellation or pending-work unload. No rerun is requested.

The new [Windows process-ownership check](PHASE3_AUTH_CONCURRENCY.md) is ready.
`npm run check:phase3-auth-concurrency -- "marked local vault" Learning` creates
fresh generated OAuth sessions in an owned ProtectionProbes directory and uses
the real store/session controller with DPAPI/ACLs and three child processes. It
never opens the normal SubscriptionAuth directory. Browser/callback/HTTP and
time are fixtures; no real authentication, model request or expiry wait occurs.

The parent pauses after its durable refresh checkpoint while retaining the lease.
A contender must refuse before decrypting or requesting. Another process must
read the successful rotation and refuse early renewal/stale callbacks. A final
process must reopen a cancelled pending renewal, reject renewal/catalog requests
and find no late replacement. The parent waits for child close, checks for owned
pending files and cleans its new directory. Broken child transport or uncertain
cleanup retains that directory, including errors normalized after a checkpoint.
Private bounded stdin and a generated marker/challenge restrict child access;
only fixed result metadata enters the report. Six progress messages, per-child
limits and a three-minute operation deadline keep the owner check bounded.

No production plugin/auth behavior changed. Plugin/package stay **0.3.6**;
dependencies, engines, Node24 helper/type and ES2022 plugin targets are unchanged.
No build/deployment is required for this new helper check. The completed renewal
collector remains pinned to matching 0.3.4/0.3.5 reports.

## Validation

**Linux x64 Node26.13.1/npm12.2.2: `npm run check` passed lint, strict typecheck,
232 tests, zero failures/skips, and build.** Five new fixtures exercise three real
processes with a generated AES fixture key, normal-auth-path/challenge refusal
before decryption, retained probe on uncertain child cleanup, failed pre-HTTP
checkpoint without an indefinite wait, and Linux refusal with byte preservation.
They do not establish Windows DPAPI/process behavior or real-account concurrency.
Log: ignored `work/auth-concurrency-check.log`. The actual new CLI also refused
on Linux as `windows_protection_required`, with exact marker preservation and
zero auth/model calls in a newly created marked fixture.

No existing cloud vault or credentials were accessed. No old Windows acceptance,
waived performance work or passed GPT smoke was rerun. All 32 archived raw JSON
reports remain unchanged. See [TESTING](TESTING.md) for prior milestone evidence.

## Accepted Windows native renewal

[The original report](phase3-windows-native-renewal-passed.json) passes all eight
recomputed checks: same-instance Windows context, ordered reports, naturally due
status after explicit Load, exactly one successful Renew without a selection
change, ready access/catalog afterward, settled work and zero inference.
Before: `accessReady:false`, `refreshDue:true`. After: `accessReady:true`,
`refreshDue:false`, **8 visible models**. Both reports verify the exact marker.
**2 original selected-root files unchanged; 0 changed/missing/added.**

Observed **`2026-11-13T23:55:19.478Z` (6:55 p.m. New York)**, plugin/helper0.3.5.
Original **4732 bytes**, SHA256
`6d738f663622ae07e3b11e514d88830ac107c6daa11e333e4023b976a7f7df9c`.
Helper **Node24.20.0**; embedded Node20.18.2/Electron34.2.0/Chrome132.0.6834.196.
Node24 is admitted by the existing engines. Preserve this actual runtime and the
owner's preferred Node26.13.1/npm12.2.2 upgrade; npm is not recorded in the report.
Do not infer why this helper used a different Node version or ask for a rerun.

Structure, source-recomputed results, timestamp order and preservation counts
were checked before archiving the exact uploaded bytes. The collector made zero
auth requests; the native Renew performed authentication and catalog access.
Original file identities are omitted; do not equate counts across reports.
This closes **one-machine naturally due native renewal/rotation**. It does not
prove a newly issued ID token (refresh may omit one), account/workspace switching,
multiple Windows processes, pending-work unload or direct tutoring/editor use.
The historical [renewal instructions](PHASE3_NATIVE_RENEWAL.md) are now closed.

## Next action and remaining blockers

The only new owner action is the four-step [Windows process-ownership
check](PHASE3_AUTH_CONCURRENCY.md): close Obsidian, update/run the helper against
the marked local vault, wait for its report and upload that JSON. No clipboard,
deployment, browser sign-in or real renewal is needed. Share the GitHub page link
on `phase3/gpt-subscription`. On failure retain files and diagnose the fixed code;
never clear unknown locks or repeat uncertain real refreshes.

Actual Windows multi-process refresh, account/workspace changes and identity
continuity, pending-work desktop unload, and direct Responses/editor/teaching
behavior remain unverified. The production inference factory stays blocked.
Legacy Codex gates remain separate. The new helper tests generated records under
actual OS processes; it does not establish real-account concurrent grants, process
crash/power-loss recovery or Obsidian unload. Its Windows result is pending.
Review that evidence before choosing the next bounded lifecycle/compatibility
step. Do not reopen completed acceptance or introduce paid/provider fallback.

## Existing implementation and closed checks

[V3 lessons/v2 manifests](PHASE3_DIRECT_LESSONS.md) preserve exact bounded wire
bytes, source/snapshot provenance and durable Intent before HTTP. Per-lesson
binding covers protected machine/registration/vault/model without copying raw
auth IDs into learning records. Uncertain attempts never auto-resend. Cancellation
drains pending writes; only validated output may be inserted or recovered offline.
Old mock/Codex schemas and readers remain unchanged.

- [Windows v3 durability](phase3-windows-direct-lessons-passed.json): seven checks,
  five synthetic requests, zero auth/model calls, 2 original files unchanged;
  no editor/crash/provider evidence is inferred. Accepted in `3a7db45`.
- [Native auth](phase3-windows-native-auth-passed.json): ten checks, cancellation,
  selection, separate-instance restore/Connect and sign-out/revocation; zero
  inference, 1 original file unchanged/1 added. Accepted in `814114e`.
- [Consent/catalog v2](phase3-windows-consent-catalog-passed.json): ID-token/grant
  validation, protected read-back, 8 models/655729 decoded bytes within 2 MiB,
  Disconnect preservation and sign-out/revocation; zero inference, 1 file unchanged.
  [Earlier failure](phase3-windows-consent-catalog-blocked.json) remains archived;
  its missing response size/status/cause must not be inferred from the retry.
- [Utility](phase3-windows-installation-passed.json), [DPAPI](phase3-windows-protection-passed.json)
  and [generated store](phase3-windows-store-passed.json) checks remain closed.
  Phase1/2, [dialog audit](phase2-windows-dialog-passed.json), waived performance
  and [GPT smoke](gpt-subscription-windows-live-passed.json) also stay closed.

The [included-use investigation](PHASE3_INCLUDED_USAGE.md) found a documented
personal path. Owner confirmed **personal Go/Plus/Pro; Tutor limit100%; app credit
use OFF**. Do not ask again absent account/settings changes. The memory-only
selected-registration review never changes remote settings or opens the live
gate. Unknown remaining allowance is not unlimited; no exhaustion test or fallback.

Windows test instructions must use succinct numbered steps with optional context
at the bottom and GitHub page links in chat; see [wiki guidance](DEVELOPMENT_CONTEXT.md). The separate cloud
vault was `/workspace/tutor-dev-vault-phase0`; inspect its actual path and exact
43-byte marker `Disposable Adaptive Learning Phase 0 vault\n` before future writes.
This milestone did not use it or any existing authentication store.
