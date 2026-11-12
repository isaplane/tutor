# Phase 3 in progress; live GPT remains gated

Updated November 12, 2026 (America/New_York). Read `AGENTS.md`, `PRD.md`,
[the authorized plan](PHASE3_PLAN.md), [readiness](PHASE3_READINESS.md),
[the implementation contract](PHASE3_INTEGRATION.md),
[launcher ownership](PHASE3_LAUNCHER.md) and [startup audit](PHASE3_STARTUP_AUDIT.md).
Inspect actual Git/files; historical reports do not establish current runtime state.

## Fresh-chat pickup

Use the [copyable next-chat prompt](PHASE3_NEXT_CHAT_PROMPT.md). The next bounded
objective is the new authentication boundary: owned listener/HTTP, maintained
ID-token validation and protected session/rotation lifecycle, followed by a
zero-inference Windows consent/metadata test only when its gates permit it.
The implementation baseline `d8354d5` is pushed to `phase3/gpt-subscription`;
the checkout matched upstream and was clean before this documentation closeout.
No additional local test is ready or requested. This closeout changes docs only;
the 159-test application result below retains its original evidence boundaries.
Closeout validation checked 297 relative Markdown targets, report JSON parsing,
prompt fences/exact marker text and whitespace; application tests were not rerun.

## Scope, checkout and restored execution

The owner explicitly authorized bounded Phase 3 and continued autonomous progress:
supported GPT/ChatGPT subscription tutoring, native controls, bounded inspectable
context and exact explicit-submit/durable recovery. Older planning-only status is
superseded. Phase 1/2 are complete with documented deferrals. No optional provider,
grading/mastery, full nested threading, later phase, primary vault or merge.
Standing authorization covers checks, owning docs, milestone commits and normal
working-branch pushes; do not request routine approval again.

The cloud executor is now usable. The restored `/workspace/tutor` checkout was a
clean, older `work` snapshot at `bee802c`. Fetched the exact remote Phase 3 branch
and created local `phase3/gpt-subscription` at `0f4986d`, preserving old branches
and all remote history. Completed Phase 2 `ad3d1ae` is an ancestor. A narrow Phase 3
fetch mapping was added; no reset, stash, new worktree, main/review merge or force
push. `0f4986d` is the source-audit documentation milestone; `a0d609f` is 0.3.1
and `cc04cd7` is 0.3.0. Inspect actual HEAD/upstream for the current milestone.

## Current local toolchain update

