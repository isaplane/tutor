# Encrypted credential-store candidate and Windows check

November 12, 2026 (America/New_York). The
[Windows DPAPI primitive report](phase3-windows-protection-passed.json) passed
encryption/decryption, tamper/wrong-entropy rejection, cleanup and preservation
of one Learning file. No real credentials or OpenAI requests occurred. That test
and the older version/schema check are complete; do not repeat them.

## Implemented, behind gates

`LocalCredentialStore` stores bounded opaque byte records under a validated local
AppData/Tutor directory, outside vault/source/sync roots. The [OAuth controller](PHASE3_OAUTH.md)
uses it for owned registrations. Plugin 0.3.3 now opens it only through explicit
[native auth actions](PHASE3_NATIVE_AUTH.md); no credential read occurs on plugin
load. Storage grants no inference permission.

- Windows system PowerShell/.NET sets an owner-only protected directory DACL on
  an empty new directory, then verifies current-user ownership/access for the
  directory and files. It rejects reparse points and non-fixed volumes; it never
  repairs ACLs on existing credential records. The bridge uses fixed code/private
  stdin, no profiles/module autoload, elevation or execution-policy bypass.
- Payload bytes are DPAPI-encrypted. Associated entropy binds the store host ID,
  local vault scope, record ID and revision. Strict bounded envelopes, opaque
  UUID filenames, alias/size checks and captured root context prevent accidental
  cross-record/context substitution or following later caller path changes.
- An exclusive file lease covers reading, the caller's renewal callback and
  replacement across store instances. Stale revisions refuse before invoking
  that callback. Unknown/stale locks are retained rather than automatically
  broken. Real multi-process OAuth refresh and lock recovery remain unverified.
- New ciphertext is written exclusively to an owned temporary file, flushed and
  renamed. Pre-replacement failures preserve the previous record; failures after
  rename report uncertain commit for explicit reconciliation, without replaying
  the callback. Unknown native cleanup retains owned scratch. No plaintext,
  raw process errors or sensitive record values enter diagnostic reports.

Operational bounds remain provisional. Generated-record Windows storage passed;
actual OAuth renewal and crash/power-loss recovery remain unverified. No real
tokens are created, imported, copied or read by its diagnostic. Existing v1/v2 lessons
remain unchanged; the store milestone preserved the then-shipped 0.3.2 bundle.
See the later [OAuth evidence](PHASE3_OAUTH.md)
and [included-use investigation](PHASE3_INCLUDED_USAGE.md). Obsidian lifecycle and
new request/durable integration remain gated.

The owner now reports Node 26.13.1/npm 12.2.2 after security updates. Keep that
installation. The project engine range admits Node 24/26; the command below is
unchanged and reports the actual Node version. This is not a request to repeat
the passed version/schema or DPAPI primitive checks.

## OAuth integration milestone

The store now exposes its persisted machine host ID, bounded owned-record listing
and multiple atomic checkpoints under one exclusive lease. The OAuth controller
commits pending state before token exchange/rotation and checks cancellation again
before final rename. Failed replacements invalidate that transaction; post-rename
uncertainty never replays HTTP. A separate synthetic process was refused at the
lease before refresh/decryption. That milestone's Node 26.13.1/npm 12.2.2 checks
passed 187 tests, lint/typecheck/build; [current validation](HANDOFF.md) includes
the later request/stream component. Real Windows OAuth rotation and power-loss behavior remain
unverified. The earlier Windows generated-record report below is not rerun.
The [subsequent v2 consent report](phase3-windows-consent-catalog-passed.json)
passed protected read-back of a fresh real OAuth session, Disconnect preservation
and local token clearing, along with catalog access and revocation. This is
accepted one-run evidence, not proof of actual renewal or desktop behavior.
The separate [native auth report](PHASE3_NATIVE_AUTH.md) now passed the bounded
Obsidian sign-in/cancellation/restore/Connect/sign-out flow. Actual Windows
rotation, multi-process behavior and crash recovery remain unverified; no rerun
of any accepted check is requested.

