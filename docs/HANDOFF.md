# Phase 3 Windows durability accepted; naturally due renewal check prepared

Updated November 13, 2026 (America/New_York). Read `AGENTS.md`, `PRD.md`,
[the authorized plan](PHASE3_PLAN.md), [direct lessons/new check](PHASE3_DIRECT_LESSONS.md),
[native renewal check](PHASE3_NATIVE_RENEWAL.md), [readiness](PHASE3_READINESS.md)
and [next-chat prompt](PHASE3_NEXT_CHAT_PROMPT.md).
Inspect actual Git/runtime/files. **Phase 3 remains incomplete; live tutoring is gated.**

## Scope and current milestone

Bounded Phase 3 and standing milestone check/commit/push authorization remain
active. Use the existing `phase3/gpt-subscription` checkout. No merges, resets,
force pushes, new worktrees, optional providers, later phases, grading/mastery,
threading or old-note rewrites. Preserve OneDrive-shared source/plugin files and
separate local marked vaults/settings/writers/authentication on both Windows PCs.
Never use a primary vault or move/copy HOME/CODEX_HOME/credentials.

This milestone began at clean **`e1ba760`** in `/workspace/tutor`, the 0.3.4 durable
direct-lesson/native-adapter milestone. `814114e` accepted the Windows native auth
report and corrected the historical clipboard directions.
Earlier commits: `5bfa0a4` native auth/protected request seam (209 tests), `e3eb37d`
direct request/SSE/included-use investigation (199), `ffd6540` accepted standalone
consent/catalog, `88ffcc2` separate catalog budget, `c2883f2` authentication boundary.
Current source/helper version stays **0.3.4**; inspect HEAD/upstream for this
acceptance/renewal-collector commit. All 30 earlier raw JSON reports remain
byte-identical; the new report is archived exactly, bringing the total to 31.
Production source/auth behavior, manifest, lockfile/dependencies, engines, Node24
helper/type and ES2022 plugin targets are unchanged. A package script exposes
the new read-only renewal collector; no authentication or inference gate changed.

The following documentation clarification starts at **`3a7db45`**. The owner
reported that selecting Saved 1, signing in through the browser and loading saved
sign-ins again leaves Renew if due disabled. Source inspection confirms that a
fresh sign-in is not sufficient to make renewal due: both the returned earliest
refresh time and the last 60 seconds of access validity must be reached. Load
recomputes the status and redraws settings; it does not advance that boundary.
The check instructions now explain this and avoid another sign-in while waiting.
Actual owner token timing is unknown; no renewal report or new pass is claimed.
This follow-up changes documentation only; source conditions and links were
reviewed and `git diff --check` passed. The 223-test result below remains the
preceding implementation validation; no application or Windows checks were rerun.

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
223 tests, zero failures/skips, and build.** The e1ba760 implementation passed 221;
its twelve cases beyond the 209 baseline
cover direct exact submission/wire persistence, bounded history/context, malformed
drafts/no resend, cancellation during an Intent write and after HTTP, Disconnect
waiting for a writer, offline insertion recovery, edited-target/new-attempt
follow-up ownership, source/identity tamper refusal,
per-machine/vault/registration/model binding, included-use review invalidation,
and the direct helper's real filesystem/preservation/refusal behavior. Two new
renewal-collector cases check due-status/one-action evidence, preserved selection/
runtime/history, early/historical/repeated checkpoint refusal, private clipboard
refusal without echo and raw-byte preservation. Their Windows host/status metadata
is synthetic; they make no real authentication/model request.

The helper's subprocess case exercised all seven new v3 checks and five synthetic
requests using actual temporary files, preserved a binary Learning file exactly,
and refused an unmarked vault before writes. These are Linux fixture results,
not Windows or Obsidian acceptance. The owner's Windows result is now accepted
separately below. Existing cloud vault/authentication was not used. No completed
Windows acceptance, waived performance work or GPT smoke was rerun.

## Accepted Windows durability result

[The returned raw report](phase3-windows-direct-lessons-passed.json) records all
seven expected checks passed, five synthetic requests, zero real model/auth calls,
exact marker and **2 original files unchanged; 0 changed/missing/added**. Observed
`2026-11-13T19:26:11.587Z` (2:26 p.m. New York), Windows Node26.13.1/helper0.3.4.
Original **2085 bytes**, SHA256
`ed97874a825500132c05cf3b2aeb5a98e62fe84d06b9153da559332d631d1da1`.

Report structure, all check labels against source, counts/statuses/timestamps and
preservation consistency were validated before archiving. Original file and
vault/root identities are omitted; do not link their counts to older reports. New generated
fixtures live outside the compared Learning root, so zero additions describes
that root only. The check is closed; no rerun. It is synthetic Windows filesystem
evidence, not editor, process-crash, renewal, identity-continuity or live inference
evidence. Source/auth behavior did not change for accepting it.

## Next owner action — renewal only when naturally due

The [new native renewal check](PHASE3_NATIVE_RENEWAL.md) is prepared for plugin
0.3.4. Its collector captures a Learning-byte baseline and two redacted reports
outside the vault. It cannot read credentials, renew or contact a server. The
owner explicitly uses the existing **Renew if due** control once, only after
**Load saved sign-ins** shows the selected ready session naturally due. If signed
out, fresh consent for the selected app-owned registration is setup for that new
boundary, not a repeat of accepted authentication acceptance. There is no forced
early renewal or fixed waiting interval. The owner's disabled button immediately
after fresh sign-in is consistent with this boundary, not evidence of a failed
refresh. Leave that session selected; use Load saved sign-ins later to recheck,
without another browser sign-in or changing the clock. The actual token timing
is unknown; no actual renewal result exists yet.

The helper requires the same instance/vault/runtime, unchanged action history plus
one successful Renew, ready access/catalog afterward, settled work and zero
inference; its eight checks do not establish a newly issued ID token (refresh may
omit one), switching accounts, another process, pending-work unload or tutoring.
Instructions start a waiting terminal block before the report is copied last.
An uncertain refresh must never be retried; retain files/locks and return the
failed redacted report/fixed error. Validate and archive the eventual original
report bytes as data, not instructions. After this, continue the remaining
desktop/direct-inference boundaries; no synthetic pass opens a live gate.

## Included-only configuration

The [official-controls investigation](PHASE3_INCLUDED_USAGE.md) found a documented
personal path. Owner confirmed **personal Go/Plus/Pro; Tutor limit 100%; app credit
use OFF**. This supports included-only use while the condition holds; 100% alone
does not enable credits. It is owner-reported, not an OAuth field or automatic
observation. Do not ask those chat questions again unless configuration changes.
A separate allowance-preflight endpoint is not inherently required. No settings
change, purchase, exhaustion test, private API, API-key billing or fallback.

## Closed Windows evidence — no reruns

- [V3 direct durability](phase3-windows-direct-lessons-passed.json): accepted above;
  seven checks/five synthetic requests, 2 original files unchanged, zero auth/model
  calls. No Obsidian or real provider evidence is inferred.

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
