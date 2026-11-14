# Adaptive Learning for Obsidian

A TypeScript desktop plugin for explicit-submit Markdown tutoring and
portable, auditable evidence of learning across subjects.

**Status: bounded Phase 3 authorized and in progress; live GPT blocked.**
Plugin 0.3.3 adds explicit native OAuth controls; the [zero-inference Windows
check](docs/PHASE3_NATIVE_AUTH.md) passed and is accepted. It retains bounded inspectable context, strict
reply validation and version-2 lesson/recovery integration tested with synthetic
GPT sessions. The legacy Codex factory refuses before launch while
[eligibility, isolation and authentication gates](docs/PHASE3_READINESS.md) remain
unverified. See [the implementation contract](docs/PHASE3_INTEGRATION.md).
Phase 1/2 remain complete with documented deferrals; their Windows acceptance and
the GPT smoke test are not repeated. Limits remain provisional; no automatic
grading/mastery, optional provider, later phase or merge is included.

The model teaches and proposes assessments. Application code validates evidence,
stores it in the vault, derives learning state, and selects candidate activities.

**Provider requirement:** GPT through supported ChatGPT subscription integration
is the primary path. Claude Code subscription integration is optional. Ollama is
an optional local provider. The Windows subscription smoke test passed; production provider gates remain open. An
Ollama or mock success does not satisfy the primary-provider requirement.

The [app-specific OAuth boundary](docs/PHASE3_OAUTH.md) is implemented behind
live gates. The [Windows consent/catalog check](docs/PHASE3_WINDOWS_CONSENT_CHECK.md)
passed authentication, protected read-back, eight visible models, Disconnect
preservation and sign-out/revocation, with zero inference. No rerun is requested.
The [included-use controls](docs/PHASE3_INCLUDED_USAGE.md) are documented for the
owner-confirmed configuration. The [direct request/stream boundary](docs/PHASE3_RESPONSES.md)
is fixture-tested and bound internally to protected session/model selection.
Durable lesson fixtures, native authentication and one naturally due native
renewal are accepted, with no reruns requested. Direct inference and broader
authentication/desktop gates remain open. Plugin 0.3.6 adds visible settings
progress/results; its [short UI check](docs/PHASE3_SETTINGS_FEEDBACK.md) is ready.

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

Use an updated Node 24 or Node 26 release; the owner currently uses Node 26.13.1
and npm 12.2.2. See [toolchain evidence](docs/TESTING.md#node-26-and-npm-12-compatibility).
Helpers default to the existing marked `/workspace/tutor-dev-vault-phase0`;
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
provisional limits. Phase 2 acceptance is complete with its documented deferrals.
Do not begin Phase 3,
integrate a provider or merge by implication. Phase 0 does not choose a project license or
copy third-party implementation code.
