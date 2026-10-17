# Windows Phase 1 acceptance — step by step

**Status: Windows acceptance is pending.** Follow this guide on your Windows PC
in PowerShell. The cloud `/workspace/tutor` checkout is a different machine;
deploying there does not install the plugin in your Windows Obsidian.
Development can continue in this cloud chat. You do not need to launch a local
Codex session, sign in again or rerun the passed Windows GPT smoke test.

The sequence is: get the Windows checkout ready, prepare the disposable vault,
build/deploy, check normal behavior, measure performance, then deliberately test
conflicts. Keep this PowerShell window open so its path variables remain available.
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

Expected: lint and typecheck pass, **34 tests pass with zero failures or skips**
(32 application cases and two test-runner path regressions), and `dist/main.js`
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
Get-ChildItem -LiteralPath (Join-Path $testVault '.obsidian\plugins\adaptive-learning-foundation') -Force
Get-ChildItem -LiteralPath (Join-Path $testVault 'Learning\Fixtures')
```

Expected: the plugin folder contains `main.js` and `manifest.json`; `Learning\Fixtures`
contains `generic.json`, `statistics.json` and `language.json`. The helper also
creates 12 definitions and three synthetic session notes on a fresh test vault.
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
6. Run **Inspect storage conflicts and unresolved records**. On a fresh vault,
   expect empty `catalog`/`records` lists and issue totals of zero. The provider
   terms, authentication lifecycle and isolation fields should say `unverified`.

For error reporting, **Ctrl+Shift+I → Console** opens developer tools. Record new
errors during these steps, then close the tools before timing performance.
Enabling the foundation should not prompt for provider login or make a model request.

## 6. Check examples, authored content and session creation

1. With **Ctrl+P**, run **Initialize generic, statistics and language examples**
   twice. Since step 4 prepared the definitions, expect `Created 0 example
   definitions` on both runs. Existing notes should remain unchanged.
2. Press **Ctrl+Shift+F** for vault search and search:

   ```text
   path:Learning/Competencies "Explain sampling variability"
   ```

   Open the matching statistics competency. Filenames are UUIDs; the human-readable
   name is in the note. Follow its related-definition links, and confirm they open
   the intended concept/domain/goal notes.
3. Return to that competency. Use the note's three-dot menu to choose **Source mode**
   (or search `source mode` in the command palette). Add these unrelated properties
   immediately after the first `---`, keeping the existing `tutor:` block intact:

   ```yaml
   user_note: "Windows preservation check"
   user_meta:
     flag: keep
   # Keep this comment
   ```

   Add `Keep this authored paragraph.` at the end of the body. Do not change any
   `tutor.id`, reference IDs or application-owned definition fields.
4. While the note is still active, immediately run **Inspect active catalog/session
   record**, close the dialog with **Esc**, and run the example initializer again.
   Confirm your paragraph, YAML values and comment remain. This checks reading an
   active buffer and preservation across commands; if Obsidian autosaved before
   inspection, record that unsaved-buffer behavior was not directly observed.
5. With the competency active, run **Create a session record for the active domain
   or competency**. A new session note should open. Run **Inspect active catalog/session
   record**, and record `entity.id` and its `targetCompetencyIds`.

Expected: the session ID is a UUID and its target matches the competency. On a
fresh vault there is no evidence yet. Inspection summarizes the target across
sessions, so a reused vault may show older observations: check each `sessionId`.
Phase 1 does not start a lesson or grade anything. The adapter's owned-frontmatter
update has no public command in this phase; its Windows write path remains
unexercised by this manual procedure.

## 7. Import statistics/language fixtures and check deduplication

The synthetic fixture sessions are different from the new session you just
created. To identify their note filenames and evidence IDs, run in PowerShell:

```powershell
$statsFixture = Get-Content -LiteralPath (Join-Path $testVault 'Learning\Fixtures\statistics.json') -Raw | ConvertFrom-Json
$languageFixture = Get-Content -LiteralPath (Join-Path $testVault 'Learning\Fixtures\language.json') -Raw | ConvertFrom-Json
$statsFixture.events[0] | Select-Object id, sessionId, competencyId
$statsFixture.snapshots[0] | Select-Object id
$languageFixture.events[0] | Select-Object id, sessionId, competencyId
```

1. In Obsidian, run **Import a validated evidence fixture**. Enter
   `Learning/Fixtures/statistics.json` in **Fixture path**, using the vault-relative
   path with forward slashes, then click **Import**. Do not enter a `C:\...` path.
2. On the first import into a fresh vault, expect one ID in `accepted` and empty
   `duplicates`/`conflicts`. If previously imported, `duplicates` is expected instead.
3. Repeat for `Learning/Fixtures/language.json`.
4. Search `path:Learning/Sessions "statistics synthetic storage fixture"`, open
   that note, and run **Inspect active catalog/session record**. Repeat with
   `language synthetic storage fixture` for language.
5. Expect one observation per synthetic session: its `eventId` matches the printed
   fixture ID, `status` is `effective`, and `source.snapshotId` matches its snapshot.
   Here `effective` means technically applicable evidence, not mastery or a grade
   produced by the application.
6. Import both original fixture files again. Expect zero accepted IDs, one duplicate
   per fixture and no conflict. Inspect again: the observation should appear once.

For a file-level duplicate check, record this number before and after reimporting
the statistics fixture. On this fixture it should stay at `1`:

```powershell
$eventFiles = Get-ChildItem -LiteralPath (Join-Path $testVault 'Learning\Records\Events') -Recurse -File -Filter *.jsonl
$statsEventId = $statsFixture.events[0].id
@($eventFiles | Select-String -SimpleMatch -Pattern $statsEventId).Count
```

The exact snapshot file is `Learning\Records\Responses\<snapshot-id>.json`.
Reimports should preserve its text/hash. Do not edit that authoritative file.

## 8. Check renames, disabling, restart, caches and export

### Renames

1. Open the statistics competency and use Obsidian's file-explorer **Rename** action
   to name it `Statistics competency acceptance.md`.
2. Rename the statistics synthetic session to `Statistics fixture acceptance.md`.
3. Inspect both again. The original IDs and the synthetic session's observation
   should remain unchanged. Record any broken related-definition link separately.
4. Confirm your authored paragraph/properties/comment from step 6 remain intact.

### Disable and restart

1. Open the storage-inspection dialog. Try **Ctrl+,** to open Settings, then disable
   the plugin under **Community plugins**. If the shortcut is blocked, close the
   dialog with **Esc** first; record that unload with an open dialog was not exercised.
2. Close Settings. No owned dialog should remain. **Ctrl+P** should no longer list
   the foundation's commands. Edit a test note; expect no foundation reaction.
3. Re-enable the plugin. Inspect the renamed session and confirm the same IDs and
   single observation. Repeat the disable/enable cycle once and look for duplicate
   notices, unexpected dialogs or new console errors. UI checks show observed
   behavior; they do not directly count internal listeners.
4. Completely quit Obsidian with **Alt+F4**, then reopen the same test vault. Inspect
   the renamed session again; the persisted evidence should still be present.

### Delete only the derived cache

Disable the plugin first. In the same PowerShell window, remove only this path:

```powershell
$cachePath = Join-Path $testVault 'Learning\Records\Cache'
Get-Item -LiteralPath $cachePath
Remove-Item -LiteralPath $cachePath -Recurse -Force
```

Re-enable the plugin and run **Rebuild catalog and evidence indexes**. Expect
the same observation/status and a recreated `Cache` folder. Keep `Events`,
`Responses`, `Commits`, `Imports`, `Conflicts` and `Writers` intact.

### Export and reimport

1. Open `Statistics fixture acceptance.md` and run **Export validated evidence for
   the active session**. Do not use the empty session created in step 6 for this check.
2. Find the exported filenames from PowerShell:

   ```powershell
   Get-ChildItem -LiteralPath (Join-Path $testVault 'Learning\Records\Exports') -File | Select-Object Name
   ```

3. Import each exported part through the fixture dialog with a path such as
   `Learning/Records/Exports/<actual-filename>.json`. Expect duplicates and the
   same single observation. If there are several parts, import all, in reverse
   filename order, then inspect again.

## 9. Run and read the Windows core benchmark

Do this before deliberately introducing conflicts. Disable the plugin or close
Obsidian while generating the larger fixtures. Run from `$checkoutPath`:

```powershell
npm.cmd run benchmark -- $testVault
if ($LASTEXITCODE -ne 0) { throw 'Scale correctness failed; retain the output and report it' }
$benchmarkReport = Get-Content -LiteralPath 'work\phase1-scale.json' -Raw | ConvertFrom-Json
$benchmarkReport | Select-Object platform, arch, node, observedAt, limitsStatus
$benchmarkReport.fixtures | Format-Table events, targets, coldStartupMs, warmStartupMs, targetedMs, warmTargetedMs, targetedSegmentReads, fullIncrementalAgreement
```

Expected: `platform` is `win32`; there are fixtures with 10,000/100,000 events and
100/1,000 targets; both have `targetedSegmentReads = 1` and
`fullIncrementalAgreement = True`. The script also asserts zero file reads for
the warm query; failure makes the command exit nonzero. Do not treat an existing
older report as a result of a failed new run.

The current report is `<checkout>\work\phase1-scale.json`. Save it under an unused
name before another benchmark run, because the next run replaces this report.
Each run creates a separate `FoundationBenchmarks/<run-id>/...` history inside
the test vault, without replacing earlier fixture histories.

| Report field | Meaning |
| --- | --- |
| `coldStartupMs` / `warmStartupMs` | First and second ledger initialization in this Node run; excludes catalog generation/loading |
| `targetedMs` / `warmTargetedMs` | First full target projection and cached recent query; this fixture has 100 observations per target |
| `fullReplayMs` | Explicit whole-ledger replay, not an ordinary query |
| `heapBeforeBytes` / `heapAfterBytes` | Node heap observations around indexing/replay; not an isolated plugin measurement |
| `rssAfterBytes` / `peakRssBytes` | Process memory and cumulative peak, including generation/full replay/a second index; divide by 1,048,576 for MiB |
| `root` | Vault-relative fixture folder to use for the Obsidian checks below |

`limitsStatus` remains provisional after a successful run. These Node results
are separate from actual Obsidian application timings and memory.

## 10. Measure the same histories in Obsidian and review limits

Get the exact fixture roots:

```powershell
$benchmarkReport.fixtures | Select-Object events, root
```

Repeat the following for the 10,000-event root, then the 100,000-event root. Copy
the complete `root` value, for example `FoundationBenchmarks/<run-id>/Events10000`;
keep its forward slashes and do not prepend the Windows vault path.

1. Open the test vault. With the plugin enabled, open **Settings → Adaptive Learning
   Foundation → Learning folder**. Paste the chosen `root`, click **Save**, then
   toggle the plugin **off and on** under Community plugins. Saving alone does not
   switch the live repository, and no records are moved.
2. Run **Inspect storage conflicts and unresolved records**. Expect zero catalog/
   record issues for this generated history. Close its dialog and developer tools.
3. Open Windows **Task Manager → Processes**, expand the Obsidian group if needed,
   and record its displayed Memory value. Keep the same view/unit for all samples
   and avoid having other Obsidian vault windows open. Do not mix this application
   memory value with Node's `peakRssBytes`.
4. Record a disabled baseline: turn the plugin off, wait about five seconds, and
   note Obsidian memory. Turn it on while timing from the toggle until its command
   **Inspect storage conflicts and unresolved records** can open the status dialog.
   Record this approximate enable-to-ready time and memory after another five seconds.
5. Completely quit Obsidian. Reopen this test vault while timing from launch until
   that status command succeeds. Record this as **first observed app launch**.
   Quit and reopen once more, using the same endpoint, and record **repeat app launch**.
   These are manual wall-clock samples, including app/vault overhead; they are not
   guaranteed operating-system cold-cache measurements or the benchmark's startup fields.
6. In vault search, use `path:FoundationBenchmarks "Scale ability 0"`. There may be
   matches from multiple runs/sizes: choose the note whose full path begins with
   the current `root` and ends in `Catalog/<uuid>.md`. Its `tutor.kind` is `competency`.
7. Time **Inspect active catalog/session record** from selecting the command until
   its dialog appears. Close and repeat twice. Record all three values. Expect a
   recent window of 50 technically effective observations for this scale ability.
8. Time **Rebuild catalog and evidence indexes** until its status dialog appears.
   During that rebuild, try typing a short sentence in a test note and switching
   tabs. Record noticeable input freezes or delays. Verify the same evidence after
   the rebuild, then remove only your temporary typed sentence if desired.
9. When both sizes are finished, set **Learning folder** back to `Learning`, click
   **Save**, and toggle the plugin off/on. Confirm the renamed statistics fixture
   session is again discoverable and its evidence is unchanged.

Review the numbers against [the enforced limits](PHASE1_FOUNDATION.md#replay-indexes-and-bounds).
That table is the source of current values: 32 KiB events, 128 KiB snapshots,
1 MiB/256-event segments, 2 MiB fixtures/derived shards, a 50-observation default
window and 16 memory projection entries, among the other listed bounds.

Record each limit decision as **keep**, **needs adjustment**, or **not yet reviewed**,
with the measured reason. Also record what startup/inspection/rebuild delay and
memory growth you find acceptable on this PC; no numeric latency/memory threshold
has already been agreed. A benchmark exit code of zero proves its assertions,
not that the Windows limits/performance have been accepted. Do not edit the
constants ad hoc to make a test pass; report needed changes for a checked Phase 1 fix.

## 11. Run the deliberate conflict/rejection checks last

These checks intentionally leave diagnostics in the test vault. Perform them
after the positive checks and measurements, so they do not contaminate that baseline.

### Copied catalog ID

1. In Windows File Explorer, open `$testVault\Learning\Competencies` and copy
   `Statistics competency acceptance.md` to a new unused filename in that folder.
   Keep the copied `tutor.id` intact. Do not overwrite an existing note.
2. In Obsidian, run **Rebuild catalog and evidence indexes**. Expect a
   `catalog_id_conflict` diagnostic mentioning the two paths. Inspecting either
   note by the copied identity should fail rather than choose a winner.
3. Confirm both files still contain your authored body/properties. Remove only
   the deliberately created copy, rebuild, and confirm the original resolves again.

### Conflicting event and unknown schema version

The following creates two copies of the statistics fixture, leaving its original
unchanged. Use the snippets as written so timestamps/snapshot hashes are preserved
and the files are UTF-8 without a byte-order mark in both PowerShell 5.1 and 7:

```powershell
$fixtureText = Get-Content -LiteralPath (Join-Path $testVault 'Learning\Fixtures\statistics.json') -Raw
$conflictPath = Join-Path $testVault 'Learning\Fixtures\statistics-conflict-check.json'
$unknownPath = Join-Path $testVault 'Learning\Fixtures\statistics-unknown-schema-check.json'
if ((Test-Path -LiteralPath $conflictPath) -or (Test-Path -LiteralPath $unknownPath)) { throw 'Test copies already exist; use new names instead of overwriting them' }
if (-not $fixtureText.Contains('"confidence":"low"')) { throw 'Unexpected original fixture confidence; leave it intact' }
if (-not $fixtureText.Contains('"kind":"evidence.fixture","schemaVersion":1')) { throw 'Unexpected fixture format; leave it intact' }
$utf8NoBom = [System.Text.UTF8Encoding]::new($false)
[System.IO.File]::WriteAllText($conflictPath, $fixtureText.Replace('"confidence":"low"', '"confidence":"high"'), $utf8NoBom)
[System.IO.File]::WriteAllText($unknownPath, $fixtureText.Replace('"kind":"evidence.fixture","schemaVersion":1', '"kind":"evidence.fixture","schemaVersion":2'), $utf8NoBom)
```

1. Import `Learning/Fixtures/statistics-conflict-check.json` through the fixture
   dialog. Expect no new accepted event and the original event ID in `conflicts`.
2. Inspect the statistics synthetic session: its observation should now have
   `status: conflict`, not be treated as effective. The original event/snapshot
   and a retained conflict file under `Learning/Records/Conflicts/` should remain.
3. Import `Learning/Fixtures/statistics-unknown-schema-check.json`. Expect an
   invalid-schema notice, no new accepted evidence, and a retained rejected import
   under `Learning/Records/Imports/rejected-<hash>.json`.
4. Run the storage-diagnostics command and record the deliberate errors. Deleting
   the two input copies does not resolve the retained event conflict; keep the
   archive for audit rather than deleting authoritative records to clear the result.

Core tests separately cover interrupted/torn writes, oversize records, missing
segments and writer conflicts. This guide does not deliberately kill Obsidian
during a write or certify Windows locks/real multi-device sync. Those checks
remain unverified unless separately reproduced and documented in the disposable vault.

## 12. Return the results

Fill in the following report, then paste it and the Windows benchmark JSON into
this chat. Omit credential values and personal paths from copied errors. I can
then reconcile `docs/HANDOFF.md`/`docs/TESTING.md` and address foundation failures.
`PASS` means observed on Windows; use `FAIL` or `NOT RUN` otherwise.

```text
Windows Phase 1 acceptance
Date/time and timezone:
Windows version / total RAM:
Obsidian version:
Node / npm versions:
git log -1 --oneline:
Marked disposable vault only: YES / NO

