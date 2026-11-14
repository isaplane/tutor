# Windows: unload during pending ChatGPT sign-in

Plugin **0.3.7** · Prepared November 13, 2026 (America/New_York).
**New check; not yet run on Windows.** Keep Node **26.13.1/npm 12.2.2**.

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
