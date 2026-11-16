# Outline revision repair — 0.5.5

November 16, 2026 (America/New_York), from **711a363** on
`phase5/goals-planner`. Initial outline generation is accepted by owner report.
The subsequent **Ask for changes** request failed. Its saved request and response
now identify the exact cause. Keep the successful outline and all three failed
planning attempts. Approval and reopening remain untested locally.

## Confirmed cause

| Field | Owner-reported value |
| --- | --- |
| Status / delivery | failed / uncertain |
| Failure / stage | planning_provider_failed / provider |
| Diagnostic code | subscription_invalid_output |
| HTTP status / Content-Type | 200 / missing |
| Received stream bytes / text bytes | 325,414 / 3,572 |
| Events seen / accepted | 1,004 / 1,003 |
| Last accepted event | response.output_item.done |
| Rejected event / stage | response.completed / planning_output |
| Metadata seen / accepted | 1 / 1 |

The response reached completion and then failed planning-output validation. It
stayed within the stream-size budget. Missing Content-Type and the metadata event
were accepted. The diagnostic alone did not identify the particular rule.

The owner then supplied the saved request and draft. Offline validation confirms
that the exact 20,386-byte v1 request, JSON/output schema and input hash all pass.
The response used `kind:"reuse"` for **six competencies and three goals**, taking
all nine IDs from the previous unapproved draft. Its frozen `approved` field is
null. The validator permits reuse only from approved definitions, so it refuses
the first competency reference. The new domain and four units were otherwise
structurally valid. This is a mismatch between the revision instructions and the
allowed references, not a rejection of the learner's requested lesson change.

An in-memory counterfactual expanded those nine references into full new definitions
using the same prior content and temporary key relationships. That output passes
parsing and normalization. This was an offline diagnostic experiment only: no
saved attempt was edited, imported, approved or sent to a model. Evidence is in
ignored `work/phase5c-revision-exact-validation.json`; private pasted content is
not committed to the repository. The first diagnostic-free failure remains unknown.

## Bounded repair

New outline requests use **study.outline.v2**. The instructions explicitly separate
`context.previous` (a review draft) from `context.approved` (eligible saved reuse).
Before approval, every domain, skill and goal must be returned in full as new,
with temporary keys, even when its learning content is unchanged. The app assigns
identities; the earlier draft is retained. Revisions must return a complete outline,
not a patch. Reuse remains available for exact approved definitions and units.

The original v1 instructions remain byte-for-byte intact. Request validation
selects the exact instructions for the saved prompt version; mismatched version/body
pairs are refused. Old successful and failed attempts stay readable. Lesson planning
keeps its v1 prompt. Context, output schema, approval, terminal proof, request/output
bounds, transport, deadlines and no-resend rules remain unchanged. No failed text
is promoted, and no draft identities are treated as approved definitions.

**Copy diagnostic** now adds optional `outputValidation` with a fixed reason code
computed locally from the saved text and frozen context. The identified response
reports `unapproved_competency_reference`. This is read-only analysis, not a stored
attempt rewrite or completion claim. It exports no request, draft, arbitrary error,
record ID, source text or credentials. Unrelated/interrupted failures do not gain an
invented output failure; a valid-looking saved response still cannot establish
terminal completion. The normal failure message explains unapproved references.

## Resume the revision once

Use the existing marked Phase 5 vault and **Trees for my street** area. The initial
outline is already accepted; do not repeat Suggest outline or create another area.

1. **Install 0.5.5**

   1. Close the Phase 5 vault in Obsidian.
   2. Run `git status --short` in the existing source checkout; stop if it lists changes.
   3. Run `git switch phase5/goals-planner`.
   4. Run `git pull --ff-only origin phase5/goals-planner`.
   5. Run `npm.cmd run build`.
   6. Set `$tutorVault = 'D:\tutor\test_vaults\phase5'` to your existing Phase 5 vault path in PowerShell.
   7. Run `npm.cmd run deploy:test-vault -- "$tutorVault"`.
   8. Open that Phase 5 vault in Obsidian.
   9. Confirm **tutor 0.5.5** is installed.

2. **Reconnect ChatGPT for the new request**

   1. Open **Settings → tutor**.
   2. Choose **ChatGPT** in **Tutor**.
   3. Click **Load saved sign-ins**.
   4. Select your existing personal sign-in.
   5. Click **Connect**.
   6. Choose a current model from **ChatGPT model**.
   7. Click **Confirm credit use is off** after checking the existing personal credit-off setting.
   8. Close Settings.

3. **Request one revised outline**

   1. Run **tutor: Study areas** from the command palette.
   2. Click **Open area** beside **Trees for my street**.
   3. Enter `Make the first unit a comparison of two realistic street sites. Keep the outline short.` in **Changes you would like**.
   4. Click **Ask for changes** once.
   5. Read the revised outline to check that it reflects the requested change.

4. **Approve and reopen if the revision succeeded**

   1. Click **Approve outline** when satisfied.
   2. Confirm **Agreed outline** appears.
   3. Close Study areas.
   4. Run **tutor: Study areas**.
   5. Click **Open area** beside **Trees for my street**.
   6. Confirm the agreed outline remains available.
   7. Tell me whether revision, approval and reopening worked.

5. **If a request fails, copy its diagnostic**

   1. Open **Details and saved work**.
   2. Click **Inspect saved work** beside the newest **Planning request**.
   3. Click **Copy diagnostic**.
   4. Paste the diagnostic into chat.

Stop at the first failure. The report can now include the specific output-validation
reason. Do not request another revision after a failure. Opening, approval and inspection send no AI request.
A lesson-activities-not-available message after approval is expected; that is Phase 5D.
No completed Windows/auth/assessment acceptance rerun or primary-vault deployment.

## Validation boundary

Six new generated regression cases cover v1/v2 exact prompt pairing, legacy v1
proof and offline approval, role-specific unapproved-reference refusal, valid
approved reuse, native failed/new revision preservation and local approval, and
read-only diagnostics without false completion. A 38-case focused run initially
passed 37 cases: the new sequential native test omitted explicit reconnection
after its intentional failure. Adding that setup step, without changing runtime
session behavior, gives a **6/6** new-case recheck. The full run passes **577/578**;
an existing subprocess signal-fallback test reported `cleanup_failed` and then
passed unchanged in isolated recheck. All six new cases, lint, typecheck and the
0.5.5 build pass. Retain this mixed-run qualification; details are in
[HANDOFF](HANDOFF.md) and [TESTING](TESTING.md).

The earlier five-case generated probe demonstrated why the original diagnostic
was ambiguous; the supplied exact bytes subsequently resolved it. No real model,
credentials or user vault was accessed in cloud. Generated fixtures do not establish
that the next real model response will comply with v2. The one new explicit local
revision above is the remaining check; Phase 5D has not started.

## Read the saved revision without another request

The owner supplied the requested saved request and text, and diagnosis is complete.
This heading is retained for earlier links; no further copy of that block is needed.
Follow only the updated revision steps above after installing 0.5.5.
