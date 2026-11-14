# Phase 4 explained mastery complete

Updated November 14, 2026 (America/New_York). Read `AGENTS.md`, [PRD](PRD.md),
[Phase 3 closeout](PHASE3_CLOSEOUT.md), [Phase 4 plan](PHASE4_PLAN.md) and
[the validation contract](PHASE4_ASSESSMENT_VALIDATION.md) and
[durable assessments](PHASE4_DURABLE_ASSESSMENTS.md) and
[explained mastery](PHASE4_MASTERY.md).
Use the [new next-chat prompt](PHASE4_NEXT_CHAT_PROMPT.md); the old Phase 3 prompt
is historical. Inspect actual Git/files rather than treating this page as runtime proof.

**Bounded Phase 3 is complete with documented deferrals. The owner authorizes
Phase 4 assessment, mastery and evidence correction, and explicitly defers the
post-fix Obsidian math-rendering check to a future test. Nothing further is needed
from the owner to close Phase 3.** Phase 4 milestones 1–3 are now implemented
and fixture-validated. Native assessment/correction integration is next. No merge or
release is authorized, and no new local owner test is needed yet.

## Git and runtime baseline

- Existing checkout: `/workspace/tutor`. This milestone continued clean from
  **f839ccb3b52aa4e0e65359f895f973e4dc4e331d**, the durable-attempt milestone,
  on `phase4/assessment-mastery`. Phase 3 closeout is **12e4ae7**. The original
  local branches, including `work` at `bee802c`, remain preserved. No reset,
  worktree, merge or force push occurred.
- Working branch is **phase4/assessment-mastery**. Preserve
  `phase3/gpt-subscription` and all prior work. Inspect actual HEAD/upstream;
  milestone commits and the closeout are recorded in Git history.
- Runtime/package version stays **0.3.17**, baseline runtime commit
  **7a5438fa843d0d6fb22d6e47546153d2ce14a3a7**. New assessment service/storage and
  event commitment are not connected to native plugin controls or real assessment
  transport. Existing Responses protocol code is shared behind separate strict
  output validators. No existing vault, credential or remote setting was accessed.
- Standing milestone checks/commit/push authorization remains active. Preserve
  unrelated work and exclude authentication files, logs, fixtures and caches from
  commits except intentionally generated repository test fixtures.

## What Phase 3 established

The required app-specific subscription OAuth/Responses path works through native
Windows controls in the existing marked test vault. Selected personal sign-in/
model, credit-off review, protected revision/lease/catalog checks, exact durable
pre-HTTP request/snapshot/evidence, strict stream/model/output validation and
owned cancellation remain enforced. No paid fallback, arbitrary tools/vault reads,
automatic authentication on load or automatic uncertain resend. Normal Start
sends nothing; explicit Submit continues lessons. Legacy Codex stays blocked.

