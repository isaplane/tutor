# Phase 4 milestone 1: assessment validation and educational eligibility

Implemented November 14, 2026 (America/New_York) on `phase4/assessment-mastery`,
from closeout `12e4ae7`, under the [authorized plan](PHASE4_PLAN.md).
This is a pure core milestone with generated tests. No assessment command,
provider request, durable attempt, event writer or mastery aggregation is wired
into the plugin. Its version remains **0.3.17**; existing tutoring is unchanged.

Subsequent status: [milestone 2](PHASE4_DURABLE_ASSESSMENTS.md) now supplies
additive attempt persistence, a separate exact request, strict terminal authority
and idempotent event commitment using generated providers. The milestone-1 scope
and test record below remain historical; native assessment is still unwired.

## App-selected target and exact proposal

`src/core/assessment-proposal.ts` provides:

- `pinAssessmentTarget`: resolve one explicitly supplied competency in its
  session's targets, the matching domain and an allowed exercise type through
  the existing catalog index. Missing/conflicting/invalid references or unknown
  dimensions refuse. No file reads, whole-history scan or model selection occurs.
- `assessment.target.v1`: detached domain/competency definitions, session ID and
  exercise type with a canonical content hash. The hash includes the exact
  competency definition and rubric, including their versions and contents;
  changing content without bumping a version still changes the binding.
- `parseAssessmentProposal`: accept only a complete `assessment.proposal.v1`
  JSON object against that pinned target and the exact immutable v1 snapshot.
  Verify the snapshot's own hash again. No repair, trimming, normalization or
  inferred missing criteria. Failures expose only `assessment_proposal_refused`.

The model envelope has exactly `version`, `snapshotId`, `snapshotHash`,
`targetHash`, `assistance`, `confidence` and `results`. IDs/hashes here are checked
echoes of app-selected bindings, not permission to assign identities. Each result
has `criterionId`, `dimensionId`, `level`, `evidence: {start, end, excerpt}` and
`rationale`. No event/writer/transaction ID, competency selection, provenance,
capture, rubric replacement, evaluator version, tool, eligibility or mastery
field is accepted. Unknown fields at every level refuse.

Each pinned criterion needs exactly one result; dimensions and levels must match
the rubric literally. Returned results follow rubric criterion order. Level order
does **not** supply a score, threshold or success definition. An excerpt must be
nonblank and equal the selected span of **responseText**, not exercise text,
model prose or another source. Offsets are zero-based JavaScript UTF-16 code units,
end-exclusive, and cannot split a surrogate pair. CRLF and Unicode stay exact.
Rationales and excerpts are inert data: schema validation cannot verify that a
grade is pedagogically correct or that an explanation is true. Future display
code must render them through an appropriate safe text/Markdown boundary.

Duplicate JSON object members, including escaped aliases, refuse before ordinary
JSON parsing could discard a conflicting value. JSON syntax, nesting, strict
schema, source spans and binding checks all must pass.

| Bound | Current provisional value |
| --- | --- |
| Raw proposal | 16 KiB UTF-8, checked before parsing |
| JSON nesting | 8 containers |
| Pinned target | 24 KiB canonical UTF-8 |
| Snapshot | Existing 128 KiB canonical UTF-8 limit, rechecked |
| Criteria | Existing rubric maximum of 32 |
| Excerpt / rationale | 1,024 code units each, nonblank |

Oversize input refuses; it is not silently shortened. These are implementation
bounds, not measured grading-quality or performance promises. The later request
builder and event writer must separately check their **combined** wire/record
budgets, including the existing 32 KiB event limit. Individual bounds here do
not promise that every combination fits a future request or event.

## Technical applicability versus educational eligibility

`effective-evidence.v1` replay remains byte-for-byte unchanged. Its `effective`
status resolves technical relationships; it does not establish how an answer was
produced. `src/core/assessment-eligibility.ts` layers a separate deterministic
`assessment-eligibility.v1` decision over a single observation.

The caller supplies the v1 assessment event, its matching dependency-resolved
replay observation, current catalog and a separate application-owned admission
input. The input combines the raw proposal, exact snapshot/target and
`assessment.capture.v1` facts:

