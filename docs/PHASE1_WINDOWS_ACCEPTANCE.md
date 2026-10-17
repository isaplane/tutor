# Windows Phase 1 acceptance — step by step

**Status: steps 1–9 passed by owner report; all three automated Windows groups passed, with documented deferrals.**
The [saved report](phase1-windows-acceptance.json), observed October 17, 2026 at
4:31 p.m. EDT, completes the requested verification. Its benchmark attachment
is unavailable; no rerun is requested. The remaining guide is retained for
reproduction and does not request more testing from the owner.

Follow this guide on your Windows PC in PowerShell when reproducing the checks.
The cloud `/workspace/tutor` checkout is a different machine;
deploying there does not install the plugin in your Windows Obsidian.
Development can continue in this cloud chat. You do not need to launch a local
Codex session, sign in again or rerun the passed Windows GPT smoke test.

The sequence is: get the Windows checkout ready, prepare the disposable vault,
build/deploy, check normal behavior, run the core benchmark, then generate the
automated acceptance report. Keep this PowerShell window open so its path variables remain available.
Run each code block separately and check its result before continuing.
Clean-baseline expectations assume these fixtures have not already been made
conflicting in an earlier run. If the marked vault contains prior test history or
deliberate conflicts, preserve it and record that context; do not delete evidence
to make a baseline look clean.

## 1. Check the prerequisites

Open PowerShell and run:

```powershell
node --version
npm.cmd --version
git --version
```

Expected: Node starts with `v24.`, and npm/Git print versions. Your previously
tested Node v24.20.0 is suitable. Use `npm.cmd` throughout; this avoids PowerShell
wrapper execution-policy issues. No global Codex installation is needed.
In Obsidian, open **Settings → General** and record the installed app version;
it must be **1.11.4 or newer**. Close Obsidian before the initial deployment.

## 2. Open or obtain the Windows checkout

Use one of the two cases below. `C:\dev\tutor` is an example, not a required
location. If your existing Windows checkout is elsewhere, change that first path.
Choose a folder you can write to and keep the checkout outside the test vault;
these scripts do not require an elevated PowerShell session.

### If you already have a Windows checkout

```powershell
$checkoutPath = 'C:\dev\tutor'
Set-Location -LiteralPath $checkoutPath
git status --short
git branch --show-current
```

If `git status --short` lists local changes, leave them intact and report that
status before updating this checkout. Do not reset, clean, discard or overwrite
them. If the tree is clean, run:

```powershell
git fetch origin
if ($LASTEXITCODE -ne 0) { throw 'Git fetch failed' }
git switch phase1/foundation
if ($LASTEXITCODE -ne 0) { throw 'Could not switch branch; preserve the checkout and report the error' }
git pull --ff-only origin phase1/foundation
if ($LASTEXITCODE -ne 0) { throw 'Fast-forward update failed; do not reset or force-pull' }
```

Git normally creates the local branch from `origin/phase1/foundation` if needed.
If it cannot, and no local branch of that name exists, use
`git switch --track origin/phase1/foundation` instead of the failed switch.

### If you have no Windows checkout yet

Choose an unused destination. Do not clone over an existing directory:

```powershell
$checkoutPath = 'C:\dev\tutor'
if (Test-Path -LiteralPath $checkoutPath) { throw 'Destination already exists; use the existing-checkout instructions' }
New-Item -ItemType Directory -Force -Path (Split-Path $checkoutPath -Parent) | Out-Null
git clone --branch phase1/foundation https://github.com/isaplane/tutor.git $checkoutPath
if ($LASTEXITCODE -ne 0) { throw 'Clone failed' }
Set-Location -LiteralPath $checkoutPath
```

If Git needs GitHub access, complete its normal browser/credential-manager flow
locally. Do not paste credential values into this chat or a vault.

For either case, verify:

```powershell
git branch --show-current
git log -1 --oneline
Get-Item package.json, manifest.json, tools/phase1/deploy.mjs
```

Expected: branch `phase1/foundation`, the foundation files exist, and the latest
commit includes this guide update. Stay in this directory for all npm commands.

## 3. Prepare the disposable vault before resolving its path

