# Phase 1 implementation contract

Implemented October 11, 2026 (America/New_York). This is the bounded development
foundation approved through A–H and the explicit implementation request.
The owner reports Windows steps 1–9 passed, and the
[saved Windows acceptance report](phase1-windows-acceptance.json) passes all
three automated groups. Its benchmark attachment is unavailable; manual app
performance/limit review was waived. No provider, model request,
lesson interaction, grading policy, mastery, planner, FSRS, dashboard or Voice UI
is implemented.

## Runtime contract and ownership

`src/core/schemas.ts` is authoritative for schema version 1. The Phase 0
`proposed-data-model.ts` remains a design reference for later work, not an import
format. Strict Zod schemas reject unknown keys, versions, invalid lowercase UUIDs,
UTC timestamps, enum values, duplicate references, malformed rubrics and incorrect
snapshot hashes. No input coercion or schema migration occurs.

Catalog notes use one application-owned `tutor` frontmatter object, with `kind`,
`schemaVersion`, stable `id`, creation/update timestamps and kind-specific fields.
Domain, concept, competency, goal, session and typed graph-edge schemas exist.
Catalog definitions remain Markdown-authoritative. Identity resolves through the
index, independently of filenames; copied IDs are conflicts. Typed endpoints,
domain/session/target references, rubric dimensions and prerequisite cycles are
checked. Ordinary Markdown links add no prerequisite or learning evidence.

`CatalogRepository.update` replaces only the YAML range belonging to `tutor`.
It preserves body text, unrelated property bytes, comments and line endings.
Malformed YAML, changed identity and unsafe alias replacement stop the update.
The Obsidian adapter edits the active unsaved buffer with one targeted range;
closed notes use `Vault.process`. No whole-note disk replacement competes with a
live buffer. Unrecognized catalog records remain untouched and read-only.

Phase 1 sessions contain bounded target/source references and lifecycle fields.
They have no conversation/turn arrays or automatic answer submission. Snapshots
contain exact exercise/response text, session/turn/exercise/submission UUIDs,
assistance, tested-context key, immutable timestamps and a SHA-256 over all
fields except `contentHash`. A new attempt requires a new submission key; reuse
with different content is a conflict. Snapshot lineage must resolve without
cycles or cross-session/exercise substitution.

Events support `assessment.recorded`, `assessment.superseded`,
`response.invalidated`, `response.submitted` and `session.status_changed`.
Assessments retain their rubric snapshot, complete criterion results, confidence,
assistance and native-text/manual provenance. A native assessment must match its
snapshot's session, exercise, context, assistance and exact evidence excerpt.
Imported manual observations describe their source hash/reason. Fixture levels
are synthetic test data; the application does not generate grades or declare
mastery. External Voice and review events are deferred.

## Persistence and recovery

The root defaults to `Learning`; settings accept visible, Windows-safe relative
folders. Changing it requires plugin reload and does not move or overwrite data.
`Records/` contains:

| Folder | Contents and authority |
| --- | --- |
| `Events/<writer-id>/<segment-id>.jsonl` | Header plus bounded append-only event lines |
| `Responses/<snapshot-id>.json` | Immutable exact snapshots |
| `Pending/<transaction-id>.json` | Validated recoverable transaction intention |
| `Commits/<transaction-id>.json` | Exact event/snapshot member hashes; authoritative completeness |
| `Imports/` | Canonical validated, rejected or conflicting original imports |
| `Conflicts/<hash>.json` | Retained raw variants; no automatic winner |
| `Writers/<writer-id>.json` | Writer ID and hashed host/vault binding; no credentials |
| `Cache/` | One bounded observed revision per source and projection checkpoints; derived |
| `Exports/<export-id>-<part>.json` | Validated bounded evidence fixtures |

One process serializes all repository operations. Each installation has a saved
writer UUID and each process uses a fresh run/segment UUID. Restarts never reopen
an earlier process's segment for appending. Imported envelope writer/transaction
IDs remain origin metadata; the local ingestion transaction commits their exact
content hashes. A copied installation binding or a newly observed overlapping run
of the same writer blocks further writes. Sync copies with mismatched filenames
are quarantined while their valid IDs still participate in conflict detection.
This does not certify real Windows multi-device synchronization.

Write order is: retain import, persist pending intention, persist snapshots,
append events, write a commit, then remove the pending intention. A complete
commit requires every declared member to exist with its exact hash in a valid
source. Earlier independently committed transactions remain readable. An event
without a complete commit is withheld; an orphan snapshot is surfaced, never
treated as an assessment. Startup/rebuild retries this installation's validated
journals idempotently. Foreign, invalid or conflicted journals remain intact for
explicit recovery. Torn event lines remain read-only and recovery uses a fresh
segment. A torn commit remains intact and recovery writes a separate valid commit.

Unknown versions, malformed/oversized records, incomplete commits and missing
segments produce diagnostics. The app preserves raw files rather than repairing
or truncating them silently. Same-ID/same-canonical-content imports append once;
different content retains both variants and makes the affected evidence ineligible.
A conflicting batch accepts none of its new records. Snapshot/submission conflicts
also invalidate applicable observations. External changes archive the previously
observed value when the derived revision cache is available; if it was deleted,
the original commit hash and current raw file still expose the change, but the
application cannot reconstruct externally destroyed bytes. The app never uses a
cache to replace a missing authoritative source.

## Replay, indexes and bounds

