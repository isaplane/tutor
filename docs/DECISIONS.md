# Accepted architecture directions from Phase 0

The owner approved Phase 0 checklist A–H and requested a handoff for bounded
Phase 1 implementation. ADR-001 through ADR-010 below are accepted directions.
Numeric limits, runtime schema details and measured performance targets remain
implementation choices to validate. The approved Codex transport direction does
not establish current product-use suitability or production isolation.

| ID | Accepted direction | Reason and consequence |
| --- | --- | --- |
| ADR-001 | Standalone desktop plugin | Existing forks leave the central competency/evidence/session work intact and inherit broader feature surfaces |
| ADR-002 | Separate learning core, Obsidian adapters and providers | Test deterministic logic without Electron; preserve domain/provider independence |
| ADR-003 | Markdown catalog, immutable snapshots, append-only event records | Keep learning history inspectable and replayable without a database service |
| ADR-004 | Bounded per-writer JSONL segments, incremental indexes and recoverable transactions | Reduce concurrent appends and make partial cross-file writes diagnosable; complexity must be bounded in Phase 1 |
| ADR-005 | Explicit submissions with response snapshots | Ordinary edits invoke no model; assessments survive renames and later edits |
| ADR-006 | Versioned deterministic projections | Rebuild indexes first; introduce evidence-based mastery only in Phase 4 |
| ADR-007 | Required primary GPT/ChatGPT subscription integration; optional Claude Code subscription and Ollama; mock for development | Accepted provider priority. Official Codex app-server direction is accepted; bounded Windows live feasibility passed; production controls and usage review remain open. No automatic paid/provider fallback |
| ADR-008 | Native Obsidian UI and standard Bases initially | Minimize the early UI/dependency surface; dashboards remain Phase 7 |
| ADR-009 | Obsidian minimum 1.11.4, Node 24 development | Public secret storage is available; runtime/editor behavior still needs desktop validation |
| ADR-010 | Domain configuration as declarative data | Add statistics/language fixtures without changing the engines or executing untrusted pack code |

No project license was selected. No competing-plugin implementation was copied.
AGPL native engine reuse requires a separate distribution/integration review.

The official pinned Codex app-server transport is accepted as the integration
direction, with included-usage checks and explicit refusal of model/provider/API
fallback. The Windows live smoke test passed all nine checks. Current usage
suitability, shared authentication and production isolation remain gates before
live provider integration, not completed evidence. No live adapter belongs in
Phase 1. See [the feasibility record](GPT_SUBSCRIPTION_FEASIBILITY.md).
ADR-004 may be simplified if a documented single-writer prototype is explicitly
chosen, but sync conflicts must remain detectable rather than silently resolved.

## Owner review requirements

The owner’s review defers Linux and sets Windows as the initial target. Linked
Markdown definitions must support progress across concepts, competencies and
goals and a navigable web from simpler to advanced ideas. Vault growth must not
produce unbounded files or routine whole-history reads. These are accepted user
requirements; segment/checkpoint/context policies in the architecture and data
model are accepted directions; numeric limits and unimplemented details still
need validation. Those individual comments did not approve the whole design. The subsequent
explicit approval of checklist A–H accepts the directions above and prepares
the bounded Phase 1 foundation as the next implementation task.

Use the [Phase 0 decision checklist](PHASE0_DECISION_CHECKLIST.md) to approve or
revise these proposals and distinguish open evidence from Phase 1 authorization.
