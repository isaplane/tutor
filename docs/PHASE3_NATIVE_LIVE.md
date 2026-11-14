# Windows: one-request cancellation check

**tutor 0.3.15** · November 14, 2026 (America/New_York).
The 0.3.14 reply completed and was saved correctly; that check is accepted.
Do not repeat it. This checks the remaining local cancellation/recovery behavior
with **one new request**, stopped automatically on its first text. Keep credit
use off. Preserve the successful lesson and all four failed lessons.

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
   0.3.15**. In settings, select **ChatGPT (bounded test)**, then **Load saved
   sign-ins** and your existing personal sign-in. If **Renew if due** is enabled,
   click it once; otherwise click **Connect**. Once connected, choose a visible
   model and click **Confirm credit use is off**. If connection fails, stop and
   send the message; do not wait, repeat sign-in or change credit settings.
   No browser sign-in is required.

3. **Prepare a fresh lesson.** Close settings. Run **Ctrl+P → Prepare live
   cancellation check**. Use the new lesson it opens. Submit soon after Connect
   and finish within 15 minutes; leave all prior lessons untouched.

4. **Submit once.** Write a short answer under **You 1**, then run
   **Ctrl+P → Submit live cancellation check**. Wait for the cancelled or error
   notice. Cancellation is automatic; no manual timing is needed, and no tutor
   reply should be inserted. Proceed to collection either way. Do not submit again.

5. **Start collection before copying.** In the same PowerShell terminal, run:

   ```powershell
   & {
       [void](Read-Host 'Now finish/copy the report in Obsidian, save the lesson, close Obsidian, then press Enter here')
       Get-Clipboard -Raw | npm.cmd run check:phase3-native-live -- "$liveVault" --after "$liveRoot" "$liveBaseline"
   }
   ```

6. **Finish and upload.** In Obsidian, run **Ctrl+P → Finish live cancellation check
   and copy report**, then click **Copy report**. Close the report, save the lesson
   and close Obsidian. Return to PowerShell and press **Enter without copying
   anything else**. Upload the printed `work/phase3-native-live-….json`.
   To continue in a new chat, attach it with [the continuation prompt](PHASE3_NEXT_CHAT_PROMPT.md).
   This separate cancellation check can report **`passed: true`**. Upload either
   result; it does not enable general tutoring or change earlier reports.
   On a collector refusal, send the fixed message. Keep all files; do not repeat.

## Optional context

The [accepted 0.3.14 report](phase3-windows-native-live-completed.json) records one
completed response, 185 accepted events including one metadata event, a saved
validated reply, and all 74 original files unchanged. Its full `passed:false`
remains correct: the original evaluator also requires a second cancelled request.
First-reply compatibility is closed; these instructions do not repeat it.

The new receipt kind is `phase3.native-cancellation-report`; its collector uses
`phase3.native-cancellation-acceptance`. It checks one durably saved request,
first-text local abort, a preserved incomplete draft, no inserted reply, cleanup
and fresh-service recovery refusing a resend. Its pass applies only to that scope.
Historical two-request evaluation stays unchanged; two-turn live continuity is
not inferred by combining separate reports.

The same selected personal sign-in/model, credit-off review, exact pre-HTTP saves,
marked vault, empty selected context and 15-minute memory-only permit apply.
Ordinary Submit also cancels on first text in this prepared lesson; it cannot
bypass the check. No second request or rearming is allowed. Parser, model, safety
and output guards remain unchanged. The collector has no credentials/network.
Local cancellation cannot prove remote stopping or a usage refund. General
tutoring stays blocked pending review. See [accepted evidence and next scope](PHASE3_RESPONSES.md#accepted-first-reply-and-cancellation-only-check--0315).