The following chooses a sibling of the checkout. For `C:\dev\tutor`, it produces
`C:\dev\tutor-dev-vault-phase0`. If you already have the marked disposable vault
elsewhere, set `$testVault` to that exact directory instead.

```powershell
$testVault = Join-Path (Split-Path $checkoutPath -Parent) 'tutor-dev-vault-phase0'
node tools/phase0/prepare-test-vault.mjs $testVault
if ($LASTEXITCODE -ne 0) { throw 'Disposable vault preparation failed' }
$testVault = (Resolve-Path -LiteralPath $testVault).Path
Get-Item -LiteralPath (Join-Path $testVault '.tutor-phase0-test-vault') -Force
Get-Content -LiteralPath (Join-Path $testVault '.tutor-phase0-test-vault')
```

Expected: `Prepared isolated test vault: ...` and marker text
`Disposable Adaptive Learning Phase 0 vault`. The preparer preserves an existing
marked vault and refuses an arbitrary nonempty unmarked directory. Do not bypass
that refusal or manually add a marker to a primary vault.

## 4. Install, check, prepare fixtures and deploy

Run from `$checkoutPath`, with Obsidian closed:

```powershell
npm.cmd ci --ignore-scripts --no-audit --no-fund
if ($LASTEXITCODE -ne 0) { throw 'Dependency installation failed' }
npm.cmd run check
if ($LASTEXITCODE -ne 0) { throw 'Foundation checks failed; do not deploy this build' }
```

Expected: lint and typecheck pass, **38 tests pass with zero failures or skips**
(32 application cases, two runner path regressions and four acceptance-tool checks), and `dist/main.js`
plus `dist/manifest.json` are built. These are core/mock/tooling checks; they do
not certify your Obsidian runtime.

If an older checkout reports `Could not find 'tests\plugin.test.cjs, ...'`, its
test runner did not handle Windows path separators. The fix is on
`phase1/foundation`: follow step 2's existing-checkout update instructions,
preserving local changes, then rerun `npm.cmd run check` here. This fix does not
change dependencies or require another installation. Continue to deployment
only after the whole check succeeds.

```powershell
npm.cmd run fixtures:test-vault -- $testVault
if ($LASTEXITCODE -ne 0) { throw 'Fixture preparation failed' }
npm.cmd run deploy:test-vault -- $testVault
if ($LASTEXITCODE -ne 0) { throw 'Deployment failed' }
foreach ($requiredFile in @(
  '.obsidian\plugins\adaptive-learning-foundation\main.js',
  '.obsidian\plugins\adaptive-learning-foundation\manifest.json',
  'Learning\Fixtures\generic.json',
  'Learning\Fixtures\statistics.json',
  'Learning\Fixtures\language.json'
)) {
  if (-not (Test-Path -LiteralPath (Join-Path $testVault $requiredFile) -PathType Leaf)) { throw "Missing deployment/fixture file: $requiredFile" }
}
'PASS: plugin and fixture files are present'
```

The block checks the plugin/fixture files for you. The helper also creates
12 definitions and three synthetic session notes on a fresh test vault.
It imports no evidence. An existing altered fixture is preserved and reported,
not overwritten. Deployment does not enable the plugin automatically.

## 5. Open the correct vault and enable the plugin

1. Start Obsidian. Open its vault switcher, choose **Open folder as vault**, and
   select the exact directory printed in `$testVault`. Do not choose the checkout
   or a personal vault. Confirm its file explorer contains `Welcome.md` and `Learning`.
2. Open **Settings → Community plugins**. If Restricted mode is on, use
   **Turn on community plugins** for this disposable vault.
3. Enable **Adaptive Learning Foundation** in the installed-plugin list. This is
   a manually deployed plugin; do not search for it in the community catalog.
4. If it is absent, completely quit Obsidian and reopen this vault. If it is still
   absent, check the two deployment files in step 4 and report the error.
5. Press **Ctrl+P** to open the command palette. Search for `Adaptive Learning
   Foundation` or a command name below. Commands may be prefixed with the plugin name.
6. Run **Inspect storage conflicts and unresolved records**, then close its
   dialog. There is no need to copy or compare its fields; the terminal helper
   later checks the stored data and records the unverified provider gates.

