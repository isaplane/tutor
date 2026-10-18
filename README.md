# Adaptive Learning for Obsidian

A TypeScript desktop plugin for explicit-submit Markdown tutoring and
portable, auditable evidence of learning across subjects.

**Status: mock functionality accepted; one Phase 2 audit discrepancy remains.**
Plugin 0.2.1 adds a minimal Markdown dialog with paired Tutor/You turns, renderable
math, exact explicit submissions, status-only notifications and durable session
recovery. The earlier Windows audit passed; a later audit exposed a historical
legacy-attempt comparison bug. The corrected read-only helper needs Windows
confirmation; no lesson checklist repeat is requested. The owner
requested [Phase 3 deliverables and a next-chat prompt](docs/PHASE3_PLAN.md);
implementation is not yet authorized. Phase 1 verification is complete with its
existing deferrals and provisional limits. No live provider or automatic grading.
See [the Phase 2 contract](docs/PHASE2_LESSONS.md) and
[short Windows check](docs/PHASE2_WINDOWS_ACCEPTANCE.md).

The model teaches and proposes assessments. Application code validates evidence,
stores it in the vault, derives learning state, and selects candidate activities.

**Provider requirement:** GPT through supported ChatGPT subscription integration
is the primary path. Claude Code subscription integration is optional. Ollama is
an optional local provider. The Windows subscription smoke test passed; production provider gates remain open. An
Ollama or mock success does not satisfy the primary-provider requirement.

## Picking up development

Start with [AGENTS.md](AGENTS.md) and [the current handoff](docs/HANDOFF.md), then
read the documents relevant to the next task. [Development context guidance](docs/DEVELOPMENT_CONTEXT.md)
explains when to start a new chat and how to update the handoff. Chat history is
not required to recover the documented decisions and project state.
The copyable [end-of-chat prompt](docs/END_CHAT_PROMPT.md) prepares that handoff.

For local PowerShell setup, see [Windows development instructions](docs/LOCAL_DEVELOPMENT_WINDOWS.md).

## Foundation build and disposable-vault acceptance

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm run check
npm run fixtures:test-vault
npm run deploy:test-vault
npm run acceptance:test-vault
```

Use Node 24. Helpers default to the existing marked `/workspace/tutor-dev-vault-phase0`;
pass an explicit marked path on Windows. They preserve existing notes and do not
enable the plugin automatically. [The runtime contract](docs/PHASE1_FOUNDATION.md)
documents provisional bounds and cloud scale results;
[the Windows checklist](docs/PHASE1_WINDOWS_ACCEPTANCE.md) covers actual desktop
loading, restart, preservation and automated reporting. Manual app performance/
limit review was waived; these remain unverified and limits provisional. The
[owner-supplied Windows report](docs/phase1-windows-acceptance.json) passes all
three automated groups; its benchmark attachment is unavailable. No primary vault is used.

## Phase 0 deliverables

- [Findings and validation](docs/PHASE0_REPORT.md)
- [Current product requirements](docs/PRD.md)
- [Existing plugins and reuse recommendation](docs/COMPETITIVE_ANALYSIS.md)
- [Accepted architecture and repository structure](docs/ARCHITECTURE.md)
- [Data ownership and persistence rules](docs/DATA_MODEL.md)
- [Proposed TypeScript interfaces](docs/proposed-data-model.ts)
- [Provider strategy and feasibility](docs/PROVIDERS.md)
- [GPT subscription probe and smallest local test](docs/GPT_SUBSCRIPTION_FEASIBILITY.md)
- [Portable GPT subscription probe bundle](docs/artifacts/gpt-subscription-probe.zip)
- [Accepted architecture and implementation decisions](docs/DECISIONS.md)
- [Bounded Phase 1 plan and roadmap](docs/ROADMAP.md)
- [Reproducible feasibility checks](docs/TESTING.md)

Run `bash tools/phase0/install-tools.sh`, then
`bash tools/phase0/validate.sh`. These install isolated research tooling, check
the proposed interfaces and Obsidian API usage, and exercise 10 Ollama-compatible
HTTP fixtures and 44 Codex safety/transport/filesystem fixtures. They do not start Obsidian
or prove real model inference. The isolated GPT probe is available; its cloud
startup is blocked by the managed read-only Codex home. The Windows live smoke
test already passed; no rerun is needed. Current terms, authentication lifecycle
and production isolation remain unverified.

An isolated disposable vault can be prepared with
`node tools/phase0/prepare-test-vault.mjs`. No primary vault is used.

The requested Phase 1 verification is complete with documented deferrals and
provisional limits. Phase 2 mock work is authorized; the latest audit discrepancy
remains open. Do not begin Phase 3,
integrate a provider or merge by implication. Phase 0 does not choose a project license or
copy third-party implementation code.