Build and 34 core/mock/tooling tests:
Plugin appears/enables; no new console errors:
Example initialization repeats without changing notes:
Related-definition links open correctly:
Authored paragraph/unrelated YAML/comment preserved:
Active unsaved buffer observed: PASS / FAIL / NOT OBSERVED (autosaved)
New session has stable ID and expected target:
Statistics/language imports and duplicate checks:
Renamed catalog/session IDs and evidence preserved:
Disable/re-enable; no duplicate reactions or leftover dialogs:
Unload with an open dialog: PASS / FAIL / NOT EXERCISED
Restart preserves evidence:
Cache removal/rebuild preserves evidence:
Export/reimport produces duplicates only:
Copied catalog ID reported, both notes retained:
Conflicting event retained and ineligible:
Unknown schema rejected and retained:

Node benchmark: PASS / FAIL; report observedAt/platform:
Obsidian measurements (one row for each 10k and 100k history):
events | disabled/enabled memory (value + displayed unit) | enable-to-ready seconds
       | first/repeat app-launch seconds | inspection seconds x3
       | rebuild seconds | editor delay/freeze observations

Limit review: limit/value | KEEP / NEEDS ADJUSTMENT / NOT REVIEWED | reason
Acceptable startup/inspection/rebuild delays and memory on this PC:
Unexpected behavior/errors:

Owned-frontmatter Windows write path: NOT EXERCISED by this UI checklist
Windows write-lock/crash and real sync behavior: UNVERIFIED unless tested separately
Provider terms / authentication lifecycle / isolation: UNVERIFIED
Windows GPT smoke test: previously passed; not rerun
```

Successful desktop checks do not authorize Phase 2, live provider integration or
a merge. Leave failed/unrun items open instead of substituting a cloud/mock pass.