- Explicit assessment purpose, native versus generated origin.
- Exact snapshot ID/hash, target hash and context key.
- Actual captured assistance and whether it was explicitly learner-declared or
  remains unverified. The declaration describes reported conditions; it is not
  independent proof that no outside help was used.

These capture facts are **not model output**. The helper validates their shape
and consistency; an `origin: native` string alone is not a credential or an
attestation. There is no native capture producer or persisted admission authority
in this milestone. The next integration must establish these facts at a fresh
explicit assessment action and bind them to durable request/completion evidence.
Never synthesize a capture from an old snapshot's `independent` default, an
evaluator-version label or a favorable grade. JSON serialization alone cannot
reconstruct trusted runtime authority.

The decision requires all of the following:

1. A valid event and matching technically effective observation; corrections,
   invalidations, missing dependencies and conflicts remain authoritative.
2. An explicit valid capture, native origin and learner-declared assistance.
   Manual provenance and generated captures are excluded. Legacy evidence without
   a capture remains excluded even if its provenance says `native_text`.
3. Independent assistance, consistent across capture, snapshot, proposal and
   event. Hinted, guided and solution-shown performance stays distinguishable and
   preserved, but cannot count as independent performance under this policy.
4. A complete revalidated proposal matching the event's source, target, context,
   rubric, criteria, excerpts, rationales, assistance and confidence. Assessment
   time cannot precede submission; recording cannot precede assessment.
5. Current selected definitions matching the pinned target. A changed/missing/
   conflicting rubric or definition requires an explicit later decision, not
   silently treating old results as evidence for a new target.
6. Confidence in the explicit policy's accepted categories. The provisional
   default accepts `moderate` and `high`; callers may supply a validated set.
   The policy version and canonical configuration hash are returned. Confidence
   is evaluator uncertainty, never a calibrated mastery probability.

The result contains `eligibleForIndependentMastery`, sorted exclusion reasons,
policy version/hash and `scope: single_observation_only`. Eligibility means that
this observation can be considered by a **future** mastery policy. It does not
mean the learner succeeded: an unsuccessful independent result is also evidence.
No counts, scores, stage, calibrated probability or reliability claim is produced.
Assisted and excluded observations remain in the original history.

The caller must obtain technical status from the same committed, dependency-
resolved evidence/revision it is assessing. This helper neither discovers
commits nor upgrades `recent_with_dependencies` or sliced `full_target_cached`
queries into complete lifetime coverage. Durable identity, terminal-response
authority, query coverage and aggregation remain subsequent milestones.

## Verification and compatibility

`npm run check` passed on Linux x64 Node26.13.1/npm12.2.2: **289 tests, zero
failures/skips, lint, strict typecheck and build**. The 17 new tests use generated
statistics/language answers and in-memory catalogs only. They cover exact source
binding, malformed/injected envelopes, duplicate criteria/JSON keys, bounds,
assistance/confidence, legacy/manual/generated exclusion, result mismatches,
changed definitions and correction/invalidation/conflict status across order.
Synthetic positive native-condition cases test the rule with app assertions;
they do not establish actual native capture, grading quality or learner mastery.

Existing v1 learning schemas/hashes, replay, lesson records, tutor.v1/v2 prompts,
strict provider output/stream controls and no-resend recovery are unchanged.
All 41 tracked documentation JSON files (40 reports plus the research source
inventory) remain byte-exact. No actual vault, authentication,
credential, model request, completed acceptance check or waived benchmark was
accessed/run for this milestone. The ordinary local regression suite uses its
existing disposable generated fixtures. No new Windows test is requested.

## Next milestone

Implement [durable assessment attempts](PHASE4_PLAN.md#bounded-implementation-sequence):
pin new explicit capture/selection, evaluator and prompt/model versions, owned
operation, exact bounded wire bytes and hashes before HTTP. Preserve existing
readers/hashes; assessment needs a separate purpose/contract. Keep partial output
private, require validated terminal completion before an app-assigned event,
and make duplicate/recovery/cancellation/uncertain delivery unable to resend or
create duplicate assessments. No persisted capture assertion alone opens native
inference. Native controls/mastery/corrections and their genuinely new focused
Windows check follow in the authorized sequence.
