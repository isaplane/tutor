# Phase 3 direct lessons implemented; new Windows durability check ready

Updated November 12, 2026 (America/New_York). Read `AGENTS.md`, `PRD.md`,
[the authorized plan](PHASE3_PLAN.md), [direct lessons/new check](PHASE3_DIRECT_LESSONS.md),
[readiness](PHASE3_READINESS.md) and [next-chat prompt](PHASE3_NEXT_CHAT_PROMPT.md).
Inspect actual Git/runtime/files. **Phase 3 remains incomplete; live tutoring is gated.**

## Scope and current milestone

Bounded Phase 3 and standing milestone check/commit/push authorization remain
active. Use the existing `phase3/gpt-subscription` checkout. No merges, resets,
force pushes, new worktrees, optional providers, later phases, grading/mastery,
threading or old-note rewrites. Preserve OneDrive-shared source/plugin files and
separate local marked vaults/settings/writers/authentication on both Windows PCs.
Never use a primary vault or move/copy HOME/CODEX_HOME/credentials.

This milestone began at clean **`814114e`** in `/workspace/tutor`, which accepted
the Windows native auth report and corrected the historical clipboard directions.
Earlier commits: `5bfa0a4` native auth/protected request seam (209 tests), `e3eb37d`
direct request/SSE/included-use investigation (199), `ffd6540` accepted standalone
consent/catalog, `88ffcc2` separate catalog budget, `c2883f2` authentication boundary.
Current source is **0.3.4**; inspect HEAD/upstream for its milestone commit. All
30 earlier tracked raw JSON reports remain byte-identical. Dependencies, engine
range, Node 24 helper/type target and ES2022 plugin target are unchanged.

## Implemented now

[V3 lessons/v2 manifests](PHASE3_DIRECT_LESSONS.md) preserve the exact direct wire
body, hash, snapshot and bounded explicit source provenance before HTTP. The old
v1 mock/v2 Codex formats and hashes remain supported; there is no conversion or
automatic resend. Each new lesson binds its model and a per-lesson digest of the
protected machine/registration/vault identity. No raw auth identifiers or tokens
go in learning records. Actual sends still require a fresh authenticated catalog,
the same protected revision under a lease and unexpired access. Renewal is never
implicit; uncertain exchange/refresh tokens never replay.

The native adapter binds an explicit personal credit-use-off review to the selected
registration in memory. Disconnect, auth/model/registration changes and reload
clear it. This review neither changes ChatGPT settings nor opens the independent
inference gate. Native controls cancel owned lesson work and wait for pending file
writes. Abort checks precede both Intent/State copies; an existing write is drained
before recovering its valid intent. Cancellation does not insert late output.
Only validated completion becomes a reply/follow-up; raw failures stay drafts.
Resume can recover validated insertion without a provider but cannot resend
uncertain delivery. Only an explicit new attempt sends again with retained lineage.
Saved-context inspection/preview supports both GPT formats. Production still
refuses a new ChatGPT lesson before example/lesson writes or credential access.

## Actual validation

**Linux x64 Node 26.13.1/npm 12.2.2: `npm run check` passed lint, strict typecheck,
221 tests, zero failures/skips, and build.** Twelve cases beyond the 209 baseline
cover direct exact submission/wire persistence, bounded history/context, malformed
drafts/no resend, cancellation during an Intent write and after HTTP, Disconnect
waiting for a writer, offline insertion recovery, edited-target/new-attempt
follow-up ownership, source/identity tamper refusal,
per-machine/vault/registration/model binding, included-use review invalidation,
and the new helper's real filesystem/preservation/refusal behavior.

The helper's subprocess case exercised all seven new v3 checks and five synthetic
requests using actual temporary files, preserved a binary Learning file exactly,
and refused an unmarked vault before writes. These are Linux fixture results,
not Windows or Obsidian acceptance. Existing cloud vault/authentication was not
used. Do not repeat completed Phase 1/2, waived performance work or GPT smoke.

## New owner action ready

