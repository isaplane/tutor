# Phase 1 implementation handoff

## Authorization and delivery

The owner explicitly approved decision-checklist A–H and requested a handoff for
Phase 1 implementation. The next task is the bounded storage/plugin foundation
in [ROADMAP.md](ROADMAP.md). This handoff task implements no application code.
Phases 2+, live tutoring/provider adapters and merging are not authorized.
Windows is the initial target; Linux is deferred. Continue through the cloud web
interface; local migration is optional and is not a prerequisite.

Implementation checkout/branch: `/workspace/tutor`, `phase1/foundation`.
It starts from verified main baseline
`bee802c63d3ed3be1814ae7150baaf5ee4213903`. Approved source docs were brought
forward from review commit `3556a785edf6ad7236b8c99367510d6c10fa1150` without
merging the review branch or including `docs/review/phase0` snapshots.
Inspect actual HEAD/status and remote on startup. The milestone commit/push is
reported in chat; no self-referential commit SHA is embedded here. No force push.

## Accepted directions

[DECISIONS.md](DECISIONS.md) records the accepted architecture directions; the
[checklist](PHASE0_DECISION_CHECKLIST.md) records A–H approval.

- Standalone Windows Obsidian plugin; independent learning core, storage,
  Obsidian adapters and providers; native UI and declarative domain packs.
- Obsidian minimum 1.11.4; Node 24 development; strict TypeScript.
- Individual linked concept/competency/goal definitions at useful granularity;
  stable IDs and source-linked progress. General links are not prerequisites.
- Immutable submitted-answer snapshots and append-only assessment/correction
  evidence. Preserve authored notes and unrelated properties.
- Configurable visible `Learning/Records/`, bounded per-writer segments,
  recoverable writes, explicit sync conflicts and deterministic projections.
- Incremental indexes, bounded source/graph selection, revision-based caches,
  source-linked summaries and context budgets. Actual limits/scale results need
  implementation and Windows measurement; no guaranteed performance is claimed.
- Official Codex app-server is the primary integration direction, with no paid
  API/model/provider fallback. Claude/Ollama remain optional. No live adapter in
  Phase 1; connection and production-isolation questions remain separate gates.

## Verified evidence and limits

- Windows user-supplied probe 0.0.3 on Node v24.20.0 and official CLI 0.162.1
  passed all nine live checks and cleanup with `gpt-6.1-sol`, included usage
  allowed, zero observed tool items and no reported paid/provider fallback.
  [Sanitized passing report](gpt-subscription-windows-live-passed.json).
  No further live smoke-test run is required; no live requests ran in this task.
- Probe 0.0.2's normal-user-message false rejection was fixed in 0.0.3; regression
  fixtures cover user messages and safe rejection diagnostics.
- The managed cloud home remains read-only for app-server startup. Windows
  success does not repair that restriction or prove a production boundary.
- Git native fetch/push works; GitHub API requests fail at proxy CONNECT with
  403. PR comments were supplied via screenshots, applied to owning documents,
  and reviewed through the checklist. Do not request credential values or claim
  the PR was merged/resolved.
- No plugin manifest, application package/lockfile, src tree or build exists yet.
  Phase 0 design interfaces are not runtime schemas. Windows Obsidian runtime,
  sync behavior and scale benchmarks are untested.

## First implementation milestone

1. Inspect AGENTS, PRD, architecture/data model/decisions/roadmap and Git state.
   Use the existing checkout; no worktree unless requested. Preserve local work.
2. Initialize a minimal desktop-only plugin, strict TypeScript, esbuild (Obsidian
   external), pinned dependencies and committed npm lockfile. Choose one test
   runner; the existing Node runner is a reasonable default. Add meaningful
   typecheck/test/build commands. Review pinned tools before changing versions.
3. Implement runtime schemas and storage interfaces for catalog IDs, snapshots,
   events and graph references. Introduce author-preserving note operations,
   bounded segmented storage, idempotency, conflict reporting and recovery.
4. Build deterministic effective-evidence indexes and incremental/full replay
   checks without inventing mastery rules. Validate rollover/oversize handling
   and correction/invalidation across segments; select documented concrete limits.
5. Add minimal settings/commands and fixture import/export, then validate Windows
   load/unload/restart in the marked disposable vault. Cloud checks verify core
   and build behavior; the owner must perform actual Windows Obsidian checks.

Work in coherent milestones within the Phase 1 scope; do not stop at scaffolding
and describe the whole foundation as done. Use the complete roadmap acceptance
list, including restart/cache rebuild, conflicting IDs, interrupted writes,
unknown versions, renamed notes and preserved user content. No mock grades or
note-view counts establish mastery. Performance testing cannot silently replace
correctness checks or discard old evidence.

## Existing tooling and checks

Research tools: `/workspace/.tutor-phase0-tools`; official CLI:
`/workspace/.tutor-phase0-codex`; npm cache: `/workspace/.cache/npm`.
From `/workspace/tutor`, run `bash tools/phase0/install-tools.sh` and
`bash tools/phase0/install-codex.sh` if refreshing, then
`bash tools/phase0/validate.sh`. Use the marked vault
`/workspace/tutor-dev-vault-phase0` via `node tools/phase0/prepare-test-vault.mjs`.
Never use the primary vault. No persistent service is currently required.
Phase 1 must create explicit helpers for build deployment to the marked vault.
The local PowerShell equivalents in LOCAL_DEVELOPMENT_WINDOWS.md remain optional
and were not executed on the owner's machine during this task.

Current handoff validation: strict compilation plus 10 HTTP and 44 Codex fixtures
passed again for this milestone with zero failures/skips.
Documentation links and whitespace are also checked. No application build or
Obsidian desktop test can run before implementation exists.

## Open gates before real provider integration

Current official subscription terms/eligibility for non-coding tutoring, shared
CLI login/disconnect semantics, production suppression of hooks/tools/vault reads,
and subscription-failure behavior remain unresolved evidence. Architecture
approval does not label them verified. Record them in the provider strategy and
resolve before live integration/release; the storage-only foundation can proceed.
No deliberate quota exhaustion, credential extraction, silent provider switch
or API fallback. Licensing/distribution remains a later explicit decision.

At each milestone, update this handoff and owning docs, run appropriate checks,
commit and push under the standing AGENTS authorization. Do not merge or begin
Phase 2 without a new instruction. Preserve this branch and the review branch.
