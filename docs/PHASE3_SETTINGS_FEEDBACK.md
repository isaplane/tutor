# Windows settings feedback — passed; do not repeat

Plugin **0.3.6** · November 13, 2026 (America/New_York).
The owner reported **“It worked”** for this check and asked to continue Phase 3.
This closes the requested Load/reopen settings feedback check without a JSON
report. It does not attest unexercised cancellation or pending-work unload.
The subsequent [refresh process-ownership check](PHASE3_AUTH_CONCURRENCY.md) also
passed, as has [pending-consent unload](PHASE3_NATIVE_UNLOAD.md).
[Returning identity continuity](PHASE3_NATIVE_IDENTITY.md) also passed. The owner
then reported a separate clipping issue; plugin 0.3.9 fixes it, with a new
[short visual check](PHASE3_SETTINGS_LAYOUT.md). This does not reopen the accepted
feedback check below.

The instructions below are retained as history; **do not rerun them**.
The renewal test also passed. This check only loaded local sign-ins.
Keep Node **26.13.1/npm 12.2.2** and use your existing marked local test vault.

1. **Update the plugin.** Close Obsidian and let OneDrive finish syncing. Avoid
   concurrent builds on the other PC. In PowerShell in your Tutor checkout, run:

   ```powershell
   git pull --ff-only origin phase3/gpt-subscription
   if ($LASTEXITCODE -ne 0) { throw 'Update failed; preserve work and stop.' }
   $feedbackVault = Read-Host 'Full path of the existing marked local test vault'
   npm.cmd run build
   if ($LASTEXITCODE -ne 0) { throw 'Build failed.' }
   npm.cmd run deploy:test-vault -- "$feedbackVault"
   if ($LASTEXITCODE -ne 0) { throw 'Deployment refused; preserve the existing layout.' }
   ```

2. **Open settings.** Open that vault in Obsidian, confirm plugin **0.3.6**, and
   open Tutor settings.

3. **Click Load saved sign-ins once.** The status line should show
   **Loading saved sign-ins…**, then **Saved sign-ins loaded.** The first message
   may be brief; the result should remain visible. If it fails, stop and report
   the displayed message.

4. **Reopen the settings pane.** Close and reopen settings without restarting
   Obsidian. The completed status should still be visible and the Load button
   should be enabled.

5. **Reply with the result.** Say whether the feedback appeared and remained
   visible, or send the displayed error. No JSON report is needed.

## Optional context

The same status line covers other settings actions, including renewal, and stays
visible while scrolling. Pending actions disable conflicting controls; Disconnect
can still cancel provider work. No Sign in, Connect, Renew or model call is
needed for this check. Live tutoring remains gated.
