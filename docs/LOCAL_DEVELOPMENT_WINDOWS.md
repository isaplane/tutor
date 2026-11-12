# Local development with Codex in PowerShell

Current toolchain update (November 12, 2026, America/New_York): the owner uses
Node 26.13.1 and npm 12.2.2. Keep that updated installation; the project now admits
Node 24/26. See [toolchain evidence](TESTING.md#node-26-and-npm-12-compatibility).
The older setup/phase directions below are historical; use the current
[handoff](HANDOFF.md) and Phase 3 working branch. No completed Windows test is
requested again because of this upgrade.

Current status: bounded Phase 3 is authorized on `phase3/gpt-subscription`;
Phases 1 and 2 are complete with documented deferrals. Follow the
[current handoff](HANDOFF.md). Do not repeat completed Windows acceptance,
waived performance work or the passed GPT smoke test. CLI setup below is historical
and optional; it is not a request to reinstall tools or repeat authentication.

## Historical local CLI workflow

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
The owner's Windows machines share the source folder through OneDrive and have
separate local test vaults; no new clone is needed when using that shared source.
Only if a new checkout is actually needed:

```powershell
New-Item -ItemType Directory -Force "$env:USERPROFILE\source" | Out-Null
Set-Location "$env:USERPROFILE\source"
git clone https://github.com/isaplane/tutor.git
Set-Location tutor
git switch --track origin/phase2/mock-lessons
git status
node $codexCli
```

If you already have a checkout, preserve local changes, fetch and switch to the
existing `phase2/mock-lessons` branch; do not clone over it or reset it.
Do not merge the preserved review branch or its snapshots. On CLI startup, follow the official
Windows sandbox setup prompts and trust only this intended checkout. Keep
approvals enabled; do not use unrestricted or bypass-approval flags.

Codex uses your existing official ChatGPT authentication. If it specifically
reports missing login, exit it and run `node $codexCli login`, selecting ChatGPT
browser sign-in. Do not paste tokens or authorization codes into chat or vault
files. Optional global CLI installation is unnecessary for this workflow.

## Give the local session its task

When ready to authorize Phase 3, paste the
[current copyable prompt](PHASE3_PLAN.md#copyable-next-chat-prompt) into the local
session. It starts from the completed Phase 2 tip, preserves work, retains the
provider gates and excludes completed acceptance reruns. The old Phase 1 task
prompt is superseded; do not request foundation acceptance or limit measurements
again. Use this machine's marked local vault, never a primary vault.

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
