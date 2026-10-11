# Current development handoff

Updated October 11, 2026 UTC. Read after `AGENTS.md`, then `PRD.md` and the
documents needed for the next task. Verify actual repository/runtime state.

## Scope and decisions

- Phase 0 only: research/design and isolated primary-provider feasibility.
  **Phase 1 is not authorized and has not started.** No loadable plugin exists.
- GPT through supported ChatGPT subscription integration is required primary.
  Claude Code subscription integration and Ollama remain optional; mock/local
  successes cannot satisfy this requirement. No automatic paid/provider fallback.
- Proposed primary transport: official Codex app-server over stdio, pinned to
  public CLI 0.162.1. Its experimental fields/version compatibility and current
  non-coding usage suitability need review. Architecture/data model remain
  proposals, not approved implementation decisions.
- Standing user authorization recorded in `AGENTS.md`: at completed milestones,
  update the handoff, check, commit and push the working branch without repeated
  confirmation. Merges and new phases still require the user's instruction.

## Completed work

- Earlier Phase 0 comparison, licenses, APIs, architecture/data model/interfaces,
  decisions and roadmap; [detailed report](PHASE0_REPORT.md).
- Saved [end-of-chat prompt](END_CHAT_PROMPT.md), linked from README/context guide.
- [Official integration investigation and minimal local test](GPT_SUBSCRIPTION_FEASIBILITY.md).
  Compared SDK/app-server at tag `rust-v0.162.1`, commit
  `7a078f6bb4ce0dc2a81408b334ce52979d92c603`; current web-only plan terms were
  unavailable because documentation requests were proxy-blocked.
- `tools/phase0/gpt-subscription-probe.mjs` and stdio transport: cached auth,
  account/allowance/catalog controls, text tutoring, structured assessment,
  streaming and interruption; no vault input, credential copy or login automation.
  Pinned official CLI installer and synthetic subprocess safety/transport tests.
- Updated provider/testing/decision/roadmap/context documents and source inventory.
- Portable probe ZIP added at `docs/artifacts/gpt-subscription-probe.zip` for
  GitHub download, alongside its source files and local instructions.
- Probe 0.0.2 fixes the overly broad `report_write_failed` diagnostic, separates
  filesystem stages/codes, preserves completed results through cleanup failures,
  and adds filesystem-only `--diagnose`. Normal shutdown closes stdin before a
  bounded signal fallback; scratch removal uses bounded retries. Bundle updated.

## Actual verification and blocker

- October 11 UTC, probe 0.0.2: strict TypeScript/Obsidian API compilation passed;
  **10 HTTP fixtures + 42 Codex/filesystem fixtures passed, 0 failures/skips**.
  A real Linux filesystem diagnostic passed without starting Codex/authentication
  or making model requests. Fixtures verify safe failure classification, result
  preservation and no diagnostic inference; actual Windows locks remain untested.
  Earlier pinned tools/CLI install and marked disposable vault preparation passed.
  This milestone verified 54 local documentation links and all six updated bundle
  entries. The bundle contains only the explicit intended source/document files.
- Both managed CLI 0.159.0-alpha.3 and public CLI 0.162.1 report cached ChatGPT
  login. The [actual live cloud probe](gpt-subscription-probe-result.json) exits 2
  with `runtime_read_only` before app-server initialization. Moving SQLite/logs
  to scratch did not fix other managed-home writes. Credentials and HOME/CODEX_HOME
  were preserved. No inference request completed; account/quota/model and all
  real tutoring/schema/streaming/cancellation checks remain unrun.
- Local Windows/Linux, actual Obsidian runtime, optional Claude Code and real
  Ollama inference remain unverified. Protocol fixtures cover quota/error refusal;
  the probe does not deliberately exhaust a real subscription.
