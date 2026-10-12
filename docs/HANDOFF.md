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

## Verified Windows live smoke test

The user-supplied sanitized report observed at `2026-10-11T18:35:05.679Z`
passed with probe 0.0.3, official CLI 0.162.1, Node v24.20.0 and Windows x64.
All nine checks passed: ChatGPT authentication, app-server protocol, subscription
account, included usage permission, authenticated catalog model selection,
tutoring, streaming, structured assessment and cancellation. The selected model
was `gpt-6.1-sol`; plan type remained unknown. The tutoring response had 135
characters and one practice question, with 36 text-delta events. Assessment JSON
passed schema and known arithmetic-answer validation. Interruption was acknowledged
and ended with terminal status `interrupted`. Cleanup passed; zero tools/rejected
items, credential copies, purchases/resets or provider/paid API fallback were
reported. See [the passing sanitized report](gpt-subscription-windows-live-passed.json).

This demonstrates the bounded primary subscription transport on this Windows
account/runtime, not general teaching or grading quality, production isolation,
quota exhaustion behavior, Linux desktop behavior, shared connect/disconnect
semantics or approval under current non-coding product-use terms. No further live
rerun is needed for this smoke-test gate. Architecture remains proposed; Phase 1
has not been authorized.

## Remaining Phase 0 review

The bounded Windows primary subscription live smoke-test gate is satisfied.
The managed cloud home remains read-only; this Windows success does not fix that
cloud restriction. The original legacy report_write_failed cause is not proven,
but the current Windows probe completes report output and cleanup successfully.

Next review current subscription eligibility/non-coding use, production isolation,
shared connect/disconnect behavior, and the proposed architecture/data model.
No new live test or credential action is required from the user for this gate.
Do not begin Phase 1 until explicitly instructed. Optional Claude Code investigation
does not replace or expand the validated primary route. Use the development
context and end-of-chat prompt when changing tasks.

## Review pull request preparation

The user requested a GitHub pull request for line-by-line architecture review.
Branch `review/phase0-architecture` contains six full review snapshots under
`docs/review/phase0`, with relative links adjusted and proposal text preserved.
The source docs and implementation are unchanged. GitHub API requests currently
fail at the proxy CONNECT stage with HTTP 403; Git read/push access works.
PR creation must be confirmed independently. The review branch must not be merged;
apply approved revisions to the owning docs later. Phase 1 remains unauthorized.

## Owner comments applied and local Windows handoff

The owner supplied screenshots of four review comments. Accepted requirements:
Windows only initially (Linux deferred); useful individual Markdown notes and
progress for concepts/competencies/goals; a navigable linked knowledge graph; and
bounded files that avoid slowing the vault as history grows. The question about
large-vault LLM retrieval identified missing design detail: stable IDs/provenance
alone do not establish retrieval performance. Architecture/data model now propose
incremental indexes, bounded graph/source selection, context budgets, source-linked
summaries, revision-based invalidation, segmented records and scale validation.
These implementation choices remain proposals, not completed/benchmarked code.
No blanket architecture approval or Phase 1 authorization was given.

The source docs and six PR review snapshots are synchronized with these comments.
No GitHub discussion was replied to or resolved; API access remains proxy-blocked.
The branch remains `review/phase0-architecture`; do not merge its snapshots.
See [LOCAL_DEVELOPMENT_WINDOWS.md](LOCAL_DEVELOPMENT_WINDOWS.md) for local
PowerShell startup using the already installed CLI, checkout/review-branch setup,
GitHub browser authentication and equivalent Phase 0 commands with local paths.
The pinned official CLI README and CLI help were consulted. PowerShell commands
are documented but have not been executed on the user's machine in this task.
Next: start the local session, validate local development checks, and finish the
remaining Phase 0 design/provider-use review. The Windows live smoke test needs
no rerun. Architecture approval and Phase 1 authorization remain separate.

## Decision checklist requested

The owner chose to continue in the web/cloud interface and requested a Phase 0
checklist. [PHASE0_DECISION_CHECKLIST.md](PHASE0_DECISION_CHECKLIST.md) separates
settled requirements, eight recommended architecture/scope decisions, evidence
still needed and explicit Phase 1 authorization. No decisions were approved by
requesting the checklist. No new live probe or local migration is required.
Next: owner approves/revises checklist IDs A–H; investigate remaining provider
use/lifecycle/isolation questions without claiming approval establishes evidence.
