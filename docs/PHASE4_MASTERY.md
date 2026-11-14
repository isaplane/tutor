# Phase 4 milestone 3: explained mastery

Implemented November 14, 2026 (America/New_York), from `f839ccb` on
`phase4/assessment-mastery`, under the [authorized plan](PHASE4_PLAN.md).
This adds a deterministic policy and bounded reader over the existing
[durable assessments](PHASE4_DURABLE_ASSESSMENTS.md). Native assessment, correction
and mastery controls are still unwired. Package/runtime stays **0.3.17**.
No new owner test is needed until the complete native workflow is ready.

Follow-up: [0.3.18 learning settings](PHASE4_LEARNING_SETTINGS.md) now add separate
v2 submission-time spacing and configurable context coverage. This page remains
the historical v1 contract; v1 files/interpretation and the results below are intact.

## Explicit provisional rules

`src/core/mastery-policy.ts` defines strict `mastery-policy.v1` configuration.
Every policy identifies its own ID/revision and the exact domain/competency hashes,
names acceptable levels for **every** rubric criterion, selects confidence
categories and specifies required exercise types/contexts. Set ordering is
normalized before hashing; unknown fields/versions, duplicate rules, missing
criteria and unknown levels are refused. No label order or percentage implies
success. Policy JSON is bounded to **16 KiB**.

The opt-in examples in `src/domain-packs/mastery-policies.ts` configure the existing
statistics and language explanation competencies:

| Rule | Provisional example value |
| --- | --- |
| Accepted `reason` level | `supported` explicitly |
| Accepted evaluator confidence | `moderate`, `high` |
| Independent successes | At least 3 distinct whole-rubric successes |
| Sessions | At least 2 distinct session IDs |
| Statistics contexts | `statistics.sample_size`, `statistics.repeated_sampling` |
| Language contexts | `language.literal_meaning`, `language.situational_meaning` |
| Context coverage | At least 1 success in each named context, exercise type `explanation` |
| Contradiction recovery | At least 2 strictly later distinct whole-rubric successes in the same context/type |

Three successes require repeated demonstration; two sessions and named conditions
avoid treating one interaction as broad reliability. These are inspectable
implementation defaults for evaluation, **not calibrated educational thresholds
or owner-approved pedagogical facts**. Other competencies require explicit rules.
The examples are not automatically installed, inferred from model labels, or
applied to old notes. A rule fails if a definition adds an unconfigured criterion.

Context keys are exact app-captured declarations, not semantic proof of transfer.
The next native workflow must make their meaning and selection explicit. Distinct
sessions do not prove spacing or retention. Confidence describes the evaluator's
confidence, never a mastery probability. No FSRS, decay, due date or planner is added.

## From stored evidence to a stage

`src/core/mastery.ts` applies `explained-mastery.v1` after unchanged
`effective-evidence.v1` replay resolves supersessions, invalidations and conflicts.
For each target observation it validates the full durable attempt, requires
`validated` completion and exact equality with the committed assessment,
submission event and source snapshot, then applies educational eligibility.
The current target must still match its pinned definitions. Capture JSON or an
old `independent` / `native_text` label alone cannot qualify.

Generated, legacy and manual records stay visible as excluded evidence. Missing,
corrupt or mismatched durable attempts cannot supply capture authority. A manual
correction can supersede an original, but its replacement does not become native
independent evidence. Ordinary teaching remains ungraded and is never backfilled.

For an otherwise valid native capture, assisted work, an unverified assistance
declaration or unacceptable confidence can establish introduction only. Independent
success requires all configured criteria to have an explicitly accepted level.
A failed criterion creates a retained contradiction; it is not silently dropped.

| Stage | Meaning within the disclosed evidence scope |
| --- | --- |
| `not_introduced` | No qualifying native introduction in the returned evidence |
| `introduced` | Qualifying introduction without counted independent success/failure |
| `developing` | Independent performance exists; one or more reliability rules are unmet |
| `reliable_under_tested_conditions` | All configured rules pass with complete indexed-target coverage and no unresolved evidence |
| `null` | Current definitions are missing/changed or incompatible with the pinned policy; no stage is asserted |

Evidence is ordered by assessment time, then stable event ID. A repeat of an
exercise ID, session/turn pair, or **exact question text** cannot add a successful
independent observation. Prior assisted exposure also reserves those identities.
This conservative rule does not detect semantic paraphrases or prove unaided work;
assistance remains learner-declared. Failed repetitions still expose contradictions.
Superseded/invalidated observations do not consume the replacement's identity.