The owner reports upgrading Windows to **Node v26.13.1 / npm 12.2.2** for recent
security patches. Preserve the upgrade; do not ask for Node 24 or another completed
Windows acceptance run. Package/root lock engine metadata now admits majors
24 and 26 without changing the pinned dependency graph. The current cloud default
remains Node 24.19.0/npm 11.9.0. Isolated Linux x64 copies of Node v26.13.1 and
npm 12.2.2 passed lint, strict typecheck, **153 tests (0 failures/skips)** and build;
see [testing](TESTING.md#node-26-and-npm-12-compatibility). Official archive hashes
were verified before extraction, and the built plugin bytes remain unchanged.
Helper compilation/types keep their Node 24 baseline; the plugin target is still
ES2022 and Obsidian's Electron runtime is separate. Existing raw Windows reports
remain accurate Node 24 history. The accepted store report below records the
actual new Windows runtime, v26.13.1.
The initial missing-argument error was an empty `$vault` in a new PowerShell
window; the owner restored it and completed the test. No Node downgrade is needed.

## Current milestone — plugin 0.3.2

- Accepted the one-machine Windows generated-record store result below and added
  an [offline OAuth protocol core](PHASE3_OAUTH.md): fresh PKCE/state/nonce,
  one-use bounded callbacks, registration matching, cancellation/expiry and
  public-client exchange/refresh/revocation forms. It has no HTTP, listener,
  browser, JWT verification or credential activation. Six new tests bring the
  exact Linux Node v26.13.1/npm 12.2.2 full check to **159 passed, 0 failed/skipped**,
  plus lint/typecheck/build. Plugin bundle/manifest and live factories are unchanged.
  Next add supported ID-token validation and owned listener/HTTP/session lifecycle
  before preparing any zero-inference consent/metadata test. No new local test yet.
- The [owner-supplied Windows utility report](phase3-windows-installation-passed.json)
  **passed** at `2026-11-12T17:54:39.202Z` (November 12, America/New_York): Windows
  x64, Node 24.20.0, tool 0.3.2 and native CLI/package 0.162.1. Generated experimental
  schema hash/methods match Linux. Cleanup is confirmed; the exact marker and
  one synthetic Learning file are preserved (0 added/changed/missing). No account
  refresh/authentication, app-server connection or model request occurred.
  This closes the requested successful Windows utility check on one machine,
  not Obsidian controls, cancellation, startup/turn isolation or authentication.
  Preserve the new local vault and shared OneDrive source/plugin layout; no rerun
  or second-machine repeat is requested. The earlier sibling/global CLI lookups
  were absent; a dedicated pinned local package setup was supplied. The report
  deliberately does not attest its absolute install/vault path or both machines.
- The owner approved [the alternative primary route](PHASE3_ROUTE_PROPOSAL.md):
  “sure lets try the alternative.” This explicitly revises Codex-owned login for
  new work: fresh official app-specific ChatGPT consent/credentials and direct
  Responses. Preserve the old adapter/records and all live gates; no automatic
  transport migration, API key/paid fallback or credential copying.
- A [Windows DPAPI primitive and generated-data probe](PHASE3_LOCAL_PROTECTION.md)
  are implemented. Fixed system PowerShell/.NET code uses bounded private pipes,
  no profiles/module autoload/policy bypass or arbitrary model tools. It creates
  only an owned local encrypted dummy file, checks roundtrip/tamper/wrong entropy,
  removes it and compares Learning bytes. No finished token store, OAuth/login,
  native new-route controls or v3/v2 durable variants are wired. Plugin version
  and deployed bundle/manifest remain byte-identical at 0.3.2.
  The [owner-returned Windows protection report](phase3-windows-protection-passed.json)
  passed at `2026-11-12T18:39:18.839Z`: roundtrip, tamper/wrong-entropy refusal,
  ciphertext-only scratch and cleanup; exact marker and 1 unchanged Learning file
  (0 added/changed/missing). No real credentials/auth/OpenAI/model requests occurred.
  This closes the primitive check on one machine; do not repeat it or infer full
  credential storage, renewal, OAuth or Obsidian lifecycle acceptance.
- The [encrypted store candidate](PHASE3_CREDENTIAL_STORE.md) is implemented,
  still unwired to OAuth/plugin controls. It verifies owner-only Windows ACLs,
  binds DPAPI ciphertext to host/scope/record/revision, and holds an exclusive
  lease across read/callback/CAS replacement. Flushed temporary files plus rename
  preserve prior state before replacement and report uncertain commit afterward;
  no callback replay or automatic stale-lock deletion. Paths/records are bounded.
  Nine new automated tests pass. The [owner-returned Windows store report](phase3-windows-store-passed.json)
  passed all 15 generated-record checks at `2026-11-12T19:32:23.420Z`, on
  Node v26.13.1/tool 0.3.2. Exact marker verified; 1 Learning file unchanged,
  0 added/changed/missing, cleanup passed, no credentials/auth/OpenAI/model calls.
  This closes that one-machine exercise, not actual multi-process OAuth renewal
  or desktop lifecycle. No rerun or new vault is requested.
- Native installation Check and pending connections have owned cancellation.
  Disconnect and provider/path changes stop pending version/schema utilities,
  wait for process exit and then remove owned scratch. Unload initiates abort and
  tracks asynchronous cleanup; its synchronous hook cannot hold host exit open. Duplicate
  checks and overlapping connections refuse; cancelling version cannot start
  schema generation or app-server. Production startup remains gated.
- Late initialize/account replies cannot revive a disconnected connection or
  advance metadata requests. Cleanup failure surfaces a fixed code, retains
  uncertain scratch ownership and blocks reuse rather than starting another
  process. No account/logout, credential copy/read or shared-config write.
- This closes independent lifecycle gaps; it does not prove official Windows
  startup/refresh/login cancellation/disconnect. Utility cancellation fixtures
  use synthetic installed executables; standalone terminal interruption is a
  separate boundary. Limits remain provisional.
- Existing exact context/manifests, strict reply/next-question validation, v2
  immutable records, v1 mock compatibility and uncertain-delivery recovery remain
  unchanged. Only explicit new attempts can send uncertain GPT requests again;
  validated insertion can recover without a provider. No assessment is generated.

The owner prefers minimal labels and future heading-localized follow-ups that
return to the parent lesson. Existing compatible labels stay; no old-note rewrite,
nested threading, grading/mastery or later phase was added.

## Actual validation and separate disposable vault

Current isolated Linux Node v26.13.1/npm 12.2.2: **`npm run check` passed lint,
strict typecheck, 159 tests, zero failures/skips, and build**, including the six
offline OAuth cases above. Earlier Linux Node v24.19.0 passed 153 tests plus
lint/typecheck/build before that module was added. Earlier coverage includes cancellation before work,
during version/schema utilities and pending native connection; plugin Disconnect/
unload/path changes, duplicate refusal, late initialization/account responses,
confirmed PID exit/scratch removal and refusal after unconfirmed cleanup.
POSIX synthetic-executable/symlink cases are explicitly skipped on Windows;
Windows package resolution fixtures do not execute the official Windows client.
Repository-relative Markdown links, report JSON, package/manifest version
agreement and whitespace checks passed.

The earlier four utility tests cover byte-preserving reports, added/changed/missing
file refusal, invalid marker/unsafe-root refusal before utilities, and combined
native utility/preservation results, including independent utility failure.
The [real v2 utility/preservation report](phase3-cloud-installation-preservation.json)
passed pinned 0.162.1 and the same experimental schema, confirmed cleanup and
preserved all 65 files in the **fresh restored-runtime** fixture root named below.
This is not a claim that the older October fixture files survived restoration.

[The real installed CLI utility diagnostic](phase3-cloud-preflight-0.3.2.json)
passed 0.162.1/generated experimental schemas and cleanup, with zero authentication,
refresh or model requests. It did not start app-server. The managed-home live
restriction was not repaired or re-probed. No credentials were inspected/copied,
HOME/CODEX_HOME moved, browser login or standalone GPT smoke test repeated.
Locked dependencies installed with `npm ci --ignore-scripts --no-audit --no-fund
--cache /workspace/.cache/npm`; sandboxed Git/npm could not reach the inherited
proxy, and approved outer commands used the same proxy/policy. No network settings
or secrets were changed. Pinned public source was downloaded only for inspection
under ignored `work/phase3/`.

The actual separate vault is still `/workspace/tutor-dev-vault-phase0`; its real
path and exact `.tutor-phase0-test-vault` contents were revalidated before writes:
`Disposable Adaptive Learning Phase 0 vault` plus LF (43 bytes). On restoration,
`Learning`, `GptIntegrationFixtures` and the plugin directory were absent. Do not
claim that October's disposable fixture files were present/preserved this time.
Historical raw reports are retained unchanged as their own dated evidence.

A [fresh isolated fixture run](phase3-cloud-fixtures-0.3.2.json) passed with zero
model requests, three synthetic turns and 16 seeded prior v1 files preserved in
`GptIntegrationFixtures/e3247a40-7476-4cbe-9ac6-1bd75f93fc16`. Outer `Learning`
remained absent (0 files). It checks exact snapshots/contexts, duplicate reuse,
invalid-output retention, explicit retry/completion and restart refusal to resend.
Only 0.3.2 bundle/manifest were deployed and byte/SHA-256 compared with `dist`.
No settings/history/authentication were copied, no primary vault was used and
Obsidian was not opened. Source/lifecycle fixtures do not certify desktop or
teaching quality. See [testing guidance](TESTING.md) for checks and limits.

The earlier seven primitive tests exercise the protected-pipe/path/probe boundary, using an
explicit fixture cipher on Linux, not Windows DPAPI. The new real wrapper
[refuses Linux](phase3-cloud-protection-blocked.json) with
`windows_protection_required`, after exact-marker validation and before crypto or
probe allocation. No real credentials or OpenAI calls occurred. Public Obsidian
SecretStorage guidance describes local storage; it is not selected for OAuth.
No complete credential backend was claimed in that milestone. Its 144-test
result remains historical; the current full suite passes 159 tests, and current
main/manifest hashes still match the deployed 0.3.2 bytes.

## Precise remaining gates and next action

For the approved direct route, **authoritative included-only permission, actual
eligibility/auth lifecycle and direct request/durable compatibility remain
unverified**. Generated-record Windows storage passed; actual multi-process
renewal, crash/power-loss recovery and Obsidian lifecycle remain unverified.
No documented pre-turn allowance equivalent
was established in the reviewed direct-route guides. Scopes/model catalogs or
credit preferences do not replace that guard. Production stays disabled.

The preserved Codex route still has these separate blockers:

1. **Startup isolation: unverified.** In addition to inherited instruction,
   compact-prompt and catalog reads, the pinned agent-role loader reads each
   active config layer's declared files and discovers its `agents` directory
   before role merging. Disabling multi-agent or overriding the final map does
   not prevent those reads. No supported release CLI entrypoint has been
   established to suppress this while preserving shared auth locations. Reviewed
   plugin warmups do have a Plugins feature guard; a constructed watcher is not
   itself evidence of a recursive scan. Do not use debug hooks, later config
   echoes, empty placeholder files/maps or profiles as an isolation workaround.
   Source review of official release 0.167.2 / `ce21072` finds the same pre-start
   role/instruction reads; its new `--print-startup-config` loads managed config
   before printing. It is not a replacement for the zero-auth schema utility.
   No upgrade or execution of that release ran; the installed pin stays 0.162.1.
2. **Turn isolation: unverified.** Empty environments and disabled candidate
   features do not prove a completely tool-free runtime. Read-only sandboxing
   permits reads; rejecting an observed tool can happen after execution begins.
3. **Selected-route eligibility: unverified, not prohibited.** Official embedding
   and plan-sharing docs provide positive integration evidence, but specific
   applicability to this pinned Codex-managed shared-login tutor remains open.
   The dedicated app-owned plan OAuth route has distinct consent/host/token and
   catalog/entitlement semantics; it has not been silently adopted as a fallback.
4. **Real Windows auth lifecycle: unverified.** Refresh, external account/workspace
   changes, login cancellation, owned native cleanup and plugin-only Disconnect
   preserving the separate client's login need real evidence after startup is safe.

On the preserved Codex route, `ordinaryUsageAllowed === true` and stable opaque
account identity remain per-turn requirements. Percentages, reset times and missing data
cannot grant permission. Real subscription failures remain unverified and are not
an exhaustion prerequisite; never deliberately exhaust, purchase/reset, opt into
reserve credits or use paid API/provider fallback.

All three requested Windows diagnostics are complete: version/schema utilities,
DPAPI primitive and generated-record encrypted store. Keep their byte-exact raw
reports; do not repeat them. The [store report](phase3-windows-store-passed.json)
SHA-256 is `ed1d9da939b2b3bbbe284c4e63f3e387d2f58a7be5d288ae8ac095e71e940c94`.
The offline OAuth attempt/form boundary is implemented; actual listener/HTTP,
ID-token verification and protected token rotation remain unfinished. Next finish
those boundaries and supported request/durable variants behind gates. Prepare a
short zero-inference browser-consent/metadata check only after its
storage/connection boundary is established. Git updates
source, not the separate local vault. No real credentials or API requests ran.

The real cloud store wrapper returned expected `windows_protection_required`
after exact-marker validation, before Windows crypto/store allocation. That
milestone passed lint/typecheck/153 tests/build; the current OAuth milestone
passes 159 tests. Existing lesson schemas, source gates,
package version and plugin bundle remain unchanged at 0.3.2. Reports/links and
raw Windows bytes were validated; unknown live gates remain unverified.

Preserve the two Windows machines' shared OneDrive source/plugin files and separate
local marked disposable vaults/settings/writer IDs/authentication. One reported
path is `D:\tutor\test_vaults\phase1`, not a universal path. Deploy only bundle/
manifest. The corrected Phase 2 [v2 report](phase2-windows-dialog-passed.json),
Phase 1 acceptance and the [nine-check GPT smoke pass](gpt-subscription-windows-live-passed.json)
remain accepted with their boundaries; do not repeat them or waived performance
work. Sync/locks, Linux desktop and unmeasured performance remain unverified.
Phase 3 remains incomplete; no merge is authorized.
