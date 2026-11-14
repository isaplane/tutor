# Phase 4 durable assessment attempts complete

Updated November 14, 2026 (America/New_York). Read `AGENTS.md`, [PRD](PRD.md),
[Phase 3 closeout](PHASE3_CLOSEOUT.md), [Phase 4 plan](PHASE4_PLAN.md) and
[the validation contract](PHASE4_ASSESSMENT_VALIDATION.md) and
[durable assessments](PHASE4_DURABLE_ASSESSMENTS.md).
Use the [new next-chat prompt](PHASE4_NEXT_CHAT_PROMPT.md); the old Phase 3 prompt
is historical. Inspect actual Git/files rather than treating this page as runtime proof.

**Bounded Phase 3 is complete with documented deferrals. The owner authorizes
Phase 4 assessment, mastery and evidence correction, and explicitly defers the
post-fix Obsidian math-rendering check to a future test. Nothing further is needed
from the owner to close Phase 3.** Phase 4 milestones 1 and 2 are now implemented
and fixture-validated. Versioned explained mastery policy is next. No merge or
release is authorized, and no new local owner test is needed yet.

## Git and runtime baseline

- Existing checkout: `/workspace/tutor`. This milestone continued clean from
  **35d533892cec91edd093d2c076290e40628dad74**, the first Phase 4 core milestone,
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

`npm run check` passed for this implementation on Linux x64
Node26.13.1/npm12.2.2: **313 tests, zero failures/skips, lint, strict typecheck
and build**. Log: `work/phase4-attempts-check.log`. The 24 new cases cover durable
request/capture identity, terminal completion, duplicate/cancel/restart/late output,
interrupted writes/commits and a fresh marked Linux filesystem. Existing
exact math JSON/SSE/CRLF, tutor.v1/v2 pairing, old histories, no-resend recovery,
provider/native and archived-report regressions also pass. No actual new Windows
rendering or grading-quality result is inferred. Prior 272/289-test results remain
historical evidence in [TESTING.md](TESTING.md).

The restored cloud runtime started at Node24.19.0/npm11.9.0. Preferred exact
Node26.13.1/npm12.2.2 were installed only in ignored `work/toolchain`; project
engines, dependencies and lockfile are unchanged. For this checkout use
`export PATH="$PWD/work/toolchain/node_modules/.bin:$PATH"` before npm commands.
Existing v1 schemas/hashes/replay, lessons, tutor prompts, HTTP/auth/native gates,
Obsidian files and all 41 documentation JSON files remain unchanged. Two existing
stream files share the strict protocol and add the fixed assessment diagnostic
stage; teaching keeps its original envelope and 8 KiB limit. No completed
standalone acceptance command, Windows/auth/GPT smoke check or waived benchmark
was repeated. New checks use generated data, including one newly created, marked
temporary Linux vault; no pre-existing vault was accessed. Preservation checks
against `35d5338` confirm all 41 documentation JSON files and 162 unchanged
source/test/toolchain files; the two shared-stream changes are reviewed separately.
All 338 local links and 48 anchors across 13 affected Markdown files and Git
whitespace pass. Earlier handoffs'
"41 raw archives" count included the research source inventory.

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

## Next Phase 4 task

Implement [milestone 3](PHASE4_PLAN.md#bounded-implementation-sequence), versioned
explained mastery policy. Use the committed attempt/ledger evidence and educational
eligibility boundary; never infer authority from old independent/native_text
fields or generated/manual evidence. Define explicit provisional domain rules for
acceptable rubric levels, independent observations/confidence, conditions/context
coverage and contradictory evidence. Do not infer success from label order or
invent a universal percentage. Return contributing/excluded evidence, reasons,
definition/policy revisions and bounded query coverage; a sliced recent query is
not complete lifetime evidence. Corrections, invalidation and changed definitions
must recompute deterministically without editing old observations. Preserve v1
hash/read paths, separate teaching/assessment prompts and no-resend recovery.

Start with generated fixtures and targeted reads; no live request or old vault
access is needed. Native assessment/correction controls and genuinely new focused
Windows testing follow later in the already authorized phase. Confidence is not
a calibrated probability. No FSRS/planner or separately deferred heading work.

The owner's complete [lesson heading/Q/A hierarchy](PRD.md#lesson-organization-for-a-future-phase)
is separately tracked future interaction work. Do not add nested threading or
relabel old notes merely because the phase number changed.

Preserve shared OneDrive source/plugin files and separate local vault/settings/
writer/auth identities. Use only marked disposable fixtures/vaults and inspect
actual path/exact marker before writes; never a primary vault. No credential
copies or HOME/CODEX_HOME changes. Use concise numbered Windows steps and GitHub
links when a genuinely new workflow is ready for owner testing.
