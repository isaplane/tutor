# Planning failure follow-up — 0.5.3

**Superseded local action:** the owner supplied the new diagnostic. It identifies
the 512 KiB HTTP stream cap. Use the [0.5.4 size-limit fix and local steps](PHASE5C_PLANNING_LIMITS.md)
next; do not repeat the 0.5.3 request below. The first diagnostic-free attempt's
unknown cause and the historical validation below remain unchanged.

November 16, 2026 (America/New_York), from **1f17aa0** on
`phase5/goals-planner`. This follows the first
[Windows outline check](PHASE5C_WINDOWS_OUTLINE_CHECK.md).

## What the saved record establishes

The owner reported **failed**, **Delivery: uncertain** and
`planning_provider_failed` after Suggest outline for the street-tree area. The
pasted request and received text were inspected locally, without inference or
access to the owner's vault. The exact request validates; the context hash matches;
the received JSON passes the current output parser and normalization. A generated
workflow using that outline content with a fresh fixture context also publishes
successfully. The upload and private diagnostic script are not committed.

This rules out a format/reference/normalization rejection of that saved text under
the supplied context. It does not reconstruct the actual HTTP stream, terminal
event, credential cleanup or live catalog/storage state. The original cause remains
**unknown**. In 0.5.2, transport, stream and many local validation errors collapsed
into `planning_provider_failed`; the specific reason was not saved. A complete JSON
string is not proof that the bound response completed and passed all native checks.
The screenshot does not independently attest the installed runtime version.

“Accepted” was misleading: **Suggest outline** requests a draft for review. The
learner's approval comes later. No reviewable proposal or approval was saved for
this failed attempt. “Uncertain” reflects a saved dispatch with no validated
completion, not a background retry. The old text and failure remain inspectable;
upgrading cannot reconstruct a discarded error or promote that text into a proven
model proposal.

## What 0.5.3 changes

New failed/cancelled planning states can include an optional
`study.planning-diagnostic.v1` value: the service stage, a fixed error code, and
bounded HTTP/stream details when available. The shared Responses client carries
its existing stream counters/names/fingerprint into errors, including cleanup
failures, so planning can persist them. Only reviewed codes/categories/counts are
retained; unknown event names stay hashed. No raw errors, response bodies, credentials,
paths, account identifiers or HTTP request/response identifiers enter this diagnostic.

The v1 attempt field is additive and optional, without defaults. Old canonical
bytes/hashes remain valid and are never rewritten. Diagnostics are allowed only
on failed/cancelled states and grant no completion, publication or approval authority.
Exact requests, prompt/output formats, accepted events, timeouts, admission and
no-resend recovery are unchanged.

The UI distinguishes failure/cancellation from a validated draft awaiting local
publication. Saved-request inspection explains uncertain delivery and missing old
diagnostics. **Copy diagnostic** copies the small status/failure report separately
from the private request/draft, with selectable text if clipboard access fails.
This repairs lost diagnostics and misleading feedback; it is not a confirmed fix
for the original underlying failure.

[TESTING](TESTING.md) and [HANDOFF](HANDOFF.md) record final checks. Generated cases
cover HTTP rejection, complete text without terminal completion, an unknown stream
event, invalid planning output, cleanup failure, local normalization/graph errors,
legacy byte preservation, diagnostic authority limits and native copying. No real
cloud model, credentials, user vault or completed Windows acceptance is exercised.

## One new local planning request

Use the existing marked Phase 5 vault and the existing street-tree area. Keep its
first failed attempt. Stop after **one** new request, whether it produces a draft
or fails. No repeated area creation, old acceptance test or assessment is needed.

1. **Install 0.5.3**

   1. Close the Phase 5 vault in Obsidian.
   2. Run `git status --short` in the existing source checkout; stop if it lists changes.
   3. Run `git switch phase5/goals-planner`.
   4. Run `git pull --ff-only origin phase5/goals-planner`.
   5. Run `npm.cmd run build`.
   6. Set `$tutorVault = 'D:\tutor\test_vaults\phase5'` to your existing Phase 5 vault path in PowerShell.
   7. Run `npm.cmd run deploy:test-vault -- "$tutorVault"`.
   8. Open that Phase 5 vault in Obsidian.
   9. Confirm **tutor 0.5.3** is installed.

2. **Ready ChatGPT**

   1. Open **Settings → tutor**.
   2. Choose **ChatGPT** in **Tutor**.
   3. Click **Load saved sign-ins**.
   4. Select your existing personal sign-in.
   5. Click **Connect**.
   6. Choose a current model from **ChatGPT model**.
   7. Click **Confirm credit use is off** after checking the existing personal credit-off setting.
   8. Close Settings.

3. **Make one new attempt**

   1. Run **tutor: Study areas** from the command palette.
   2. Click **Open area** beside **Trees for my street**.
   3. Click **Suggest outline** once.
   4. Wait for a reviewable outline or a failure message.
   5. Tell me the installed version and whether an outline appeared.

4. **If it failed, copy the new diagnostic**

   1. Click **Details and saved work**.
   2. Click **Inspect saved work** beside the most recent **Planning request**.
   3. Click **Copy diagnostic**.
   4. Paste that diagnostic into chat.

If copying is unavailable, select the **Planning diagnostic** text above the saved
request. The small report is sufficient; no full prompt/draft or credentials are
requested. Opening, copying and recovery send nothing. If the model list expires
before the new request, use **Refresh models**, check the selected model, and confirm
credit use off again. Do not make a second request after a failure.

After this result, repair the identified issue or resume only the remaining new
outline review/approval steps. Detailed lesson execution and feedback still remain
5D/5E; do not start them or declare Phase 5 complete from this diagnostic update.
