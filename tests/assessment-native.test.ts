import assert from 'node:assert/strict';
import { test } from 'node:test';
import { newId, hash, canonical } from '../src/core/canonical';
import { prepareAssessmentRequest } from '../src/core/assessment-request';
import { prepareSubscriptionRequest } from '../src/core/subscription-request';
import { AssessmentService } from '../src/core/assessments';
import { verifyAssessmentCheckpoint } from '../src/core/assessment-checkpoint';
import { createNote } from '../src/core/catalog';
import { takeAssessmentCompletion } from '../src/providers/assessment-response-stream';
import { SubscriptionResponseClient, SubscriptionResponseFailure } from '../src/providers/subscription-responses';
import { SubscriptionAssessments } from '../src/providers/subscription-assessments';
import { NativeSubscriptionAdmission } from '../src/providers/subscription-native-admission';
import { assessmentFixture } from './support/assessment';
import { deferred } from './support/assessment-attempt';
import { nativeAssessmentFixture } from './support/native-assessment';
import { FIXTURE_SUBSCRIPTION_POLICY, responseEvents, responseSse, streamResponse } from './support/subscription-responses';
import { TEST_AUTH_NOW } from './support/subscription-auth';

const signal = () => new AbortController().signal;
function requestFixture() {
  const f = assessmentFixture(); return { ...f, request: prepareAssessmentRequest('fixture-model', f.snapshot, f.target), operationId: newId() };
}

test('teaching admission never implicitly enables the separate assessment client', async () => {
  const f = requestFixture(); let calls = 0;
  const client = new SubscriptionResponseClient(async () => { calls++; return streamResponse(); }, FIXTURE_SUBSCRIPTION_POLICY);
  await assert.rejects(client.assess(f.operationId, f.request, f.snapshot, f.target, 'generated', signal()), /inference_blocked/);
  await assert.rejects(client.respond(f.request as never, 'generated', signal()), /request_refused/);
  const assessments = new SubscriptionResponseClient(async () => { calls++; return streamResponse(); }, undefined, undefined, undefined, FIXTURE_SUBSCRIPTION_POLICY);
  await assert.rejects(assessments.respond(prepareSubscriptionRequest('fixture-model', 'fixture'), 'generated', signal()), /inference_blocked/);
  await assert.rejects(assessments.assess(f.operationId, prepareSubscriptionRequest('fixture-model', 'fixture') as never,
    f.snapshot, f.target, 'generated', signal()), /request_refused/);
  assert.equal(calls, 0);
});

test('assessment HTTP sends exact bytes and returns a token only after owned stream cleanup', async () => {
  const f = requestFixture(), entered = deferred(), release = deferred(); let body = '', cancelled = false, completed = false;
  const client = new SubscriptionResponseClient(async (_url, init) => {
    body = String(init?.body);
    return new Response(new ReadableStream({ start(controller) { controller.enqueue(new TextEncoder().encode(responseSse(responseEvents(JSON.stringify(f.proposal))))); },
      async cancel() { entered.resolve(); await release.promise; cancelled = true; } }));
  }, undefined, undefined, undefined, FIXTURE_SUBSCRIPTION_POLICY);
  const pending = client.assess(f.operationId, f.request, f.snapshot, f.target, 'generated', signal()).then(result => { completed = true; return result; });
  await entered.promise; assert.equal(completed, false); release.resolve();
  const result = await pending; assert.equal(cancelled, true); assert.equal(body, f.request.body);
  assert.equal(takeAssessmentCompletion(result.completion, f.operationId, f.request).text, JSON.stringify(f.proposal));
  assert.throws(() => takeAssessmentCompletion(result.completion, f.operationId, f.request), /completion_refused/);
});

test('failed HTTP cleanup withholds completion and blocks reuse without leaking output', async () => {
  const f = requestFixture(); let calls = 0;
  const client = new SubscriptionResponseClient(async () => {
    calls++; return new Response(new ReadableStream({ start(controller) { controller.enqueue(new TextEncoder().encode(responseSse(responseEvents(JSON.stringify(f.proposal))))); },
      cancel() { throw new Error('PRIVATE cleanup'); } }));
  }, undefined, undefined, undefined, FIXTURE_SUBSCRIPTION_POLICY);
  await assert.rejects(client.assess(f.operationId, f.request, f.snapshot, f.target, 'generated', signal()), error => {
    assert.ok(error instanceof SubscriptionResponseFailure); assert.equal(error.code, 'subscription_cleanup_failed');
    assert.ok(!JSON.stringify(error).includes(f.snapshot.responseText)); return true;
  });
  await assert.rejects(client.assess(newId(), f.request, f.snapshot, f.target, 'generated', signal()), /cleanup_failed/);
  assert.equal(calls, 1);
});

