# Windows: one-request event identification

**tutor 0.3.13** · November 14, 2026 (America/New_York).
The 0.3.12 diagnostic is reviewed; do not repeat that version. This updated
capture adds public event names and a fingerprint for remaining unknown names.
It allows **one new model request** using included ChatGPT usage. Keep credit
use off and preserve all three failed lessons and their records. It is not a
compatibility fix; full `passed: false` remains expected.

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
   0.3.13**. In settings, select **ChatGPT (bounded test)**, then **Load saved
   sign-ins** and your existing personal sign-in. If **Renew if due** is enabled,
   click it once; otherwise click **Connect**. Once connected, choose a visible
   model and click **Confirm credit use is off**. If connection fails, stop and
   send the message; do not wait, repeat sign-in or change credit settings.
   No browser sign-in is required.

3. **Prepare a fresh lesson.** Close settings. Run **Ctrl+P → Prepare live
   tutoring check**. Use the new lesson it opens. Submit soon after Connect and
   finish within 15 minutes; do not return to any failed lesson.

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

The reviewed report isolates an unknown event type after 190 accepted events.
The raw name was discarded; it cannot be recovered from the saved reply draft.
This version expands the fixed public-name vocabulary and adds an opaque SHA256
fingerprint for remaining unknown types. It exports no raw unknown name, event
payload, reply text, IDs, URLs, tool arguments or account details. A fingerprint
can be compared with future public candidate names offline, but might not
identify the event. No private draft or raw stream upload is needed.

The parser's accepted events and tool restrictions are unchanged. This is a
diagnostic, not a claim that the failure is fixed. The new capture supplies
metadata the previous version discarded. The permit checks the same selected personal
sign-in/model, local credit-off review, exact saved input and marked vault. The
collector reads saved files without credentials or network requests.

General tutoring remains gated. The header fix passed this run; completed output,
editor insertion and real cancellation remain unverified. See
[the returned diagnostic analysis](PHASE3_RESPONSES.md#returned-unknown-event-diagnostic--0313).
