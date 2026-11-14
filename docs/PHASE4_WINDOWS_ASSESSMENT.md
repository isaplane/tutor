# Check the new assessment workflow on Windows

**tutor 0.3.19** · November 14, 2026 (America/New_York).
This checks the new assessment/results/correction/settings workflow. It is
**prepared, not yet passed**. Use one fresh statistics lesson in your separate
Phase 4 local test vault, with **at most two explicit assessment requests**.
Prepare its marker before deploying, as below. Keep earlier phase vaults, lessons
and reports intact. No old acceptance command or new auth consent
is needed. If a request fails or has uncertain delivery, stop and keep its records;
do not replay it to finish this checklist.

1. **Update, prepare and deploy.** Close Obsidian, let OneDrive sync and avoid a concurrent
   build on the other PC. In PowerShell in the existing checkout, run
   `git status --short`. If it shows local changes, preserve them and stop the
   update for review. Otherwise:

   ```powershell
   git fetch origin phase4/assessment-mastery
   if ($LASTEXITCODE -ne 0) { throw 'Fetch failed; stop.' }
   git switch phase4/assessment-mastery
   if ($LASTEXITCODE -ne 0) { throw 'Branch switch failed; preserve work and stop.' }
   git pull --ff-only origin phase4/assessment-mastery
   if ($LASTEXITCODE -ne 0) { throw 'Update failed; preserve work and stop.' }
   $tutorVault = 'D:\tutor\test_vaults\phase4'
   node .\tools\phase0\prepare-test-vault.mjs "$tutorVault"
   if ($LASTEXITCODE -ne 0) { throw 'Preparation refused; preserve the folder and use a new empty test folder.' }
   npm.cmd run build
   if ($LASTEXITCODE -ne 0) { throw 'Build failed.' }
   npm.cmd run deploy:test-vault -- "$tutorVault"
   if ($LASTEXITCODE -ne 0) { throw 'Deployment refused; preserve the existing layout.' }
   ```

   Change the example path for the other PC as needed. Prepare a missing or empty
   folder **before opening it in Obsidian**; rerunning preparation on an already
   correctly marked folder preserves its files. If Obsidian already populated an
   unmarked folder, keep it intact and use a new empty folder, such as
   `D:\tutor\test_vaults\phase4-assessment`, then rerun this preparation/deployment
   block with that path. Do not delete files or manually bypass the marker check.

   Open the prepared folder using Obsidian's **Open folder as vault**, enable
   community plugins and **tutor**, then confirm **0.3.19**. A fresh vault gets its
   own settings/writer identity; do not copy an old vault's plugin data. Existing
   marked vaults retain their settings. Never prepare a primary vault.

   Keep the previously updated Node26.13.1/npm12.2.2 installation where available.
   The reported Node24.20.0 is within the supported Node24/26 majors; the missing
   marker error is unrelated to that version. No toolchain reinstall is needed
   to fix this preparation error.

2. **Use the existing personal sign-in on this PC.** In tutor settings choose ChatGPT,
   **Load saved sign-ins**, select the existing sign-in and **Connect** (or
   **Renew if due**, only if due). Choose a visible model and **Confirm credit use
   is off**; keep app credit use off. Saved sign-ins are protected machine-local
   records, separate from vault settings, so a new vault does not require copying
   credentials. Do not run any old diagnostic or sign-out test.

3. **Review an answer.** Run **Start a statistics lesson with selected provider**.
   Starting sends nothing. Write your own answer under **You 1**, leaving the
   headings/markers intact. Before ordinary Submit, run **Assess current answer
   (review before sending)**. Check that the question and answer match exactly.
   Choose the displayed competency, **Variability across repeated samples** for
   the initial same-size-samples question, and the assistance you actually used.
   Opening and choosing should send nothing.

4. **Assess once.** Click **Assess** once. Confirm visible busy feedback, then
   a saved result with criterion levels, cited text and rationale. Progress should
   explain contributions/exclusions and the current rules; one answer need not
   establish reliability. Close the window, then run **Inspect saved assessments
   and progress**. The same result should reopen without another request.

5. **Edit and correct.** Close the window and improve your answer without changing
   the question or markers. Reopen saved results: the original should be excluded
   while its exact old answer remains visible. Choose **Review current answer**,
   review it and explicitly select competency/context/assistance again. Click
   **Assess** once for the second and final request. In the new saved result,
   select the original under **Use this result as a correction**, enter a reason
   and click **Record correction**. Reopen the original from **Saved assessments**:
   it should show the correction and retain its old content. Linking sends nothing.

6. **Change learning rules.** Close the window. In **Settings → tutor → Learning
   rules**, record your current Statistics subject fields, then temporarily set
   Successful answers **4**, Minimum gap **24**, Sessions **2**, Contexts **2**,
   Answers per context **1**, and Successes after a contradiction **2**. **Save
   rules**, reopen the result and check that progress shows these requirements.
   The saved question/answer/grade should be unchanged and no request should run.
   Restore your preferred fields (blank fields inherit defaults) and save again.

7. **Inspect without a connection.** Close the assessment window, then choose
   **Disconnect** in tutor settings. Reopen **Inspect saved assessments and
   progress**, choose the original and click **Recover saved evidence**. Existing
   results/correction should remain available without reconnecting or resending.

8. **Report the outcome.** A short message with the version and which steps passed
   or the first failing step is enough; no JSON collector is required. Include
   only the displayed fixed error/status if blocked. Keep private answers, raw
   streams, credentials and local auth files on your machine.

The `.tutor-phase0-test-vault` filename and its Phase 0 text are the shared legacy
marker required by every phase. They do not mean this is a Phase 0 vault or check.
The preparation helper writes the exact required bytes; deployment checks them
before copying plugin files. An `ENOENT` for that marker means preparation was
missing; the failed deploy did not copy anything.

The generated checks already cover cancellation during preflight/streaming and
owned cleanup; this manual check does not repeat those real-provider requests.
Ordinary teaching Submit remains available after reconnecting, but is not needed
to finish this check. There is no standalone math test. Real grading quality,
long-term retention, other accounts, primary vaults and later phases are outside
this scoped result. [Implementation and limitations](PHASE4_NATIVE_WORKFLOW.md).
