# Short Windows Phase 2 interaction check

The [earlier Windows audit](phase2-windows-acceptance.json) passed the saved lesson,
pause/cancel and preservation checks. The owner has now tried the revised mock
and finds its functionality satisfactory. The [new 0.2.1 report](phase2-windows-dialog-acceptance.json)
failed an exact-input comparison. The returned diagnostic identifies a legacy
multi-attempt lesson; a matching audit bug is reproduced and fixed.
**Only the corrected read-only audit below is
requested**; do not repeat the interaction checklist, completed baseline, Phase 1,
benchmarks, waived performance checks or GPT smoke test. Earlier actions remain
below as historical reproduction instructions.

Each Windows machine has its own marked local disposable vault. Keep `$testVault`
set to this machine's vault path. The source/plugin files are shared through
OneDrive; no new clone is needed. Update/build on one machine and let source files
finish syncing before using the other. Deployed settings/writer IDs and learning
records remain with each local vault. OneDrive sync/lock behavior is unverified.

## Current status and one read-only diagnostic

The [returned v1 diagnostic](phase2-windows-audit-diagnostic.json), observed at
`2026-10-18T01:47:06.859Z`, still fails and identifies completed legacy session
`e1195744-37e5-4016-bc50-82e9cbda491e` (three attempts in the earlier passing report).
The exercise is unchanged; the answer differs beyond line endings. This is an
older marker lesson, not proof that the new dialog lesson failed. The diagnostic
does not say whether its snapshot is the latest attempt.

A valid three-attempt reproduction exposed an audit bug: legacy attempts share
one mutable answer region, so every historical snapshot cannot match its current
text. The corrected helper (`auditDiagnosticVersion: 2`) validates historical
snapshots/submission events, explicit successor lineage and saved tutor output;
it compares the current answer exactly to the latest applicable snapshot. Dialog
answers retain their separate-region comparisons. Reports count historical legacy
attempts/input differences; a genuine mismatch also identifies whether it is the
current attempt. No answer text is printed and no vault files are changed. Keep
all original reports; this fix still needs confirmation on the actual Windows data.

Let Obsidian finish saving, then close it. In the shared checkout on the Windows
machine whose local vault produced the failure, keep `$testVault` set to that
vault and run:

```powershell
if ((git branch --show-current) -ne 'phase2/mock-lessons') { throw 'Use the existing phase2/mock-lessons branch' }
if (git status --porcelain) { throw 'Preserve local source changes before updating' }
git pull --ff-only origin phase2/mock-lessons
if ($LASTEXITCODE -ne 0) { throw 'Update failed; preserve the checkout' }
if (-not $testVault) { throw 'Set $testVault to the same local disposable vault that produced the failed report' }
npm.cmd run acceptance:phase2 -- "$testVault" --audit
```

Share the resulting JSON; it should identify `auditDiagnosticVersion: 2`. The
terminal prints its unique report path. No build, plugin deployment or new lesson
is needed. If the reproduced history issue is the only discrepancy, this will
pass; any remaining failure retains its specific diagnostic. Do not
edit snapshots, resubmit a completed lesson, delete old lessons or normalize note
text to force a passing audit. If source is subsequently needed, use the Source
mode/clipboard procedure below for the identified note; no modal transcription.

## Targeted 0.2.1 follow-up after the passing report

Historical reproduction only; the owner has already tried this flow. See the
current diagnostic above before doing any more Windows work.

Close Obsidian. From the shared source checkout, with `$testVault` still set to
this machine's existing marked vault, run:

```powershell
if ((git branch --show-current) -ne 'phase2/mock-lessons') { throw 'Use the phase2/mock-lessons branch first' }
if (git status --porcelain) { throw 'Preserve local changes before updating' }
git pull --ff-only origin phase2/mock-lessons
if ($LASTEXITCODE -ne 0) { throw 'Update failed; preserve local work and report the error' }
if (-not $testVault) { throw 'Set $testVault to this machine’s existing local disposable vault path' }
npm.cmd run build
if ($LASTEXITCODE -ne 0) { throw 'Build failed' }
npm.cmd run deploy:test-vault -- "$testVault"
if ($LASTEXITCODE -ne 0) { throw 'Deployment or exact marker validation failed' }
```