For error reporting, **Ctrl+Shift+I → Console** opens developer tools. Record new
errors during these steps, then close the tools before timing performance.
Enabling the foundation should not prompt for provider login or make a model request.

## 6. Check examples, authored content and session creation

1. With **Ctrl+P**, run **Initialize generic, statistics and language examples**
   twice. Existing definitions are preserved.
2. Press **Ctrl+Shift+F** and paste this vault search:

   ```text
   path:Learning/Competencies "Explain sampling variability"
   ```

   Open the statistics competency. Follow its related-definition links and return
   to the competency afterward. This remains an actual Obsidian navigation check.
3. Use the note's three-dot menu → **Source mode**. If properties still appear as
   form fields, use the properties three-dot menu → **Show source**, or set
   **Settings → Editor → Properties in document → Source**. The editor should show
   the opening `---`, the YAML, the closing `---`, and the note body as text.
4. Insert this immediately after the opening `---`. Keep the `tutor:` block intact:

   ```yaml
   user_note: "Windows preservation check"
   user_meta:
     flag: keep
   # Keep this comment
   ```

   Append `Keep this authored paragraph.` to the body. Press **Ctrl+S**.
5. Run **Inspect active catalog/session record**, then **Esc** to close it. Run the
   example initializer again. In PowerShell, check preservation automatically:

   ```powershell
   npm.cmd run acceptance:test-vault -- $testVault --authored
   if ($LASTEXITCODE -ne 0) { throw 'Authored-content check failed; preserve the note and report the error' }
   ```

6. With the competency active, run **Create a session record for the active domain
   or competency**. In the new session note, choose **Source mode** as above, click
   in the text, press **Ctrl+S**, then **Ctrl+A**, **Ctrl+C**. Copy the complete note,
   including both `---` delimiters. Do not copy from an inspection modal.
7. Run this block in PowerShell. It reads the copied note and checks its schema,
   saved identity and statistics target for you:

   ```powershell
   $previousAcceptanceEncoding = $OutputEncoding
   try {
     $OutputEncoding = [System.Text.UTF8Encoding]::new($false)
     Get-Clipboard -Raw | node tools/phase1/acceptance.mjs $testVault --session-stdin
     if ($LASTEXITCODE -ne 0) { throw 'Session check failed; report the terminal output' }
   } finally {
     $OutputEncoding = $previousAcceptanceEncoding
   }
   ```

No UUID transcription or visual comparison is required. Phase 1 creates storage
records; it does not start a lesson or grade anything. A disk/source check cannot
prove the unsaved-buffer path or an actual Obsidian owned-frontmatter write;
those remain separate unverified checks.

## 7. Import fixtures; let the script check IDs and duplicates

Run this PowerShell block. For each prompt it puts the exact fixture path on your
clipboard. In Obsidian press **Ctrl+P → Import a validated evidence fixture**,
click the **Fixture path** field, press **Ctrl+A**, **Ctrl+V**, click **Import**,
then **Esc** to close the result. Return to PowerShell and press **Enter**.
The sequence imports statistics and language, then repeats both imports.

```powershell
foreach ($fixturePath in @(
  'Learning/Fixtures/statistics.json',
  'Learning/Fixtures/language.json',
  'Learning/Fixtures/statistics.json',
  'Learning/Fixtures/language.json'
)) {
  Set-Clipboard -Value $fixturePath
  Read-Host "Import the clipboard path in Obsidian, close the result, then press Enter here ($fixturePath)" | Out-Null
}
npm.cmd run acceptance:test-vault -- $testVault --audit
if ($LASTEXITCODE -ne 0) { throw 'Fixture verification failed; preserve the data and report the output' }
```

The helper checks unique catalog IDs/references, exactly one stored event for
each fixture, an effective observation with matching session/snapshot IDs, and
unchanged exact response snapshots. It reads `Learning` without binding a writer,
recovering pending writes or saving caches. You do not need to inspect or compare
any modal fields. `effective` is a technical storage status, not a mastery claim.

## 8. Check renames, disabling, restart, caches and export

