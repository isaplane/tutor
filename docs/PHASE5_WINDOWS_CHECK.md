# Check Phase 5 goals and planning

**tutor 0.3.24 · Windows · New Phase 5 vault · Pending owner check**

This check covers the new goal editor, explained plan, explicit choice and local
lesson creation. Use **Mock** for this check; there is no Submit, assessment or
sign-in step. Earlier Windows acceptance stays accepted. Stop at the first error.

1. **Update the checkout**

   1. Run `git status --short` in the existing source checkout. Stop if it lists changes.
   2. Run `git fetch origin phase5/goals-planner`.
   3. Run `git switch --no-track -c phase5/goals-planner FETCH_HEAD` if this local branch is new; otherwise run `git switch phase5/goals-planner`.
   4. Run `git pull --ff-only origin phase5/goals-planner`.

2. **Prepare the Phase 5 vault**

   1. Set `$tutorVault = 'D:\tutor\test_vaults\phase5'` in PowerShell.
   2. Run `node .\tools\phase0\prepare-test-vault.mjs "$tutorVault"`.
   3. Run `npm.cmd run build`.
   4. Run `npm.cmd run deploy:test-vault -- "$tutorVault"`.
   5. Open that folder as a vault in Obsidian.
   6. Enable **tutor** in Community plugins.
   7. Confirm the installed version is **0.3.24**.
   8. Open **Settings → tutor**.
   9. Select **Mock** in **Tutor**.
   10. Close Settings.
   11. Run **tutor: Initialize generic, statistics and language examples**.

3. **Create a goal**

   1. Run **tutor: Plan learning goals**.
   2. Click **New goal**.
   3. Select **Statistics** in **Subject**.
   4. Enter `Explain sampling clearly` in **Name**.
   5. Enter `Explain why repeated samples differ` in **Desired performance**.
   6. Select **Explain sampling variability** in **Add target**.
   7. Click **Add target**.
   8. Click **Save goal**.
   9. Verify the planner selects **Explain sampling clearly** with the intended target.

4. **Inspect and choose an activity**

   1. Click **Refresh plan**.
   2. Inspect the study recommendation, explanation and **0 of 3 independent successes**.
   3. Click **Choose activity**.
   4. Verify **Activity chosen** appears while the planner stays open.

5. **Change the goal and choose again**

   1. Click **Edit goal**.
   2. Set **Priority** to `75`.
   3. Click **Save goal**.
   4. Verify the previous recommendation and choice clear with **Refresh the plan** shown.
   5. Click **Refresh plan**.
   6. Verify the goal shows priority **75**.
   7. Select **Override recommendation** in **Choice**.
   8. Click **Choose activity**.

6. **Open the chosen lesson**

   1. Click **Start chosen lesson** once.
   2. Verify a new **Mock lesson** opens for sampling variability.
   3. Run **tutor: Plan learning goals**.
   4. Select **Explain sampling clearly** in **Goal**.
   5. Click **Refresh plan**.
   6. Verify progress still shows **0 of 3 independent successes**.
   7. Report the installed version and passed stages, or the first failing substep and its message.

Use a new missing/empty local folder if the example path is unavailable. The
preparation helper writes the existing exact disposable marker and refuses a
populated unmarked folder. Preserve earlier phase vaults and local settings/auth
identities; keep the existing shared OneDrive source/plugin arrangement.

Creating a lesson does not establish mastery. This focused UI check does not
certify ChatGPT, grading, source-audit races, retention or performance. Generated
tests cover those new composition boundaries within their stated limits; previous
subscription acceptance is preserved. The original Phase 4 coverage diagnostic,
report-copy behavior and deferred math rendering remain unverified.

[Implementation and limits](PHASE5_NATIVE.md) · [Current handoff](HANDOFF.md)