In Obsidian, open the same local vault and **start a new statistics mock lesson**.
Existing lessons retain their earlier format so authored history is preserved.

1. Write under **You 1** as ordinary Markdown, for example `My mean is $\bar{x}$.`
   In Live Preview or Reading view, math should render normally. Keep the Tutor/
   You headings and `Your notes` heading intact; no HTML tags need editing.
2. Run **Submit mock lesson answer**. The notice shows thinking/replying status,
   with no tutor answer text. The note gets a labeled reply to **You 1**, the next
   question and **You 2**. Run Submit once more before typing there: it explains
   that the previous answer was already submitted.
3. Write under **You 2**, submit, then run **Complete mock lesson** after the reply.
   The two replies should visibly identify their respective answers. No further
   pause/restart/cancellation routine is requested for this layout follow-up.

Wait for saving, close Obsidian, then generate the read-only data audit:

```powershell
npm.cmd run acceptance:phase2 -- "$testVault" --audit
```

Share its JSON and whether the math/layout/status behaved as described. Counts,
IDs, prior answers and output links are checked automatically. The existing
statistics/language/pause/cancel histories satisfy the earlier baseline checks;
there is no requirement to redo those completed lessons.

## Baseline reproduction: 1. Update and deploy

Open PowerShell in your existing shared Windows **checkout folder** containing
`package.json` and `tools/` (File Explorer:
open that folder, type `powershell` in its address bar and press Enter). Close
Obsidian before deploying.

No new clone is required just because you changed Windows machines. Update the
shared source on one machine and let OneDrive finish syncing before using it on
the other. Deployment copies only `main.js` and `manifest.json` into that machine's
local vault; settings, writer identity and learning records remain local. Keep
each vault's plugin `data.json` with its own vault rather than copying it between
machines. This describes the deployment layout, not verified OneDrive behavior.

If npm reports **Missing script: acceptance:phase2**, first run this read-only
block from the shared source folder and share its output:

```powershell
Get-Location
git status --short --branch
npm.cmd pkg get version "scripts.acceptance:phase2"
```

That error means the package npm found lacks the Phase 2 script. An older branch,
another source folder or files that have not synced are possibilities; the error
does not identify the cause. Do not recreate a vault or reinstall dependencies
to diagnose a missing package script.

Once the checkout is confirmed, continue below. Change the `$testVault` assignment
if this machine's local disposable vault uses another path:

```powershell
git rev-parse --show-toplevel
if ($LASTEXITCODE -ne 0) { throw 'Open PowerShell in the existing tutor checkout' }
if (git status --porcelain) { throw 'Preserve local changes; stop before switching branches' }
git fetch origin refs/heads/phase2/mock-lessons:refs/remotes/origin/phase2/mock-lessons
if ($LASTEXITCODE -ne 0) { throw 'Fetch failed' }
git show-ref --verify --quiet refs/heads/phase2/mock-lessons
if ($LASTEXITCODE -eq 0) { git switch phase2/mock-lessons } else { git switch --track origin/phase2/mock-lessons }
if ($LASTEXITCODE -ne 0) { throw 'Branch switch failed; preserve the checkout' }
git pull --ff-only origin phase2/mock-lessons
if ($LASTEXITCODE -ne 0) { throw 'Fast-forward update failed; preserve the checkout' }
$testVault = 'D:\tutor\test_vaults\phase1'
node --input-type=module -e "import { markedVault } from './tools/phase1/disposable.mjs'; await markedVault(process.argv[1]); console.log('Exact disposable marker PASS');" "$testVault"
if ($LASTEXITCODE -ne 0) { throw 'Vault marker validation failed; do not create or change its marker' }
npm.cmd ci --ignore-scripts --no-audit --no-fund
if ($LASTEXITCODE -ne 0) { throw 'Dependency install failed' }
npm.cmd run check
if ($LASTEXITCODE -ne 0) { throw 'Checks failed' }
npm.cmd run deploy:test-vault -- "$testVault"
if ($LASTEXITCODE -ne 0) { throw 'Deployment failed' }
npm.cmd run acceptance:phase2 -- "$testVault"
if ($LASTEXITCODE -ne 0) { throw 'Automated Phase 2 acceptance failed' }
```

