# Windows: one-request stream diagnostic

**tutor 0.3.12** · November 13, 2026 (America/New_York).
This check captures event diagnostics for the reply failure. It allows **one
model request** using included ChatGPT usage. Keep credit use off and preserve
both failed lessons and their records.

1. **Update and capture the baseline.** Close Obsidian and let OneDrive sync.
   Avoid concurrent builds on the other PC. In PowerShell in your existing checkout:

   ```powershell
   git pull --ff-only origin phase3/gpt-subscription
   if ($LASTEXITCODE -ne 0) { throw 'Update failed; preserve work and stop.' }
   $liveVault = Read-Host 'Full path of the existing marked local test vault'
   $liveRoot = 'Learning'
   $OutputEncoding = [System.Text.UTF8Encoding]::new($false)
   npm.cmd run build
   if ($LASTEXITCODE -ne 0) { throw 'Build failed.' }
   npm.cmd run deploy:test-vault -- "$liveVault"
   if ($LASTEXITCODE -ne 0) { throw 'Deployment refused; preserve the existing layout.' }
   npm.cmd run check:phase3-native-live -- "$liveVault" --before "$liveRoot"
   if ($LASTEXITCODE -ne 0) { throw 'Baseline refused; preserve files and stop.' }
   $liveBaseline = Read-Host 'Paste the printed work/phase3-native-live-...baseline.json path'
   ```

   Keep this terminal open. Use the existing marked local test vault, never a
   primary vault; adjust `Learning` if needed. Keep Node26.13.1/npm12.2.2.

2. **Connect the saved personal sign-in.** Open that vault and confirm **tutor
   0.3.12**. In settings, select **ChatGPT (bounded test)**, then **Load saved
   sign-ins** and your existing personal sign-in. If **Renew if due** is enabled,
   click it once; otherwise click **Connect**. Once connected, choose a visible
   model and click **Confirm credit use is off**. If connection fails, stop and
   send the message; do not wait, repeat sign-in or change credit settings.
   No browser sign-in is required.

3. **Prepare a fresh lesson.** Close settings. Run **Ctrl+P → Prepare live
   tutoring check**. Use the new lesson it opens. Submit soon after Connect and
   finish within 15 minutes; do not return to either failed lesson.

4. **Submit once.** Write a short answer under **You 1**, then run
   **Ctrl+P → Submit lesson answer**. Wait for the completion or error notice.
   Proceed to collection either way. Do not submit again or run the cancellation
   check; this version allows only one request.

5. **Start collection before copying.** In the same PowerShell terminal, run:

   ```powershell
   & {
       [void](Read-Host 'Now finish/copy the report in Obsidian, save the lesson, close Obsidian, then press Enter here')
       Get-Clipboard -Raw | npm.cmd run check:phase3-native-live -- "$liveVault" --after "$liveRoot" "$liveBaseline"
   }
   ```

6. **Finish and upload.** In Obsidian, run **Ctrl+P → Finish live tutoring check
   and copy report**, then click **Copy report**. Close the report, save the lesson
   and close Obsidian. Return to PowerShell and press **Enter without copying
   anything else**. Upload the printed `work/phase3-native-live-….json`.
   To continue in a new chat, attach it with [the continuation prompt](PHASE3_NEXT_CHAT_PROMPT.md).
   **`passed: false` is expected:** full two-request acceptance remains open.
   On a collector refusal, send the fixed message. Keep all files; do not repeat.

## Optional context

The latest report proves that reply text arrived, then an event or output item
hit the capability guard. It did not capture which one; that information cannot
be recovered from the saved reply draft. This version records fixed recognised
event names, rejection stages and counts without exporting reply text, IDs, URLs,
tool arguments or account details. Unknown names become `unknown`.

The parser's accepted events and tool restrictions are unchanged. This is a
diagnostic, not a claim that the failure is fixed. One fresh submission is needed
to capture the missing metadata. The permit checks the same selected personal
sign-in/model, local credit-off review, exact saved input and marked vault. The
collector reads saved files without credentials or network requests.

General tutoring remains gated. The header fix passed this run; completed output,
editor insertion and real cancellation remain unverified. See
[the second-failure analysis](PHASE3_RESPONSES.md#second-native-failure-and-event-diagnostic--0312).