Policy `effective-evidence.v1` reports source-linked observation statuses:
`effective`, `superseded`, `invalidated`, `unresolved` or `conflict`. “Effective”
means technically applicable evidence, not successful learning or mastery.
Independent ordering uses assessment timestamp and event UUID. Correction chains
resolve explicit references first; missing endpoints, endpoint conflicts,
cross-competency/session replacements, cycles, forks and multiple predecessors
withhold the affected component. Old evidence stays available for audit.
Invalidation excludes its snapshot's applicable observations. Changing current
definitions does not rewrite historical rubric snapshots.

Segment revisions and event ID/hash/line locators feed competency/session,
snapshot and correction-dependency indexes. Changed-file notifications parse only
the changed authoritative file; metadata indexes are rebuilt from the retained
locators. Conservative projection invalidation clears the bounded memory cache.
Ordinary recent queries select committed assessments for the requested window
plus correction/invalidation dependencies. They read selected bounded segments, not
unrelated history. A fully cached target can supply the same recent window with
no reads. The returned `coverage` distinguishes those cases. Full target replay
and full-ledger replay are explicit audit/recovery operations.

Policy version, definition revision, input hash and projection revision explain
the inputs. Derived per-query checkpoints list selected IDs and segment hashes;
they are never trusted as evidence or used to skip source validation at startup.
Deleting all caches is supported. Startup validates authoritative segments/commits
and rebuilds metadata; it still scales with total history. Core replay is
synchronous within an explicit operation; actual Windows responsiveness during
large rebuilds remains unverified after the manual routine was waived.

| Limit | Implemented value |
| --- | --- |
| Event JSON | 32 KiB UTF-8, excluding the newline |
| Immutable snapshot JSON | 128 KiB UTF-8 |
| Event segment | 1 MiB including header/newlines, at most 256 events |
| Fixture/import/journal | 2 MiB; at most 128 events and 16 snapshots per fixture |
| Catalog note | 256 KiB; oversized existing notes remain untouched |
| Derived revision cache/checkpoint shard | 2 MiB; failure does not block authoritative writes |
| Ordinary observation window | 50 by default; explicit maximum 256, plus reference dependencies |
| Memory projection cache | At most 16 query/target entries |
| Inspect dialog | At most 16 targets, 50 observations per target and 100 diagnostics per section |

These are provisional foundation limits, enforced and tested for rollover and
rejection without truncation. Semantic correction dependencies may exceed the
recent window; no claim of a constant-cost arbitrary correction graph is made.
The owner waived the manual Windows performance/limit-review routine on October
17, 2026 (America/New_York). The numeric limits remain provisional; no Windows
application performance acceptance is claimed. No model context selection or
budget implementation belongs to this phase.

## Commands, helpers and evidence

The desktop-only plugin targets Obsidian 1.11.4 and native UI. All commands require
the exact existing `.tutor-phase0-test-vault` marker. Its seven commands initialize
generic/statistics/language examples, create a session from an existing
domain/competency/goal, inspect stable records/evidence, rebuild/recover, import a
visible JSON fixture by vault-relative path, export the active session in bounded
parts, and inspect storage diagnostics. Registered listeners and open dialogs are
owned by plugin lifecycle; mocks check teardown. No provider is instantiated.

`npm run fixtures:test-vault -- VAULT [ROOT]` creates idempotent definitions,
synthetic session notes and three validated fixture files without importing them.
It preserves existing/renamed catalog notes and refuses a changed existing fixture.
`npm run deploy:test-vault -- VAULT` copies only the built plugin and manifest to
the marked vault, preserving community-plugin enablement/settings. Helpers reject
unmarked targets and symlinked destinations. See
[Windows acceptance](PHASE1_WINDOWS_ACCEPTANCE.md).

`npm run acceptance:test-vault -- VAULT` replaces manual comparisons/conflict
steps and creates a unique JSON report under `work/`. It audits `Learning`
read-only, including deduplication, status and snapshot links, and checks the
existing derived cache. Mutation tests use a newly allocated
`FoundationAcceptance/<run-id>` subtree: duplicate import, export/reimport,
cache deletion/fresh-ledger replay, authored-content preservation, copied IDs,
conflicting events and unknown schemas. Deliberate conflicts stay there, leaving
the ordinary baseline intact. The helper validates the marker and refuses
symlinked paths; reports/histories are preserved between runs. It does not load
Obsidian or a provider. `--audit`, `--authored`, `--cache`, `--exports` and
`--session-stdin` supply targeted read-only checks/clipboard instructions.

Cloud scale results are in [phase1-cloud-scale.json](phase1-cloud-scale.json).
The measured Node v24.19.0 Linux core run used 100 observations per target; cold
and warm startup below measure the ledger, excluding catalog generation/loading.

| Events / targets | Cold / warm ledger startup | Cold / warm target | Selected segment reads | Full replay |
| --- | --- | --- | --- | --- |
| 10,000 / 100 | 712 / 589 ms | 17.7 / 0.18 ms | 1 / 0 | 1,031 ms |
| 100,000 / 1,000 | 7,064 / 6,403 ms | 9.2 / 0.04 ms | 1 / 0 | 11,109 ms |

Both targeted/full outputs agree. A separate concentrated 10,000-observation test
checks a cold recent window against full replay and limits reads to selected
segments. The scale process's cumulative peak RSS was about 1.21 GiB, including
fixture generation, full projection construction and a second retained index;
this is not an isolated startup or Obsidian-memory measurement. No Windows
latency/memory acceptance or Linux desktop support is implied.
