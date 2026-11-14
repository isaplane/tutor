import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFile } from 'node:fs/promises';
import { newId } from '../src/core/canonical';
import { prepareSubscriptionRequest } from '../src/core/subscription-request';
import { SubscriptionLiveCheck, LIVE_CHECK_WINDOW_MS, evaluateNativeLive, nativeLiveReportSchema } from '../src/providers/subscription-live-check';
import { SubscriptionResponseClient, SUBSCRIPTION_RESPONSES_ENDPOINT } from '../src/providers/subscription-responses';
import { streamResponse } from './support/subscription-responses';
import { emptyStreamDiagnostic } from '../src/providers/subscription-stream-diagnostic';

const selection = () => ({ registration: newId(), model: 'fixture-model', ready: true, reviewed: true });
const request = () => prepareSubscriptionRequest('fixture-model', JSON.stringify({ question: 'Generated question', answer: 'Generated answer', definitions: [], excerpts: [], recent: [] }));

test('live permit refuses non-native or unreviewed use; expiry, clock rollback, selection change and close cannot revive it', async () => {
  const id = newId(); let chosen = selection(), now = 10000;
  const native = () => new SubscriptionLiveCheck(() => chosen, () => now, () => true);
  assert.throws(() => new SubscriptionLiveCheck(() => chosen, () => now, () => false).prepare(id), /preparation_refused/);
  for (const key of ['ready', 'reviewed'] as const) { chosen[key] = false; assert.throws(() => native().prepare(id), /selection_required/); chosen[key] = true; }
  const unset = native(); assert.throws(() => unset.assertReady(), /live_check_required/);
  await assert.rejects(unset.fetch(async () => { throw new Error('must not reach HTTP'); })(SUBSCRIPTION_RESPONSES_ENDPOINT), /live_check_required/);
  for (const change of [() => { now--; }, () => { now += LIVE_CHECK_WINDOW_MS + 1; }, () => { chosen = selection(); }, () => { chosen.reviewed = false; }]) {
    chosen = selection(); now = 10000; const permit = native(); permit.prepare(id); permit.assertReady(); change();
    assert.throws(() => permit.assertReady(), /expired_or_changed/);
    chosen.reviewed = true; now = 10000; assert.throws(() => permit.assertReady(), /live_check_required/);
    assert.throws(() => permit.prepare(id), /preparation_refused/);
  }
  chosen = selection(); const closed = native(); closed.prepare(id); closed.close(); assert.equal(closed.active, false);
});

test('live HTTP permit requires its bound lesson and completed durable check; altered, repeated and unowned bodies never send', async () => {
  const chosen = selection(), gate = new SubscriptionLiveCheck(() => chosen, Date.now, () => true), id = newId(); gate.prepare(id);
  let sends = 0, entered!: () => void, release!: () => void;
  const waiting = new Promise<void>(resolve => { entered = resolve; }), checkpoint = new Promise<void>(resolve => { release = resolve; });
  const fetcher = gate.fetch(async () => { sends++; return streamResponse(); });
  const client = new SubscriptionResponseClient(fetcher, gate, undefined, receipt => gate.observe(receipt));
  const provider = gate.wrap({ identity: () => ({ id: 'subscription', modelId: chosen.model, binding: 'a'.repeat(64), transport: 'subscription.responses.v1' }),
    open: (_id, _identity, signal) => ({ signal, assertActive() {}, close() {}, respond: (request, delta) => client.respond(request, 'generated-bearer', signal, delta) }) },
  async () => { entered(); await checkpoint; }, () => {});
  assert.throws(() => provider.identity(newId()), /lesson_refused/);
  const payload = request(), run = provider.open(id, provider.identity(id), new AbortController().signal);
  const response = run.respond(payload, async () => {}); await waiting;
  const init = { method: 'POST', body: payload.body };
  await assert.rejects(fetcher(SUBSCRIPTION_RESPONSES_ENDPOINT, init), /request_refused/); assert.equal(sends, 0);
  release(); await response; assert.equal(sends, 1);
  await assert.rejects(fetcher(SUBSCRIPTION_RESPONSES_ENDPOINT, { ...init, body: payload.body + ' ' }), /request_refused/);
  await assert.rejects(fetcher(SUBSCRIPTION_RESPONSES_ENDPOINT, init), /request_refused/);
  assert.throws(() => provider.open(id, provider.identity(id), new AbortController().signal), /cancel_step_required/);
  assert.equal(gate.receipt().requests[0]!.durableBeforeHttp, true);
  assert.equal(gate.receipt().requests[0]!.completed, true);
  assert.ok(!JSON.stringify(gate.receipt()).includes(chosen.registration));
  run.close(); gate.close();
});

