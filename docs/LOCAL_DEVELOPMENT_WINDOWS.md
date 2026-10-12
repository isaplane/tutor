# Local development with Codex in PowerShell

Current task: bounded Phase 1 is implemented on `phase1/foundation` and its
Windows acceptance is pending. Follow [PHASE1_WINDOWS_ACCEPTANCE.md](PHASE1_WINDOWS_ACCEPTANCE.md)
for locked application tooling, safe deployment, fixtures and measurements.
The research-tool steps below remain optional historical reproduction.

Use an ordinary Windows checkout outside any Obsidian vault. Your successful
probe already established Node v24.20.0, Codex CLI 0.162.1 and ChatGPT login.
You can launch that same CLI interactively; no new login or global installation
is required. These steps describe local execution on your PC, not remote control
of a cloud task. Cloud process state and cloud chat history do not move with Git.

## Launch the installed CLI

From the extracted probe folder where the earlier commands succeeded:

```powershell
$codexCli = (Resolve-Path ../tutor-gpt-probe-tools/node_modules/@openai/codex/bin/codex.js).Path
node $codexCli --version
```

Keep this PowerShell window open so `$codexCli` remains defined. The absolute
path works after changing directories. If the CLI is missing, install the same
pinned package from that folder, then resolve the path again:

```powershell
npm.cmd install --prefix ../tutor-gpt-probe-tools --no-save --package-lock=false --ignore-scripts --no-audit --no-fund @openai/codex@0.162.1
```

Using `node` and `npm.cmd` avoids npm PowerShell wrapper execution-policy errors;
you do not need to change the machine's execution policy. Do not upgrade the
pinned probe CLI as part of this handoff without compatibility validation.

## Clone or open the project

Check that Git is installed with `git --version`. If needed, install Git for
Windows from its official site, then reopen PowerShell and redefine `$codexCli`.
For a new checkout:

```powershell
New-Item -ItemType Directory -Force "$env:USERPROFILE\source" | Out-Null
Set-Location "$env:USERPROFILE\source"
git clone https://github.com/isaplane/tutor.git
Set-Location tutor
git switch --track origin/phase1/foundation
git status
node $codexCli
```

If you already have a checkout, preserve local changes, fetch and switch to the
existing `phase1/foundation` branch; do not clone over it or reset it.
Do not merge the preserved review branch or its snapshots. On CLI startup, follow the official
Windows sandbox setup prompts and trust only this intended checkout. Keep
approvals enabled; do not use unrestricted or bypass-approval flags.

Codex uses your existing official ChatGPT authentication. If it specifically
reports missing login, exit it and run `node $codexCli login`, selecting ChatGPT
browser sign-in. Do not paste tokens or authorization codes into chat or vault
files. Optional global CLI installation is unnecessary for this workflow.

## Give the local session its task

Paste this into the interactive Codex session:

```text
Continue the bounded Phase 1 foundation of isaplane/tutor on phase1/foundation.
Read AGENTS.md, docs/HANDOFF.md and docs/PRD.md, then inspect Git/files.
The Windows subscription probe 0.0.3 passed all nine checks; no rerun is needed.
Windows is the initial product target; Linux is deferred.
Checklist A-H and bounded Phase 1 implementation are approved. Run the documented
Windows foundation acceptance in the marked disposable vault and record actual
results and limit review. Do not begin Phase 2, integrate a provider or merge.
Use local paths; cloud /workspace scripts are not Windows setup commands.
Preserve unrelated work, credentials and the primary vault. Update the handoff
and follow the standing milestone commit/push authorization.
```

Your repository documents recover project state; this cloud conversation is not
automatically imported into the local session. Add any further owner instructions
explicitly. To resume a local CLI session later, from the checkout use
`node $codexCli resume` (after redefining `$codexCli` if using a new terminal).

## GitHub review access

Git operations and GitHub API authentication are separate. For PR comments,
install GitHub CLI from its official site if needed, then use:

```powershell
gh auth login --hostname github.com --web --git-protocol https
gh pr list --repo isaplane/tutor --head review/phase0-architecture
```

Complete the official browser flow locally. The local Codex session can then
read the selected PR and its inline review comments using `gh`; private-repository
access still depends on your account permissions. Do not copy the cloud token or
proxy settings. Local execution avoids this cloud proxy, but corporate/local
network restrictions may still apply. Never supply token values in chat.

## Phase 0 checks on Windows

The existing Bash installers and validator intentionally use `/workspace` cloud
paths. Do not run them unchanged in PowerShell. Install the research tools outside
the checkout and run equivalent checks from the local repository root:

```powershell
$toolingDir = Join-Path $env:LOCALAPPDATA 'TutorPhase0Tools'
npm.cmd install --prefix $toolingDir --no-save --package-lock=false --ignore-scripts --no-audit --no-fund typescript@6.0.3 obsidian@1.11.4 @types/node@22.15.17
if ($LASTEXITCODE -ne 0) { throw 'Tool installation failed' }

Copy-Item tools/phase0/obsidian-api-probe.ts (Join-Path $toolingDir 'obsidian-api-probe.ts')
node (Join-Path $toolingDir 'node_modules/typescript/bin/tsc') --ignoreConfig --noEmit --strict --skipLibCheck --target ES2022 --module Node16 --moduleResolution Node16 --types node --typeRoots (Join-Path $toolingDir 'node_modules/@types') (Join-Path $toolingDir 'obsidian-api-probe.ts') docs/proposed-data-model.ts
if ($LASTEXITCODE -ne 0) { throw 'Type check failed' }

node --test tools/phase0/provider-contract.test.mjs
if ($LASTEXITCODE -ne 0) { throw 'HTTP fixtures failed' }
node --test tools/phase0/gpt-subscription-probe.test.mjs
if ($LASTEXITCODE -ne 0) { throw 'Codex fixtures failed' }

node tools/phase0/prepare-test-vault.mjs ../tutor-dev-vault-phase0
if ($LASTEXITCODE -ne 0) { throw 'Disposable vault preparation failed' }
```

Expected: strict compilation, 10 HTTP fixtures and 44 Codex fixtures, zero
failures/skips. The explicit vault path avoids the preparer's cloud default and
only creates/reuses its marked disposable folder. Deploy the implemented plugin
only through the Phase 1 helper after building it.
The equivalent cloud commands were validated; these PowerShell development
commands still require their first actual local run. This is distinct from the
already passed Windows live-provider smoke test.

Official references: [Codex CLI source/install guidance](https://github.com/openai/codex/tree/rust-v0.162.1),
[Git for Windows](https://gitforwindows.org/) and [GitHub CLI](https://cli.github.com/).
