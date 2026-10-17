# Phase 1 foundation handoff

## Scope and authorization

The owner approved A–H and explicitly authorized the bounded Phase 1 foundation.
Implementation is complete for the cloud core/build milestone; actual Windows
Obsidian runtime, sync and performance acceptance remain pending. No Phase 2,
live provider integration, grading/mastery policy, planner, FSRS, dashboard, Voice
UI or merge is authorized. Windows is the initial target; Linux desktop is deferred.

Use the existing `/workspace/tutor` checkout and branch `phase1/foundation`.
Startup was clean at `515ff45`; no local changes were reset or stashed. Main's
baseline and the review snapshots were not merged. Inspect actual HEAD/status
and remote again on pickup. Standing authorization covers handoff/checks/commit
and normal push of completed milestones; never force-push or merge by implication.

## Implemented milestone

- Desktop-only Obsidian 1.11.4 manifest, strict TypeScript, esbuild, ESLint,
  Node test runner, pinned dependencies and npm lockfile. No runtime provider dependency.
- Strict version-1 catalog/session/graph, exact snapshot, event and fixture
  schemas. Stable-ID and rename handling; copied IDs and unresolved typed
  references are surfaced. General links do not imply prerequisites or evidence.
- Owned `tutor` frontmatter updates preserve body text, comments, unrelated YAML
  bytes and line endings; active unsaved buffers use editor range updates.
- Serialized bounded per-writer segments, immutable snapshots, idempotent
  imports, raw conflict retention, writer binding/run detection and recoverable
  pending/commit transactions. Incomplete transactions are withheld.
- Deterministic correction/invalidation replay, source-linked observation
  statuses, ID/target/reference locators, bounded recent queries, revision-based
  checkpoints and rebuildable caches. No mastery from counts or fixture levels.
- Seven native commands for examples, session creation/inspection, rebuild,
  validated fixture import/export and diagnostics; settings for the learning root.
  Declarative generic/statistics/language examples use the same machinery.
- Explicit deployment/fixture/benchmark helpers require the exact existing
  disposable marker and reject symlinked destinations. Deployment preserves
  community-plugin enablement/settings. Nothing touched a primary vault.

The implemented contract and provisional numeric limits are in
[PHASE1_FOUNDATION.md](PHASE1_FOUNDATION.md). Runtime schemas live in
`src/core/schemas.ts`; `proposed-data-model.ts` is a historical later-phase design
reference. Records are authoritative; caches/checkpoints are disposable.

## Actual validation

Observed October 11, 2026 in America/New_York (UTC reports extend into October 12).

- `npm run check`: lint, strict typecheck, application tests and desktop bundle
  passed; **32 tests, zero failures/skips**. Includes mock plugin lifecycle,
  unsaved editor preservation, catalog renames/copies, unknown versions,
  idempotency/conflicts, lineage, injected snapshot/event/torn-event/commit/
  torn-commit/cleanup crashes, rollover, oversize handling, cache failure/loss,
  writer/sync conflicts and targeted/full replay checks. A follow-up regression
  verifies uncommitted records cannot displace committed recent observations.
- `bash tools/phase0/validate.sh`: strict historical/API compilation plus
  **10 HTTP and 44 synthetic Codex fixtures**, zero failures/skips. The validator
  now ignores the application tsconfig for its explicit historical inputs and
  reports actual cases with Node's non-isolated runner. No live smoke test ran.
- `npm run benchmark`: 10,000/100,000-event core scale fixtures passed targeted/
  full agreement and selected-file read checks. One target segment cold; zero
  reads warm. [Recorded cloud metrics](phase1-cloud-scale.json) are Linux Node
  core measurements, not Windows desktop acceptance. Concentrated 10,000-record
  recent-window reads are separately tested. Startup still validates all sources.
- `npm run fixtures:test-vault` and repeat: created idempotent definitions,
  synthetic sessions and fixture files, preserving existing notes. No automatic
  evidence import or grading. `npm run deploy:test-vault` copied the built plugin
  only to `/workspace/tutor-dev-vault-phase0`; it has not been opened in Obsidian here.
- Documentation local links, whitespace, package/manifest consistency and the
  bounded generated segments were checked before delivery. Build/cache/log files,
  credentials and disposable-vault histories are excluded from the commit.

Observed October 17, 2026 (UTC): the owner reported Windows step 4 passed lint
and typecheck, then failed to find the compiled test files. The runner's
forward-slash-only substitution left Windows `tests\*.test.ts` paths pointing
outside `work/tests`. It now uses native basename/join operations. Two added
regressions exercise Windows/POSIX separators and filenames with spaces.
`npm run check` passed on Linux Node v24.19.0: lint, strict typecheck, **34 tests,
zero failures/skips**, and build. Windows separators were simulated with
`node:path.win32`; the corrected runner still needs the owner's actual Windows
rerun. No vault, deployment, benchmark or live-provider commands were run for
this fix. Dependency versions are unchanged.

## Remaining acceptance and limits

Follow [PHASE1_WINDOWS_ACCEPTANCE.md](PHASE1_WINDOWS_ACCEPTANCE.md) in the marked
Windows vault. Actual enable/disable/restart, editor integration, link navigation,
Windows locks/sync behavior, Obsidian memory/startup/retrieval measurements and
limit review are **unverified**. Mock lifecycle cleanup is not desktop evidence.
Cloud full replay consumed substantially more memory than a target query; the
single scale process reached about 1.21 GiB cumulative peak RSS including full
projections, fixture generation and a second index. There is no promised Windows
latency/memory threshold. Revision caches aid observed-change audit but cannot
reconstruct bytes destroyed externally after cache deletion.

The Windows GPT probe 0.0.3 already passed all nine live checks and cleanup on
Node v24.20.0, official CLI 0.162.1, `gpt-6.1-sol`, with included usage allowed,
zero observed tools and no reported fallback. [Sanitized evidence](gpt-subscription-windows-live-passed.json).
No rerun is needed. Provider terms/eligibility for non-coding tutoring, shared
authentication/connect/disconnect, production tool/hook/vault-read isolation and
real subscription-failure behavior remain explicitly **unverified**. The managed
cloud home restriction was not repaired or bypassed. See [PROVIDERS.md](PROVIDERS.md).

## Next concrete action

Update the Windows checkout from `origin/phase1/foundation` without discarding
local changes, then rerun `npm.cmd run check` in step 4 of the
[expanded Windows guide](PHASE1_WINDOWS_ACCEPTANCE.md). Expect 34 passing tests
and a successful build before deployment. Continue the documented Windows
acceptance and measurements, record actual results and review provisional limits
before declaring Phase 1 accepted. Address any foundation failures on this branch.
Do not advance to Phase 2, instantiate a live provider or merge the review
snapshots/main without a new user instruction.
