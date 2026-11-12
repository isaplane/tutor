# Phase 3 in progress; startup and live GPT remain gated

Updated November 12, 2026 (America/New_York). Read `AGENTS.md`, `PRD.md`,
[the authorized plan](PHASE3_PLAN.md), [readiness](PHASE3_READINESS.md),
[the implementation contract](PHASE3_INTEGRATION.md) and
[the launcher boundary](PHASE3_LAUNCHER.md). Inspect actual Git/files.

## Latest continuation — source audit; execution unavailable

No local Windows test is needed yet. The [new startup audit](PHASE3_STARTUP_AUDIT.md)
identifies inherited model-instruction, compact-prompt and catalog file reads
during pre-RPC configuration loading that the 0.3.1 startup overrides do not
neutralize. It also confirms positive Plugins feature guards around reviewed
warmups; their mere construction is not evidence of execution. The release CLI
cannot use the debug skip hook or an app-server profile as an isolation shortcut.

GitHub confirmed `phase3/gpt-subscription` at `a0d609f` before this documentation
milestone. The attached environment failed executor capability discovery; shell
commands were unavailable even though status separately reported running. No
local checkout, vault, CLI or process state was inspected, and no source/runtime
changes or new application checks were possible. The 120-test/build/deployment evidence below
is from October 18. Do not present it as a new test run or infer a current clean
local checkout. This follow-up updates documents on the same remote branch under
standing authorization using a normal, leased fast-forward; it preserves the
existing tree/history and cannot inspect or change local uncommitted work.

Current official config/auth/plan guidance was rechecked; selected-route
eligibility and all runtime gates stay unverified. Resume implementation in the
existing checkout once execution is available: inspect Git/local work first,
reconcile the documentation commit without discarding work, then implement and
test prevention of inherited config-file reads before requesting the small
metadata-only Windows check. No environment settings or credential workarounds,
local test reruns, new worktrees, route switch or merges are requested.

## Authorization and checkout

The owner explicitly authorized bounded Phase 3 and then instructed continued
autonomous progress. This supersedes earlier planning-only authorization status:
supported GPT/ChatGPT subscription tutoring, native provider controls, bounded
inspectable context and exact explicit-submit/durable recovery integration.
Phase 1/2 are complete with documented deferrals. No optional provider, automatic
grading/mastery, full nested threading, later phase or merge is authorized.

Existing checkout `/workspace/tutor`, working branch `phase3/gpt-subscription`,
created from completed `phase2/mock-lessons` tip `ad3d1ae`. The previous independent
milestone is `cc04cd7` (0.3.0), already pushed. Inspect actual HEAD/upstream for the
new milestone identity. Local foundation/work/review branches and completed
Phase 2 are preserved. No reset, stash, new worktree, merge or force push.
Standing authorization covers checks, owning docs, milestone commits and normal
working-branch pushes; no routine approval is needed.

## Current independent milestone — plugin 0.3.1

- Separate source-owned **connection** and **inference** policies remove the
  circular authentication-acceptance prerequisite. Startup isolation blocks
  app-server connection/sign-in. Eligibility, effective turn isolation and real
  authentication lifecycle additionally block inference. No settings bypass.
- Gated native launcher resolves official npm 0.162.1/platform-alias metadata and
  contained native executable, avoiding Electron-as-Node and shell/PATH lookup.
  It preserves HOME/CODEX_HOME/proxies/runtime guards, excludes API/custom routing
  selectors and Node injection, uses owned scratch outside the selected vault,
  candidate strict startup controls and confirmed exit-before-scratch cleanup.
  Candidate flags/metadata are not isolation or package authenticity attestation.
- Installation Check command/settings and `npm run diagnose:phase3 -- VAULT CLI`
  run only version and experimental schema-generation utilities, with bounds and
  cleanup. No app-server, authentication, model requests or arbitrary commands.
  The optional metadata `--connect` remains startup-gated; its independent RPC
  allowlist cannot send login/logout, threads, turns, tools or billing methods.
- Account parsing accepts nullable email and checks opaque account identity to
  detect same-email workspace changes. Missing identity refuses inference. No
  raw account IDs/emails/tokens enter status/reports. Rejected login URLs/browser
  failures cancel the owned login attempt; unload cleanup failure is surfaced.
- `--baseline ROOT` saves immutable raw-byte fingerprints outside the vault;
  `--compare ROOT BASELINE_FILE` checks the pre-flow hashes afterward, allowing
  additions and refusing changed/missing prior files or wrong vault/root reports.
  This fills the earlier audit's cross-flow preservation gap. Disable the plugin
  before capture and reload afterward to start a new event segment; use a new
  lesson and leave old notes untouched. See the short Windows guidance.

The 0.3.0 context/output/v2 recovery implementation is retained: exact bounded
context and manifest precede inference, strict reply/next-question validation,
app-owned insertion, v1 mock compatibility, incomplete raw drafts and no automatic
resend of uncertain GPT delivery. Validated insertion can recover without a
provider; only an explicit new attempt sends again. No assessment is generated.

Minimal labels and future heading-localized follow-ups returning to a parent
lesson remain recorded preferences. Compatible existing labels stay; no old-note
relabeling, nested threading, grading/mastery or later phase was added.

## Actual validation and cloud layout

