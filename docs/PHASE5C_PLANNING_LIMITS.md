# Planning stream-size fix — 0.5.4

November 16, 2026 (America/New_York), from **5724c5f** on
`phase5/goals-planner`. This follows the
[planning diagnostic update](PHASE5C_PLANNING_DIAGNOSTICS.md).

**Latest local outcome:** the owner reports “I received an outline” after this
follow-up. Initial generation is accepted by owner report. The subsequent revision
failed output validation; follow the [0.5.5 revision repair](PHASE5C_REVISION_FAILURE.md)
for the new revision check. Do not repeat this installation, area creation or initial
request below. Approval and reopening remain unreported.

## Identified failure

The owner supplied a new `study.planning-report.v1` after the one-request follow-up:

| Field | Observed value |
| --- | --- |
| Status / delivery | failed / uncertain |
| Failure / stage | planning_provider_failed / provider |
| Diagnostic code | subscription_http_response_bounds |
| HTTP status / Content-Type | 200 / missing |
| Received stream bytes | 525,093 |
| Received outline text bytes | 8,795 |
| Events seen / accepted | 1,802 / 1,802 |
| Last accepted event | response.output_text.delta |
| Rejected event / item / stage | null / null / null |
| Metadata seen / accepted | 0 / 0 |

The cause of **this attempt** is confirmed: Tutor's shared **512 KiB (524,288-byte)**
HTTP stream cap was crossed by 805 bytes. The code checks cumulative received bytes
before parsing the next chunk, so all parsed events could be accepted while the
response still stopped at this cap. No terminal completion was saved. Missing
Content-Type is already supported and is not this refusal's cause.

Planning allows 64 KiB of structured text, but had inherited transport/framing
budgets designed for shorter teaching replies. Many small text deltas each carry
JSON/SSE framing, and later events repeat completed text. Stream bytes therefore
substantially exceed the concatenated outline text. The user's brief was not
rejected by this bound. The earlier diagnostic-free attempt's cause remains unknown;
this new report must not be used to invent its missing history.

## Bounded repair

0.5.4 selects a fixed planning profile only in the separate planning HTTP method:

| Limit | Teaching / assessment (unchanged) | Planning |
| --- | --- | --- |
| Total successful HTTP stream | 512 KiB | 8 MiB |
| One SSE frame | 64 KiB | 256 KiB |
| SSE event count | 4,096 | 32,768 |

These are provisional app resource budgets. Planning's 64 KiB output bound stays
unchanged. The larger frame budget accommodates JSON quoting of a valid output
inside terminal events; the event budget accommodates small deltas. The total
stream cap leaves headroom for framing/reasoning without allowing unbounded input.
The planning diagnostic schema supports the larger counters while the original
stream receipt schema retains its 4,096-event limit and exact archived behavior.

The 32 KiB HTTP error-body limit, 8-item limit, 15-second header/30-second idle/
120-second total deadlines, exact request/context/model checks, accepted event
types, output validation, separate admission, cleanup and terminal-only publication
are unchanged. No prompt change, model switch, automatic retry, renewal or fallback.
The UI now explains transfer/frame/output size refusals directly.

Both failed attempts remain private, immutable saved work. Raising a limit does
not finish or resend an old request or turn its partial text into a proven proposal.
Approval remains a separate learner action after a new validated draft is displayed.

## Validation boundary

A generated fragmented outline under 12 KiB, with more than 4,096 events and over
512 KiB of wire data, failed on 0.5.3. It completes and publishes under the new
profile without an implicit approval. Generated checks also cover interrupted and
unknown-event endings after the old byte/count thresholds, persisted diagnostics
and no-resend recovery, escaped terminal frames over 64 KiB, all new caps, the
unchanged output/error-body limits, and unchanged teaching/assessment budgets.
See [TESTING](TESTING.md) and [HANDOFF](HANDOFF.md) for exact final results.

No real model, credentials, user vault or Windows acceptance was exercised in
cloud. The owner subsequently reported receiving an outline after the 0.5.4
follow-up, without separately restating the installed version or supplying a new
transport report. Accept that initial-generation outcome without inferring full
revision/approval/persistence acceptance or Phase 5 completion. Recording this
outcome changes documentation only; runtime and generated checks remain unchanged.

