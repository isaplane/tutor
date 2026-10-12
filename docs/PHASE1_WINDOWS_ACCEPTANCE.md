# Windows Phase 1 acceptance — pending

Use Node 24 and Obsidian 1.11.4 or newer. The existing Windows GPT smoke test
already passed; do not rerun it for this task. Provider terms/eligibility,
authentication lifecycle and production isolation remain unverified.
These commands run no provider and require only the marked disposable vault.

From the existing checkout on `phase1/foundation`, preserving local changes:

```powershell
git status
npm.cmd ci --ignore-scripts --no-audit --no-fund
npm.cmd run check
if ($LASTEXITCODE -ne 0) { throw 'Foundation checks failed' }

$testVault = (Resolve-Path ../tutor-dev-vault-phase0).Path
npm.cmd run fixtures:test-vault -- $testVault
if ($LASTEXITCODE -ne 0) { throw 'Fixture preparation failed' }
npm.cmd run deploy:test-vault -- $testVault
if ($LASTEXITCODE -ne 0) { throw 'Deployment failed' }
```

If the disposable vault has not been prepared on Windows, first run
`node tools/phase0/prepare-test-vault.mjs ../tutor-dev-vault-phase0`. The preparer
refuses an arbitrary existing unmarked directory. Keep the checkout outside the
vault. Helpers copy the plugin but do not enable it automatically. Do not point
them at a primary vault or reuse a primary vault by adding a marker.

## Actual Obsidian checks

1. Open that disposable vault in Windows Obsidian, enable community plugins and
   enable **Adaptive Learning Foundation**. Record Obsidian/Windows/Node versions
   and any console error. Confirm no authentication or model request occurs.
2. Run **Initialize generic, statistics and language examples** twice. Inspect
   individual linked concept/competency/goal notes; the second run creates none
   and preserves existing notes. Add arbitrary body text, an unrelated nested
   YAML property and comments. Inspect the note and confirm they remain intact.
3. Open a statistics competency and run **Create a session record**. Record its
   stable ID. Run **Inspect active catalog/session record**; the session resolves
   its targets without a lesson or mastery claim.
4. Import `Learning/Fixtures/statistics.json` and `Learning/Fixtures/language.json`
   with **Import a validated evidence fixture**. These are synthetic storage
   observations, not automatically graded answers. Open their synthetic session
   notes and inspect source-linked evidence. Reimport each; expect duplicates,
   no second event line and unchanged snapshots.
5. Rename a catalog note and a synthetic session note using Obsidian. Inspect by
   stable ID and reopen their evidence. Add unsaved body text and an unrelated
   property before inspection; verify the editor text stays intact. Phase 1 has
   no public authored-definition editing UI, so the adapter's targeted owned
   update remains additionally covered by core/mock tests.
6. Open a diagnostics/inspection dialog, disable the plugin and close it. Confirm
   no leftover dialog or command/listener reactions. Re-enable, restart Obsidian,
   reopen the same notes and verify identities, snapshots and observation statuses.
7. With the plugin disabled, delete only `Learning/Records/Cache/`. Re-enable and
   run **Rebuild catalog and evidence indexes**. Confirm the same evidence survives
   and derived caches are recreated. Export an active synthetic session; import
   every exported fixture part in any order and expect only duplicates.
8. Copy a catalog note under a different filename with its ID intact. Run rebuild
   and expect a copied-ID conflict, with neither note overwritten. Keep the copy
   for audit or remove only this deliberate test copy. On a copy of a fixture,
   change the same event ID's confidence/result and import: expect a retained
   conflict and no automatic winner. Also import a copy with schemaVersion 2:
   expect an explicit rejection and retained original JSON.

Core automated tests inject torn/interrupted snapshot, event, commit and cleanup
writes, oversize records, missing segments, snapshot lineage and writer conflicts.
They are not proof of Windows filesystem locks or real sync behavior. Any manual
crash/sync reproduction must use copies inside this disposable vault and record
the exact failure/recovery; no primary vault test is authorized.

## Windows measurements and limit review

From the same checkout:

```powershell
npm.cmd run benchmark -- $testVault
if ($LASTEXITCODE -ne 0) { throw 'Scale correctness failed' }
Get-Content work/phase1-scale.json
```

This creates a unique `FoundationBenchmarks/` subfolder inside the marked vault.
It keeps fixture history separate from `Learning/` and never invokes a provider.
The report records 10,000/100,000-event correctness, selected segment reads,
ledger cold/warm startup, target/full replay time and process memory. Fixture
generation and full replay contribute to cumulative memory; do not interpret
that as isolated plugin memory.

Also record Obsidian process memory before/after enabling, cold/warm application
startup, command/rebuild latency and editor responsiveness. To exercise the
generated larger history in Obsidian, set the learning folder to that report's
fixture `root` and reload the plugin. The benchmark's catalog notes are under its
`Catalog/`; the plugin discovers them there. Its separate writer will not use
the benchmark writer's segments. Return to `Learning` and reload afterwards.
Review the enforced limits in [PHASE1_FOUNDATION.md](PHASE1_FOUNDATION.md) against
the measurements and record an accepted limit/latency decision. No performance
threshold is declared passed before that review.

Record results in `docs/HANDOFF.md` and `docs/TESTING.md`, distinguishing measured
Windows behavior from cloud/mock passes. A failing desktop acceptance item stays
open. Completing these checks does not authorize Phase 2, live integration or a merge.