test('a failed durable checkpoint consumes no network request and closes its live permit', async () => {
  const chosen = selection();
  // Keep the generated selection stable across checks.
  const stable = new SubscriptionLiveCheck(() => chosen, Date.now, () => true), id = newId(); stable.prepare(id);
  let called = false;
  const provider = stable.wrap({ identity: () => ({ id: 'subscription', modelId: chosen.model, binding: 'a'.repeat(64), transport: 'subscription.responses.v1' }),
    open: (_id, _identity, signal) => ({ signal, assertActive() {}, close() {}, respond: async () => { called = true; throw new Error(); } }) },
  async () => { throw new Error('generated storage refusal'); }, () => {});
  const run = provider.open(id, provider.identity(id), new AbortController().signal);
  await assert.rejects(run.respond(request(), async () => {}), /storage refusal/);
  assert.equal(called, false); assert.equal(stable.requests, 0); assert.equal(stable.active, false);
  run.close();
});

test('single-request diagnostic permit refuses all second sends even after a valid first completion', async () => {
  const chosen = selection(), gate = new SubscriptionLiveCheck(() => chosen, Date.now, () => true, 1), id = newId();
  gate.prepare(id); let calls = 0;
  const fetcher = gate.fetch(async () => { calls++; return streamResponse(); });
  const client = new SubscriptionResponseClient(fetcher, gate, undefined, receipt => gate.observe(receipt));
  const provider = gate.wrap({ identity: () => ({ id: 'subscription', modelId: chosen.model, binding: 'a'.repeat(64), transport: 'subscription.responses.v1' }),
    open: (_id, _identity, signal) => ({ signal, assertActive() {}, close() {}, respond: (request, delta) => client.respond(request, 'generated', signal, delta) }) }, async () => {}, () => {});
  const run = provider.open(id, provider.identity(id), new AbortController().signal), payload = request();
  await run.respond(payload, async () => {}); run.close();
  assert.equal(gate.requestLimit, 1); assert.equal(calls, 1);
  assert.throws(() => gate.cancelNextResponse(id), /diagnostic_only/);
  assert.throws(() => provider.open(id, provider.identity(id), new AbortController().signal), /request_limit/);
  await assert.rejects(fetcher(SUBSCRIPTION_RESPONSES_ENDPOINT, { method: 'POST', body: payload.body, signal: new AbortController().signal }), /request_refused/);
  const receipt = gate.receipt(); receipt.requests[0]!.stream!.eventsSeen = 0;
  assert.ok(gate.receipt().requests[0]!.stream!.eventsSeen > 0); assert.equal(calls, 1); gate.close();
});

