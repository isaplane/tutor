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
  involvement is unproven. The updated filesystem diagnostic has now passed (see below); no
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

## Recovery verification in this environment

October 11, 2026: the user transferred a text patch containing the unpublished
Phase 0 changes. Its CRLF transport line endings were normalized to LF outside
the checkout. Native Git read access succeeded; both local HEAD and remote main
matched baseline `5a1688d60e01b602ad48a849df04ff72ebd2d76d`. The clean baseline
was preserved in a verified full-history bundle at
`/workspace/tutor-before-recovery.bundle` before applying the patch. This is a
local preservation file, not an external backup.

The recovered changes were committed as
`bd5e84440a2ab3fab671f9ccc65118b008a7c8c4`, pushed without force to `origin/main`,
and independently verified by `git ls-remote`. This recovers the transferred
file changes, not the original unpublished commit identities. The portable
probe 0.0.2 ZIP is now delivered. No live model requests ran during recovery.
Strict TypeScript/Obsidian compilation and all 10 HTTP plus 42 Codex/filesystem
fixtures passed, with zero failures/skips. The filesystem-only diagnostic passed
on Linux with zero model requests. The ZIP has six intended entries: its README
identifies 0.0.2 and its five source/document entries match the recovered files.
Windows client shutdown/file-lock behavior is still unverified.

This environment's Git read and push access work. These results do not establish
that the old environment's credentials or editor failure were repaired. Historical
observations and preservation instructions remain in
[GITHUB_ACCESS_STATUS.md](GITHUB_ACCESS_STATUS.md) and
[ENVIRONMENT_RECOVERY.md](ENVIRONMENT_RECOVERY.md).

The onboarding install_script and start_skill were saved as a draft in this chat.
Review/save and publication remain user actions; fresh-task restoration has not
been independently verified. No persistent services are required.

GitHub: [repository](https://github.com/isaplane/tutor/tree/main),
[probe bundle](https://github.com/isaplane/tutor/blob/main/docs/artifacts/gpt-subscription-probe.zip).
Open the bundle page and use **Download raw file**; alternatively clone `main`.

## Next concrete task

Recovery and delivery are verified in this environment. The overseer returned
probe 0.0.2 filesystem-diagnostic JSON observed at `2026-10-11T18:25:28.056Z`
on Windows x64, Node v24.20.0. All five checks passed: absent report target,
scratch write/cleanup and report-parent write/cleanup. Codex was not started,
authentication was not attempted, credentials were not read and model requests
were zero. This establishes standalone filesystem access in the tested paths;
it does not rule out client-related locks or explain the old ambiguous failure.

The overseer's updated Windows status-only result at
`2026-10-11T18:27:45.770Z` stopped with `unsupported_cli_version` and
`cliVersion: null`; all authentication/protocol/account/inference checks were
unrun and cleanup passed. The probe did not recognize a version string. This
is not evidence of a specific installed-version mismatch: the version preflight
currently also maps missing/unrecognized output to this category. Relative CLI
paths resolve before entering scratch, so scratch working-directory changes do
not explain a correctly supplied JS entry path.

The user subsequently reported that the local Codex CLI likely had not been
installed. After the pinned installation, the returned Windows result observed
at `2026-10-11T18:29:33.243Z` passed status-only checks: probe 0.0.2, CLI 0.162.1,
ChatGPT cached authentication and verified subscription account, app-server
protocol, `ordinaryUsageAllowed: true`, authenticated catalog model
`gpt-6.1-sol`, and cleanup passed. Plan type was `unknown`; no specific plan is
inferred. No tutoring, streaming, assessment or cancellation checks ran.
The previous version-preflight blocker is resolved. The original legacy
`report_write_failed` stage remains unproven; current filesystem and metadata
checks pass without reproducing it.

The Windows live report observed at `2026-10-11T18:31:08.410Z` stopped with
`unexpected_tool_attempt` (two rejected item notifications), with preflight
checks and cleanup passed. No live acceptance check passed. A request may have
begun; this report does not establish zero usage or tool execution. The sanitized
report is saved in `gpt-subscription-windows-live-result.json`.

A confirmed probe bug was found: 0.0.2 classified the official protocol's normal
`userMessage` item as a tool. CLI 0.162.1's generated schema distinguishes that
message from command/tool items. This plausibly explains the report but cannot
be confirmed retrospectively without item types. Probe 0.0.3 accepts userMessage
lifecycle events and records only fixed rejected type names (or unknown), keeping
all real tool/unknown-item rejection intact. Strict TypeScript/Obsidian compilation and all 10 HTTP plus 44 Codex fixtures
passed with zero failures/skips. Regression fixtures cover normal
user messages and known/unknown rejection with private-data redaction.

Next, the overseer downloads the updated probe 0.0.3 ZIP, preserves the sibling
CLI installation and login, and explicitly reruns the bounded live probe with an
unused report filename. Return only the sanitized JSON. No reinstall, login,
provider switch or automatic retry is needed. The cloud agent makes no live
model requests. All live acceptance and production isolation/terms gates remain
open until verified.

Portable bundle: `docs/artifacts/gpt-subscription-probe.zip`; only the two probe
modules, instructions, closing prompt, sanitized earlier cloud result and
the sanitized Windows live result.
After the Windows failure is resolved, resume the [local smoke test](GPT_SUBSCRIPTION_FEASIBILITY.md#smallest-local-test).
A live pass must include subscription allowance, real tutoring, structured
assessment, streaming and terminal interruption. No provider/billing fallback.

Then finish Phase 0: review current subscription eligibility/non-coding use,
isolation, shared connect/disconnect behavior and architecture/data-model choices.
Do not begin Phase 1 until instructed. Optional Claude Code investigation does not
replace primary GPT acceptance. Use [development context](DEVELOPMENT_CONTEXT.md)
and the saved end-of-chat prompt before switching chats.