test('cancellation during completed-stream cleanup still withholds the assessment token', async () => {
  const f = requestFixture(), entered = deferred(), release = deferred(), controller = new AbortController();
  const client = new SubscriptionResponseClient(async () => new Response(new ReadableStream({
    start(stream) { stream.enqueue(new TextEncoder().encode(responseSse(responseEvents(JSON.stringify(f.proposal))))); },
    async cancel() { entered.resolve(); await release.promise; },
  })), undefined, undefined, undefined, FIXTURE_SUBSCRIPTION_POLICY);
  const pending = client.assess(f.operationId, f.request, f.snapshot, f.target, 'generated', controller.signal);
  const rejected = assert.rejects(pending, /cancelled/); await entered.promise; controller.abort(); release.resolve(); await rejected;
});

test('unconfirmed stream cleanup is bounded and cannot create a token or a reusable HTTP client', async () => {
  const f = requestFixture();
  const client = new SubscriptionResponseClient(async () => new Response(new ReadableStream({
    start(stream) { stream.enqueue(new TextEncoder().encode(responseSse(responseEvents(JSON.stringify(f.proposal))))); },
    cancel() { return new Promise<void>(() => {}); },
  })), undefined, undefined, undefined, FIXTURE_SUBSCRIPTION_POLICY);
  await assert.rejects(client.assess(f.operationId, f.request, f.snapshot, f.target, 'generated', signal()), /cleanup_failed/);
  await assert.rejects(client.assess(newId(), f.request, f.snapshot, f.target, 'generated', signal()), /cleanup_failed/);
  assert.equal(client.requestCount, 1);
});

test('assessment HTTP retains terminal-only model/tool/output safety and never retries', async () => {
  const f = requestFixture();
  for (const scenario of ['unterminated', 'wrong_model', 'tool', 'tutor_output', 'http_error', 'oversized', 'html'] as const) {
    let calls = 0; const events = responseEvents(JSON.stringify(f.proposal));
    if (scenario === 'unterminated') events.pop();
    if (scenario === 'wrong_model') (events[0]!.response as { model: string }).model = 'foreign';
    if (scenario === 'tool') events[2]!.item = { id: 'tool', type: 'function_call' };
    const client = new SubscriptionResponseClient(async () => {
      calls++;
      if (scenario === 'http_error') return new Response('{"error":{"code":"insufficient_quota","message":"PRIVATE"}}', { status: 429 });
      if (scenario === 'html') return new Response('<html>not an assessment</html>');
      const response = scenario === 'tutor_output' ? streamResponse() : streamResponse(responseSse(events));
      if (scenario === 'oversized') response.headers.set('content-length', String(64 * 1024 * 1024));
      return response;
    }, undefined, undefined, undefined, FIXTURE_SUBSCRIPTION_POLICY);
    await assert.rejects(client.assess(f.operationId, f.request, f.snapshot, f.target, 'generated', signal()), SubscriptionResponseFailure);
    assert.equal(calls, 1);
  }
});

test('assessment cancellation during headers or draft delivery withholds late completion and never resends', async () => {
  for (const during of ['headers', 'draft'] as const) {
    const f = requestFixture(), controller = new AbortController(), entered = deferred(), release = deferred(); let calls = 0;
    const client = new SubscriptionResponseClient(async () => {
      calls++; entered.resolve(); if (during === 'headers') await release.promise;
      return streamResponse(responseSse(responseEvents(JSON.stringify(f.proposal))), 90);
    }, undefined, undefined, undefined, FIXTURE_SUBSCRIPTION_POLICY);
    const pending = client.assess(f.operationId, f.request, f.snapshot, f.target, 'generated', controller.signal, () => controller.abort());
    const rejected = assert.rejects(pending, /cancelled/);
    await entered.promise; if (during === 'headers') controller.abort(); await rejected; release.resolve(); assert.equal(calls, 1);
  }
});

