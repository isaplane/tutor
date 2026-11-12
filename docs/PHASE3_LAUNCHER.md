# Phase 3 launcher and zero-inference diagnostics

Plugin 0.3.2, November 12, 2026 (America/New_York). The launcher is implemented and **gated before
startup**. This is an independent milestone, not completed live integration.
[Readiness](PHASE3_READINESS.md) owns the outstanding evidence.

## Installation and process boundary

Native settings save the absolute official npm package `bin/codex.js` path in
this machine's disposable-vault settings. The resolver checks `@openai/codex`
0.162.1 and its exact npm platform alias, then resolves the contained native
executable. Windows x64/arm64 and Linux x64/arm64 package layouts are supported;
Windows native version/schema utilities passed; Obsidian controls, cancellation
and actual app-server startup remain unverified. The plugin launches that native binary
directly, without a shell, PATH search or package installation. Obsidian's
`process.execPath` is Electron, so it cannot substitute for the Node CLI launcher.
Public package metadata is checked; this is not cryptographic package attestation.

The **Check** control and `diagnose:phase3` default run only `--version` and
`app-server generate-json-schema --experimental --out <owned scratch>`. Pinned
[CLI dispatch](https://github.com/openai/codex/blob/7a078f6bb4ce0dc2a81408b334ce52979d92c603/codex-rs/cli/src/main.rs#L1410)
dispatches schema generation separately from app-server startup. No account RPC,
browser, inference or arbitrary command is exposed by this diagnostic. The
actual generated request/allowance schemas must contain the adapter's required
methods, experimental isolation fields and authoritative allowance/account fields.
Incompatible versions/schemas fail before connection. These checks do not certify
tool isolation, entitlement, authentication or other Windows runtime behavior.

Scratch is an owned system-temp directory, checked to be outside the selected
vault. HOME/CODEX_HOME, proxies and runtime guard environment remain unchanged.
API-key/custom-routing selectors and Node injection variables are removed from
the child environment. Candidate startup overrides select official ChatGPT auth,
read-only sandbox, no approvals/web/history/project documents/notifications, the
reviewed disabled features, scratch logs/SQLite, stdio and strict config. Strict
config refuses invalid configuration rather than falling back to defaults.
**Candidate flags are not a demonstrated no-tools/no-reads guarantee.**

Utilities have a 20-second deadline and 8-KiB stdout limit; private stderr is
drained without retention. Schema output is capped at 2,048 entries/32 MiB, with
fixed required files capped at 4 MiB each; links are refused. The app-server uses
the existing bounded RPC driver. Disconnect awaits native exit before deleting
its scratch; failure to confirm shutdown or cleanup surfaces a fixed error code.
These operational limits remain provisional. No authentication directory is
relocated, copied or repaired; scratch SQLite/logs alone cannot fix the cloud's
earlier managed-home restriction.

Version 0.3.2 makes native installation checks and pending connections owned,
cancellable operations. Disconnect and provider/path changes abort the pending
version/schema utility and await exit/cleanup. Unload initiates the same abort
and tracks asynchronous cleanup. A cancelled version check
cannot advance to schema generation or app-server startup. Duplicate checks and
overlapping connection attempts refuse. Late initialize/account replies cannot
restore a disconnected state or trigger the next metadata request.

Utility cancellation/timeout/overflow signals only the owned native process and
waits up to 2.5 seconds for close. Scratch removal follows confirmed close.
If exit cannot be confirmed, the fixed `cleanup_failed` error retains scratch;
the owner refuses reuse after unconfirmed cleanup. Unload surfaces failures from
the tracked cleanup task. Its Obsidian hook is synchronous; it cannot guarantee
that host application exit waits for that task. Tests await the task explicitly.
These synthetic lifecycle checks do not prove the official Windows client or
clear any readiness gate. Standalone terminal interruption is separate from the
tested native settings/Disconnect/unload flows.

## Separate connection and inference gates

The source-owned `startup_isolation` gate blocks app-server connection/sign-in.
Eligibility, effective turn isolation and real authentication lifecycle separately
block inference. This avoids requiring authentication acceptance before it can be
tested. Settings and reports cannot promote evidence or bypass either gate.

`MetadataRpc` independently permits initialize/config/account/catalog metadata.
The diagnostic does not permit login/logout, threads, turns, configuration writes,
tools or billing operations. The production connection can additionally permit
official browser login and code-gated thread/turn methods. Inference still needs
the provider's readiness checks, explicit model, stable opaque account identity
and `ordinaryUsageAllowed === true` immediately before each requested turn. Email
may legitimately be null; the same email can represent a different workspace.
Missing account identity refuses inference. Raw account IDs/emails are not reported.

The pinned
[startup implementation](https://github.com/openai/codex/blob/7a078f6bb4ce0dc2a81408b334ce52979d92c603/codex-rs/app-server/src/lib.rs#L532)
loads config/auth/cloud-config/environment components before RPC initialization;
it also resolves an installation ID in CODEX_HOME. An eventual `config/read`
echo cannot prove prevention of earlier effects. Environment discovery being
lazy is useful source evidence, not complete plugin/watcher/hook suppression.
Debug-only test-config overrides and internal remote-control switches are not
production interfaces and are not used. Stdio startup does not request remote
control. No real app-server startup ran in this milestone.

## Small Windows diagnostic, when needed

The [focused one-machine Windows check](PHASE3_WINDOWS_LAUNCHER_CHECK.md) now
[passed](phase3-windows-installation-passed.json). No rerun is requested. The
retained instructions cover an actual absolute package path or a dedicated local
pinned installation after the old sibling/global paths were not found; no plugin
deployment or login is needed.

Keep OneDrive source/plugin files shared and each marked local vault/settings/
writer/authentication separate. From the shared checkout, without concurrent
builds on the other machine, run only this installation diagnostic:

```powershell
$vault = Read-Host 'This machine local marked disposable vault'
$cli = Read-Host 'Absolute official 0.162.1 package bin\codex.js path'
npm run diagnose:phase3 -- "$vault" "$cli" --root Learning
```

It validates the exact marker before utilities and saves a sanitized report under
`work/phase3-diagnostic-<id>.json`. Diagnostic schema v2 also captures bounded byte
baselines of the selected learning root before/after utilities, and fails on any
added/changed/missing files. Use this vault's configured root in place of `Learning`.
Only preservation counts enter the report; bounds match the provisional
[pre-flow baseline](TESTING.md). Close the disposable vault in Obsidian so normal
activity cannot interfere with comparison. It needs no clipboard, browser or credential
values. It does not repeat the passed standalone GPT smoke test. No installation
or Windows acceptance rerun is requested automatically by the plugin.

`--connect` is prepared for metadata checks **after** startup isolation is proved.
Today it returns `startup_isolation_unverified`, exit 1, with no app-server/auth
startup. The diagnostic never sends model requests, even after connection gates
are cleared. Real sign-in/cancel/refresh/shared-client preservation checks still
need a focused native Windows flow after startup is safe.

## Actual evidence and next work

[The real installed Linux CLI preflight](phase3-cloud-preflight.json) passed
version/experimental schemas and cleanup with zero auth/model requests.
[The gated connection report](phase3-cloud-connection-blocked.json) precisely
records the refusal. Synthetic native subprocess/package tests exercise resolver,
schema mismatch, deadlines, EOF exit and scratch cleanup; they do not prove the
official Windows client's startup isolation. Windows resolution is tested with a
synthetic package, not by running `codex.exe` on Linux. POSIX executable/symlink
tests are explicitly skipped on Windows; actual Windows lifecycle stays unverified.

The [0.3.2 real utility diagnostic](phase3-cloud-preflight-0.3.2.json) passed again
after execution was restored: same pinned version/schema, confirmed scratch
cleanup, zero authentication/model requests. Lint/typecheck/build and 133 tests
passed. New native subprocess fixtures cancel separately during version and
schema checks, verify dead PIDs/removed scratch, and exercise plugin Disconnect,
unload and path changes without vault mutations. Real app-server startup was
not run, and the earlier managed-home restriction was not re-probed.

The new [v2 utility/preservation report](phase3-cloud-installation-preservation.json)
also passed on the official Linux CLI, preserving all 65 files in the current
isolated fixture root without auth/model requests. Lint/typecheck/build and 137
tests passed. The plugin bundle/version remain unchanged at 0.3.2. Its
[focused Windows counterpart](PHASE3_WINDOWS_LAUNCHER_CHECK.md) now
[passed](phase3-windows-installation-passed.json) with native x64 0.162.1, matching
schema hash/methods, confirmed cleanup and 1 unchanged synthetic Learning file.
It sent no auth/refresh/model requests. App-server isolation, cancellation,
Obsidian controls and authentication lifecycle remain unverified.

The [November 12 source audit](PHASE3_STARTUP_AUDIT.md) narrows the next work:
prevent inherited instruction/compact-prompt/catalog file reads before config
materialization. Reviewed plugin warmups are guarded by the existing Plugins
feature; a constructed watcher is not itself proof of a scan. The debug-only skip
switch is not a production fix, and the pinned app-server rejects CLI profiles.
The follow-up inventory confirms agent-role discovery reads every active config
layer before role merging; a later CLI override or disabled multi-agent feature
does not prevent those reads. No supported release CLI control has been
established for skipping this discovery while preserving shared auth locations.
Establish supported controls while preserving official auth locations, then
verify them on Windows with zero inference. If no supported control can establish that boundary, keep the
precise blocker; do not run arbitrary inherited hooks as a test. Resolve the
chosen login route's documented product eligibility in parallel. Only then test
authentication lifecycle, clear its gate on actual evidence, and use the small
[plugin acceptance flow](PHASE3_WINDOWS_ACCEPTANCE.md). Never exhaust usage to
manufacture a real subscription-failure observation.