- The overseer ran probe 0.0.1 on Windows with Node **v24.20.0**, **PowerShell**,
  from the extracted bundle in a OneDrive-backed directory, and received only
  `{"failure":"report_write_failed"}`. Node/terminal meet prerequisites. That
  old message conflated report errors with scratch creation/cleanup errors; it
  cannot establish the failing stage or whether inference occurred. OneDrive
  involvement is unproven. Await the updated filesystem diagnostic below; no
  reinstall, login, provider switch or repeat live turn is needed yet.
- Follow-up Windows status-only run, with no `--live` or `--output`, returned the
  same old `{"failure":"report_write_failed"}`. The failure therefore reproduces
  without requesting a report file. That command makes no inference requests;
  the generic old error still cannot distinguish scratch creation from cleanup
  or another unexpected exception. Do not repeat the legacy probe unchanged.
- Cloud installation/startup draft confirmed saved for pinned probe tooling;
  `help.openai.com` was added while preserving existing domains/presets. The exact
  install sequence passed. That save returned `requires_publish: true` at the time.
  The current configuration read returns a published base version and no pending
  draft. This task made no new configuration changes and has not independently
  validated fresh-task restoration.

## Repository and environment

Checkout `/workspace/tutor`; tools `/workspace/.tutor-phase0-tools` and
`/workspace/.tutor-phase0-codex`; cache `/workspace/.cache/npm`. Use
`bash tools/phase0/validate.sh`; install tools with the two Phase 0 install scripts
if missing. No services are needed. The marked disposable vault is
`/workspace/tutor-dev-vault-phase0`; the GPT probe instead uses system scratch.

The remote was verified empty before the initial Phase 0 commit on `main`, matching
the configured repository ref. Baseline commit
`b5e739052c0bfb89dc0815e659e7d7192234037d` was pushed to `origin/main`; an independent
remote-ref read matched the local commit. It includes all Phase 0 files, the
standing Git instruction and portable probe. Follow-up commit
`5a1688d60e01b602ad48a849df04ff72ebd2d76d` was also pushed and verified. This
milestone updates diagnostics, fixtures, instructions and the bundle on `main`;
inspect current Git/upstream state on pickup rather than assuming a revision.

**Current delivery blocker:** native Git now requests authentication; the supplied
GitHub credential helper is rejected. The platform HTTPS Git proxy also rejects
the supplied binding; GitHub API access returned Forbidden. Configuration still
selects this repository and allows GitHub/platform Git destinations. Earlier
successful pushes do not establish current access. No credentials were printed,
copied or requested, and no remotes/global credential settings were changed.
The fix is committed locally as `beb8f9e`; subsequent documentation updates may
follow it. Native Git and the supplied GitHub helper were rechecked after the
overseer asked how to restore access, with the same authentication failures.
Push must be retried after the environment's GitHub repository access is
restored. The last verified remote ZIP contains probe 0.0.1; current remote state
cannot be read. Do not describe the updated ZIP as delivered. Preserve these local
commits when changing sessions.
The overseer checked the OpenAI/Codex GitHub integration permissions and reported
that they look correct. A later native Git read still requested authentication.
The user confirmed Codex in a web browser. Inspect its connection settings and
actual available controls before prescribing a reconnect action. No reconnect/
reauthorize button has been verified in the user's interface.
The user's screenshot confirms the installed app is **ChatGPT Codex Connector**,
with read/write code permissions and `isaplane/tutor` selected. The suggested
`https://chatgpt.com/codex/settings/connectors` link instead opened an ordinary
new ChatGPT chat for this user; do not repeat that route as a verified settings
location. The user confirmed this chat is at `chatgpt.com/local/…`; record only
the route pattern, not the chat identifier. Its actual connection controls remain
unverified. Inspect the current account/settings menu rather than inventing a
different Codex settings URL. Available environment tools cannot renew credentials.
The user's Settings screenshot shows **Coding → Codex Cloud**. That page lists
the private `tutor` environment with `isaplane/tutor`; its ellipsis offers Edit
and Delete. Edit returns **"Couldn't start editing environment"**. The agent's
configuration read still succeeds and returns a published base with no draft,
the selected repository, existing setup/startup instructions and no pending
runtime requirements. The relationship between the editor and Git failures is
unproven; do not discard the environment to investigate.

