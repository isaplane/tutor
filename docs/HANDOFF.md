# Phase 1 foundation handoff

## Scope and authorization

The owner approved A–H and explicitly authorized the bounded Phase 1 foundation.
Implementation and the requested Phase 1 verification are complete with documented
deferrals. The owner reports Windows steps 1–9 passed; the saved Windows automated
acceptance report passes all three groups. Its benchmark attachment is unavailable.
Manual app performance/limit review was waived, with evidence unverified and
limits provisional. Actual Windows sync/locks and unsaved/owned-write paths
remain unverified. No Phase 2, live provider integration, grading/mastery policy,
planner, FSRS, dashboard, Voice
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
`node:path.win32`; the corrected runner needed the owner's actual Windows
rerun at that point (subsequently reported passed below). No vault, deployment,
benchmark or live-provider commands were run for this fix. Dependency versions
are unchanged.

Later October 17, 2026 (America/New_York): the owner reported Windows steps 1–9
without issues, and supplied session `96dd33d7-1c92-4392-b62d-abe7d6c5a738`
targeting `7fb25605-28fc-41ca-80cc-b1f145bfb8c6`. Feedback: modal text cannot be
copied; no manual ID/count/status/folder comparisons; use terminal commands,
Source mode copying and concrete Obsidian actions. The settings shortcut failed
through the modal, so open-dialog unload remains unexercised. The owner stopped
the tedious manual step 10 after a `331 MB` reading at 10k events, and authorized
automating or skipping steps 10–12. This is one observation without a known
baseline/metric definition or timings; manual app performance/numeric limit
review is waived, not passed. Do not request that routine again.

The new `npm run acceptance:test-vault -- VAULT` audits the original fixtures and
cache read-only, runs duplicate/export/cache/authored-preservation/copied-ID/
event-conflict/unknown-schema checks in a fresh `FoundationAcceptance/<run-id>`,
and saves a unique JSON report with existing Node benchmark results and explicit
skipped/unverified gates. Source-YAML, authored-marker, cache and export-queue
modes replace manual comparisons. No runtime plugin/provider behavior changed.
Cloud `npm run check`: **38 tests, zero failures/skips**, lint, strict typecheck
and build passed. Native filesystem CLI modes and two complete repeat runs
passed in separately allocated roots inside the marked vault. SHA-256/path
comparisons proved the original `Learning` and audited fixture trees unchanged;
the unmarked checkout was refused. Windows execution was pending at this point;
the owner subsequently supplied the passing report below. No desktop run, deployment,
benchmark regeneration or live GPT request occurred for this update.

On October 17, 2026 at 4:31 p.m. EDT (`2026-10-17T20:31:22.219Z`), the
owner-supplied [Windows report](phase1-windows-acceptance.json) passed all three
groups on Windows x64/Node v24.20.0: existing fixture audit, rebuilt cache and
isolated filesystem acceptance. The raw JSON is preserved without the command
preamble's local vault path. Its run root is
`FoundationAcceptance/388f7cc1-af19-4313-b5cd-4204c1f2757f`.
This confirms Windows execution of the default helper, not every targeted mode
or PowerShell clipboard loop. `benchmark.status` is `NOT_AVAILABLE`: the saved
report or referenced fixtures were missing; this does not identify which. Prior
step 9 success remains owner-reported without archived Windows numeric results.
No benchmark/GPT rerun or further manual testing is requested. Skipped checks
and provisional limits remain explicit. This evidence-recording update changes
documentation only; validation checks the JSON, local links and whitespace.

## Remaining acceptance and limits

Follow [PHASE1_WINDOWS_ACCEPTANCE.md](PHASE1_WINDOWS_ACCEPTANCE.md) in the marked
Windows vault. Positive steps 1–9 are owner-reported pass; do not require a rerun.
The default helper's Windows run passed. Windows locks/sync, unsaved buffers,
owned-frontmatter write integration and open-dialog unload are **unverified**.
Manual app memory/startup/retrieval and numeric review are **waived/deferred**,
with provisional limits retained. Mock lifecycle cleanup is not desktop evidence.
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

No further owner testing is requested for this bounded Phase 1 milestone.
The positive Windows flow is owner-reported pass and automated Windows evidence
is archived. Keep missing numeric benchmark evidence, waived app performance/
limit review and unverified platform/provider gates explicit. Address any newly
reported foundation issue on this branch.

The owner requested a Phase 2 summary and next-chat prompt. The bounded
[Phase 2 plan and authorization prompt](PHASE2_PLAN.md) are prepared; no Phase 2
implementation has started. Its outcome is an editable Markdown lesson using a
deterministic local mock, explicit submission/exact snapshots, safe continuation,
cancellation, resume and completion. The next chat should use the same checkout
and a `phase2/mock-lessons` branch from the completed foundation tip after the
owner pastes the prompt. Automate comparisons/reporting and keep actual Windows
interaction checks short. Planning changed documentation only; validation checks
links, scope and whitespace. Live integration and all merging remain outside scope.
