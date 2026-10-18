# Short Windows Phase 2 interaction check

Phase 2 desktop status: **pending**. Each Windows machine has its own local
disposable test vault; the previously supplied `D:\tutor\test_vaults\phase1`
path belongs to the machine where it was created. Set `$testVault` to the marked
local test vault on the machine currently being tested. The source/plugin files
are shared between the two Windows machines through OneDrive. The cloud vault is
a different machine. Do not
repeat Phase 1 acceptance, benchmarks, performance worksheets or the passed GPT
probe. No modal transcription, ID comparisons or manual report forms are needed.

## 1. Update and deploy

Open PowerShell in your existing shared Windows **checkout folder** containing
`package.json` and `tools/` (File Explorer:
open that folder, type `powershell` in its address bar and press Enter). Close
Obsidian before deploying. Run:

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
if ((git rev-parse HEAD) -ne (git rev-parse origin/phase2/mock-lessons)) { throw 'Local branch has different commits; preserve it and report this message. Do not reset or merge.' }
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

## 2. Two short lessons in Obsidian

Open that disposable vault. If needed, enable **Adaptive Learning Foundation**
under **Settings → Community plugins**. Commands below appear with that prefix
in **Ctrl+P**. Set one temporary hotkey in **Settings → Hotkeys**, searching
**Cancel mock continuation** and assigning an unused combination. This allows
immediate cancellation during the short stream. No other settings change is needed.

1. Run **Start a statistics mock lesson**. Use the note menu **⋮ → Source mode**
   so the HTML markers are visible. Type two lines of your own answer between
   `tutor:answer:…:start` and `tutor:answer:…:end`, leaving both markers on their
   own lines. Immediately run **Submit mock lesson answer**; ordinary typing
   should not start output. Run Submit again; it should reuse the submission.
   A labeled mock continuation appears. Add a paragraph below the lesson and run
   **Pause mock lesson**.
2. Close and reopen Obsidian. Run **Open most recent mock lesson (without
   submitting)**, then **Resume mock lesson**, then **Complete mock lesson**.
   The saved answer, continuation and your paragraph should still be visible.
3. Run **Start a language mock lesson**, use **Source mode**, and type an answer
   between its answer markers. Run **Submit mock lesson answer** and immediately
   press the cancellation hotkey. The notice labels the partial output incomplete.
   Run **Resume mock lesson**, let the continuation finish, then **Complete mock
   lesson**. Remove the temporary hotkey if desired.

If cancellation finishes too late, the final audit will explain that a cancelled
draft is missing; start one more language lesson and cancel promptly. No existing
records need deletion. Editing a submitted answer requires **Submit as new mock
attempt**; ordinary Submit preserves the original snapshot and explains this.

## 3. Generate the desktop data audit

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
**Ctrl+C**. Copy the full note, including `---` YAML and markers. In PowerShell:

```powershell
$clipBytes = [System.Text.Encoding]::UTF8.GetBytes((Get-Clipboard -Raw))
[Convert]::ToBase64String($clipBytes) | node tools/phase2/acceptance.mjs "$testVault" --source-base64
```

Base64 avoids PowerShell's native-pipe text encoding changes. The helper compares
the copied region exactly and does not normalize line endings or trim answers.
The optional copy check is not necessary for the normal saved-data audit and does
not require transcribing modal content. Never paste a primary-vault note here.