Native first-reply insertion and separate cancellation/recovery checks are
accepted. The owner reports ordinary questions/answers with reasonable responses.
The [closeout matrix](PHASE3_CLOSEOUT.md#completion-review) links the accepted
storage/authentication/renewal/identity/usage/editor evidence and distinguishes
fixtures from native evidence. No completed Windows check is repeated.

Preserve all **41 tracked documentation JSON files** (40 reports plus the research
source inventory), all **four failed lessons**, the accepted
completed and cancelled lessons, and subsequent normal lessons/private drafts.
Historical diagnostic full false stays false; do not invent a combined live
two-turn pass. No old request replay, raw draft upload or remote-stop/refund claim.

Version0.3.17 adds Obsidian `$...$` / display `$$` instructions as `tutor.v2` for
new explicit submissions. Exact v1 requests remain readable, prompt/version pairs
are validated, and old output is not rewritten. Actual post-fix model adherence
and Obsidian rendering are **owner-deferred**, not passed. Include an observation
in an appropriate future interaction if useful; no standalone math test now.

## Validation and remaining limits

`npm run check` passed on Linux x64 Node26.13.1/npm12.2.2: **339 tests, zero
failures/skips, lint, strict typecheck and build**. Log: `work/phase4-mastery-check.log`.
The 26 new cases cover explicit rules/stages, independent and assisted evidence,
repeated prompts, conditions, contradictions and repair, corrections/invalidation,
conflicts, definition/policy changes, bounded slices/dependencies, withheld records,
fresh-service reconstruction, concurrent changes and targeted reads. Old schema/
hash/lesson/provider/native/report regressions pass. All new inputs are generated
in memory; positive native-condition assertions do not attest real capture,
grading quality or learner mastery. [Actual validation](TESTING.md).

Preferred exact Node26.13.1/npm12.2.2 remain under ignored `work/toolchain`;
project engines, dependencies and lockfile are unchanged. In this checkout use
`export PATH="$PWD/work/toolchain/node_modules/.bin:$PATH"` before npm commands.
The only changed existing runtime file is `src/storage/ledger.ts`: an additive
bounded query and opt-in dependency limits/data capture. Old query contracts,
v1 schemas/hashes/replay, lessons, exact tutor prompts, assessment durability,
HTTP/auth/native gates and all 41 documentation JSON files remain preserved.
No completed standalone acceptance command, Windows/auth/GPT smoke check or waived
benchmark was repeated. No existing vault, auth or model access occurred.
Preservation audit against `f839ccb` confirms all 41 documentation JSON files
and 170 other existing source/test/toolchain files are byte-exact. All 335 local
links and 48 anchors across 13 affected Markdown files and Git whitespace pass.
No full test rerun is needed for final documentation-only changes.

Broader account/workspace, real simultaneous-grant, full crash/exit, every
pending-auth unload, live teaching-quality and remote stopping/refund evidence
remain scoped limits. Primary vaults, Linux desktop, optional providers, Phase 5+,
planner/FSRS/dashboard/Voice, release and merge remain excluded. Earlier waived
performance work and provisional bounds stay deferred. Do not force renewal,
require a second account or exhaust quota to manufacture evidence.

## Completed Phase 4 milestone 1

`src/core/assessment-proposal.ts` pins one explicitly chosen indexed target and
validates complete bounded JSON, every rubric criterion, exact response spans,
snapshot/target hashes, assistance and confidence. It refuses duplicate keys,
unknown/authority fields and mismatched output. It creates no events or scores.

`src/core/assessment-eligibility.ts` layers an explained single-observation
decision over unchanged technical replay. App-owned explicit capture is required;
manual/generated/legacy evidence cannot qualify through native_text or independent
labels alone. Hinted/guided/solution-shown work remains distinct. Provisional
accepted confidence is configurable (default moderate/high), with a policy hash.
Independent failures are evidence too; eligibility does not award mastery.
Changed/missing targets, corrections and conflicts remain exclusions. Capture
fields alone do not grant native/terminal authority. [Details](PHASE4_ASSESSMENT_VALIDATION.md).

## Completed Phase 4 milestone 2

`assessment-request.ts`, `assessment-attempt.ts`, `assessments.ts` and the new
storage module now persist one explicitly captured attempt per action ID. Exact
question/answer, target/rubric, assistance basis, origin, provider/model binding,
prompt/evaluator versions, operation and request bytes/hashes are saved before
transport. Snapshot/submission are committed and read back before dispatch.
Atomic exclusive initial creation grants the fresh invocation's only permission
to send; reopening, duplicate calls or failed saves cannot restore it.

The separate assessment stream validates terminal completion through the existing
strict protocol and returns an operation-bound single-use token. Full JSON drafts
alone cannot qualify. Once terminal output and the active operation are checked,
the validated durable intent is the commit point; cancellation during that save
may finish the accepted local commit. Earlier cancellation, missing completion or
late output never creates assessment evidence. App-assigned v1 event ID equals
the action ID; interrupted commits reuse it and exact bytes without resending.
Generated captures remain generated and excluded from independent mastery.

Records are bounded to 32 revisions/128 KiB each, with 32 KiB requests, 16 KiB
proposals and the existing 32 KiB event limit. Draft checkpoints normally save
every additional 2 KiB, plus the last bounded draft on handled failure. Torn
final copies require a complete matching intent; unknown/corrupt/forked histories
refuse. No source overwrite or deletion. [Full contract and limitations](PHASE4_DURABLE_ASSESSMENTS.md).

There is no native assessment provider/HTTP/auth wiring or UI. The default provider
refuses before new persistence/inference. Native integration still needs an
Obsidian adapter with real atomic exclusive creation and the accepted personal
selection/credit-off/protected revision/catalog/lease/HTTP/cancellation guards.
Offline independent sync writers are not certified as globally exactly-once.

## Completed Phase 4 milestone 3

`mastery-policy.ts`, `mastery.ts`, `mastery-evidence.ts` and `mastery-service.ts`
add explicit versioned rules, a deterministic explained stage and a bounded reader.
`domain-packs/mastery-policies.ts` supplies opt-in statistics/language examples:
3 distinct whole-rubric successes, 2 sessions, both named contexts and moderate/high
confidence; 2 strictly later successes in the same condition resolve a contradiction.
Rules are provisional and pinned to exact definitions. Confidence is not probability.

Only matching validated durable native attempts, committed event/submission/snapshot
and educational eligibility can contribute independent performance. Assisted work
can show introduction; manual/generated/legacy evidence stays excluded. Repeated
exercise/turn identities and exact questions cannot inflate successes. All failures
and their repair evidence remain visible. Corrections and invalidation use existing
append-only replay; changed definitions require a newly bound explicit policy and
never silently validate old targets. Missing/changed policy definitions yield no
stage (`null`), with reasons. [Full semantics and limits](PHASE4_MASTERY.md).

The additive ledger query reads a default32/max64 assessment seed plus bounded
256-record dependencies. It reports selected/included/omitted/withheld evidence,
time range and diagnostics; a recent slice cannot assert reliability even if it
contains enough successes. Completeness means current local indexed target, never
lifetime/unsynced history. Histories beyond the window remain partial. The service
rechecks the bounded ledger after reading attempt folders and refuses concurrent
changes. It uses no persistent mastery cache, provider, recovery or source writes.
Existing vault-change notifications remain required; no routine history scan.

## Next Phase 4 task

Implement [milestone 4](PHASE4_PLAN.md#bounded-implementation-sequence), native
assessment and correction workflow. Start with an explicit assessment action on a
newly captured answer and explicitly selected target, assistance basis and meaningful
condition. Make the separate model request clear. Add real atomic exclusive creation
to the Obsidian attempt adapter; reuse native selected personal sign-in/model,
credit-off review, protected revision/catalog/lease, exact pre-HTTP persistence,
strict assessment parser, HTTP bounds and owned cancellation. Do not bypass those
guards through a valid capture object or teaching admission.

Show criterion results, exact evidence and the derived state/limitations using
minimal controls. Corrections append replacement/supersession records; edited
answers require a fresh snapshot and explicit reassessment. Preserve all old
lessons, failed attempts, versioned request bytes and no-resend recovery. Ordinary
teaching/editing must not grade or backfill history automatically.

Continue with generated checks first. When the complete new native workflow is
ready, prepare one focused Windows assessment/correction check. No owner test is
needed for this core-only milestone. The deferred math observation may join a
suitable future interaction; do not repeat completed acceptance. No FSRS/planner
or separately deferred heading work. Do not infer platform or grading quality
from generated positive native-condition cases.

The owner's complete [lesson heading/Q/A hierarchy](PRD.md#lesson-organization-for-a-future-phase)
is separately tracked future interaction work. Do not add nested threading or
relabel old notes merely because the phase number changed.

Preserve shared OneDrive source/plugin files and separate local vault/settings/
writer/auth identities. Use only marked disposable fixtures/vaults and inspect
actual path/exact marker before writes; never a primary vault. No credential
copies or HOME/CODEX_HOME changes. Use concise numbered Windows steps and GitHub
links when a genuinely new workflow is ready for owner testing.