The user explicitly authorized trying a GitHub access reset. The official public
app page `https://github.com/apps/chatgpt-codex-connector` returned HTTP 200 with
the correct **ChatGPT Codex Connector** title; its `/installations/new` route
returned HTTP 200 at GitHub's sign-in page for an unauthenticated request. Browser
uninstall/reinstall steps for this app can be given while retaining the current
environment and selecting only `isaplane/tutor`.
The user subsequently reported **reset complete**. Native Git still requests
authentication and the supplied GitHub credential helper is still rejected.
Neither GitHub nor the platform Git host bypasses the configured HTTPS proxy;
proxy case bindings agree. No push succeeded. See the
[access status, no-download filesystem check and support report](GITHUB_ACCESS_STATUS.md).
The Git bundle remains a backup within this same workspace, not an externally
downloaded copy or proof of restoration in another environment.
The user proposed a new environment. A separate `tutor-recovery` environment can
test fresh authentication while retaining this one. The
[recovery instructions and new-chat prompt](ENVIRONMENT_RECOVERY.md) describe
transfer via a complete Git bundle or a text/binary patch, checking the remote
baseline and preserving newer work. No new environment has been created or
verified by the agent.

GitHub: [repository](https://github.com/isaplane/tutor/tree/main),
[probe bundle](https://github.com/isaplane/tutor/blob/main/docs/artifacts/gpt-subscription-probe.zip).
Open the bundle page and use **Download raw file**; alternatively clone `main`.

## Next concrete task

First restore the environment's GitHub repository access so the agent can push
the prepared milestone under existing standing authorization. The overseer has
already checked [GitHub installed application permissions](https://github.com/settings/installations).
The connector reset completed but this cloud instance still fails authentication.
Test a separate `tutor-recovery` environment using the
[recovery instructions](ENVIRONMENT_RECOVERY.md), keeping this environment
available until its unpublished work is transferred and verified. Recover and
push after checking the actual remote state; do not force-push or claim recovery
without inspecting the backup. If fresh authentication also fails, the prepared
support report records the observed failures.

The [no-download filesystem check](GITHUB_ACCESS_STATUS.md#filesystem-check-without-a-download)
can independently continue the Windows investigation. Return its two safe JSON
lines. Do not repeat permission resets unchanged, request/paste a token, or
discard this checkout to refresh access.

After the push succeeds, the overseer downloads the updated probe 0.0.2 bundle,
retains the sibling pinned CLI installation, and runs this from its updated root:

```powershell
node tools/phase0/gpt-subscription-probe.mjs --diagnose --output ../tutor-gpt-feasibility-check.json
```

Return **only the terminal JSON**. Expected `filesystem_diagnostic`, probe version
0.0.2, `win32`, all filesystem checks passed, zero model requests. It does not
create the named report or start/authenticate Codex. If passed, narrow the client
and scratch-cleanup stage with the documented status-only command before another
live run. [Detailed Windows instructions](GPT_SUBSCRIPTION_FEASIBILITY.md#windows-failure-diagnose-before-another-live-run).

Portable bundle: `docs/artifacts/gpt-subscription-probe.zip`; only the two probe
modules, instructions, closing prompt and sanitized earlier cloud result.
After the Windows failure is resolved, resume the [local smoke test](GPT_SUBSCRIPTION_FEASIBILITY.md#smallest-local-test).
A live pass must include subscription allowance, real tutoring, structured
assessment, streaming and terminal interruption. No provider/billing fallback.

Then finish Phase 0: review current subscription eligibility/non-coding use,
isolation, shared connect/disconnect behavior and architecture/data-model choices.
Do not begin Phase 1 until instructed. Optional Claude Code investigation does not
replace primary GPT acceptance. Use [development context](DEVELOPMENT_CONTEXT.md)
and the saved end-of-chat prompt before switching chats.