## Received outline: remaining checks

**Paused at the revision failure.** The owner attempted step 1 and supplied its
diagnostic and saved text; the cause is confirmed. Follow the
[0.5.5 revision steps](PHASE5C_REVISION_FAILURE.md#resume-the-revision-once)
instead of this superseded sequence. These instructions remain as the flow record.

Continue in the existing **Trees for my street** area with the outline you received
and your current ChatGPT setup. Stop at the first failure and report its step and
message. If the model catalog has expired, refresh it in **Settings → tutor**, check
the selected model and confirm credit use is off before requesting the revision.

1. **Request a small revision**

   1. Enter `Make the first unit a comparison of two realistic street sites. Keep the outline short.` in **Changes you would like**.
   2. Click **Ask for changes** once.
   3. Read the revised outline to check that it reflects the requested change.

2. **Approve and reopen**

   1. Click **Approve outline** when you are happy with the revised plan.
   2. Check that **Agreed outline** appears.
   3. Close Study areas.
   4. Run **tutor: Study areas** from the command palette.
   5. Click **Open area** beside **Trees for my street**.
   6. Check that the agreed outline remains available without another planning request.
   7. Check that **Learning → Study Areas** contains your area note and your earlier notes remain available.

3. **Report the remaining flow**

   1. Tell me whether revision, approval and reopening worked, or the first failing step and its message.
   2. Tell me whether the default screen feels clear enough for planning a study area.

Only **Ask for changes** sends a new AI request. Approval and reopening are local
actions. Keep both earlier failed requests. The message that lesson activities are
not yet available is expected: detailed lesson/activity planning and execution are
the next milestone, 5D. No earlier acceptance rerun or JSON report is requested.

## One new local request

**Completed by owner report; retained as the original procedure. Do not rerun it.**

Use the existing marked Phase 5 vault and **Trees for my street** area. Keep both
failed requests. Stop after one new request and report its result; do not repeat
area creation, an earlier accepted test, or the old 0.5.3 diagnostic procedure.

1. **Install 0.5.4**

   1. Close the Phase 5 vault in Obsidian.
   2. Run `git status --short` in the existing source checkout; stop if it lists changes.
   3. Run `git switch phase5/goals-planner`.
   4. Run `git pull --ff-only origin phase5/goals-planner`.
   5. Run `npm.cmd run build`.
   6. Set `$tutorVault = 'D:\tutor\test_vaults\phase5'` to your existing Phase 5 vault path in PowerShell.
   7. Run `npm.cmd run deploy:test-vault -- "$tutorVault"`.
   8. Open that Phase 5 vault in Obsidian.
   9. Confirm **tutor 0.5.4** is installed.

2. **Ready ChatGPT**

   1. Open **Settings → tutor**.
   2. Choose **ChatGPT** in **Tutor**.
   3. Click **Load saved sign-ins**.
   4. Select your existing personal sign-in.
   5. Click **Connect**.
   6. Choose a current model from **ChatGPT model**.
   7. Click **Confirm credit use is off** after checking the existing personal credit-off setting.
   8. Close Settings.

3. **Request one outline**

   1. Run **tutor: Study areas** from the command palette.
   2. Click **Open area** beside **Trees for my street**.
   3. Click **Suggest outline** once.
   4. Wait for a reviewable outline or a failure message.
   5. Tell me the installed version and whether the outline appeared.

4. **If it failed, copy the new diagnostic**

   1. Click **Details and saved work**.
   2. Click **Inspect saved work** beside the most recent **Planning request**.
   3. Click **Copy diagnostic**.
   4. Paste that diagnostic into chat.

If clipboard access fails, select the **Planning diagnostic** text above the saved
request. No full prompt/draft or credentials are requested. Inspecting, copying
and recovery send nothing. If the model catalog expires before the new request,
use **Refresh models**, check the selected model and confirm credit use off again.
Do not make another request after a failure.