All previous successes and failures remain inspectable. Each failed criterion
lists the later successes that resolve it. Those successes must be in the same
configured condition and strictly later in time; an equal timestamp does not prove
repair. A later failure blocks reliability again until repaired. Invalidating a
repairing success recomputes the contradiction; no historical observation changes.

The result includes the normalized rules and hash, definition/projection revisions,
input/result hashes, contributing/excluded event and snapshot IDs, actual levels,
criterion acceptance, technical status and exclusion reasons, independent counts,
session IDs, per-condition support, contradictions, blockers and fixed limitations.
It contains no copied answer text, model rationale, private draft or credentials.

## Bounded queries and freshness

`EvidenceLedger.assessmentWindow` is an additive fresh targeted query. The default
seed is the latest **32** indexed assessments for one competency; callers may
choose **1–64**. It expands correction/invalidation/submission dependencies and
snapshot ancestry, bounded to **256** identities/events/snapshots. An oversized
component refuses; it does not silently drop a dependency. Dependency assessments
are retained even if this exceeds the selected seed count. Existing v1 hashes,
replay, old `observations` behavior and projection checkpoints are unchanged.

Coverage reports indexed, selected and included IDs/counts, omitted assessments,
withheld uncommitted IDs, included time boundaries and diagnostic codes. The old
`full_target_cached` label may describe a sliced result; mastery does not use that
cache or infer completeness from the label. **Even enough favorable results in a
recent slice cannot establish reliability while older evidence is omitted.**
Known storage problems also block complete coverage; unattributed diagnostics
conservatively block reliability even if they may belong to another target.

Complete means **all currently indexed local records for the target**, not all
lifetime evidence or data on an offline machine. The caller must initialize the
ledger and deliver existing vault-change notifications. Selected files are reread
against recorded hashes. An unreported new file is not found by a whole-vault scan.
This is a point-in-time view, not an atomic snapshot of independently synced files.
Histories exceeding the bounded window stay partial; a scalable complete aggregate
would need separate correctness work, not an implicit unbounded fallback.

`src/core/mastery-service.ts` reads only returned assessment folders and rechecks
the bounded ledger window after those reads. Concurrent evidence/definition
changes refuse the query instead of returning stale reliability. It neither
recovers attempts nor selects a provider. Normal reads write nothing; the ledger's
existing source-conflict detection may maintain its diagnostic/audit cache on a
detected file change. No authoritative evidence, notes or mastery fields are written.

There is **no new persistent mastery cache**. Every query rechecks records, policy
and definitions, so corrections, invalidations, record damage and policy changes
cannot leave a stored mastery score behind. Immutable evidence and known request
versions remain readable; there is no migration or resend.

## Verification and next work

Generated Linux checks cover strict rules, both domains, all stages, assistance,
confidence, explicit criterion levels, repeated prompts/identities, conditions,
contradiction repair, equal-time ambiguity, corrections, invalidation, conflicts,
manual/generated/legacy exclusions, policy/definition changes, bounded and cached
slices, withheld records, dependency limits, concurrent changes, order-independent
replay, fresh-service reconstruction and targeted reads without provider work.
`npm run check` passed 339 tests (26 new), lint, strict typecheck and build on
Linux x64 Node26.13.1/npm12.2.2. See [actual checks](TESTING.md). Positive
native-condition unit cases deliberately
supply generated application assertions in memory; they are **not native capture,
model grading quality or real learner mastery evidence**.

Next is [milestone 4](PHASE4_PLAN.md#bounded-implementation-sequence): explicit native
assessment/correction controls. Implement real atomic exclusive attempt creation,
reuse selected personal subscription/credit-off/protected revision/catalog/lease/
HTTP/cancellation admission for the separate request, and show results plus bounded
mastery explanations. Capture target, assistance and meaningful conditions explicitly.
Corrections append records; edited answers need a fresh snapshot and explicit action.
Never regrade teaching history or replay an uncertain attempt. Then prepare one
focused Windows check for the new workflow; no completed acceptance rerun.

## Native integration and learning-settings follow-up

[Milestone 4a](PHASE4_NATIVE_BOUNDARY.md) implements atomic desktop attempt creation
and separately gated assessment transport/session/provider boundaries. Native
plugin controls remain unwired. Next is 4b, including the owner's explicitly
required learning settings: repetition counts, minimum elapsed spacing, sessions/
contexts and contradiction recovery, with general defaults and subject overrides.
Current v1 mastery has no elapsed-time rule; add compatible versioned semantics
before exposing spacing. Setting changes must recompute from saved evidence without
editing history or asking the model to grade again. No local owner test yet.