### Rename, disable and restart

1. In Obsidian, rename the statistics competency to
   `Statistics competency acceptance.md` and its synthetic session to
   `Statistics fixture acceptance.md`. To find the latter, paste this vault search:

   ```text
   path:Learning/Sessions "statistics synthetic storage fixture"
   ```

2. Close open dialogs with **Esc**. Click the **gear icon at the bottom left** to
   open Settings, select **Community plugins**, and turn the foundation off.
   Close Settings. Run **Ctrl+P** and search for the foundation: its commands
   should be absent. Edit a test note, then enable the plugin again using the gear.
   Repeat once if desired. Do not use a settings shortcut through a modal;
   unload while a dialog is open is not exercised here.
3. Completely quit Obsidian with **Alt+F4** and reopen the marked test vault.
   Run **Inspect active catalog/session record** on the renamed synthetic session
   to exercise the live command, then close it. No result transcription is needed.
4. Back in PowerShell, run the comparisons automatically:

   ```powershell
   npm.cmd run acceptance:test-vault -- $testVault --audit
   if ($LASTEXITCODE -ne 0) { throw 'Restart/rename evidence check failed' }
   npm.cmd run acceptance:test-vault -- $testVault --authored
   if ($LASTEXITCODE -ne 0) { throw 'Authored-content preservation check failed' }
   ```

The terminal checks persisted data. Actual UI navigation, enabling/disabling and
absence of visible errors are still observed in Obsidian; no mock or disk check
counts internal listeners in the real app.

### Delete only the derived cache and check its return automatically

Disable the plugin with the gear → **Community plugins** first. Run:

```powershell
$cachePath = Join-Path $testVault 'Learning\Records\Cache'
if (-not (Test-Path -LiteralPath $cachePath -PathType Container)) { throw 'Expected cache folder is missing; report this instead of deleting another folder' }
Remove-Item -LiteralPath $cachePath -Recurse -Force
if (Test-Path -LiteralPath $cachePath) { throw 'Cache removal did not complete' }
```

Re-enable the plugin and run **Rebuild catalog and evidence indexes**. Close its
dialog, then run this block instead of looking for a folder or comparing statuses:

```powershell
npm.cmd run acceptance:test-vault -- $testVault --cache
if ($LASTEXITCODE -ne 0) { throw 'Cache was not recreated; report the output' }
npm.cmd run acceptance:test-vault -- $testVault --audit
if ($LASTEXITCODE -ne 0) { throw 'Evidence changed after cache rebuild' }
```

Keep authoritative `Events`, `Responses`, `Commits`, `Imports`, `Conflicts` and
`Writers` intact. The helper's isolated checks later delete only their own caches.

### Export and reimport without typing filenames

1. In Obsidian open `Statistics fixture acceptance.md` and run **Export validated
   evidence for the active session**. Use the synthetic session, which has evidence,
   rather than the new empty session from step 6.
2. Run this block. It finds and validates the actual exported parts, puts each
   exact vault-relative path on the clipboard in reverse filename order, and
   waits for you to import it through the same dialog used in step 7:

   ```powershell
   $exportPaths = @(node tools/phase1/acceptance.mjs $testVault --exports)
   if ($LASTEXITCODE -ne 0) { throw 'Could not enumerate validated statistics exports' }
   foreach ($fixturePath in $exportPaths) {
     Set-Clipboard -Value $fixturePath
     Read-Host 'In Obsidian: import the clipboard path, close the result, then press Enter here' | Out-Null
   }
   npm.cmd run acceptance:test-vault -- $testVault --audit
   if ($LASTEXITCODE -ne 0) { throw 'Export/reimport verification failed' }
   ```

No placeholder filenames, ID comparisons or accepted/duplicate counts need to be
read from a modal. The terminal fails if the original fixture evidence is missing,
duplicated or no longer technically effective.

## 9. Run the automated Windows core benchmark

Disable the plugin or close Obsidian while generating the large fixtures. From
the checkout run:

```powershell
npm.cmd run benchmark -- $testVault
if ($LASTEXITCODE -ne 0) { throw 'Scale correctness failed; retain the output and report it' }
```

