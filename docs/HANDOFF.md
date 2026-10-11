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

## Actual verification and blocker

- October 11 UTC: strict TypeScript/Obsidian API compilation passed; **10 HTTP
  fixtures + 34 Codex fixtures passed, 0 failures/skips**. Pinned tools/CLI install
  and marked disposable vault preparation passed. Fixtures do not call GPT.
  Before the initial push, the full validator passed again; 52 local documentation
  links resolved, and all six bundle entries matched the intended source files.
- Both managed CLI 0.159.0-alpha.3 and public CLI 0.162.1 report cached ChatGPT
  login. The [actual live cloud probe](gpt-subscription-probe-result.json) exits 2
  with `runtime_read_only` before app-server initialization. Moving SQLite/logs
  to scratch did not fix other managed-home writes. Credentials and HOME/CODEX_HOME
  were preserved. No inference request completed; account/quota/model and all
  real tutoring/schema/streaming/cancellation checks remain unrun.
- Local Windows/Linux, actual Obsidian runtime, optional Claude Code and real
  Ollama inference remain unverified. Protocol fixtures cover quota/error refusal;
  the probe does not deliberately exhaust a real subscription.
- Cloud installation/startup draft confirmed saved for pinned probe tooling;
  `help.openai.com` was added while preserving existing domains/presets. The exact
  install sequence passed. `requires_publish: true`: review/save in environment
  settings, then publish. Saving did not apply/publish or prove fresh-task restoration.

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
standing Git instruction and portable probe. This handoff refresh follows that
baseline; inspect current Git/upstream state on pickup.

GitHub: [repository](https://github.com/isaplane/tutor/tree/main),
[probe bundle](https://github.com/isaplane/tutor/blob/main/docs/artifacts/gpt-subscription-probe.zip).
Open the bundle page and use **Download raw file**; alternatively clone `main`.

## Next concrete task

The overseer runs the [three-step local smoke test](GPT_SUBSCRIPTION_FEASIBILITY.md#smallest-local-test)
using supported official ChatGPT login and returns **only the sanitized JSON**.
Portable probe bundle: `docs/artifacts/gpt-subscription-probe.zip`; it contains only
the two probe modules, instructions, closing prompt and sanitized cloud result.
No secrets, raw logs or vault testing are needed. A pass must include subscription
allowance, real tutoring, structured assessment, streaming and terminal interruption.
If blocked, diagnose the reported category without switching provider/billing routes.

Then finish Phase 0: review current subscription eligibility/non-coding use,
isolation, shared connect/disconnect behavior and architecture/data-model choices.
Do not begin Phase 1 until instructed. Optional Claude Code investigation does not
replace primary GPT acceptance. Use [development context](DEVELOPMENT_CONTEXT.md)
and the saved end-of-chat prompt before switching chats.
