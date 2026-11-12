# Windows native launcher check — ready, zero inference

Prepared November 12, 2026 (America/New_York). This is a new Phase 3 installation
check, independent of the accepted Phase 1/2 Windows checks and GPT smoke test.
It runs the official 0.162.1 native executable's version and experimental-schema
utilities, checks cleanup, and compares the selected learning folder's exact
file bytes before/after. It does not start app-server, sign in, refresh an account
or request model output. [Live integration remains gated](PHASE3_READINESS.md).

Use **one Windows machine first**. Let OneDrive finish syncing the shared source;
avoid simultaneous edits/builds on the other machine. Close this machine's local
disposable vault in Obsidian for the check, so normal plugin activity cannot
change learning files during comparison. Keep its existing local vault, settings,
writer identity and official-client installation/authentication. No deployment,
new vault, login or dependency reinstall is part of this check.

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

## Run the check

Use the existing sibling official CLI installation from the passed smoke test:

```powershell
$vault = Read-Host 'This machine existing local marked disposable vault'
$cli = (Resolve-Path '..\tutor-gpt-probe-tools\node_modules\@openai\codex\bin\codex.js' -ErrorAction Stop).Path
npm run diagnose:phase3 -- "$vault" "$cli" --root Learning
```

Use this vault's actual configured learning folder in place of `Learning` if it
differs. If the CLI was installed at another location, set `$cli` to that existing
absolute `bin\codex.js` path. Do not install/update it or log in again. The helper
checks the package version, alias and contained native `codex.exe`; incompatible
installations refuse. No PATH/shell executable lookup occurs inside the helper.

Only the existing **local marked disposable vault** is eligible. The exact marker
is `.tutor-phase0-test-vault` containing `Disposable Adaptive Learning Phase 0 vault`
plus LF (43 bytes). Do not add/change a marker to make a different vault eligible.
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
The helper never repairs changed files or promotes readiness gates. Bounds remain
provisional. This checks successful utility execution/cleanup on Windows; it does
not verify Obsidian controls, utility cancellation, startup/turn isolation,
authentication lifecycle, subscription failures or teaching quality.

No Source-mode, clipboard, lesson editing, provider Connect or live submission is
needed. Keep the second machine's run separate; do not copy settings/authentication
or local learning files between machines.