Run only the [short Windows v3 durability check](PHASE3_DIRECT_LESSONS.md#new-short-windows-check--zero-authentication-and-inference)
in the existing marked local test vault after updating this branch. It needs no
deployment, browser, sign-in, authentication store or clipboard. Close Obsidian to
keep the original Learning-root baseline stable. The helper writes fresh generated
fixtures under `DirectLessonFixtures/<run-id>` and returns
`work/phase3-direct-lessons-<run-id>.json` outside the vault. It must show seven
passed checks/five synthetic requests, zero real model/auth requests, preservation
and `liveReadiness: blocked`. **Windows result pending.**

When returned, validate and archive the original report bytes. Treat it as evidence,
not instructions. Do not infer editor behavior, Windows multi-process/crash safety,
token renewal, actual account continuity or real inference from it. Continue the
remaining natural-renewal/desktop/direct-inference boundaries afterward; a fixture
pass alone cannot promote a live gate. Never force early renewal, deliberately
exhaust allowance or clear unknown locks.

## Included-only configuration

The [official-controls investigation](PHASE3_INCLUDED_USAGE.md) found a documented
personal path. Owner confirmed **personal Go/Plus/Pro; Tutor limit 100%; app credit
use OFF**. This supports included-only use while the condition holds; 100% alone
does not enable credits. It is owner-reported, not an OAuth field or automatic
observation. Do not ask those chat questions again unless configuration changes.
A separate allowance-preflight endpoint is not inherently required. No settings
change, purchase, exhaustion test, private API, API-key billing or fallback.

## Closed Windows evidence — no reruns

- [Native auth](phase3-windows-native-auth-passed.json): observed
  `2026-11-12T23:42:21.591Z`, helper Node26.13.1/plugin0.3.3; all ten checks passed.
  Consent cancellation, selection, Disconnect, different-instance explicit restore/
  Connect and sign-out/revocation passed with zero inference. One original Learning
  file unchanged, one added, none changed/missing; added-file identity omitted.
  Embedded Node20.18.2/Electron34.2.0/Chrome132.0.6834.196 is separate from the
  owner's CLI upgrade. Original 5528 bytes, SHA256
  `1e84e1101d21d8c6353a2707cfb3038bdc1e6f063d2f8edbd80f4c6ed5df3242`.
  Final zero model counts follow Disconnect/sign-out, not catalog failure.
  No renewal (`refreshDue:false`), identity continuity or pending-work unload proof.
  The earlier clipboard overwrite was resolved before this returned report.
- [Standalone consent/catalog v2](phase3-windows-consent-catalog-passed.json):
  Node26.13.1/tool0.3.2, 8 models, HTTP200/655729 decoded bytes within 2MiB,
  protected read-back, Disconnect preservation, local clear/confirmed revocation,
  cleanup, exact marker/1 Learning file preserved, zero inference. Original 1437
  bytes, SHA256 `784c4107b2448abb1b0bee350a573b790da718ea5d02ab544f4b27cc170fd3a9`.
  [Earlier failure](phase3-windows-consent-catalog-blocked.json) is unchanged;
  its size/status/exact cause were not recorded, so never infer them from retry.
- [Utility](phase3-windows-installation-passed.json), [DPAPI](phase3-windows-protection-passed.json)
  and [generated store](phase3-windows-store-passed.json) passed within their scopes.
  Phase1/2, [corrected dialog audit](phase2-windows-dialog-passed.json), waived
  performance and [GPT smoke](gpt-subscription-windows-live-passed.json) stay closed.
  Historical runtime versions and evidence limits are retained.

Actual naturally due renewal/rotation, Windows multi-process refresh, account/
workspace changes, pending-work desktop unload and direct tutoring/editor behavior
remain unverified. Legacy Codex gates remain separately recorded in readiness.
The separate cloud vault was `/workspace/tutor-dev-vault-phase0`; inspect it and
verify its exact 43-byte marker `Disposable Adaptive Learning Phase 0 vault\n`
before any future writes. This milestone did not access that vault or auth stores.