test('cancellation-only permit aborts its first request after saving the first delta and cannot send again', async () => {
  const chosen = selection(), id = newId();
  assert.throws(() => new SubscriptionLiveCheck(() => chosen, Date.now, () => true, 2, true).prepare(id), /preparation_refused/);
  const gate = new SubscriptionLiveCheck(() => chosen, Date.now, () => true, 1, true), owner = new AbortController();
  gate.prepare(id); let calls = 0, savedDeltas = 0, cancellations = 0;
  const client = new SubscriptionResponseClient(gate.fetch(async () => { calls++; return streamResponse(); }), gate, undefined, receipt => gate.observe(receipt));
  const provider = gate.wrap({ identity: () => ({ id: 'subscription', modelId: chosen.model, binding: 'a'.repeat(64), transport: 'subscription.responses.v1' }),
    open: (_id, _identity, signal) => ({ signal, assertActive() {}, close() {}, respond: (request, delta) => client.respond(request, 'generated', signal, delta) }) },
  async () => {}, cancelled => { assert.equal(cancelled, id); assert.equal(savedDeltas, 1); cancellations++; owner.abort(); });
  const run = provider.open(id, provider.identity(id), owner.signal);
  await assert.rejects(run.respond(request(), async () => { savedDeltas++; }), /subscription_cancelled/);
  run.close(); assert.equal(calls, 1); assert.equal(savedDeltas, 1); assert.equal(cancellations, 1); assert.equal(gate.active, false);
  const [row] = gate.receipt().requests;
  assert.equal(row!.cancellationTriggered && row!.durableBeforeHttp && row!.settled, true);
  assert.equal(row!.completed, false); assert.equal(row!.code, 'subscription_cancelled');
  assert.throws(() => provider.identity(id), /live_check_required/);
  assert.throws(() => gate.prepare(newId()), /preparation_refused/);
  assert.equal(calls, 1);
});

test('closing the live permit aborts its owned in-flight HTTP and prevents a late response from completing', async () => {
  const chosen = selection(), gate = new SubscriptionLiveCheck(() => chosen, Date.now, () => true), id = newId(); gate.prepare(id);
  let entered!: () => void, release!: (value: Response) => void;
  const started = new Promise<void>(resolve => { entered = resolve; });
  const client = new SubscriptionResponseClient(gate.fetch(async () => { entered(); return new Promise(resolve => { release = resolve; }); }), gate, undefined, receipt => gate.observe(receipt));
  const provider = gate.wrap({ identity: () => ({ id: 'subscription', modelId: chosen.model, binding: 'a'.repeat(64), transport: 'subscription.responses.v1' }),
    open: (_id, _identity, signal) => ({ signal, assertActive() {}, close() {}, respond: (request, delta) => client.respond(request, 'generated-bearer', signal, delta) }) }, async () => {}, () => {});
  const run = provider.open(id, provider.identity(id), new AbortController().signal), result = run.respond(request(), async () => { assert.fail('Late delta'); });
  await started; gate.close(); await assert.rejects(result, /subscription_cancelled/); assert.equal(run.signal.aborted, true);
  let cleaned = false; release(new Response(new ReadableStream({ cancel() { cleaned = true; } }), { headers: { 'content-type': 'text/event-stream' } }));
  await new Promise(resolve => setImmediate(resolve)); assert.equal(cleaned, true);
  assert.equal(gate.receipt().requests[0]!.completed, false); assert.equal(gate.requests, 1); run.close();
});

