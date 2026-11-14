# Windows: first live tutoring check

**tutor 0.3.11** · November 13, 2026 (America/New_York).
One new lesson, at most **two model requests** using your included ChatGPT usage.
The second request cancels automatically when text arrives. Keep credit use off.
The first 0.3.10 run failed at a response-header check. This update corrects that
check. **Leave the failed lesson and its records unchanged; use the new lesson
created in step 3.**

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
   0.3.11**. In settings, select **ChatGPT (bounded test)**, then **Load saved
   sign-ins** and your existing personal sign-in. If **Renew if due** is enabled,
   click it once; otherwise click **Connect**. Once connected, choose a visible
   model and click **Confirm credit use is off**. If connection fails, stop and
   send the message; do not wait, repeat sign-in or change credit settings.
   No browser sign-in is required.

3. **Prepare the lesson.** Close settings. Run **Ctrl+P → Prepare live tutoring
   check**. It opens a new statistics lesson without sending a model request.
   Keep Obsidian open and complete the check within **15 minutes**. Make the two
   submissions soon after Connect; the catalog has a separate five-minute limit.

4. **Submit one answer.** Under **You 1**, write a short answer to the question.
   Run **Ctrl+P → Submit lesson answer** while that note is active. Check that
   feedback and a new **You 2** area appear. Run **Submit lesson answer** once
   more before typing anything under You 2; it should report the duplicate.
   If the request fails or You 2 is absent, go straight to step 6; do not resubmit.

5. **Check cancellation.** Write a short answer under **You 2**, then run
   **Ctrl+P → Submit live cancellation check**. Expect an interrupted/cancelled
   response and no second tutor reply. Cancellation is automatic; no timed click
   is needed. Do not use Submit as new attempt.

6. **Start collection before copying.** In the same PowerShell terminal, run:

   ```powershell
   & {
       [void](Read-Host 'Now finish/copy the report in Obsidian, save the lesson, close Obsidian, then press Enter here')
       Get-Clipboard -Raw | npm.cmd run check:phase3-native-live -- "$liveVault" --after "$liveRoot" "$liveBaseline"
   }
   ```

7. **Finish and return the report.** In Obsidian, run **Ctrl+P → Finish live
   tutoring check and copy report**, then click **Copy report**. Close the report,
   save the lesson and close Obsidian. Return to PowerShell and press **Enter
   without copying anything else**. Upload the printed `work/phase3-native-live-….json`
   and say whether the first reply was readable and useful. On refusal, send the
   fixed message. Keep failed reports/files; do not repeat the requests.

## Optional context

The test uses the question, your typed answer and at most one prior turn; it does
not include selected definitions or excerpts. Each request saves its exact input
and manifest before HTTP. **Inspect exact saved GPT request and context manifest**
shows those local records. The local credit confirmation binds your already
confirmed configuration to the selected sign-in; it changes no remote setting.

Finish closes the permit, disconnects and checks recovery with a fresh lesson
service that cannot send. The collector checks the saved lesson, evidence and
original-file preservation without accessing credentials or making requests.
The report excludes account details and learning text. Local cancellation does
not prove remote generation or included-usage consumption stopped immediately.
General live tutoring remains gated until this result is reviewed. See
[the readiness decision](PHASE3_READINESS.md#bounded-live-check-admission--0310)
and [the failed-run analysis](PHASE3_RESPONSES.md#first-native-failure-and-streaming-correction--0311).