test('native assessment passes exact durable checkpoint under one protected lease and commits once', async () => {
  const f = await nativeAssessmentFixture();
  try {
    let checked = false;
    f.beforeHttp(async init => {
      await assert.rejects(f.protectedStore.read(f.registration.id), /credential_store_busy/);
      const attempt = (await f.store.load(f.input.actionId))!.state;
      assert.equal(attempt.status, 'dispatching'); assert.equal(init.body, attempt.request.body);
      assert.equal(hash(await f.ledger.getSnapshot(attempt.snapshot.id)), hash(attempt.snapshot));
      checked = true;
    });
    const result = await f.service.start(f.input);
    assert.equal(result.evidenceCommitted, true); assert.equal(result.attempt.state.capture.origin, 'native');
    assert.equal(checked, true); assert.equal(f.requests.length, 1);
    const bytes = canonical(result.attempt.state);
    for (const secret of ['generated-access-token', f.registration.id, 'subject-A', 'oaiapp_test']) assert.ok(!bytes.includes(secret));
    const authCalls = f.http.calls.length; await f.sessions.disconnect();
    assert.deepEqual(await new AssessmentService(f.store, f.ledger, f.catalog).start(f.input), result);
    assert.equal(f.requests.length, 1); assert.equal(f.http.calls.length, authCalls);
    const saved = await f.protectedStore.read(f.registration.id); saved.value.fill(0);
  } finally { await f.remove(); }
});

test('native draft cancellation persists incomplete work and fresh-service recovery sends nothing', async () => {
  const f = await nativeAssessmentFixture();
  try {
    const open = f.provider.open.bind(f.provider);
    f.provider.open = (...args) => {
      const run = open(...args);
      return { ...run, respond: (request, snapshot, target, delta) => run.respond(request, snapshot, target, async (text, owned) => {
        await delta(text, owned); f.service.cancel(f.input.actionId);
      }) };
    };
    const cancelled = await f.service.start(f.input); await f.sessions.disconnect();
    assert.equal(cancelled.attempt.state.status, 'cancelled'); assert.ok(cancelled.attempt.state.draft);
    assert.equal(cancelled.evidenceCommitted, false); assert.equal(cancelled.attempt.state.completion, undefined);
    const reopened = new AssessmentService(f.store, f.ledger, f.catalog);
    assert.deepEqual(await reopened.start(f.input), cancelled); assert.equal(f.requests.length, 1);
    assert.equal(await f.ledger.getEvent(f.input.actionId), undefined);
  } finally { await f.remove(); }
});

test('native selection, personal review and Windows admission refuse before new attempt persistence', async () => {
  const f = await nativeAssessmentFixture();
  try {
    const before = [...f.memory.files];
    for (const field of ['ready', 'reviewed'] as const) {
      f.selected[field] = false; await assert.rejects(f.service.start(f.input), /preparation_refused/); f.selected[field] = true;
    }
    const nonWindows = new NativeSubscriptionAdmission(() => f.selected, () => false);
    assert.throws(() => nonWindows.wrapAssessment(f.provider, async () => {}).identity(f.input.sessionId), /native_selection_required/);
    const blocked = new SubscriptionAssessments(() => ({ sessions: f.sessions, ...f.selected }), f.scope);
    assert.throws(() => blocked.identity(f.input.sessionId), /inference_blocked/);
    assert.deepEqual([...f.memory.files], before); assert.equal(f.requests.length, 0);
  } finally { await f.remove(); }
});

test('changed checkpoint, selection or catalog prevents assessment HTTP without upgrading saved attempts', async () => {
  for (const scenario of ['missing_source', 'wrong_operation', 'changed_definition', 'selection', 'cancel'] as const) {
    const f = await nativeAssessmentFixture();
    try {
      f.beforeCheckpoint(async () => {
        if (scenario === 'missing_source') {
          const state = (await f.store.load(f.input.actionId))!.state, path = `Learning/Records/Responses/${state.snapshot.id}.json`;
          f.memory.files.delete(path); await f.ledger.refresh([path]);
        } else if (scenario === 'wrong_operation') {
          const state = (await f.store.load(f.input.actionId))!.state;
          await assert.rejects(verifyAssessmentCheckpoint(f.store, f.ledger, f.catalog, newId(), state.provider, state.request, state.snapshot, state.target), /checkpoint_refused/);
          throw new Error('checkpoint refused');
        } else if (scenario === 'changed_definition') f.catalog.update(`Learning/${f.target.competency.id}.md`,
          createNote({ ...f.target.competency, description: 'Changed generated definition' }, 'Generated only'));
        else if (scenario === 'selection') f.selected.model = 'foreign';
        else f.admission.close();
      });
      const result = await f.service.start(f.input); assert.equal(result.evidenceCommitted, false); assert.equal(f.requests.length, 0);
      assert.equal(await f.ledger.getEvent(f.input.actionId), undefined);
    } finally { await f.remove(); }
  }
});