test('live report evaluation rejects incomplete, unbound, unsettled, over-budget, modified or private evidence', () => {
  const context = { toolVersion: '0.3.10', platform: 'win32', nodeVersion: 'v20.18.2', electronVersion: '34.2.0', chromeVersion: '132.0.6834.196',
    vaultIdentity: 'a'.repeat(64), learningRoot: 'Learning', exactMarkerVerified: true };
  const row = { number: 1, requestBytes: 1000, durableBeforeHttp: true, deltaObserved: true, cancellationTriggered: false, settled: true,
    httpStatus: 200, receivedBytes: 2000, completed: true, code: null, remoteCode: null };
  const report = nativeLiveReportSchema.parse({ schemaVersion: 1, kind: 'phase3.native-live-report', lessonId: newId(), preparedAt: '2026-11-14T04:00:00Z', observedAt: '2026-11-14T04:02:00Z',
    context, preparedContext: context, closed: true, requests: [row, { ...row, number: 2, cancellationTriggered: true, completed: false, code: 'subscription_cancelled' }],
    modelRequests: 2, disconnected: true, cleanupFailed: false, workSettled: true, recoveryRefusedResend: true, recoveryPreservedAuthoredText: true, recoverySentNothing: true,
    audit: { attempts: 2, exactRequestsAndSnapshots: true, committedEvidence: true, boundedContext: true, firstReplyInserted: true, secondCancelled: true, noCancelledReply: true } });
  assert.equal(evaluateNativeLive(report).passed, true);
  const mutations: ((r: typeof report) => void)[] = [r => { r.modelRequests = 3; }, r => { r.requests.pop(); }, r => { r.context.platform = 'linux'; },
    r => { r.context.vaultIdentity = 'b'.repeat(64); }, r => { r.requests[0]!.durableBeforeHttp = false; }, r => { r.requests[0]!.settled = false; },
    r => { r.requests[0]!.completed = false; }, r => { r.requests[1]!.cancellationTriggered = false; }, r => { r.requests[1]!.deltaObserved = false; },
    r => { r.observedAt = '2026-11-14T04:16:00Z'; }, r => { r.recoverySentNothing = false; }, r => { r.audit.firstReplyInserted = false; },
    r => { r.audit.committedEvidence = false; }, r => { r.audit.noCancelledReply = false; }, r => { r.cleanupFailed = true; }, r => { r.disconnected = false; }];
  for (const mutate of mutations) { const next = structuredClone(report); mutate(next); assert.equal(evaluateNativeLive(next).passed, false); }
  assert.equal(nativeLiveReportSchema.safeParse({ ...report, email: 'PRIVATE' }).success, false);
  const current = structuredClone(report);
  current.context.toolVersion = current.preparedContext.toolVersion = '0.3.11';
  assert.equal(nativeLiveReportSchema.safeParse(current).success, false);
  for (const row of current.requests) row.contentType = 'json';
  assert.equal(evaluateNativeLive(current).passed, true);
  current.requests[0]!.contentType = null; assert.equal(nativeLiveReportSchema.safeParse(current).success, false);
  assert.equal(nativeLiveReportSchema.safeParse({ ...current, requests: [{ ...current.requests[0], contentType: 'PRIVATE' }] }).success, false);
  current.context.toolVersion = current.preparedContext.toolVersion = '0.3.12';
  current.requests = [current.requests[0]!]; current.requests[0]!.contentType = 'missing'; current.modelRequests = 1;
  assert.equal(nativeLiveReportSchema.safeParse(current).success, false);
  current.requestLimit = 1; assert.equal(nativeLiveReportSchema.safeParse(current).success, false);
  current.requests[0]!.stream = emptyStreamDiagnostic();
  assert.equal(nativeLiveReportSchema.safeParse(current).success, true); assert.equal(evaluateNativeLive(current).passed, false);
  current.requestLimit = 2; assert.equal(nativeLiveReportSchema.safeParse(current).success, false);
  current.requestLimit = 1;
  current.context.toolVersion = current.preparedContext.toolVersion = '0.3.13';
  assert.equal(nativeLiveReportSchema.safeParse(current).success, true);
  delete current.requests[0]!.stream!.rejectedEventTypeSha256;
  assert.equal(nativeLiveReportSchema.safeParse(current).success, false);
  current.requests[0]!.stream = emptyStreamDiagnostic();
  current.context.toolVersion = current.preparedContext.toolVersion = '0.3.14';
  assert.equal(nativeLiveReportSchema.safeParse(current).success, true);
  delete current.requests[0]!.stream!.metadataEventsSeen;
  assert.equal(nativeLiveReportSchema.safeParse(current).success, false);
  delete current.requests[0]!.stream!.metadataEventsAccepted;
  assert.equal(nativeLiveReportSchema.safeParse(current).success, false);
});