Linux Node v24.19.0: **`npm run check` passed lint, strict typecheck, 120 tests,
zero failures/skips, and build.** Final helper lint/type checks, 192 local Markdown
links, JSON/version validation, whitespace and deployed byte comparisons passed.
Synthetic native-package/process tests exercise
schema mismatch, deadlines/overflow, direct launch, EOF exit and owned cleanup;
Windows resolution uses a synthetic package. POSIX executable/symlink tests are
explicitly skipped when run on Windows; they do not certify official Windows
startup/lifecycle. Core suite execution does not reopen waived performance work.

The real installed official native CLI reported 0.162.1 and generated compatible
experimental schemas. [Installation report](phase3-cloud-preflight.json): no auth
or model requests, scratch cleanup confirmed. [Gated connection report](phase3-cloud-connection-blocked.json):
expected exit 1, `startup_isolation_unverified`, before app-server/auth/refresh,
zero model requests. No new official app-server connection, browser login,
credential read/copy, cloud-home repair or standalone GPT smoke test ran.

The actual separate cloud vault remains `/workspace/tutor-dev-vault-phase0`.
Its real path and exact `.tutor-phase0-test-vault` contents were checked before
writes: `Disposable Adaptive Learning Phase 0 vault` plus LF (43 bytes).
Only 0.3.1 bundle/manifest were deployed and independently byte/SHA-256 compared
with `dist`. No settings/history/authentication were copied. No Obsidian desktop
was opened and no primary vault was used.

The new [baseline CLI roundtrip](phase3-cloud-baseline-compare.json) preserved all
65 files in existing `GptIntegrationFixtures/351eca7d-caa2-4d0b-ad53-a9b73e8a3e39`
(0 added; no manual flow). Tests independently detect byte changes/removals and
allow additions. Previous [0.3.0 fixture](phase3-cloud-fixtures.json),
[audit](phase3-cloud-audit.json) and [source](phase3-cloud-source.json) evidence is
unchanged: three synthetic turns, 16 prior files preserved within the isolated
root, 65 files in the read-only audit, outer `Learning` absent (0 files).
Synthetic source came from saved bytes, not a Windows clipboard/unsaved editor.

## Precise remaining gates

1. **Startup isolation: unverified.** Pinned source loads config/auth/cloud-config/
   environment components before RPC, so later `config/read` is not a prevention
   proof. Environment discovery is lazy and stdio does not request remote control,
   but inherited plugin/watcher/hook/MCP effects and Windows behavior have not been
   fully established. Debug-only test overrides/internal switches are not used.
2. **Turn isolation: unverified.** Empty environments and candidate flags are not
   a complete no-tools/no-autonomous-reads proof; rejecting an observed tool can
   occur after execution begins. Read-only sandbox alone permits file reads.
3. **Selected-route eligibility: unverified, not declared prohibited.** Official
   embedding docs and the newer Help Center plan-sharing article provide positive
   support for integrations, but app-specific plan authorization on this pinned
   Codex-managed shared-login route remains unresolved for this tutor.
4. **Real Windows authentication lifecycle: unverified.** Safely verify refresh,
   external account/workspace changes, login cancellation, owned native cleanup
   and plugin-only Disconnect preserving the separate official client's login
   after startup isolation permits it. Never send account/logout.

The dedicated app-owned ChatGPT plan OAuth route is officially documented for
open-source/local apps. It is not inherently a paid API fallback; dynamic
registration does not require a partner secret/support message. It has different
app-owned consent/token/host lifecycle and catalog/entitlement semantics. The
[explicit comparison](PHASE3_READINESS.md#route-decision-remains-explicit) records
what adopting it would require; no route switch, registration, copied token or
support message occurred. Do not silently patch endpoints to change auth routes.

Authoritative `ordinaryUsageAllowed === true` remains required per requested
turn; percentages/reset times/credits/missing metadata cannot grant permission.
Real subscription failure is **unverified**, and not an exhaustion prerequisite.
Never exhaust an account, opt into reserve credits, purchase/reset or fall back.
The managed cloud home restriction was not repaired or re-probed with app-server.

## Preserved Windows acceptance and next concrete work

The corrected Phase 2 [Windows v2 report](phase2-windows-dialog-passed.json),
observed `2026-10-18T01:56:08.375Z`, passed four completed sessions, a two-turn
dialog, legacy history and preservation of 215 files. Prior failed tooling
reports, Phase 1 acceptance and the [all-nine-check GPT smoke pass](gpt-subscription-windows-live-passed.json)
remain unchanged. Do not repeat them or waived performance work. Limits stay
provisional; sync/locks, Linux desktop and unmeasured performance stay unverified.

The two Windows machines share source/plugin files through OneDrive, with separate
local marked disposable vaults/settings/writer IDs/authentication. One reported
local path is `D:\tutor\test_vaults\phase1`; it is not universal. Deploy only
bundle/manifest. Do not synchronize settings, history, host IDs or credentials.

Next prevent the specific inherited config-file reads identified by the
[startup audit](PHASE3_STARTUP_AUDIT.md), using supported pre-start controls, while
clarifying selected-route eligibility. Execution must first be available to
inspect the existing checkout and validate implementation. The installation-only diagnostic can run independently and needs
no browser/clipboard. After startup is proved, use metadata/native authentication
checks with zero inference; only after live gates are verified run the small
[Windows plugin flow](PHASE3_WINDOWS_ACCEPTANCE.md), at most two requested turns
with the pre-flow baseline. No live Windows action is requested in this blocked
build. Phase 3 remains incomplete and no merge is authorized.
