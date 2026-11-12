# Native ChatGPT authentication: new Windows check

Plugin **0.3.3**, November 12, 2026 (America/New_York). The next local test is
**zero inference in Obsidian**. The accepted standalone consent/catalog,
utility, DPAPI, store and older acceptance checks stay closed. This check exercises
the newly wired desktop controls and Electron HTTPS path; no lesson is submitted.
Live tutoring remains blocked.

## Implemented boundary

- `SubscriptionControls` opens the protected machine store only after an explicit
  action in the exact marked disposable vault. Plugin construction/load/reload,
  status and note opening never restore credentials, refresh or contact OpenAI.
  Local sign-ins are listed explicitly, selected explicitly and never merged.
- Sign in uses the owned browser/loopback/controller. Connect reads the selected
  ready session and its authenticated catalog. Model selection is explicit and
  clears on Disconnect/reload. Neither selection is written to shared settings.
  Disconnect preserves tokens; Sign out clears only the selected registration's
  tokens and distinguishes confirmed/unconfirmed revocation. Renew refuses before
  the existing natural renewal boundary; there is no early-renewal override.
- Disconnect/unload abort pending consent/catalog work, await owned cleanup and
  discard late factory/results. Cleanup uncertainty prevents reuse. Unknown store
  locks remain intact. The browser itself stays user-owned.
- Electron authentication uses native `node:https`, pinned official URLs, verified
  TLS, no cookies/redirects, identity encoding, a 16 KiB header bound and owned
  backpressure/cancellation. Existing HTTP body/time/JWKS/claim checks still apply.
  Unrequested compression refuses. It does not use renderer fetch or requestUrl.
- A separate internal Responses seam now binds exact bytes to the selected
  registration, a catalog observed within five minutes and the same protected
  revision under one lease. Tokens never leave that seam. No implicit refresh,
  account/model switch or retry occurs. The default inference policy remains
  blocked; this seam is **not called by native auth controls or the lesson engine**.

New v3 lessons/v2 context manifests, durable direct-request checkpoints and real
inference remain unfinished. The preserved v1/v2 lessons and Codex adapter retain
their original behavior/gates. [Included-use controls](PHASE3_INCLUDED_USAGE.md)
are documented for the owner's confirmed personal/100%/credits-off configuration;
this test does not change or ask to reconfirm those settings.

## Prepare on one Windows machine

Keep the existing shared OneDrive source/plugin layout and this machine's own
local marked test vault/settings/authentication. Let sync finish; avoid simultaneous
builds on the other machine. Close Obsidian. In PowerShell in the existing
`phase3/gpt-subscription` checkout, keep Node **26.13.1/npm 12.2.2** and run:

```powershell
git pull --ff-only origin phase3/gpt-subscription
if ($LASTEXITCODE -ne 0) { throw 'Update failed; preserve work and stop.' }
$vault = Read-Host 'Full path of this machine’s existing local marked disposable vault'
$root = 'Learning' # Use its configured learning-folder name if different.
$OutputEncoding = [System.Text.UTF8Encoding]::new($false)
npm.cmd run build
if ($LASTEXITCODE -ne 0) { throw 'Build failed.' }
npm.cmd run deploy:test-vault -- "$vault"
if ($LASTEXITCODE -ne 0) { throw 'Deployment refused; keep the existing layout.' }
npm.cmd run check:phase3-native-auth -- "$vault" --before "$root"
if ($LASTEXITCODE -ne 0) { throw 'Baseline failed.' }
$baseline = Read-Host 'Paste the printed work/phase3-native-auth-...baseline.json path'
```

Deployment checks the exact marker and copies only bundle/manifest. Never create
or alter a marker to admit another vault. The helper stores a private path/hash
baseline under ignored `work/`; it does not read authentication. Keep this terminal
open so `$vault`, `$root` and `$baseline` remain defined. If a destination is refused,
return the fixed error; do not move the vault, copy settings/authentication, weaken
policy or run elevated.

## Two brief desktop passes

1. Open that vault in Obsidian and enable/reload **Adaptive Learning Foundation**.
   In its settings, click **Load saved sign-ins**. Select the signed-out registration
   from the accepted check if unambiguous; otherwise use **New sign-in**. Click
   **Sign in**, then return from the opened browser to Obsidian **before approving
   consent** and click **Disconnect**. Close that unused browser tab. This is the
   intentional cancellation check.
2. Click **Sign in** again and complete official browser consent for the personal
   account. On return, choose one visible **ChatGPT model**, then **Disconnect**.
   Run command **Copy ChatGPT authentication report (no inference)** and click
   **Copy report**. In the same PowerShell terminal:

   ```powershell
   Get-Clipboard | npm.cmd run check:phase3-native-auth -- "$vault" --checkpoint "$root" "$baseline"
   if ($LASTEXITCODE -ne 0) { throw 'Checkpoint refused; retain files and return the fixed error.' }
   ```

3. Close/reopen Obsidian (or disable/re-enable this plugin). It must start
   disconnected, with no automatic browser, selected sign-in or model. Click
   **Load saved sign-ins**, explicitly choose the ready registration just used,
   then **Connect**. Choose a model again and click **Sign out**. Run the same report
   command and **Copy report**, then in PowerShell:

   ```powershell
   Get-Clipboard | npm.cmd run check:phase3-native-auth -- "$vault" --after "$root" "$baseline"
   ```

Return the final `work/phase3-native-auth-<id>.json` report or the fixed error, plus
any unexpected desktop behavior. No source-note capture or screenshots are needed.
Clipboard input must be this redacted report, never a callback URL or credential.
Do not run **Renew if due** for this short check or deliberately exhaust allowance.
If an action fails, stop and return its fixed code; do not repeatedly sign in.

Expected: `passed: true`, all result checks true, `modelRequests: 0`,
`liveReadiness: "blocked"`, and no changed/missing prior Learning files. New local
writer/cache files from plugin initialization are counted separately. Authentication
creates fresh protected tokens outside the vault and clears the selected tokens
at the end; it does not sign out Codex or other registrations.

## Evidence limits and automated validation

Current Linux Node 26.13.1/npm 12.2.2: **209 tests**, lint/typecheck/build pass.
Ten additional cases cover protected revision/catalog binding, private failure
recovery, lease release, native HTTP destination/TLS/header/body cancellation,
explicit controls, late factories, actual fixture loopback cleanup on plugin
unload, and report/clipboard/preservation validation. Report-helper checks use
explicit synthetic Windows metadata; they are not Windows evidence.

The report contains fixed statuses, counts, action outcomes, actual host versions,
a random plugin-instance ID and a vault-path hash; no account/registration IDs,
tokens, callback URLs, selected model names, file paths or learner text. The helper
requires different plugin instances, the same marked vault/root, ordered reports
and explicit control sequences; unknown/private fields refuse. It compares raw
bytes of prior selected-root files. These observations do not prove account identity
continuity, arbitrary other vault paths, Windows multi-process behavior, actual
renewal, inference or instantaneous cancellation on the remote server. The new
Windows result is **pending**; no Phase 3 completion or live-gate promotion is claimed.