test('archived live reports retain their exact results and absent historical diagnostic fields', async () => {
  const raw = JSON.parse(await readFile('docs/phase3-windows-native-live-blocked.json', 'utf8'));
  assert.deepEqual(evaluateNativeLive(raw.result.report), raw.result);
  assert.equal(raw.result.report.requests[0].code, 'subscription_http_content_refused');
  assert.equal(raw.result.report.requests[0].contentType, undefined);
  assert.equal(raw.result.report.requests[0].receivedBytes, 0);
  assert.equal(raw.result.report.modelRequests, 1); assert.equal(raw.result.passed, false);
  const second = JSON.parse(await readFile('docs/phase3-windows-native-live-stream-blocked.json', 'utf8'));
  assert.deepEqual(evaluateNativeLive(second.result.report), second.result);
  assert.equal(second.result.report.requests[0].code, 'subscription_unexpected_capability');
  assert.equal(second.result.report.requests[0].stream, undefined);
  assert.equal(second.result.report.requests[0].contentType, 'missing');
  assert.equal(second.result.report.requests[0].deltaObserved, true); assert.equal(second.result.passed, false);
  const third = JSON.parse(await readFile('docs/phase3-windows-native-live-unknown-event.json', 'utf8'));
  assert.deepEqual(evaluateNativeLive(third.result.report), third.result);
  assert.equal(third.result.report.requestLimit, 1); assert.equal(third.result.report.requests.length, 1);
  assert.deepEqual(third.result.report.requests[0].stream, { eventsSeen: 191, eventsAccepted: 190,
    lastAcceptedEvent: 'response.output_text.delta', rejectedEvent: 'unknown', rejectedItemType: null, rejectionStage: 'event_type' });
  assert.equal(third.result.report.requests[0].stream.rejectedEventTypeSha256, undefined);
  assert.equal(third.result.passed, false); assert.deepEqual(third.savedAudit, third.result.report.audit);
  const fourth = JSON.parse(await readFile('docs/phase3-windows-native-live-metadata-refused.json', 'utf8'));
  assert.deepEqual(evaluateNativeLive(fourth.result.report), fourth.result);
  assert.equal(fourth.result.report.requests[0].stream.rejectedEvent, 'response.metadata');
  assert.equal(fourth.result.report.requests[0].stream.metadataEventsSeen, undefined);
  assert.equal(fourth.result.report.requests[0].stream.metadataEventsAccepted, undefined);
  assert.equal(fourth.result.passed, false); assert.deepEqual(fourth.savedAudit, fourth.result.report.audit);
  const completed = JSON.parse(await readFile('docs/phase3-windows-native-live-completed.json', 'utf8'));
  assert.deepEqual(evaluateNativeLive(completed.result.report), completed.result);
  assert.equal(completed.result.checks.firstCompleted, true); assert.equal(completed.savedAudit.firstReplyInserted, true);
  assert.equal(completed.result.report.requests[0].stream.metadataEventsAccepted, 1);
  assert.equal(completed.result.passed, false); assert.equal(completed.result.report.audit.firstCancelled, undefined);
  assert.deepEqual(completed.savedAudit, completed.result.report.audit);
  const cancelled = JSON.parse(await readFile('docs/phase3-windows-native-cancellation-passed.json', 'utf8'));
  assert.deepEqual(evaluateNativeLive(cancelled.result.report), cancelled.result);
  assert.equal(cancelled.result.passed, true); assert.equal(cancelled.savedAudit.firstCancelled, true);
  assert.deepEqual(cancelled.savedAudit, cancelled.result.report.audit);
});

