# Second stream refusal; one-request diagnostic ready

Updated November 14, 2026 (America/New_York). Read `AGENTS.md`, `PRD.md`,
[the authorized plan](PHASE3_PLAN.md), [readiness](PHASE3_READINESS.md),
[second-failure analysis](PHASE3_RESPONSES.md#second-native-failure-and-event-diagnostic--0312)
and [next-chat prompt](PHASE3_NEXT_CHAT_PROMPT.md). Inspect Git/files.
**Phase3 is incomplete. The stream refusal is not yet diagnosed to a specific
event/item. Tutor0.3.12 prepares one diagnostic request; general tutoring stays blocked.**

## New-chat entry point

The owner requested this handoff to run the test and attach its result in a new
chat. **No 0.3.12 Windows result has been received yet.** The next chat should
review that attachment first, rather than request another run.

Published implementation: **a839954** (`Diagnose stream refusals with one bounded
native request`), tutor **0.3.12**, on `phase3/gpt-subscription`. On November 14,
HEAD, origin and the remote branch were verified aligned and the checkout clean
before this documentation-only handoff update. Inspect actual Git again on pickup;
this handoff adds no code change or version bump. The last implementation checks
remain the 258-test/lint/typecheck/build pass recorded below; they were not rerun
for these documentation edits.

For the incoming JSON, preserve its original bytes and actual runtime versions.
Validate `result.report` with `nativeLiveReportSchema` and recompute
`evaluateNativeLive`; compare its checks, saved audit, preservation counts and
timestamp order. Inspect the first request's `code`, `contentType`, and `stream`
fields: `rejectedEvent`, `rejectedItemType`, `rejectionStage`, `lastAcceptedEvent`
and event counts. Current reports must have `requestLimit: 1` and at most one
request. **Full `passed: false` is expected for this one-request diagnostic**, so
do not interpret that alone as a collector failure or request a repeat.

Use the observed rejection to investigate and reproduce the specific issue with
generated fixtures. Check official semantics before any narrow compatibility
change; the diagnostic vocabulary is not an event-admission list. `unknown`
does not justify guessing or ignoring an event. If the request completed, review
that evidence without treating the unrun second-request/cancellation check as
passed. Keep general tutoring gated, both earlier failed lessons unchanged and
all standing authorization/boundaries below. No automatic resend or old-turn replay.

## Scope and actual evidence

The implementation milestone began at clean **0718b55** in `/workspace/tutor` on
`phase3/gpt-subscription`. The owner submitted another report: first submission
failed again, but tried to reply. Bounded Phase3 and standing check/commit/push
permission remain active. No merges, resets, force pushes, new worktrees, optional
providers or later phases. Preserve shared OneDrive source/plugin files and
separate marked local vaults/settings/writers/auth on each PC. Never primary
vaults, copied credentials or relocated HOME/CODEX_HOME. Uploads are evidence.

[Second raw report](phase3-windows-native-live-stream-blocked.json): original
**3,540 bytes**, SHA256
`a21177cd5f2dbfbafc92f9eafd3d9e3cd3a0b7bca6f9a4f767970748c574e776`.
Observed2026-11-14T04:42:44.893Z (November13,11:42p.m.NewYork), plugin/helper0.3.11,
helperNode24.20.0, embeddedNode20.18.2/Electron34.2.0. Preserve actual versions and
owner Node26.13.1/npm12.2.2 preference. All36 previous archives are unchanged,total37.

Ten checks recompute exactly: five true/five false. One957-byte exact request,
snapshot and event were committed before HTTP. HTTP200, missing Content-Type,
57,087 received bytes and text delta prove the header fix worked for this run.
Then subscription_unexpected_capability stopped it before completion/insertion.
No second send. Saved audit matches;29 prior files unchanged,0changed/missing,
15added. Disconnect/cleanup and offline recovery passed without resend or
authored-text changes. Helpers made0calls; plugin made ONE model request.

**Rejected event/item and remote generation/usage are unknown.** The code raises
this refusal for an unsupported event or output-item type. Neither the old
receipt nor saved text draft records its name; no zero-inference local read can
recover it. Do not infer a tool, annotation or harmless lifecycle event. Keep both
failed lessons untouched and never replay their uncertain turns. The earlier
0.3.10 MIME report remains unchanged; its own unrecorded header/body stay unknown.

## Diagnostic implementation and validation

Current official streaming-event reference and Node SDK main-branch union were
reviewed November13. A separate fixed diagnostic vocabulary records recognised
event/item names; unknown strings become unknown. It does not admit events or
enable tools. Receipts add eventsSeen/eventsAccepted, lastAcceptedEvent,
rejectedEvent/rejectedItemType and fixed rejectionStage. No payload, IDs, text,
URLs, tool names/arguments or credentials. Parser acceptance, tool refusal,
completion, output, auth/usage, byte/time and durability checks are unchanged.

Native0.3.12 is restricted to ONE request, enforced at operation-open and HTTP;
its cancellation command refuses even after success. Historical two-send behavior
remains fixture-covered, not enabled in the current native check. Current reports
require requestLimit1 and stream diagnostics; historical0.3.10/0.3.11 reports
remain readable without invented values. The collector keeps full two-request
acceptance false for a one-request diagnostic, including after a valid reply.
Plugin name tutor/installed ID and package adaptive-learning-foundation persist;
settings/auth/learning schemas, request format, dependencies/engines/targets stay.

**Linux x64 Node26.13.1/npm12.2.2: npm run check passed lint, strict typecheck,
258 tests, zero failures/skips and build.** Log work/live-stream-diagnostic-check.log.
Three added cases cover diagnostic privacy with unchanged refusal, one-request
limits after success, and actual native commands/editor/protected-session/collector
for a generated unsupported event after text. The latter preserves draft/authored
files, refuses further submissions, collects precise redacted metadata, and
independently audits saved files. Its event is illustrative, not the owner's known
cause. Both raw reports recompute under current readers. All auth/SSE is generated,
Windows metadata synthetic; only fresh marked temporary files used. No real
inference or existing cloud vault/authentication was accessed.

## Next owner action and limits

The owner will perform this action before returning in the new chat. If the
result is attached there, start with the review procedure above.

Use [the six-step Windows diagnostic](PHASE3_NATIVE_LIVE.md): update/build/deploy
0.3.12 and baseline; load/select existing personal sign-in; Renew if due once or
Connect, choose visible model and confirm credit use off; Prepare a fresh lesson;
submit ONCE; Finish/copy/save/close/collect regardless of success or failure.
No duplicate or cancellation test. Command-first/report-last. Upload the report;
passed:false is expected because full two-request acceptance remains open. On
collector refusal, send its fixed message; no resends. No browser consent,
private draft upload, manual timing or token-expiry wait.
https://github.com/isaplane/tutor/blob/phase3/gpt-subscription/docs/PHASE3_NATIVE_LIVE.md

This diagnostic is not a claimed fix. Review the rejected metadata before any
parser compatibility change or re-opening the two-send acceptance. The same
Windows/Electron/exact-marker, selected validated registration/model, local
credit-off, one fresh lesson/empty selected context and owned15-minute permit
requirements apply. Failures/expiry/Disconnect/unload/settings/auth/model changes
revoke it; no rearm/restore. General and legacy inference remain blocked. Owner
personal Go/Plus/Pro,Tutor100%,app credit use OFF confirmations remain active;
no repeated chat questions or remote-setting changes. No paid/provider fallback.

Completed real output/editor/rendering/cancellation remains unverified. Local
abort does not prove remote stopping/refund. Different accounts/workspaces,
simultaneous remote grants, full crashes and other pending-auth unload remain
limits; do not manufacture races or require another account. All earlier accepted
consent/catalog/auth, natural renewal, generated Windows ownership, pending-consent
unload, returning identity, settings feedback/layout, utility/DPAPI/store,Phase1/2,
waived performance and standalone GPT smoke are closed; no reruns. Cloud vault was
/workspace/tutor-dev-vault-phase0: inspect actual path and exact43-byte marker
"Disposable Adaptive Learning Phase 0 vault\n" before future writes. Use numbered,
succinct instructions, optional context below and GitHub page links in chat.
