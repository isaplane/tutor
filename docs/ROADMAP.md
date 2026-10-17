# Development roadmap and bounded Phase 1 plan

Phase 0 research/design artifacts are prepared. Architecture approval, real
inference and desktop runtime validation remain distinct milestones.

**Phase 0 status:** architecture/checklist A–H approved; the bounded Windows
subscription smoke-test gate passed. Current product-use suitability and
production isolation/lifecycle evidence remain open before live integration.
Optional Claude/Ollama work is not required for the foundation.
The Windows probe 0.0.3 passed all nine live checks using official CLI 0.162.1;
managed cloud startup remains blocked by read-only home. Remaining Phase 0 review
covers current subscription suitability, production isolation, shared login and
architecture/data ownership. Windows is the initial desktop target; Linux is
deferred. The owner approved checklist A–H and requested the Phase 1 implementation handoff.
The bounded foundation below is implemented and cloud-checked on
`phase1/foundation`. The owner reports Windows steps 1–9 passed; the new automated
acceptance helper still needs a Windows run. Manual application performance and
numeric limit review were waived on October 17, 2026 (America/New_York), and
remain unverified/provisional rather than passing. Provider
review gates remain tracked separately, with no live adapter in Phase 1.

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
   Enforce reviewed record/segment limits and test rollover. Maintain targeted
   indexes/checkpoints without removing authoritative history; invalidate affected
   projections on corrections, missing segments and definition edits.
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
- Bounded segment rollover, oversized-record handling and changed-record replay
  preserve all evidence. Scale fixtures verify ordinary targeted reads do not scan
  the full history. Full replay and incremental results must agree. The owner
  waived the manual Windows memory/startup/retrieval routine and per-limit review;
  retain these as deferred evidence and the numeric limits as provisional.

Cloud automation verifies storage/core/build behavior. A real Obsidian desktop
session verifies loading, editor integration and restart behavior; do not mark
desktop criteria passed solely on mock adapters.

## Phase 1 milestone status

Cloud implementation milestone: complete. See [the implementation contract](PHASE1_FOUNDATION.md)
and [handoff](HANDOFF.md) for exact checks and limits.

| Acceptance | Evidence/status |
| --- | --- |
| Typecheck, lint, tests, build | Cloud passed; 38 tests, no failures/skips; owner reports corrected Windows check passed |
| Plugin load/unload and listeners | Mock teardown passed; owner reports Windows positive UI steps passed; internal listener counts/open-dialog unload unverified |
| Stable catalog/session IDs, renames and copied IDs | Core passed; owner reports Windows creation/renames passed; new automated conflict helper Windows run pending |
| Restart and cache deletion/rebuild | Core passed; owner reports Windows step 8 passed |
| Same-ID imports and retained conflicts | Core passed, including event/snapshot/submission conflicts |
| Deterministic corrections/invalidation | Core passed across import order and segments; no mastery policy |
| Interrupted writes | Six injected failure stages recover; Windows lock/crash behavior unverified |
| Unknown versions and unresolved references | Rejected/retained or ineligible with diagnostics; core passed |
| Authored body/unrelated YAML/unsaved text | Core passed; owner reports positive preservation check passed; unsaved/owned-write Windows paths unverified |
| Statistics/language shared machinery | Passed with the same version-1 schemas/repository |
| Segment rollover, oversize and changed/missing records | Core passed without truncation or automatic conflict winners |
| Targeted/full replay, 10k/100k scale | Cloud passed; owner reports Windows Node benchmark passed; app timings/memory/limit review waived and unverified |
| Primary vault use | None; helpers/runtime require the marked disposable vault |

Run the new automated acceptance helper on Windows and retain its actual report.
Do not request the waived manual performance routine again. Automated core checks
do not establish actual app performance, sync/lock behavior or a completed limit
review. No Phase 2, merge or new live probe is authorized.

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