test('catalog age, protected revision and disconnect are checked before assessment sends', async () => {
  for (const scenario of ['expired_catalog', 'revision', 'disconnect'] as const) {
    const f = await nativeAssessmentFixture();
    try {
      if (scenario === 'expired_catalog') f.setNow(TEST_AUTH_NOW + 5 * 60_000 + 1);
      else if (scenario === 'disconnect') await f.sessions.disconnect();
      else {
        const saved = await f.protectedStore.read(f.registration.id);
        try { await f.protectedStore.transaction(f.registration.id, saved.revision, async tx => { await tx.replace(saved.value); }); }
        finally { saved.value.fill(0); }
      }
      if (scenario === 'revision') assert.equal((await f.service.start(f.input)).evidenceCommitted, false);
      else await assert.rejects(f.service.start(f.input), /preparation_refused/);
      assert.equal(f.requests.length, 0);
    } finally { await f.remove(); }
  }
});

test('assessment identity is purpose/session/vault bound and cannot borrow teaching or foreign identity', async () => {
  const f = await nativeAssessmentFixture();
  try {
    const identity = f.provider.identity(f.input.sessionId);
    assert.notEqual(identity.binding, f.sessions.lessonBinding(f.registration.id, f.scope, f.input.sessionId, f.selected.model));
    assert.notEqual(identity.binding, f.provider.identity(newId()).binding);
    assert.notEqual(identity.binding, f.sessions.assessmentBinding(f.registration.id, hash('other vault'), f.input.sessionId, f.selected.model));
    const state = requestFixture(), run = f.provider.open(newId(), identity, signal());
    await assert.rejects(run.respond(state.request, state.snapshot, state.target, async () => {}), /selection_refused/); run.close();
    assert.equal(f.requests.length, 0);
  } finally { await f.remove(); }
});

test('an assessment run pins selection values even when the caller mutates one shared selection object', async () => {
  const f = await nativeAssessmentFixture();
  try {
    const selected = { sessions: f.sessions, ...f.selected };
    const provider = new SubscriptionAssessments(() => selected, f.scope, f.admission);
    const run = provider.open(newId(), provider.identity(f.input.sessionId), signal());
    selected.registration = newId(); assert.throws(run.assertActive, /selection_refused/);
    run.close(); assert.equal(f.requests.length, 0);
  } finally { await f.remove(); }
});

test('teaching and assessment native wrappers share a single operation owner', async () => {
  const f = await nativeAssessmentFixture();
  try {
    const run = f.admitted.open(newId(), f.admitted.identity(f.input.sessionId), signal());
    const teaching = f.admission.wrap({ identity: () => ({ id: 'subscription', transport: 'subscription.responses.v1', modelId: f.selected.model, binding: hash('fixture') }),
      open: () => { throw new Error('must not open'); } }, async () => {});
    assert.throws(() => teaching.open(f.input.sessionId, teaching.identity(f.input.sessionId), signal()), /request_in_progress/);
    run.close();
    const next = f.admitted.open(newId(), f.admitted.identity(f.input.sessionId), signal()); f.provider.invalidate();
    assert.throws(next.assertActive, /cancelled/); next.close();
  } finally { await f.remove(); }
});

test('protected lease-cleanup failure cannot publish a completed assessment event', async () => {
  const f = await nativeAssessmentFixture();
  try {
    const transact = f.protectedStore.transaction.bind(f.protectedStore);
    f.protectedStore.transaction = async (...args) => { const result = await transact(...args); throw new Error(`PRIVATE cleanup ${typeof result}`); };
    const result = await f.service.start(f.input);
    assert.equal(f.requests.length, 1); assert.equal(result.evidenceCommitted, false);
    assert.ok(result.attempt.state.draft); assert.equal(result.attempt.state.completion, undefined);
    assert.equal(await f.ledger.getEvent(f.input.actionId), undefined);
    assert.equal(JSON.stringify(result).includes('PRIVATE cleanup'), false);
    f.protectedStore.transaction = transact;
  } finally { await f.remove(); }
});