## Accepted Windows result

The [owner-returned raw report](phase3-windows-store-passed.json) passed at
`2026-11-12T19:32:23.420Z`, Windows/Node v26.13.1/tool 0.3.2. All 15 checks below
are true, including native permissions/replacement and cleanup. The exact marker
was verified and the 1 Learning file was unchanged (0 added/changed/missing).
No real credentials/authentication/OpenAI/model requests occurred. SHA-256:
`ed1d9da939b2b3bbbe284c4e63f3e387d2f58a7be5d288ae8ac095e71e940c94`.
Do not repeat this check. Actual multi-process refresh, OAuth renewal, crash/power-loss
recovery and Obsidian lifecycle remain unverified; live readiness stays blocked.

The owner's initial usage error came from an empty `$vault` variable in a new
PowerShell terminal. Resetting it to the existing test vault allowed this run.
PowerShell variables last only in their current session; no vault update/move or
Node downgrade is required.

## Short new Windows check

Historical reproduction instructions for the completed test; no rerun requested.

Use the same machine and existing local marked test vault, kept closed in
Obsidian. Let OneDrive finish source sync and avoid concurrent source changes on
the second machine. From the existing Phase 3 shared checkout:

```powershell
git pull --ff-only origin phase3/gpt-subscription
if ($LASTEXITCODE -ne 0) { throw 'Update failed; preserve work and stop.' }
if ([string]::IsNullOrWhiteSpace($vault)) {
    $vault = Read-Host 'Full path of your existing local marked disposable test vault'
}
npm.cmd run diagnose:phase3-store -- "$vault"
```

Reuse the existing `$vault` variable. If using a new terminal, set it to the same
full local folder path used for the two passing reports; no folder is being
created or moved. The helper validates the exact marker before running. Use the
configured learning-root name as an optional last argument if not `Learning`.
This needs no Codex path/install, new vault, plugin deployment, login, Source-mode
or clipboard action. Never select or mark a primary vault.

The test creates a fresh owned directory under
`%LOCALAPPDATA%\Tutor\ProtectionProbes\probe-<random>` and generated records only.
It checks native file permissions, encrypted save/reopen, replacement, stale and
competing writer refusal, injected failures before/after rename, scope/tamper
rejection, deletion, stable generated host metadata and cleanup. The two store
instances run in the same test process; this is not a real concurrent Obsidian
or OAuth session test. It never opens existing credential records or modifies
the vault; a bounded before/after Learning comparison verifies preservation.

Send the printed JSON or fixed error. Reports are saved under
`work/phase3-store-<id>.json` without record values, IDs, ciphertext, SIDs or
absolute private paths. Expected: `passed: true`, every `result` boolean true,
`preservation.passed: true`, one unchanged Learning file in the fresh setup, and
zero authentication/OpenAI/model requests. `liveReadiness` must remain `blocked`.
If local policy refuses the helper, return the error; do not run elevated or
weaken execution policy. The accepted result above closes only this exercise.

## Actual checks

Linux Node 24.19.0: lint, strict typecheck, build and **153 tests passed**, with
zero failures/skips. Nine new tests cover private ACL transport, encrypted exact
bytes/reopen/CAS/delete, lease-held callbacks, stale locks, injected replacement
faults, entropy/context binding, unsafe roots/ACLs/aliases/oversize records,
plaintext refusal and captured-context immutability. Full probe fixtures confirm
cleanup and retention after uncertain native cleanup. Tests use explicit fixture
cryptography/access policy; they do not certify Windows DPAPI or ACL behavior.

[The real cloud wrapper](phase3-cloud-store-blocked.json) correctly refuses Linux
with `windows_protection_required`, before store/probe creation or credential use.
It sends no OpenAI/model requests. The owner's primitive report is preserved
byte-for-byte (SHA-256
`87c7d0ba365df4fb22b047e04e29dd0a581c38f947d0c7f3787fd2b299b5b787`).
