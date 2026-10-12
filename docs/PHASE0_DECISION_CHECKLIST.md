# Phase 0 decision checklist

Status: the owner explicitly approved A–H and requested a handoff for Phase 1
implementation. All eight directions below are accepted. The next task is the
bounded foundation in H; later phases and unresolved evidence are not approved
by implication. The owner subsequently authorized bounded Phase 1 implementation;
see [the current handoff](HANDOFF.md) for actual checks and remaining desktop gates.
Source documents: [PRD](PRD.md),
[architecture](ARCHITECTURE.md), [data model](DATA_MODEL.md),
[decisions](DECISIONS.md), [provider strategy](PROVIDERS.md) and [roadmap](ROADMAP.md).

## Already settled

- Windows is the initial product target; Linux is deferred.
- GPT through supported ChatGPT subscription integration is primary, with no
  automatic paid API/provider fallback. Claude and Ollama are optional.
- Useful individual linked notes must support concepts, competencies, goals and
  a navigable knowledge graph. Avoid unbounded files and routine whole-history reads.
- The Windows subscription transport smoke test passed all nine checks and
  cleanup. More smoke-test runs are not needed for this gate.
- Continuing through the web/cloud interface is the owner's current preference.

## Approved decisions

| ID | Decision | Recommended default | Consequence |
| --- | --- | --- | --- |
| A | Plugin architecture | Standalone Obsidian desktop plugin; keep learning core, storage, Obsidian and providers separate | Foundation can be tested without model calls or a running editor; no third-party engine fork |
| B | Data ownership and evidence | Authored Markdown definitions plus immutable submitted-response snapshots and append-only assessment/correction events; stable IDs | Editing a note never silently rewrites past evidence; corrections remain auditable |
| C | Storage location and sync | Configurable visible `Learning/Records/`; bounded per-writer segments, recoverable writes and conflict detection | No shared lifetime log; no silent last-writer-wins. Automatic cross-device conflict merging is deferred |
| D | Growth and context retrieval | Incremental indexes, bounded graph/source selection, source-linked summaries, context budgets and revision-based cache invalidation | Ordinary turns do not load/send the whole vault. Choose numeric limits and latency targets from Windows measurements; no performance guarantee yet |
| E | Lesson and progress semantics | Explicit answer submission; ordinary editing triggers no model request. Derive progress from validated evidence and keep recall scheduling separate from broader competence | No mastery from note views, exposure counts or one model grade; full mastery policy remains Phase 4 |
| F | Toolchain and UI | Obsidian minimum 1.11.4, Node 24 development, strict TypeScript; native Obsidian UI and declarative domain packs | Requires a compatible installed Obsidian version; React, executable domain packs and polished dashboards are deferred |
| G | Primary transport direction | Use official Codex app-server over stdio, pin/check its validated version, and retain fail-closed tool/model/provider controls | Accepts an experimental protocol maintenance burden. Production login lifecycle and isolation still need design/validation |
| H | Phase 1 scope | Build only the loadable Windows foundation: schemas, catalog notes, safe snapshots/events, recovery, deterministic evidence indexes, minimal commands and tests | No live tutoring adapter, automatic grading, planner, FSRS or dashboard in Phase 1 |

Approving G selects the candidate transport; it does not establish permission
under current plan terms or prove production isolation. Approving H accepts a
scope proposal; the later explicit implementation request authorizes that bounded work.

## Open evidence and implementation gates

These need investigation or tests, rather than a checkbox claiming they passed:

- **Current subscription-use suitability:** review official current terms and
  account/workspace eligibility for the intended non-coding tutor. The smoke test
  demonstrates operation, not product-use authorization. Web-only current terms
  were not verified from this cloud environment.
- **Shared authentication:** specify connect/disconnect without unexpected global
  CLI logout or account switching. Recommend stopping the plugin's connection on
  disconnect and making account-wide logout a separate explicit action.
- **Production isolation:** review suppression of tools, hooks, plugins, vault
  reads and history/context disclosure. Zero observed tools in one smoke test
  does not establish a production boundary. This is a gate before real integration.
- **Subscription failure behavior:** use existing synthetic quota/error fixtures;
  do not deliberately exhaust the subscription. Clearly state which backend error
  behavior remains unverified before provider acceptance.
- **Storage/retrieval scale:** implement bounded rollover and incremental reads,
  then benchmark representative Windows histories. Correctness and cache-rebuild
  tests belong to foundation acceptance; full retrieval arrives with its workflow.
- **Windows Obsidian runtime:** cloud build/core checks cannot replace actual
  load/unload/restart checks in the marked disposable Windows vault during Phase 1.

These gaps do not require more live probe turns now. Optional-provider research,
project licensing for distribution and later UI polish can remain deferred.
Phase 0 must not be described as fully closed while its provider/design review
is unresolved. A separately authorized storage-only Phase 1 can proceed with
explicitly recorded provider gates, because it implements no live provider.

## Copyable response

```text
A–H: approved, except [IDs and requested changes].
Open evidence gates: acknowledged; do not label them verified.
Phase 1: [not authorized yet / begin the bounded foundation described in H,
with unresolved provider gates tracked separately].
```

The review snapshots are a discussion surface; do not merge them into main.
After review, approved changes need clean delivery to the owning documents,
with current handoff and exact Git state preserved.