The command without `--audit` runs isolated automated checks **before** section 2's
Obsidian actions. The command with `--audit` runs **after** those actions, in
section 3, and checks the saved lesson results.

The helper validates the existing exact marker, including its LF line ending;
it never creates one. The terminal prints a unique `work/phase2-acceptance-*.json`
report path. Its isolated filesystem checks do not substitute for the actions below.

## Baseline reproduction: 2. Two short lessons in Obsidian

Open that disposable vault. If needed, enable **Adaptive Learning Foundation**
under **Settings → Community plugins**. Commands below appear with that prefix
in **Ctrl+P**. Set one temporary hotkey in **Settings → Hotkeys**, searching
**Cancel mock continuation** and assigning an unused combination. This allows
immediate cancellation during the short stream. No other settings change is needed.

1. Run **Start a statistics mock lesson**. Write two lines below **You 1**,
   keeping its heading and **Your notes** intact. Immediately run **Submit mock lesson answer**; ordinary typing
   should not start output. Run Submit again; it should reuse the submission.
   A labeled tutor reply and the next question/response area appear. Add a paragraph below the lesson and run
   **Pause mock lesson**.
2. Close and reopen Obsidian. Run **Open most recent mock lesson (without
   submitting)**, then **Resume mock lesson**, then **Complete mock lesson**.
   The saved answer, continuation and your paragraph should still be visible.
3. Run **Start a language mock lesson** and write below **You 1**. Run **Submit mock lesson answer** and immediately
   press the cancellation hotkey. The notice labels the partial output incomplete.
   Run **Resume mock lesson**, let the continuation finish, then **Complete mock
   lesson**. Remove the temporary hotkey if desired.

If cancellation finishes too late, the final audit will explain that a cancelled
draft is missing; start one more language lesson and cancel promptly. No existing
records need deletion. In new dialogs, continue under the latest **You** heading; ordinary Submit
creates that next response explicitly. Earlier marker-based lessons retain
**Submit as new mock attempt** for changed answers. Editing earlier responses
preserves their original snapshots and appends invalidation.

## Baseline reproduction: 3. Generate the desktop data audit

Wait for Obsidian to save, close it, then run in the same PowerShell window:

```powershell
npm.cmd run acceptance:phase2 -- "$testVault" --audit
if ($LASTEXITCODE -ne 0) { throw 'Read the reported assertion; existing records were left unchanged' }
```

This compares IDs, submissions, snapshots, exact content, output markers, pause/
cancel history and completion automatically. Share its printed JSON or saved
report with the chat. A failed check is evidence to inspect, not a request to
delete histories. Actual Windows locks/sync, provider gates and performance
remain unverified; the report does not claim otherwise.

If an exact active-buffer comparison is needed for a reported issue, open the
lesson, select **⋮ → Source mode**, click in the editor, press **Ctrl+A**, then
**Ctrl+C**. Copy the full note, including `---` YAML and all dialog headings (or legacy markers). In PowerShell:

```powershell
$clipBytes = [System.Text.Encoding]::UTF8.GetBytes((Get-Clipboard -Raw))
[Convert]::ToBase64String($clipBytes) | node tools/phase2/acceptance.mjs "$testVault" --source-base64
```

Base64 avoids PowerShell's native-pipe text encoding changes. The helper compares
the copied region exactly and does not normalize line endings or trim answers.
The optional copy check is not necessary for the normal saved-data audit and does
not require transcribing modal content. Never paste a primary-vault note here.
