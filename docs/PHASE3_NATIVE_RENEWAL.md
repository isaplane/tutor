# Windows: test one ChatGPT sign-in renewal

Plugin/helper **0.3.5** · Updated November 13, 2026 (America/New_York).
**Passed and closed. Do not repeat these historical steps.** The
[returned report](phase3-windows-native-renewal-passed.json) passes all eight
checks, with zero inference and 2 original files unchanged. The next small
owner check is [settings feedback](PHASE3_SETTINGS_FEEDBACK.md).

Use your existing **marked local test vault**, never a primary vault. Keep
Node **26.13.1/npm 12.2.2**.

**Resume:** If you already clicked Renew, go to step 9; do not renew again.
If a checkpoint is saved but you have not clicked Renew, go to step 8 without
updating or reopening Obsidian. Otherwise, if 0.3.5 is installed, start at step 2.

1. **Update the plugin.** Close Obsidian, let OneDrive finish syncing, and avoid
   building on the other PC. In PowerShell in your existing Tutor checkout, run:

   ```powershell
   git pull --ff-only origin phase3/gpt-subscription
   if ($LASTEXITCODE -ne 0) { throw 'Update failed; preserve work and stop.' }
   $renewalVault = Read-Host 'Full path of this machine’s existing marked local test vault'
   npm.cmd run build
   if ($LASTEXITCODE -ne 0) { throw 'Build failed.' }
   npm.cmd run deploy:test-vault -- "$renewalVault"
   if ($LASTEXITCODE -ne 0) { throw 'Deployment refused; preserve the existing layout.' }
   ```

2. **Select the saved sign-in.** Open Obsidian with plugin **0.3.5** and Tutor
   settings. Click **Load saved sign-ins**, then select your intended saved
   sign-in. If its status is `ready`, do not click Sign in or Connect. Only if it
   is signed out or requires reauthorization, click **Sign in** for that same
   registration and complete browser consent without changing accounts.

3. **Read the renewal time under Session.** You may close Obsidian and PowerShell
   and return at or after that time. No polling is needed. Do not sign out, sign
   in again or change the system clock. If renewal is already due, continue now.

4. **Start the short test.** Close and reopen Obsidian in the same test vault.
   Click **Load saved sign-ins**, select the same registration, then click
   **Load saved sign-ins** again. Continue only if the status is `ready` and
   **Renew if due** is enabled. Otherwise stop and report what you see.

5. **Save a file baseline.** In PowerShell in your Tutor checkout, run this block.
   Use the configured learning folder if it differs from `Learning`. Keep this
   terminal and Obsidian open through step 11, and leave Learning files unchanged.
   Keep any older baseline files; this creates a new one.

   ```powershell
   $renewalVault = Read-Host 'Full path of this machine’s existing marked local test vault'
   $renewalRoot = 'Learning' # Use its configured learning folder if different.
   $OutputEncoding = [System.Text.UTF8Encoding]::new($false)
   npm.cmd run check:phase3-native-renewal -- "$renewalVault" --before "$renewalRoot"
   if ($LASTEXITCODE -ne 0) { throw 'Baseline failed.' }
   $renewalBaseline = Read-Host 'Paste the printed work/phase3-native-renewal-...baseline.json path'
   ```

6. **Start checkpoint collection.** Run this block first. Leave PowerShell
   waiting at its prompt; do not press Enter yet.

   ```powershell
   & {
     [void](Read-Host 'Now copy the authentication report in Obsidian, return here and press Enter')
     Get-Clipboard -Raw | npm.cmd run check:phase3-native-renewal -- "$renewalVault" --checkpoint "$renewalRoot" "$renewalBaseline"
   }
   ```

7. **Copy the first report.** In Obsidian's command palette, run **Copy ChatGPT
   authentication report (no inference)** and click **Copy report**. Return to
   PowerShell and press Enter without copying anything else. Continue only when
   it reports `phase3.native-renewal-checkpoint` with `saved: true`.
   Otherwise stop, keep the files and send the fixed error message.

8. **Click Renew if due once.** Wait for the action to finish. Until step 11,
   do not load sign-ins again, change the sign-in/model, disconnect, sign out,
   close or reload Obsidian. If renewal fails, **do not retry**; continue to
   step 9 to collect the failure report. Never clear a lock.

9. **Start final report collection.** In the same PowerShell window, run this
   block first and leave it waiting:

   ```powershell
   & {
     [void](Read-Host 'Now copy the new authentication report in Obsidian, return here and press Enter')
     Get-Clipboard -Raw | npm.cmd run check:phase3-native-renewal -- "$renewalVault" --after "$renewalRoot" "$renewalBaseline"
   }
   ```

10. **Copy the second report.** In Obsidian's command palette, run **Copy ChatGPT
    authentication report (no inference)** and click **Copy report**. Return to
    PowerShell and press Enter without copying anything else.

11. **Send the result.** Upload the `work/phase3-native-renewal-…json` file named
    after `Report saved:`, even if it reports failure. If no report is produced,
    send only the fixed error message and keep the files. Do not send credentials,
    callback URLs or other clipboard contents. You may now Disconnect or close
    Obsidian; no sign-out is needed.

## Optional context

- **Early Load is safe before the checkpoint.** It does not reset token timing.
  Repeated loads can fill the 32-entry diagnostic history; reopening in step 4
  starts fresh without replacing credentials. After the checkpoint, an extra
  Load invalidates the required report sequence.
- **The displayed time comes from the saved session.** Renewal requires both the
  server's earliest permitted refresh time and access expiry being at most
  60 seconds away. This is not a 60-second wait after login. Expired access can
  still be renewed, so there is no need to catch a one-minute window.
- **Copy the report last.** Copying a command afterward replaces the clipboard
  report. Steps 6–7 and 9–10 avoid that problem.
- **The helper only collects evidence.** It saves files under checkout `work/`,
  compares Learning files and reads the copied redacted reports. The explicit
  Renew action performs authentication and model-catalog access; no model request
  is made. Existing 0.3.4 checkpoint/report pairs remain supported.

The Windows renewal result is accepted and live tutoring stays blocked pending
the remaining separate boundaries. The helper used Node **24.20.0**, an admitted
engine, with plugin/helper **0.3.5**; embedded Node was **20.18.2**. This does not
change the preferred Node26.13.1/npm12.2.2 development toolchain.
No previously passed test needs repeating. Technical details and evidence limits:
[OAuth boundary](PHASE3_OAUTH.md), [validation](TESTING.md),
[remaining readiness gates](PHASE3_READINESS.md).
