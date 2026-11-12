# Windows native launcher check — passed on one machine

The [owner-returned report](phase3-windows-installation-passed.json) passed at
`2026-11-12T17:54:39.202Z` (November 12, 2026, America/New_York): native Windows x64
CLI/package 0.162.1, Node 24.20.0, schema matching Linux, confirmed cleanup and
1 unchanged synthetic Learning file. Authentication/refresh/model requests were
zero; app-server was not started. **No rerun or second-machine repeat is requested.**
The instructions below remain the reproducible procedure, not new required steps.
Live readiness and actual Obsidian/authentication/cancellation remain separate.

Prepared November 12, 2026 (America/New_York). This is a new Phase 3 installation
check, independent of the accepted Phase 1/2 Windows checks and GPT smoke test.
It runs the official 0.162.1 native executable's version and experimental-schema
utilities, checks cleanup, and compares the selected learning folder's exact
file bytes before/after. It does not start app-server, sign in, refresh an account
or request model output. [Live integration remains gated](PHASE3_READINESS.md).

Use **one Windows machine first**. Let OneDrive finish syncing the shared source;
avoid simultaneous edits/builds on the other machine. The owner requested a
brand-new-vault variant: use the fresh local setup below, or retain the existing
marked disposable vault. Keep the selected vault closed in Obsidian during the
check so normal activity cannot change its files. Shared source/plugin files,
older vaults/settings/writer identities and official-client authentication stay
in place. No plugin deployment or login is needed. If the earlier CLI cannot be
located, the bounded setup below installs its exact public package in a separate
per-machine tools directory, outside OneDrive and the vault.

## Update the existing shared checkout once

Open PowerShell **in the existing shared tutor repository**. These commands stop
on local edits, a failed branch switch or divergent history. They preserve other
branches and do not merge main/review. Do not reset or discard work if stopped.

```powershell
if (git status --porcelain) { throw 'Local edits present; stop and preserve them.' }
git fetch origin refs/heads/phase3/gpt-subscription:refs/remotes/origin/phase3/gpt-subscription
if ($LASTEXITCODE -ne 0) { throw 'Fetch failed; stop.' }
git show-ref --verify --quiet refs/heads/phase3/gpt-subscription
if ($LASTEXITCODE -eq 0) { git switch phase3/gpt-subscription } else { git switch --no-track -c phase3/gpt-subscription origin/phase3/gpt-subscription }
if ($LASTEXITCODE -ne 0) { throw 'Branch switch failed; stop.' }
git pull --ff-only origin phase3/gpt-subscription
if ($LASTEXITCODE -ne 0) { throw 'Fast-forward update failed; stop and preserve branch work.' }
```

This shared update is done once, not concurrently from both machines. If an
update stops, return the terminal error; do not attempt a forced update.

## Create a brand-new local disposable vault

In the same PowerShell window, run this block. It creates a uniquely named folder
under this machine's local AppData, outside the shared OneDrive source/plugin
folder. It refuses an existing destination, writes the exact marker as UTF-8
without BOM with one LF, and creates one synthetic learning note so preservation
checks cover a real file. It copies no settings, learning history or credentials.

