# Metadata event identified; bounded compatibility check ready

Updated November 14, 2026 (America/New_York). Read `AGENTS.md`, `PRD.md`,
[the plan](PHASE3_PLAN.md), [readiness](PHASE3_READINESS.md),
[metadata analysis](PHASE3_RESPONSES.md#identified-metadata-event-and-bounded-compatibility--0314)
and [next-chat prompt](PHASE3_NEXT_CHAT_PROMPT.md). Inspect actual Git/files.
**Phase 3 remains incomplete. Tutor 0.3.14 handles supported response.metadata
shapes; live first-reply compatibility is pending. General tutoring stays blocked.**

## Reviewed owner report

The latest uploaded 0.3.13 result is archived unchanged at
[phase3-windows-native-live-metadata-refused.json](phase3-windows-native-live-metadata-refused.json):
**3,905 bytes**, SHA256
`b325959c501461d0f028f99b2cae2098c38e1b498c26e32f9583c8a4179319b1`.
Observed `2026-11-14T05:28:26.965Z` (November 14, 12:28 a.m. New York),
plugin/helper 0.3.13, helper Node24.20.0, embedded Node20.18.2/Electron34.2.0.
Preserve these actual versions and the preferred Node26.13.1/npm12.2.2 tooling.

The original schema accepts the report. All ten evaluator checks reproduce
exactly (five true/five false), saved audit agrees, preservation counts and
baseline/preparation/native/collector timestamps are consistent. Full false is
expected for a single-request diagnostic, not a collector failure.

One **871-byte** exact durable request/snapshot/evidence preceded HTTP200,
missing Content-Type, **67,336 received bytes** and text deltas. Then
subscription_unexpected_capability stopped it. The trace identifies
**response.metadata**, stage event_type, 199 seen/198 accepted, last accepted
response.output_text.delta, no rejected item, fingerprint null. Its payload
and remote usage remain unknown. Earlier unidentified events remain unidentified;
this report cannot retroactively establish their names or contents.

No reply completed/inserted or second send. **59 original files unchanged, zero
changed/missing, 15 added.** Disconnect/settled cleanup and no-resend recovery
passed without authored-text changes. Helpers made zero auth/model calls; the
plugin made one model request. All 38 previous raw archives remain unchanged,
total now 39. Preserve **all four** failed lessons and private drafts. No replay.

## Implementation and verification

Started at clean **156e093** in `/workspace/tutor` on `phase3/gpt-subscription`;
HEAD/upstream/remote aligned. Existing branches/work remain preserved. No worktree,
merge, reset, force push, live model request or existing cloud vault/auth access.

Official Codex source at **336b19a** treats response.metadata separately from
text/completion and handles model, verification, moderation presentation,
buffering and Guardian signals. The owning [analysis](PHASE3_RESPONSES.md#identified-metadata-event-and-bounded-compatibility--0314)
links the exact source files and describes each guard. Version **0.3.14**:

- Admits only this known event with strict bounded fields and increasing sequence
  inside an active response. Supplied response/item/model identities must match.
- Checks model headers on HTTP, events and nested response headers. Conflicting,
  malformed or changed models refuse. No automatic routing or fallback.
- Refuses nonempty verification recommendations and Guardian review requirements.
  A false Guardian assessment binds to an existing unfinished permitted item and
  grants no capability. Opaque first-party presentation data is never rendered,
  persisted or interpreted as authorization.
- Validates buffering signals while withholding replies until matching terminal
  validation. Retry-model suggestions cause no retry/model change. Explicit
  top-level false/null retains source-defined precedence over nested buffering.
- Keeps unknown events/shapes, tools, explicit failures and invalid terminal/text
  output refused. Metadata cannot supply output or complete a response.
- Adds only metadataEventsSeen/metadataEventsAccepted receipt counters. Historical
  receipts keep absent fields. No lesson/auth/settings/request/dependency/engine/
  build-target migration. Native permits remain **one request**, even after success.

**Linux x64 Node26.13.1/npm12.2.2: npm run check passed lint, strict typecheck,
264 tests, zero failures/skips, and build.** Log `work/metadata-compatibility-check.log`.
Five additional cases plus updated fixtures cover supported metadata without
premature completion, identity/model/review/verification/shape refusal, failure/
EOF/sequence handling, HTTP and ordinary-event model/buffering signals, and a
successful native editor/collector flow. The native unknown-event refusal remains
covered. Both flows preserve data and block further sends; the successful fixture
reports first completion/insertion but full acceptance stays false. Four raw live
reports recompute exactly. All HTTP/auth is generated, Windows runtime metadata
synthetic, and filesystem tests use fresh marked temporary files. The owner's
unrecorded payload and actual Windows success are not attested by these fixtures.

No completed Windows/auth/Phase1/2/performance/GPT smoke acceptance was rerun.
General and legacy inference remain blocked; this is a narrow compatibility
implementation, not a completed Phase 3 or live gate promotion.

## Next concrete action

Use [the six-step 0.3.14 compatibility check](PHASE3_NATIVE_LIVE.md) with one
**fresh** lesson and one request, then collect regardless of outcome. Do not repeat
0.3.13, submit an old failed lesson or run duplicate/cancellation steps. Keep the
command-first/report-last clipboard order. Full passed:false remains expected;
review firstCompleted, audit.firstReplyInserted and metadata counters separately.
No browser consent, manual timing, forced renewal or private stream/draft upload.
https://github.com/isaplane/tutor/blob/phase3/gpt-subscription/docs/PHASE3_NATIVE_LIVE.md

If a new result is attached, review it first and preserve its original bytes and
actual versions. Validate nativeLiveReportSchema, recompute evaluateNativeLive,
compare saved audit/preservation/timestamps, and inspect code/stream diagnostics.
A completed one-request report does not prove cancellation/two-send acceptance;
its offlineRecovery group can remain false when there is no uncertain attempt to
refuse. Never manufacture that evidence. If metadata still refuses, inspect the
fixed error before further changes or live work. No 0.3.14 Windows result yet.

All admission conditions remain: selected validated personal registration/model,
credit-off review, exact marked Windows vault, empty selected context, durable
pre-HTTP checks and owned 15-minute memory-only permit. Failures, expiry,
Disconnect/unload and settings/auth/model changes revoke it; no rearm/restore.
Owner personal Go/Plus/Pro, Tutor100%, credits OFF confirmations remain active;
do not ask again or change remote settings. Local abort does not prove remote
stopping/refund. Other accounts/workspaces, simultaneous grants, crashes and other
pending-auth unload remain scoped limits, not automatic extra tests. No token
races or second account.

Bounded Phase 3 and standing milestone checks/commit/push permission remain active.
No merge, new phase, optional provider, paid fallback or credential copy/relocation.
Preserve shared OneDrive files and separate local vault/settings/writer/auth
identities. The historical cloud vault `/workspace/tutor-dev-vault-phase0` was
untouched; inspect actual path and exact marker before future writes. Use concise
numbered owner instructions and GitHub links; keep all prior failed evidence.
