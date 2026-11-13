# Phase 3 renewal timing visible; brief checkpoint sequence prepared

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

Documentation follow-up from clean **`7265ff7`**: the owner requests succinct,
numbered Windows test steps with optional background/justification at the bottom.
This is recorded in [the wiki guidance](DEVELOPMENT_CONTEXT.md) and `AGENTS.md`.
The [current renewal instructions](PHASE3_NATIVE_RENEWAL.md) now use 11 numbered
steps, with resume points and command-first/report-last actions kept explicit.
Only Markdown changed. Command bodies, numbering, local links and
`git diff --check` were checked; application/Windows tests were not rerun.
The 224-test result below remains the preceding implementation's validation.

The 0.3.5 implementation began at clean **`a801f63`** in `/workspace/tutor`.
The owner cannot wait indefinitely or poll blindly and asked whether an early
Load ruins the test.
Before the saved checkpoint, an early local Load neither resets token timing nor
invalidates the test; after the checkpoint, it breaks the required action sequence.
Repeated polling can fill the bounded 32-entry observation history.

Plugin/helper **0.3.5** now displays a local date/time for the next renewal check,
derived from the explicitly loaded protected session. No token/identity value or
new field is added to copied reports. Startup/display performs no credential read
or network request; no timer or automatic renewal was added. Actual refresh
eligibility, rotation, pending-operation rules and inference gates are unchanged.
Dependencies, engines, Node24 helper/type and ES2022 plugin targets are unchanged;
package/manifest/lockfile root versions advance together. All 31 raw JSON reports
remain byte-identical. The collector accepts 0.3.4/0.3.5 pairs with matching versions.

The owner may close Obsidian before the checkpoint and return at or after the
displayed time. Start a fresh instance, load/select/load the same saved registration
without new consent, then capture the Learning baseline immediately before the
short checkpoint/Renew/report sequence. Same-instance restrictions begin at the
checkpoint. Preserve earlier baseline files; a new baseline has a unique filename.
This supersedes the earlier instruction to keep Obsidian open during the wait.
No real renewal or Windows UI result has been returned for this change.

Earlier milestones: `a801f63` explained natural timing; `3a7db45` accepted Windows
v3 durability and prepared the read-only collector (223 tests); `e1ba760` added
v3 lessons/native adapter (221); `814114e` accepted native auth; `5bfa0a4` added
native auth/protected request seam (209); `e3eb37d` direct request/SSE (199);
`ffd6540` accepted consent/catalog; `88ffcc2` catalog budget; `c2883f2` OAuth boundary.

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
224 tests, zero failures/skips, and build.** A new session/control fixture verifies
the displayed timing at both expiry and a later server-imposed boundary, early
Load and early-refresh refusal with byte-identical stored credentials/no extra
HTTP, explicit restore after restart, due-state transition, rotation updating the
time and sign-out removing it. The report fixture now checks both supported
versions, mixed-version refusal, early loads before a checkpoint, extra loads
afterward and the observation-capacity boundary. No real credentials are used.
The e1ba760 implementation passed 221;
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

The [revised native renewal check](PHASE3_NATIVE_RENEWAL.md) is prepared for plugin
0.3.5. Update/build/deploy only before a saved checkpoint, explicitly load/select
the ready saved sign-in and read the displayed time. No new Sign in or Connect is
needed. The owner can leave and return later, including after access expiry.
Use a fresh instance and a new short file baseline for checkpoint/Renew/report;
keep that instance open only for this sequence. The read-only collector cannot
read credentials, renew or contact a server. Actual owner token timing is not
known here and no actual renewal result exists. If a fresh load after the
displayed time still leaves renewal disabled, report that fact rather than poll
or replace the grant. A pre-existing 0.3.4 checkpoint can finish with 0.3.4 reports
without updating/reloading between them.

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