```powershell
$vault = Join-Path $env:LOCALAPPDATA ('Tutor-Phase3-Test-' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $vault -ErrorAction Stop | Out-Null
New-Item -ItemType Directory -Path (Join-Path $vault 'Learning') -ErrorAction Stop | Out-Null
$utf8 = [System.Text.UTF8Encoding]::new($false)
[System.IO.File]::WriteAllText((Join-Path $vault '.tutor-phase0-test-vault'), "Disposable Adaptive Learning Phase 0 vault`n", $utf8)
[System.IO.File]::WriteAllText((Join-Path $vault 'Learning\LauncherCheck.md'), "Disposable launcher preservation check.`n", $utf8)
Write-Host "New local test vault: $vault"
```

Leave this new folder unopened in Obsidian for this installation-only check. It
does not need an installed plugin. Keep the printed path; when an Obsidian test is
actually requested, use **Open folder as vault** with that path. On the second
machine, a later fresh setup must create its own local folder; do not synchronize
the new vault or copy `.obsidian`, plugin `data.json`, writer IDs or credentials.

## Run the check

Use the existing official 0.162.1 CLI installation from the passed smoke test.
Its `tutor-gpt-probe-tools` location was relative to the original extracted probe
folder, **not necessarily this shared repository**. The owner reported that the
previous sibling-path example does not exist beside the actual OneDrive checkout.
That is a path lookup failure; it does not establish an authentication failure or
that the CLI is absent from the machine.

If its location is unknown, run these metadata-only commands and return their
output before proceeding. They locate npm's global package directory and any
existing `codex` command wrappers without launching Codex or touching the vault:

```powershell
npm.cmd root -g
Get-Command codex -All -ErrorAction SilentlyContinue | Select-Object Name, Source
```

A probe-only installation might not be global or on PATH. The owner's follow-up
found no `codex` command and no `@openai/codex/bin/codex.js` in the reported global
npm directory. This rules out the checked paths, not every possible installation.
Do not recursively scan drives, primary vaults, authentication files or shell
history. If the old probe location is readily known, keep using its absolute
`bin\codex.js`; otherwise use the dedicated local setup below.

### When the earlier installation cannot be located

Keep the current `$vault` value and newly created disposable vault. In the same
PowerShell window, from the shared tutor repository, run this block:

```powershell
$codexTools = Join-Path $env:LOCALAPPDATA 'Tutor\Tools\codex-0.162.1'
$cli = Join-Path $codexTools 'node_modules\@openai\codex\bin\codex.js'
if (-not (Test-Path -LiteralPath $cli -PathType Leaf)) {
    npm.cmd install --prefix "$codexTools" --no-save --package-lock=false --include=optional --ignore-scripts --no-audit --no-fund @openai/codex@0.162.1
    if ($LASTEXITCODE -ne 0) { throw 'CLI installation failed; stop here.' }
}
npm.cmd run diagnose:phase3 -- "$vault" "$cli" --root Learning
```

This downloads the exact official pinned package with lifecycle scripts disabled.
It installs no global command, changes no shared source/plugin dependencies and
does not relocate official authentication homes or copy credentials. The helper
still validates package/native version and containment before its fixed public
utilities. It does not request login, refresh or inference. A separate old CLI,
if present elsewhere, remains untouched. Return the report or installation error;
the returned report now supplies successful native utility evidence on one machine.

### When an existing absolute CLI path is known

Once its actual absolute `bin\codex.js` path is known, run:

```powershell
$cli = Read-Host 'Absolute path to the existing official 0.162.1 bin\codex.js'
$cli = (Resolve-Path -LiteralPath $cli -ErrorAction Stop).Path
npm run diagnose:phase3 -- "$vault" "$cli" --root Learning
```

The fresh setup already set `$vault` and uses `Learning`. If using an older marked
disposable vault instead, first run `$vault = Read-Host 'Local marked disposable vault'`
and use its configured learning folder in place of `Learning`
if it differs. Keep the already created test vault and its current `$vault` value.
Location metadata alone does not justify changing an existing installation or
logging in again. The dedicated setup above is a separate pinned package for this
check, and does not upgrade a discovered CLI. The helper
checks the package version, alias and contained native `codex.exe`; incompatible
installations refuse. No PATH/shell executable lookup occurs inside the helper.

Only a **local marked disposable vault** is eligible. The exact marker
is `.tutor-phase0-test-vault` containing `Disposable Adaptive Learning Phase 0 vault`
plus LF (43 bytes). The fresh setup writes it only inside the newly created
disposable folder; do not add/change a marker in any pre-existing or primary vault.
`D:\tutor\test_vaults\phase1` is one machine's historical path, not both machines'
path. Reports/build scratch stay outside the vault; runtime utility scratch is
removed after confirmed native exit. Credential homes and configuration are not
relocated, read by the helper, synchronized or copied.

## Return the report

The terminal prints JSON and `Report saved: work/phase3-diagnostic-<id>.json`.
Send that JSON, or the fixed error if no report was produced. It contains version,
platform, public schema hash, readiness status and preservation counts; no note
text, individual filenames, credential values or account identities. A root with
zero files is reported as zero, not evidence that existing lessons were checked.

Expected: `passed: true`, `scope: "installation-only"`, `cleanup: "confirmed"`,
`connection: "not_requested"`, `authenticationAttempted: false`, `modelRequests: 0`,
and `preservation.passed: true` with zero `changed`, `missing` and `added` files.
For the unopened fresh setup, expect `originalFiles: 1` and `unchanged: 1`.
The helper never repairs changed files or promotes readiness gates. Bounds remain
provisional. This checks successful utility execution/cleanup on Windows; it does
not verify Obsidian controls, utility cancellation, startup/turn isolation,
authentication lifecycle, subscription failures or teaching quality.

No Source-mode, clipboard, lesson editing, provider Connect or live submission is
needed. Keep the second machine's run separate; do not copy settings/authentication
or local learning files between machines.
