# Phase 3 native renewal accepted; settings feedback ready

Updated November 13, 2026 (America/New_York). Read `AGENTS.md`, `PRD.md`,
[the authorized plan](PHASE3_PLAN.md), [readiness](PHASE3_READINESS.md) and
[next-chat prompt](PHASE3_NEXT_CHAT_PROMPT.md). Inspect actual Git/runtime/files.
**Phase 3 remains incomplete; live tutoring is gated.**

## Scope and current milestone

The 0.3.6 implementation began at clean **`41ae6b7`** in `/workspace/tutor` on
`phase3/gpt-subscription`. Bounded Phase 3 and standing check/commit/push
permission remain active. No merges, resets, force pushes, new worktrees,
optional providers or later phases. Preserve shared OneDrive source/plugin files
and separate marked local vaults/settings/writers/authentication on each PC.
Never use a primary vault, copy credentials or relocate HOME/CODEX_HOME.

Documentation follow-up from **`3689074`**: the owner requests GitHub page links
for instructions shared in chat. This preference is now in the wiki guidance,
`AGENTS.md` and continuation prompt. Documentation/link checks passed; no runtime
change or application-test rerun was needed.

The owner returned the native renewal report and requested visible settings
feedback because clicks appeared to do nothing. Plugin **0.3.6** now shows an
immediate progress message, then a persistent completion/cancellation/fixed-error
message. The status line stays visible while scrolling. It covers auth controls,
local settings saves, context choices and preserved legacy controls. Conflicting
controls disable while pending; the relevant Disconnect remains available.
Duplicate/stale handlers cannot dispatch a second action or overwrite a newer
Disconnect result. Closing settings keeps the outcome for reopening; plugin
unload prevents late UI updates.

The settings action's abort signal is checked after the vault marker read and
lesson settling, so cancelling before auth begins cannot start it later. Existing
provider cancellation still owns network/cleanup. No startup credential read,
automatic renewal, retry or model request was added. Refresh rules, protected
record formats and live gates are unchanged. Versions advance together to 0.3.6;
dependencies/engines and Node24 helper/type/ES2022 plugin targets are unchanged.
The completed renewal collector remains pinned to matching 0.3.4/0.3.5 reports.

## Validation

**Linux x64 Node26.13.1/npm12.2.2: `npm run check` passed lint, strict typecheck,
227 tests, zero failures/skips, and build.** Three new settings fixtures exercise
button handlers with a DOM stub: immediate progress, duplicate suppression,
completion/fixed failure/cancellation, local save feedback, hide/reopen, ignored
late updates after unload, and Disconnect during the pre-auth marker read with
no credential factory opened. They do not establish real Windows rendering.
See [TESTING](TESTING.md) for the preceding 224/223/221/209-test milestones.

No existing cloud vault or credentials were accessed. No old Windows acceptance,
waived performance work or passed GPT smoke was rerun. All 31 earlier raw JSON
reports remain byte-identical; the new archive contains 32. A short
[settings feedback check](PHASE3_SETTINGS_FEEDBACK.md) is prepared, not yet run.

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

The only new owner check is [settings feedback](PHASE3_SETTINGS_FEEDBACK.md):
update/build/deploy 0.3.6 in the existing marked local vault, click Load once and
confirm the progress/result remains visible, including after reopening settings.
No new consent, renewal, connection, model selection or JSON report is requested.
If it fails, obtain the displayed message; never repeat an uncertain renewal.

Actual Windows multi-process refresh, account/workspace changes and identity
continuity, pending-work desktop unload, and direct Responses/editor/teaching
behavior remain unverified. The production inference factory stays blocked.
Legacy Codex gates remain separate. A UI fixture or this renewal pass cannot
promote those gates. Continue the remaining bounded work after specific feedback;
do not reopen completed acceptance or introduce paid/provider fallback.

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