test('cancellation-only evaluation requires its own one-request, draft, no-insertion and recovery evidence', () => {
  const context = { toolVersion: '0.3.15', platform: 'win32', nodeVersion: 'v20.18.2', electronVersion: '34.2.0', chromeVersion: '132.0.6834.196',
    vaultIdentity: 'a'.repeat(64), learningRoot: 'Learning', exactMarkerVerified: true };
  const report = nativeLiveReportSchema.parse({ schemaVersion: 1, kind: 'phase3.native-cancellation-report', lessonId: newId(),
    preparedAt: '2026-11-14T06:00:00Z', observedAt: '2026-11-14T06:02:00Z', context, preparedContext: context, closed: true, requestLimit: 1,
    requests: [{ number: 1, requestBytes: 871, durableBeforeHttp: true, deltaObserved: true, cancellationTriggered: true, settled: true,
      httpStatus: 200, contentType: 'missing', receivedBytes: 2000, completed: false, code: 'subscription_cancelled', remoteCode: null,
      stream: { ...emptyStreamDiagnostic(), eventsSeen: 5, eventsAccepted: 5, lastAcceptedEvent: 'response.output_text.delta' } }],
    modelRequests: 1, disconnected: true, cleanupFailed: false, workSettled: true, recoveryRefusedResend: true, recoveryPreservedAuthoredText: true, recoverySentNothing: true,
    audit: { attempts: 1, exactRequestsAndSnapshots: true, committedEvidence: true, boundedContext: true, firstReplyInserted: false,
      secondCancelled: false, noCancelledReply: true, firstCancelled: true } });
  assert.equal(evaluateNativeLive(report).passed, true);
  const mutations: ((r: typeof report) => void)[] = [
    r => { r.modelRequests = 2; }, r => { r.requests = []; }, r => { r.requests[0]!.number = 2; },
    r => { r.requests[0]!.durableBeforeHttp = false; }, r => { r.requests[0]!.settled = false; },
    r => { r.requests[0]!.completed = true; }, r => { r.requests[0]!.cancellationTriggered = false; }, r => { r.requests[0]!.deltaObserved = false; },
    r => { r.requests[0]!.code = 'subscription_stream_interrupted'; }, r => { r.requests[0]!.remoteCode = 'subscription_sharing_usage_limit_exceeded'; },
    r => { r.requests[0]!.stream!.lastAcceptedEvent = 'response.metadata'; }, r => { r.audit.attempts = 2; },
    r => { r.audit.firstCancelled = false; }, r => { r.audit.firstReplyInserted = true; }, r => { r.audit.secondCancelled = true; },
    r => { r.audit.noCancelledReply = false; }, r => { r.audit.exactRequestsAndSnapshots = false; }, r => { r.audit.committedEvidence = false; },
    r => { r.audit.boundedContext = false; }, r => { r.recoveryRefusedResend = false; }, r => { r.recoveryPreservedAuthoredText = false; },
    r => { r.recoverySentNothing = false; }, r => { r.cleanupFailed = true; }, r => { r.disconnected = false; }, r => { r.workSettled = false; },
    r => { r.context.vaultIdentity = 'b'.repeat(64); }, r => { r.context.platform = 'linux'; }, r => { r.observedAt = '2026-11-14T06:16:00Z'; },
  ];
  for (const mutate of mutations) { const next = structuredClone(report); mutate(next); assert.equal(evaluateNativeLive(next).passed, false); }
  assert.equal(nativeLiveReportSchema.safeParse({ ...report, kind: 'phase3.native-live-report' }).success, false);
  assert.equal(nativeLiveReportSchema.safeParse({ ...report, requestLimit: 2 }).success, false);
  const missing = structuredClone(report); delete missing.audit.firstCancelled;
  assert.equal(nativeLiveReportSchema.safeParse(missing).success, false);
  const legacy = structuredClone(report); legacy.context.toolVersion = legacy.preparedContext.toolVersion = '0.3.14';
  assert.equal(nativeLiveReportSchema.safeParse(legacy).success, false);
  assert.equal(nativeLiveReportSchema.safeParse({ ...report, privateDraft: 'PRIVATE' }).success, false);
});
