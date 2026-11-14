# Check the Phase 4 assessment workflow

**tutor 0.3.19 · Windows · Separate Phase 4 test vault · Acceptance pending**

Maximum: **two assessment requests**. Stop on errors or uncommitted checkout changes.

1. **Update the checkout**

   1. Run `git status --short`.
   2. Run `git fetch origin phase4/assessment-mastery`.
   3. Run `git switch phase4/assessment-mastery`.
   4. Run `git pull --ff-only origin phase4/assessment-mastery`.

2. **Prepare and deploy the test vault**

   1. Set `$tutorVault = 'D:\tutor\test_vaults\phase4'` in PowerShell.
   2. Run `node .\tools\phase0\prepare-test-vault.mjs "$tutorVault"`.
   3. Run `npm.cmd run build`.
   4. Run `npm.cmd run deploy:test-vault -- "$tutorVault"`.
   5. Confirm the installed tutor version is **0.3.19**.

3. **Review an answer**

   1. Run **Start a statistics lesson with selected provider**.
   2. Write your answer under **You 1**, without submitting it to the tutor.
   3. Run **Assess current answer (review before sending)**.
   4. Verify the captured text matches your lesson.
   5. Select the displayed competency.
   6. Select **Variability across repeated samples** as the context.
   7. Select the assistance you actually used.

4. **Assess and reopen the result**

   1. Click **Assess** once — request **1 of 2**.
   2. Check that busy feedback appears.
   3. Wait for **Assessment saved**.
   4. Inspect the saved criterion levels, citations and rationale.
   5. Inspect the progress explanation.
   6. Close the assessment window.
   7. Run **Inspect saved assessments and progress**.
   8. Verify the same result reopens without another request.

5. **Reassess an edited answer**

   1. Close the assessment window.
   2. Improve your answer without changing the question or markers.
   3. Run **Inspect saved assessments and progress**.
   4. Verify the original is excluded with its old answer retained.
   5. Click **Review current answer**.
   6. Verify the revised capture.
   7. Select the competency.
   8. Select **Variability across repeated samples**.
   9. Select the assistance used for the revised answer.
   10. Click **Assess** once — request **2 of 2**.
   11. Wait for **Assessment saved**.

6. **Record a correction**

   1. Select the original under **Use this result as a correction**.
   2. Enter a correction reason.
   3. Click **Record correction**.
   4. Select the original under **Saved assessments**.
   5. Verify it shows the correction while retaining its old content.

7. **Check learning rules**

   1. Close the assessment window.
   2. Open **Settings → tutor → Learning rules**.
   3. Select **Statistics**.
   4. Record your current subject overrides.
   5. Set **Successful answers** to **4**.
   6. Set **Minimum gap** to **24** hours.
   7. Set **Sessions** to **2**.
   8. Set **Contexts** to **2**.
   9. Set **Answers per context** to **1**.
   10. Set **Successes after a contradiction** to **2**.
   11. Click **Save rules**.
   12. Close Settings.
   13. Run **Inspect saved assessments and progress**.
   14. Verify progress shows the saved requirements.
   15. Verify the saved assessment is unchanged.

8. **Check recovery while disconnected**

   1. Close the assessment window.
   2. Click **Disconnect** in tutor settings.
   3. Close Settings.
   4. Run **Inspect saved assessments and progress**.
   5. Select the original assessment.
   6. Click **Recover saved evidence**.
   7. Verify the saved correction remains available without reconnecting.

9. **Report the outcome**

   1. Send the version and passing stages, or the first failing substep with its displayed error.

## Notes

- Use your usual Obsidian setup and existing personal ChatGPT connection, with a
  selected model and credit use off, before stage 3.
- Preparation accepts a missing/empty folder or an already marked test vault.
  If it refuses a populated unmarked folder, preserve that folder and use a new
  empty path such as `D:\tutor\test_vaults\phase4-assessment`.
- The legacy `.tutor-phase0-test-vault` marker applies to every phase.
- Each new vault has separate settings; saved sign-ins remain machine-local.
- The rule changes in stage 7 are temporary. Your recorded values can be restored
  afterward; blank subject fields inherit defaults.
- Only the two **Assess** clicks should send requests. Do not retry uncertain
  requests or repeat completed acceptance tests. No JSON report is needed.
- [Implementation and limitations](PHASE4_NATIVE_WORKFLOW.md).
