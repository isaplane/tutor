# Accepted Windows native ChatGPT authentication check

Plugin **0.3.3**, November 12, 2026 (America/New_York). The owner completed the
**zero-inference Obsidian check**, and the [returned report](phase3-windows-native-auth-passed.json)
passes all ten recomputed checks. This check and the earlier standalone consent/
catalog, utility, DPAPI, store and older acceptance checks are closed; no rerun is
requested. Live tutoring remains blocked.

## Accepted result

Observed `2026-11-12T23:42:21.591Z` (6:42 p.m. America/New_York), helper Node
**26.13.1**, plugin **0.3.3**, Windows. Obsidian reported its separate embedded
runtime: Node **20.18.2**, Electron **34.2.0**, Chrome **132.0.6834.196**. This does
not change the owner's Node 26.13.1/npm 12.2.2 tooling upgrade.

- Pending sign-in cancelled with `oauth_cancelled`; owned work settled.
- Native sign-in/catalog and explicit model choice succeeded; Disconnect retained
  the ready session and cleared the model choice.
- A different plugin instance in the same marked vault/root explicitly loaded,
  selected and connected, chose a model, then signed out. The final session is
  `signed_out`, access is not ready and remote revocation is `confirmed`.
- Both reports have no active work, cleanup failure, last failure or dropped
  observations. Inference requests are **0** and live readiness remains **blocked**.
- The original **1 Learning file is unchanged**, with **0 changed/missing** and
  **1 added**. The report does not identify the added file; its origin is not inferred.

Original **5,528 bytes**, archived without reformatting; SHA-256:
`1e84e1101d21d8c6353a2707cfb3038bdc1e6f063d2f8edbd80f4c6ed5df3242`.
The reports' final visible-model counts are zero because Disconnect/Sign out clear
the catalogs; the successful model-choice observations establish the tested steps,
not the number or names of models. Actual refresh/rotation was not exercised
(`refreshDue: false`). Account identity continuity, Windows multi-process behavior,
crash recovery, pending-work unload and direct inference remain separate evidence.

The first checkpoint command returned `native_auth_check_refused`. The owner
confirmed copying the shell command after copying the report, replacing the JSON
on the clipboard. The owner then completed the test successfully. This is a
report-transfer issue, not evidence of failed OAuth. The historical instructions
below now prompt for copying the report **after** the command has started.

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
  blocked; native authentication actions never call it. Plugin 0.3.4 subsequently
  added a separate gated [lesson adapter](PHASE3_DIRECT_LESSONS.md).

V3 lessons/v2 context manifests and durable direct-request checkpoints are now
implemented in 0.3.4; real inference remains gated. The preserved v1/v2 lessons and Codex adapter retain
their original behavior/gates. [Included-use controls](PHASE3_INCLUDED_USAGE.md)
are documented for the owner's confirmed personal/100%/credits-off configuration;
this test does not change or ask to reconfirm those settings.

## Historical preparation — no rerun requested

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

## Historical desktop passes — no rerun requested

1. Open that vault in Obsidian and enable/reload **Adaptive Learning Foundation**.
   In its settings, click **Load saved sign-ins**. Select the signed-out registration
   from the accepted check if unambiguous; otherwise use **New sign-in**. Click
   **Sign in**, then return from the opened browser to Obsidian **before approving
   consent** and click **Disconnect**. Close that unused browser tab. This is the
   intentional cancellation check.
2. Click **Sign in** again and complete official browser consent for the personal
   account. On return, choose one visible **ChatGPT model**, then **Disconnect**.
   In the same PowerShell terminal, copy and run this entire block **first**. At
   its waiting prompt, run **Copy ChatGPT authentication report (no inference)**
   in Obsidian and click **Copy report**. Return to PowerShell and press Enter;
   copy nothing else between the report and that Enter:

   ```powershell
   & {
       [void](Read-Host 'Now copy the report in Obsidian, return here and press Enter')
       Get-Clipboard -Raw | npm.cmd run check:phase3-native-auth -- "$vault" --checkpoint "$root" "$baseline"
       if ($LASTEXITCODE -ne 0) { throw 'Checkpoint refused; retain files and return the fixed error.' }
   }
   ```

3. Close/reopen Obsidian (or disable/re-enable this plugin). It must start
   disconnected, with no automatic browser, selected sign-in or model. Click
   **Load saved sign-ins**, explicitly choose the ready registration just used,
   then **Connect**. Choose a model again and click **Sign out**. Copy and run the
   next block first; copy the new Obsidian report only when its prompt is waiting:

   ```powershell
   & {
       [void](Read-Host 'Now copy the new report in Obsidian, return here and press Enter')
       Get-Clipboard -Raw | npm.cmd run check:phase3-native-auth -- "$vault" --after "$root" "$baseline"
   }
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

The unchanged application baseline on Linux Node 26.13.1/npm 12.2.2 is **209
tests**, lint/typecheck/build passed. Report acceptance recomputed the ten checks,
validated consistency/bytes and updated documentation; it did not rerun the suite.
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
renewal, inference or instantaneous cancellation on the remote server. The Windows
check is **accepted within that scope**; no Phase 3 completion or live-inference
gate promotion is claimed.
