# Windows: unload during pending ChatGPT sign-in

Plugin **0.3.7** · Accepted November 13, 2026 (America/New_York).
**Passed and closed; do not rerun.** Next: [returning sign-in identity check](PHASE3_NATIVE_IDENTITY.md).

The [original report](phase3-windows-native-unload-passed.json) passes all eleven
source-recomputed checks: pending consent cancelled, one owned listener confirmed
closed, tracked work settled, no exchange checkpoint, a separate fresh instance
with zero automatic authentication, and zero inference. The exact marker and
**2 original Learning files were preserved; 0 changed/missing/added**.

Observed `2026-11-14T01:27:39.834Z` (**November 13, 8:27 p.m. New York**),
helper/plugin0.3.7, helper **Node24.20.0**, embedded **Node20.18.2/Electron34.2.0**,
Chrome132.0.6834.196. Original **5,411 bytes**, SHA256
`ce4bce98e399f97e7bad8eee244c21820cefb5fa80e5c2a8b42e2dd289586fbd`.
Preparation, unload, cleanup and collection are ordered after the file baseline.
The two cleanup timestamps are six milliseconds apart in this run; this is not
a performance guarantee. Preserve the actual runtime and the preferred
Node26.13.1/npm12.2.2 upgrade. This establishes pending-consent disable/re-enable
in one renderer, not full app exit/crash, pending refresh/HTTP, account switching
or live inference. The helper did not authenticate; the plugin started the real
official browser/discovery flow without completing consent. Live readiness stays blocked.

## Historical steps — completed

These commands belong to the accepted 0.3.7 build. Later builds no longer expose
the completed unload commands; the historical collector/evaluator remains pinned.

1. **Update and prepare.** Close Obsidian and let OneDrive finish syncing. Avoid
   concurrent builds on the other PC. In PowerShell in the Tutor checkout, run:

   ```powershell
   git pull --ff-only origin phase3/gpt-subscription
   if ($LASTEXITCODE -ne 0) { throw 'Update failed; preserve work and stop.' }
   $unloadVault = Read-Host 'Full path of the existing marked local test vault'
   $unloadRoot = 'Learning'
   $OutputEncoding = [System.Text.UTF8Encoding]::new($false)
   npm.cmd run build
   if ($LASTEXITCODE -ne 0) { throw 'Build failed.' }
   npm.cmd run deploy:test-vault -- "$unloadVault"
   if ($LASTEXITCODE -ne 0) { throw 'Deployment refused; preserve the existing layout.' }
   npm.cmd run check:phase3-native-unload -- "$unloadVault" --before "$unloadRoot"
   if ($LASTEXITCODE -ne 0) { throw 'Baseline refused; preserve files and stop.' }
   $unloadBaseline = Read-Host 'Paste the printed work/phase3-native-unload-...baseline.json path'
   ```

   Use only the existing marked local test vault. Change `Learning` if that vault
   uses another learning root. Do not create markers or move files to bypass refusal.
   Keep this terminal open.

2. **Start one sign-in.** Open that vault, confirm plugin **0.3.7**, then press
   **Ctrl+P → Sign in to ChatGPT**. Leave saved sign-ins unloaded.

3. **Prepare the unload check.** When the browser opens, return to Obsidian
   **without approving consent**. Run **Ctrl+P → Prepare ChatGPT unload check**.
   Expect **“Unload check ready.”** If sign-in finishes first or preparation
   refuses, note the message, run **Disconnect ChatGPT**, and stop. Do not sign in again.

4. **Disable and re-enable the plugin.** In **Settings → Community plugins**,
   toggle **Adaptive Learning Foundation** off, then on. **Keep Obsidian open.**
   Close the unused browser tab. Leave the re-enabled plugin disconnected; do not
   load sign-ins or start another action.

5. **Start the report collector first.** Copy and run this block in the same
   PowerShell terminal. Leave it waiting:

   ```powershell
   & {
       [void](Read-Host 'Now copy the unload report in Obsidian, return here and press Enter')
       Get-Clipboard -Raw | npm.cmd run check:phase3-native-unload -- "$unloadVault" --after "$unloadRoot" "$unloadBaseline"
   }
   ```

6. **Copy the report last.** In Obsidian run **Ctrl+P → Copy ChatGPT unload report
   (no inference)**, then click **Copy report**. Return to PowerShell and press
   **Enter without copying anything else**. The report command waits at most
   ten seconds for cleanup. On an error, stop and send the displayed message.

7. **Upload the printed `work/phase3-native-unload-….json` file.** Expected:
   `passed: true`, all eleven checks true, zero model requests, and original
   Learning files unchanged. If it fails, retain the files and return the report.

## Optional context

This checks the actual pending-consent path through plugin disable/re-enable:
native cancellation, confirmed loopback listener close, settled tracked work,
no sign-in exchange checkpoint, and no automatic credential restore in the new
plugin instance. The real official browser/discovery flow starts, but you do not
approve consent or request a model. The collector itself never authenticates or
reads the credential store. Included-use settings and the inference gate do not change.

An explicitly prepared, redacted receipt survives in memory in the same Obsidian
window. It contains statuses/counters/runtime metadata, no credentials or callback
URLs, and is not written to plugin settings, browser storage or the vault. Closing
Obsidian loses it; an absent, stale (over fifteen minutes), incomplete or mismatched
receipt cannot pass. The helper checks the exact marker and original selected-root
bytes. Added files are counted separately; other vault paths are not attested.

This is not a process-exit/crash, account-switch, pending-refresh/HTTP or inference
test. Previous consent, native auth, renewal, process-ownership and settings checks
remain closed and do not need repeating. Live tutoring stays gated.
