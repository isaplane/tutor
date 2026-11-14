# Direct subscription lessons and accepted Windows durability check

**Current 0.3.16 update:** both requested Windows live components are accepted.
[Cancellation/recovery](phase3-windows-native-cancellation-passed.json) passes all
nine checks with 93 original files unchanged. Normal explicit-submit lessons
now use native admission and exact durable checkpoints in the existing marked
Windows test vault. No acceptance rerun or record migration. Preserve both
accepted lessons and four failures. [Decision](PHASE3_READINESS.md#november-14-cancellation-acceptance-and-native-admission--0316)
and [normal use](PHASE3_WINDOWS_USE.md).

November 12, 2026 (America/New_York), plugin **0.3.4**. New v3 lessons/v2 context
manifests are implemented behind the closed native inference policy. The native
authentication check remains accepted; no repeat is requested. This milestone
uses generated data and synthetic streams, with no real inference or credentials.

## Accepted Windows result — no rerun

The owner returned [the passing report](phase3-windows-direct-lessons-passed.json),
observed **November 13, 2026 at 2:26:11 p.m. America/New_York**
(`2026-11-13T19:26:11.587Z`), Windows, helper **0.3.4**, Node **26.13.1**.
All seven expected check names/results match the checked-in helper. It reports
**five synthetic requests, zero real model requests and zero authentication
requests**. The exact marker passed; **2 original selected-root files unchanged,
0 changed, 0 missing, 0 added**. Live readiness remains **blocked**.

The original **2,085 bytes** are archived unchanged; SHA-256:
`ed97874a825500132c05cf3b2aeb5a98e62fe84d06b9153da559332d631d1da1`.
The generated fixture directory is outside the compared Learning root; zero added
files describes that selected root, not the whole vault. The report omits original
file identities and the vault/root identity, so no relationship to locations or
files counted in older reports is inferred.
Its observation timestamp is the helper's start timestamp, not a duration measure.

This closes the v3 filesystem check, with no rerun requested. It establishes the
reported synthetic direct-stream/saved-record/recovery flow on that Windows run,
not Obsidian editor behavior, real process crashes, live Responses, renewal,
account continuity or multiple processes. The separate [naturally due native
renewal check](PHASE3_NATIVE_RENEWAL.md) has since passed and is closed. The
[generated process-ownership check](PHASE3_AUTH_CONCURRENCY.md) also passed on
Windows. The [pending-consent unload check](PHASE3_NATIVE_UNLOAD.md) now passed
and is closed, as has the [returning identity check](PHASE3_NATIVE_IDENTITY.md)
for one selected personal registration. Next implementation is the bounded real
Responses/editor acceptance flow; inference stays blocked and no accepted check
is repeated.

## Persisted contract

`src/core/lesson-state.ts` adds strict version **3** `tutor.lesson` records. Provider
identity contains `subscription`, the explicitly selected model,
`subscription.responses.v1` and a per-lesson local binding digest. Identity and
context selection are immutable across revisions. V1 mock/v2 Codex readers,
request serialization and recovery remain; nothing converts or resends them.

`subscription-context.ts` builds a version **2** manifest over the complete
canonical HTTP body, including instructions, model and disabled tools/storage.
The required exact question/answer is never truncated. The existing bounds remain:
16 KiB total wire bytes, four definitions, two pinned excerpts of at most 2 KiB
each, and two applicable recent turns. Selection uses the existing index and
explicit IDs; only selected excerpt notes are read. Optional omissions are
recorded. The manifest checks domain, model, input/wire hashes, source IDs,
content/revision hashes, excerpt offsets, byte count and the local binding. Its
exact source must match the immutable snapshot and selected sources must match
the lesson's explicit selection. The model chooses neither provenance nor IDs.

Before HTTP, the service saves the snapshot, submission event, exact request and
content-addressed Intent/State revision, and commits the snapshot/event to the
evidence ledger. A request cannot start until those writes succeed. Saved request
inspection accepts both GPT formats. Local preview uses the appropriate serializer
and explicitly omits recent turns; it sends nothing.

## Selection, usage and cancellation

The protected session derives a per-lesson HMAC digest from its machine host ID,
canonical-vault hash, registration, lesson and model. The digest goes in the
learning record; raw registration/account IDs and credentials do not. It checks
the current authenticated catalog and model without reading arbitrary stores.
HTTP additionally requires the selected protected revision and unexpired access
under one exclusive lease. Renewal and fallback are never implicit.

The native adapter binds the owner-reported personal credit-use-OFF review to the
selected registration in memory. The settings action **Confirm credit use is off**
records that local review; it does not read/change ChatGPT settings or open the
independent inference gate. Disconnect, authentication, registration/model changes
and reload discard the review. A new account cannot inherit it. The owner's
personal/100%/credits-OFF conclusion remains as documented in
[included usage](PHASE3_INCLUDED_USAGE.md); do not ask those chat questions again
unless configuration changes. Unknown remaining allowance is never unlimited.

An owned lesson operation spans preparation, HTTP, checkpointing and insertion.
Disconnect/account/model changes invalidate it even after HTTP completion. Draft
checkpoints honor both the transport and lesson abort signals before **each**
Intent/State write. A transport timeout can precede completion of an existing
filesystem write, so recovery first drains that writer, then reloads the durable
intent. Disconnect/unload wait for owned lesson work. Filesystem writes already
started cannot be rolled back: an Intent may remain without its final State copy;
that valid Intent is recovery authority. No late callback begins another final
copy, promotes incomplete output or inserts a reply after cancellation.

Successful matching SSE completion and safe tutor-envelope validation are required
before assigning follow-up IDs and inserting output. Notices remain status only.
Raw partials stay in bounded draft records and are excluded from errors. A changed
target keeps a recoverable conflict. Validated insertion can recover with no
provider; pending/streaming/error/cancelled attempts cannot resend on reopen,
Resume or duplicate Submit. Only **Submit as new attempt** can send again, retaining
the prior snapshot and exact request. If an edited target prevented the old reply
from being inserted, its unused follow-up stays with that old attempt; an explicit
new attempt receives its own follow-up IDs. A different local machine/sign-in/model
cannot silently take over the saved lesson; start a new lesson explicitly.

## Current admission and historical gating

The 0.3.16 admission above supersedes the blocked-native status in the historical
paragraphs below. `NativeSubscriptionAdmission` checks native/selected/reviewed
state and exact pre-HTTP ownership; the core adapter/session still checks binding,
catalog, protected revision, lease and expiry. The unconfigured default client
and legacy Codex route remain blocked. Old lessons are never relabeled or sent
automatically. Actual continued-turn Windows teaching remains unclaimed; no
extra acceptance check is requested solely for that evidence limit.


`BLOCKED_SUBSCRIPTION_INFERENCE` still refuses before protected reads or model
HTTP. Selecting ChatGPT for a new native lesson refuses before example/lesson
writes. The app-specific Node HTTPS transport is wired for both auth and future
Responses, with no renderer fetch, tools, paid API or provider fallback.

The accepted Windows authentication report proves its bounded consent/cancel/
reload/Connect/sign-out flow only. A separate report now closes one-machine
naturally due renewal/rotation. Generated Windows process ownership and native
pending-consent unload have separately passed. Returning identity continuity now
passes for one selected personal registration; account/workspace changes,
simultaneous remote grants, pending refresh/HTTP unload, direct inference and
real editor/teaching remain unverified. Fixture
success does not close those gates. Do not force early renewal, break locks,
deliberately exhaust usage or rerun accepted diagnostics to manufacture evidence.

## Historical Windows instructions — completed; do not rerun

This was the **v3 filesystem durability check**, separate from completed Phase 1/2,
Codex smoke and OAuth diagnostics. It runs the direct serializer/SSE/lesson engine
against synthetic responses and fresh files under `DirectLessonFixtures/<run-id>`
in the existing marked local test vault. It does not load Obsidian, deploy a plugin,
open a browser, read authentication or contact any server. It compares every
original selected Learning-root file as raw bytes. Existing files/failed fixture
runs are retained. It does not prove editor, auth, network or actual Windows
process-crash behavior.

Close Obsidian to keep that baseline stable. Let OneDrive sync finish and avoid a
simultaneous build on the other PC. In PowerShell in the existing checkout on
`phase3/gpt-subscription`, keep Node **26.13.1/npm 12.2.2** and run:

```powershell
git pull --ff-only origin phase3/gpt-subscription
if ($LASTEXITCODE -ne 0) { throw 'Update failed; preserve work and stop.' }
$directTestVault = Read-Host 'Full path of this machine’s existing marked local test vault'
npm.cmd run check:phase3-direct-lessons -- "$directTestVault" Learning
```

Use the configured learning-folder name if it differs from `Learning`. Never use
a primary vault or create/change a marker to admit another location. Dependencies
are unchanged; no tooling downgrade, authentication/deployment or clipboard step
is needed. The helper checks the exact 43-byte marker and refuses symlinked
destinations. Its compiled helper and unique report stay under checkout `work/`,
outside the vault. Return the printed **`work/phase3-direct-lessons-…json`** file.
On refusal, return only the fixed error and retain all files; do not retry the old
authentication checklist.

The report must show seven passed checks, five synthetic requests, **zero model
and authentication requests**, preserved original files and live readiness
**blocked**. It reports fixed statuses/counts and the generated fixture root,
without learner text, private paths, credentials or account IDs. The seven checks
cover exact pre-HTTP persistence, duplicate refusal, bounded prior context/invalid
output, restart without resend, explicit new-attempt lineage, cancellation during
an Intent write, and provider-free insertion recovery after an injected fault.

Cloud validation and the accepted Windows result are recorded in
[TESTING](TESTING.md) and [HANDOFF](HANDOFF.md). **This check is closed.**