The script checks 10,000/100,000 events, one cold target segment read, zero warm
query reads, and targeted/full replay agreement. It exits nonzero on failure;
you do not need to compare its numbers manually. Its report is
`work\phase1-scale.json`. Each run creates a separate `FoundationBenchmarks`
history in the marked vault; a new run replaces that one report file. No rerun
is requested if you already completed this step successfully.

These measurements are Node core results. They include indexing/replay overhead,
and cumulative peak memory includes fixture generation and full replay. They
are not actual Obsidian startup, memory or responsiveness acceptance.

## 10. Skip the manual performance routine

The owner reported steps 1–9 without issues on October 17, 2026
(America/New_York), then authorized automating or skipping steps 10–12. The
Task Manager readings, stopwatch launches/rebuilds, manual count comparisons and
per-limit decision form are no longer requested. **Do not repeat steps 1–9.**

The owner's `331 MB` observation for the 10,000-event root is retained as a single
reported reading; its memory metric/baseline, repeatability and timing were not
established. It is not a performance acceptance pass. Windows app performance,
responsiveness and numeric limit review remain **unverified/deferred**; limits
remain provisional and enforced. The automated Node benchmark is the available
scale evidence. No additional Windows automation framework is required for this
bounded milestone; real app-launch/UI measurements would need a separate harness.

If you changed **Learning folder** during the old step 10, close any dialog,
click the gear → **Adaptive Learning Foundation**, enter `Learning`, click
**Save**, then open **Community plugins** and turn the plugin off and on. This
restores the ordinary root without moving or deleting benchmark histories.

## 11. Replace the remaining checks with one terminal command

If continuing after the already-completed steps 1–9, update your existing clean
checkout first. Keep local changes intact if Git cannot fast-forward:

```powershell
git pull --ff-only origin phase1/foundation
if ($LASTEXITCODE -ne 0) { throw 'Update failed; preserve local changes and report the error' }
```

No dependency reinstall, plugin redeployment or provider smoke test is needed
for this tooling update. Keep `$testVault` set to the marked disposable vault
from step 3. Avoid imports/edits while this command takes its read-only snapshot:

```powershell
npm.cmd run acceptance:test-vault -- $testVault | Tee-Object -Variable acceptanceOutput
$acceptanceOutput | Set-Clipboard
```

The helper performs all comparisons and prints a JSON report. It:

- Audits the existing statistics/language fixture evidence and rebuilt cache
  without changing anything under `Learning`.
- Creates a fresh `FoundationAcceptance/<run-id>` folder inside the marked vault.
  There it checks duplicate import, reverse-order export/reimport, a fresh ledger
  after cache deletion, authored-content preservation, copied catalog identities,
  conflicting event retention/ineligibility and unknown-schema rejection.
- Leaves deliberate conflict copies/raw rejected data in that separate folder,
  so the ordinary `Learning` baseline stays usable. Repeated runs use new folders.
- Includes the existing Node benchmark report if available and consistent with
  the platform/vault; it does not rerun the benchmark or label it an app measurement.
- Records skipped desktop checks, provisional limits and unverified provider
  terms/authentication lifecycle/isolation explicitly. It calls no provider.

`passed: true` covers the automated checks only. A failure exits nonzero and
appears in the report; preserve the data and paste the output so it can be fixed.
These filesystem/core checks do not claim that a real Obsidian conflict dialog,
Windows write lock/crash, multi-device sync or app responsiveness was exercised.

## 12. Paste the generated output

The command in step 11 already copied its output to your clipboard. Paste it in
chat. There is no hand-filled report or per-limit worksheet. A uniquely named
copy is also saved as `work\phase1-acceptance-<run-id>.json` in the checkout;
earlier reports are preserved.

Steps 1–9 are recorded as **owner-reported pass**, with the modal/shortcut feedback
and the unexercised write/unsaved-buffer paths kept distinct. Skipped work is not
converted into passing evidence. Provider terms, shared authentication lifecycle,
production isolation and real subscription-failure behavior remain unverified.
The Windows GPT smoke test previously passed and must not be rerun for this work.
No Phase 2, live integration or merge is authorized by these acceptance results.
