# Try study areas and AI outline planning

**Historical tutor 0.5.2 instructions · Windows · Existing marked Phase 5 vault**

**Latest outcome:** after the 0.5.4 follow-up, the owner reports receiving an
outline. Initial generation is accepted by owner report. The subsequent revision
failed output validation; the [0.5.5 revision repair](PHASE5C_REVISION_FAILURE.md)
now supersedes the remaining revision/approval/reopen instructions.
Do not repeat setup, area creation or Suggest outline below.

November 16 owner report: the first **Suggest outline** failed with uncertain
delivery and `planning_provider_failed`. The supplied saved request/output validates
offline, but 0.5.2 discarded the specific failure reason. The cause remains unknown.
The next diagnostic identified a stream-size cap; use the
[0.5.4 follow-up](PHASE5C_PLANNING_LIMITS.md), whose initial request now succeeded
by owner report. Keep both failed requests. Do not restart the creation/check sequence below. It is retained as
the original test record; revision failed separately and approval remains unexercised.

This checks the new brief → AI outline → revision → local approval flow. Detailed
lesson activities are the next milestone. Keep the existing Phase 5 vault and all
previous lessons. No earlier acceptance test, assessment or auth diagnostic is needed.
Stop at the first failure and report its substep and visible message.

1. **Install the update**

   1. Close the Phase 5 vault in Obsidian.
   2. Run `git status --short` in the existing source checkout; stop if it lists changes.
   3. Run `git switch phase5/goals-planner`.
   4. Run `git pull --ff-only origin phase5/goals-planner`.
   5. Run `npm.cmd run build`.
   6. Set `$tutorVault = 'D:\tutor\test_vaults\phase5'` to your existing Phase 5 vault path in PowerShell.
   7. Run `npm.cmd run deploy:test-vault -- "$tutorVault"`.
   8. Open that Phase 5 vault in Obsidian.
   9. Confirm **tutor 0.5.2** is installed.

2. **Ready ChatGPT for planning**

   1. Open **Settings → tutor**.
   2. Choose **ChatGPT** in **Tutor**.
   3. Click **Load saved sign-ins**.
   4. Select your existing personal sign-in.
   5. Click **Connect**.
   6. Choose a model from **ChatGPT model**.
   7. Click **Confirm credit use is off** after checking the existing personal credit-off setting.
   8. Close Settings.

3. **Create a study area**

   1. Run **tutor: New study area** from the command palette.
   2. Enter `Trees for my street` in **Name**.
   3. Enter `I want to understand how to choose suitable street trees, with a practical focus on soil, root space, climate and maintenance. I am a beginner and want to explain the tradeoffs.` in **What would you like to learn?**
   4. Click **Save study area**.
   5. Check that your brief appears without a manual subject/target picker or success statistics.

4. **Review one AI outline**

   1. Click **Suggest outline** once.
   2. Wait for **Review the outline, ask for changes, or approve it**.
   3. Read the proposed sequence and short rationale.
   4. Enter `Make the first unit a comparison of two realistic street sites. Keep the outline short.` in **Changes you would like**.
   5. Click **Ask for changes** once.
   6. Read the revised outline.
   7. Click **Details and saved work** if you want to inspect the suggested goals, skills, practice contexts or two saved requests.
   8. Close that details window if you opened it.

5. **Approve and reopen locally**

   1. Click **Approve outline**.
   2. Check that **Agreed outline** appears.
   3. Close Study areas.
   4. Run **tutor: Study areas**.
   5. Click **Open area** beside **Trees for my street**.
   6. Check that the agreed outline remains available without another planning request.
   7. Check that **Learning → Study Areas** contains your area note and your earlier notes remain available.

6. **Report this new flow**

   1. Tell me the installed version and whether stages 3–5 worked, or the first failing substep and its message.
   2. Tell me whether the default screen feels clear enough for planning a study area.

The two AI buttons above send two separate planning requests. Saving, approving,
opening and inspecting are local actions. Approval creates the reviewed subject,
goals, skills and rules; it does not start a lesson, assess knowledge or claim mastery.
The message that lesson activities are not yet available is expected in this build.
No JSON acceptance report or old Windows rerun is requested.

If the model list expires before a new request, use **Refresh models**, check the
selected model and confirm credit use is off again. Do not repeat an uncertain
request automatically: its saved work is under **Details and saved work**.

Optional sources can be tried separately: **Edit brief → Add sources** accepts the
vault-relative path of a saved Markdown note and an exact unique passage, up to
two passages of 4 KiB each. Only those passages are sent. A source note may be
outside Learning, must be no larger than 256 KiB and must have no unsaved or duplicate
editor buffer. Edited sources need a newly selected passage before a new draft.
This is selected context, not the later document importer.

If no Phase 5 vault exists, use a missing/empty local folder and prepare it once
with `node .\tools\phase0\prepare-test-vault.mjs "$tutorVault"` before deployment.
Do not prepare over a populated unmarked folder or use a primary vault. Keep the
existing shared OneDrive source/plugin arrangement and local settings/auth identities.

[Implementation](PHASE5C_NATIVE_STUDY_AREAS.md) · [Current handoff](HANDOFF.md)
