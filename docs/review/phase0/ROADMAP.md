# Development roadmap and bounded Phase 1 plan

Phase 0 research/design artifacts are prepared. Architecture approval, real
inference and desktop runtime validation remain distinct milestones.

**Required Phase 0 follow-up:** demonstrate a supported GPT/ChatGPT subscription
transport with integration controls, or document the precise unresolved blocker.
The user confirmed subscription integration as the primary path on October 10,
2026; optional Ollama cannot fulfill this gate. Claude Code subscription support
is optional and needs its own feasibility review.
The October 11 pinned Codex probe is prepared and fixture-tested; cloud startup
remains blocked by the managed read-only home. The next concrete action is the
[account-specific local smoke test](../../GPT_SUBSCRIPTION_FEASIBILITY.md), followed by
review of subscription suitability, isolation and architecture. Phase 1 has not
started and is not authorized.

## Phase 1 scope

Deliver a loadable plugin with safe catalog notes and persistent evidence
infrastructure. No interactive model tutoring, automatic grading, planner, FSRS,
dashboard or Voice import UI in this phase.

1. **Initialize development tooling.** Strict TypeScript, esbuild, pinned Obsidian
   types, one test runner, npm lockfile, lint/typecheck/build scripts. Set a
   desktop-only manifest with the reviewed minimum version. Build output deployed
   only to the marked test vault via an explicit helper.
2. **Implement runtime schemas.** Domain, concept, competency, goal, session,
   snapshot, event and graph-reference types. Validate IDs, versions, timestamps,
   enums, rubric criteria and cross-entity references; invalid persisted input is
   quarantined/read-only rather than coerced into valid evidence.
3. **Implement repository boundaries.** Obsidian adapter for note creation/read,
   application-owned frontmatter updates, stable-ID index and rename handling.
   Introduce storage interfaces independent of Obsidian for core tests.
4. **Implement event and snapshot persistence.** Append/import/read/export,
   ID/content deduplication, per-writer serialization, correction/invalidation
   semantics and recoverable transactions. Keep raw conflicting data intact.
5. **Implement replay without mastery claims.** Rebuild evidence indexes and
   effective observation summaries from valid events; surface unresolved
   references. Projection hashes/revisions explain what was rebuilt.
6. **Add minimal commands/settings.** Configurable learning root; initialize
   generic/statistics/language examples, create and inspect a session record,
   rebuild index, import/export validated evidence fixtures. Define provider
   interfaces, but defer working provider adapters and conversation UI.
7. **Validate in the disposable vault.** Load/unload/restart tests and inspect
   preservation of manually authored body text, unrelated YAML and renamed notes.

## Required Phase 1 acceptance

- Plugin loads/unloads without leaked listeners; typecheck, tests and build pass.
- Catalog/session notes are created and retrieved through stable IDs.
- Records survive restart and caches can be deleted/rebuilt.
- Same event ID/content imports once; conflicting content is reported and retained.
- Replay is deterministic across import order and correctly resolves corrections.
- Interrupted writes recover without claiming an incomplete assessment is valid.
- Unknown schema versions and unresolved references are explicitly surfaced.
- Existing note text and unrelated properties remain intact; no primary vault used.
- Statistics and language fixtures use the same schemas and storage machinery.

Cloud automation verifies storage/core/build behavior. A real Obsidian desktop
session verifies loading, editor integration and restart behavior; do not mark
desktop criteria passed solely on mock adapters.

## Subsequent phases

| Phase | Outcome | Dependencies |
| --- | --- | --- |
| 2 | Explicit-submit Markdown lesson with deterministic mock, resume and completion | Foundation and provider seam |
| 3 | Required GPT/ChatGPT subscription integration and controls; optional Claude Code/Ollama; bounded context, streaming/cancellation | Demonstrated supported subscription transport and desktop tests |
| 4 | Validated automatic assessment, mastery policy, evidence correction | Reliable observations and versioned rubrics |
| 5 | Goals, prerequisites, candidate planner and explanations | Trustworthy mastery and graph validation |
| 6 | `ts-fsrs`, cards, due queues and linked review evidence | Separate review-item and competency states |
| 7 | Dashboard, standard Bases, external Voice import | Complete underlying learning loop |
| 8 | Performance, recovery/migrations, sync, accessibility, release docs | Representative end-to-end workflows |

Each phase has its own review and acceptance boundary. Phase 1 does not authorize
implementation of later phases. A minimal command/picker can support Phase 2
without bringing the polished dashboard forward.
