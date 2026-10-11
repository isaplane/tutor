# Architecture decisions proposed in Phase 0

Architecture entries are **proposed**, pending review, except the provider
priority in ADR-007, which is an **accepted user requirement** as of October 10,
2026. Its exact transport remains proposed and unverified. Compiling interfaces
or running feasibility probes does not approve the remaining architecture.

| ID | Proposal | Reason and consequence |
| --- | --- | --- |
| ADR-001 | Standalone desktop plugin | Existing forks leave the central competency/evidence/session work intact and inherit broader feature surfaces |
| ADR-002 | Separate learning core, Obsidian adapters and providers | Test deterministic logic without Electron; preserve domain/provider independence |
| ADR-003 | Markdown catalog, immutable snapshots, append-only event records | Keep learning history inspectable and replayable without a database service |
| ADR-004 | Per-writer rotating JSONL segments and recoverable transactions | Reduce concurrent appends and make partial cross-file writes diagnosable; complexity must be bounded in Phase 1 |
| ADR-005 | Explicit submissions with response snapshots | Ordinary edits invoke no model; assessments survive renames and later edits |
| ADR-006 | Versioned deterministic projections | Rebuild indexes first; introduce evidence-based mastery only in Phase 4 |
| ADR-007 | Required primary GPT/ChatGPT subscription integration; optional Claude Code subscription and Ollama; mock for development | Accepted provider priority. Supported Codex transport is proposed; primary feasibility remains a required unresolved gate. No automatic paid/provider fallback |
| ADR-008 | Native Obsidian UI and standard Bases initially | Minimize the early UI/dependency surface; dashboards remain Phase 7 |
| ADR-009 | Obsidian minimum 1.11.4, Node 24 development | Public secret storage is available; runtime/editor behavior still needs desktop validation |
| ADR-010 | Domain configuration as declarative data | Add statistics/language fixtures without changing the engines or executing untrusted pack code |

No project license was selected. No competing-plugin implementation was copied.
AGPL native engine reuse requires a separate distribution/integration review.

Review the proposed architecture and transport choices alongside the interfaces
before Phase 1; the user's provider priority already supplies authorization to
keep GPT subscription integration primary.
The October 11 investigation proposes the official pinned Codex app-server over
stdio, with included-usage checks and explicit refusal of model/provider/API
fallback. See [the feasibility record](GPT_SUBSCRIPTION_FEASIBILITY.md).
The local real-model test and current usage suitability remain unresolved;
42 passing synthetic protocol/filesystem fixtures do not accept the transport.
ADR-004 may be simplified if a documented single-writer prototype is explicitly
chosen, but sync conflicts must remain detectable rather than silently resolved.
