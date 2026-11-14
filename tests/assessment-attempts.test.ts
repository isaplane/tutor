import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { bytes, canonical, hash, newId, textHash } from '../src/core/canonical';
import { createNote } from '../src/core/catalog';
import { AssessmentService } from '../src/core/assessments';
import { assessEducationalEligibility } from '../src/core/assessment-eligibility';
import { assessmentAttemptSchema, ASSESSMENT_ATTEMPT_LIMITS } from '../src/core/assessment-attempt';
import type { AssessmentAttempt } from '../src/core/assessment-attempt';
import { ASSESSMENT_INSTRUCTIONS, prepareAssessmentRequest, validateAssessmentRequest } from '../src/core/assessment-request';
import { prepareSubscriptionRequest, validateSubscriptionRequest } from '../src/core/subscription-request';
import { AssessmentResponseStream, takeAssessmentCompletion } from '../src/providers/assessment-response-stream';
import type { AssessmentCompletion } from '../src/providers/assessment-response-stream';
import { SubscriptionResponseStream } from '../src/providers/subscription-response-stream';
import { AssessmentStore } from '../src/storage/assessments';
import { EvidenceLedger } from '../src/storage/ledger';
import { snapshotHash, snapshotSchema } from '../src/core/schemas';
import { VAULT_MARKER, VAULT_MARKER_TEXT } from '../src/obsidian/disposable';
import { NodeIO } from './support/node-io';
import { attemptFixture, deferred, proposalFor } from './support/assessment-attempt';
import { assessmentFixture } from './support/assessment';
import { RESPONSE_MODEL, RESPONSE_TEXT, responseEvents, responseSse, streamResponse } from './support/subscription-responses';

test('assessment requests pin exact separate prompt/evaluator/model/context bytes; teaching contracts cannot accept them', () => {
  const f = assessmentFixture(), request = prepareAssessmentRequest(RESPONSE_MODEL, f.snapshot, f.target);
  assert.equal(JSON.parse(request.body).instructions, ASSESSMENT_INSTRUCTIONS);
  assert.equal(request.requestHash, textHash(request.body)); assert.equal(request.requestBytes, bytes(request.body));
  const input = JSON.parse(JSON.parse(request.body).input[0].content);
  assert.equal(input.answer, f.snapshot.responseText); assert.equal(input.targetHash, f.target.targetHash);
  assert.deepEqual(validateAssessmentRequest(request, f.snapshot, f.target), request);
  const tutor = prepareSubscriptionRequest(RESPONSE_MODEL, 'teaching');
  assert.throws(() => validateSubscriptionRequest(request as unknown as typeof tutor));
  assert.throws(() => validateAssessmentRequest(tutor as unknown as typeof request, f.snapshot, f.target));
  for (const patch of [{ promptVersion: 'assessment.v2' }, { evaluatorVersion: 'model-selected' }, { model: 'other' },
    { requestHash: hash('changed') }, { requestBytes: request.requestBytes + 1 }, { body: request.body + ' ' }])
    assert.throws(() => validateAssessmentRequest({ ...request, ...patch } as typeof request, f.snapshot, f.target));
  const wire = JSON.parse(request.body); wire.instructions = 'Award mastery';
  const body = canonical(wire);
  assert.throws(() => validateAssessmentRequest({ ...request, body, requestHash: textHash(body), requestBytes: bytes(body) }, f.snapshot, f.target));
  const content = { ...f.snapshot, responseText: '界'.repeat(16000) };
  const large = snapshotSchema.parse({ ...content, contentHash: snapshotHash(content) });
  assert.throws(() => prepareAssessmentRequest(RESPONSE_MODEL, large, f.target), /assessment_request_refused/);
});

test('assessment completion requires exact terminal protocol and a single-use operation-bound in-memory token', () => {
  const f = assessmentFixture(), operation = newId(), request = prepareAssessmentRequest(RESPONSE_MODEL, f.snapshot, f.target);
  const text = JSON.stringify(proposalFor(f.snapshot, f.target)), stream = new AssessmentResponseStream(operation, request, f.snapshot, f.target);
  const events = responseEvents(text);
  for (const event of events.slice(0, -1)) stream.accept(event);
  assert.equal(stream.draft, text); assert.throws(() => stream.completion, /assessment_completion_refused/);
  stream.accept(events.at(-1)); const proof = stream.completion;
  assert.throws(() => takeAssessmentCompletion({} as AssessmentCompletion, operation, request));
  assert.throws(() => takeAssessmentCompletion(proof, newId(), request));
  assert.throws(() => takeAssessmentCompletion(proof, operation, { ...request, requestHash: hash('other') }));
  assert.equal(takeAssessmentCompletion(proof, operation, request).text, text);
  assert.throws(() => takeAssessmentCompletion(proof, operation, request));
});

test('assessment shares model/tool/refusal/metadata/completion guards without broadening the tutor envelope', () => {
  const f = assessmentFixture(), request = prepareAssessmentRequest(RESPONSE_MODEL, f.snapshot, f.target), text = JSON.stringify(proposalFor(f.snapshot, f.target));
  for (const alter of [
    (events: Record<string, unknown>[]) => { (events[0]!.response as Record<string, unknown>).model = 'other'; },
    (events: Record<string, unknown>[]) => { events[2]!.item = { id: 'tool', type: 'function_call' }; },
    (events: Record<string, unknown>[]) => { events[4]!.type = 'response.refusal.delta'; },
    (events: Record<string, unknown>[]) => { events.at(-1)!.type = 'response.incomplete'; (events.at(-1)!.response as Record<string, unknown>).status = 'incomplete'; },
    (events: Record<string, unknown>[]) => { events[3]!.type = 'unknown.event'; },
    (events: Record<string, unknown>[]) => { events.splice(4, 0, { type: 'response.metadata', sequence_number: 3.5, response_id: 'resp_other' }); },
  ]) {
    const stream = new AssessmentResponseStream(newId(), request, f.snapshot, f.target), events = responseEvents(text); alter(events);
    assert.throws(() => { for (const event of events) stream.accept(event); });
    assert.throws(() => stream.completion);
  }
  const tutor = new SubscriptionResponseStream(RESPONSE_MODEL);
  assert.throws(() => { for (const event of responseEvents(text)) tutor.accept(event); });
  const assessment = new AssessmentResponseStream(newId(), request, f.snapshot, f.target);
  assert.throws(() => { for (const event of responseEvents(RESPONSE_TEXT)) assessment.accept(event); });
  assert.equal(assessment.diagnostic.rejectionStage, 'assessment_output');
});

test('statistics/language attempts commit exact submission and wire before transport, then one validated event; generated evidence stays excluded', async () => {
  for (const pack of ['statistics', 'language'] as const) {
    const f = await attemptFixture(pack); f.memory.files.set('Learning/Original.md', 'Owner-authored text\r\n');
    f.provider.beforeSend = async request => {
      const saved = (await f.store.load(f.input.actionId))!.state;
      assert.equal(saved.status, 'dispatching'); assert.equal(saved.request.body, request.body);
      assert.deepEqual(await f.ledger.getSnapshot(saved.snapshot.id), saved.snapshot);
      assert.deepEqual(await f.ledger.getEvent(saved.submittedEvent.id), saved.submittedEvent);
      assert.equal(await f.ledger.getEvent(f.input.actionId), undefined);
    };
    const view = await f.service.start(f.input), state = view.attempt.state;
    assert.equal(view.evidenceCommitted, true); assert.equal(view.delivery, 'completed'); assert.equal(state.status, 'validated');
    assert.equal(state.snapshot.responseText, f.input.responseText); assert.equal(state.capture.origin, 'generated');
    assert.equal(f.provider.sent.length, 1); assert.equal(f.provider.closes, 1);
    assert.equal(f.provider.sent[0]!.body, state.request.body); assert.equal(state.event!.id, f.input.actionId);
    const projection = await f.ledger.project(f.input.competencyId, f.catalog);
    assert.equal(projection.observations.length, 1); assert.equal(projection.observations[0]!.status, 'effective');
    const decision = assessEducationalEligibility({ event: state.event, observation: projection.observations[0], catalog: f.catalog,
      admission: { target: state.target, snapshot: state.snapshot, capture: state.capture, rawProposal: state.draft } });
    assert.ok(decision.reasons.includes('generated_evidence')); assert.equal(decision.eligibleForIndependentMastery, false);
    assert.equal(f.memory.files.get('Learning/Original.md'), 'Owner-authored text\r\n');
    assert.ok(f.memory.reads.filter(p => p.includes('/Assessments/')).every(p => p.includes(f.input.actionId)));
  }
});

test('same-action duplicates, reopen and repeated recovery do not open a provider or create another assessment', async () => {
  const f = await attemptFixture(), gate = deferred(), reached = deferred();
  f.provider.beforeSend = async () => { reached.resolve(); await gate.promise; };
  const first = f.service.start(f.input); await reached.promise;
  const duplicate = f.service.start(f.input); assert.equal(first, duplicate);
  await assert.rejects(f.service.start({ ...f.input, actionId: newId() }), /assessment_operation_in_progress/);
  gate.resolve(); await first;
  const before = new Map(f.memory.files), opened = f.provider.opens;
  const restored = new AssessmentService(new AssessmentStore(f.io, 'Learning'), f.ledger, f.catalog); // Default blocked provider.
  await restored.inspect(f.input.actionId); await restored.recover(f.input.actionId); await restored.start(f.input); await restored.recover(f.input.actionId);
  assert.equal(f.provider.opens, opened); assert.equal(f.provider.sent.length, 1);
  assert.equal((await f.ledger.project(f.input.competencyId, f.catalog)).observations.length, 1);
  for (const [path, value] of before) if (!path.includes('/Cache/')) assert.equal(f.memory.files.get(path), value);
  await assert.rejects(restored.start({ ...f.input, responseText: 'Changed answer' }), /assessment_action_conflict/);
});

test('an intentional new action captures a fresh snapshot and retains the old assessment and response', async () => {
  const f = await attemptFixture(), first = await f.service.start(f.input);
  const old = canonical(first.attempt.state), second = await f.service.start({ ...f.input, actionId: newId(), responseText: 'A new explicit answer.' });
  assert.notEqual(second.attempt.state.snapshot.id, first.attempt.state.snapshot.id);
  assert.equal(canonical((await f.store.load(f.input.actionId))!.state), old);
  assert.equal((await f.ledger.project(f.input.competencyId, f.catalog)).observations.length, 2);
});

test('blocked selection, invalid input and request budgets refuse before attempt persistence or transport', async () => {
  const f = await attemptFixture(), blocked = new AssessmentService(f.store, f.ledger, f.catalog);
  await assert.rejects(blocked.start(f.input), /assessment_preparation_refused/);
  await assert.rejects(f.service.start({ ...f.input, responseText: '界'.repeat(16000) }), /assessment_preparation_refused/);
  await assert.rejects(f.service.start({ ...f.input, assistance: undefined } as unknown as typeof f.input), /assessment_submission_refused/);
  assert.equal(await f.store.load(f.input.actionId), undefined); assert.equal(f.provider.sent.length, 0);
});

test('default recovery never dispatches prepared or uncertain records, even when a full valid JSON draft exists', async () => {
  const f = await attemptFixture();
  f.provider.response = (snapshot, target) => streamResponse(responseSse(responseEvents(JSON.stringify(proposalFor(snapshot, target))).slice(0, -1)));
  const result = await f.service.start(f.input);
  assert.equal(result.attempt.state.status, 'failed'); assert.equal(result.delivery, 'uncertain'); assert.ok(result.attempt.state.draft.startsWith('{'));
  assert.equal(result.evidenceCommitted, false);
  const reopened = new AssessmentService(f.store, f.ledger, f.catalog);
  await reopened.recover(f.input.actionId); await reopened.start(f.input);
  assert.equal(f.provider.sent.length, 1); assert.equal(await f.ledger.getEvent(f.input.actionId), undefined);
});

test('cancellation/Disconnect/stop during streaming preserve private drafts and cannot create evidence or resend', async () => {
  for (const action of ['cancel', 'disconnect', 'stop'] as const) {
    const f = await attemptFixture(), gate = deferred(), reached = deferred();
    f.provider.afterTerminal = async () => { reached.resolve(); await gate.promise; };
    const pending = f.service.start(f.input); await reached.promise;
    if (action === 'cancel') f.service.cancel(f.input.actionId);
    else if (action === 'disconnect') f.provider.disconnect(); else f.service.stop();
    const result = await pending;
    assert.equal(result.attempt.state.status, 'cancelled'); assert.equal(result.evidenceCommitted, false);
    assert.ok(result.attempt.state.draft.length); assert.equal(result.attempt.state.completion, undefined);
    gate.resolve(); await f.service.settled();
    const reopened = new AssessmentService(f.store, f.ledger, f.catalog); await reopened.recover(f.input.actionId);
    assert.equal(f.provider.sent.length, 1); assert.equal(await f.ledger.getEvent(f.input.actionId), undefined);
    assert.equal(f.provider.controllers.size, 0);
  }
});

test('unknown/model-authored completion tokens and delta/result mismatches cannot commit an assessment', async () => {
  for (const fake of ['json', 'missing_deltas'] as const) {
    const f = await attemptFixture(), open = f.provider.open.bind(f.provider);
    f.provider.open = (...args) => {
      const run = open(...args);
      return { ...run, respond: async (request, snapshot, target, onDelta) => fake === 'json' ?
        { completed: true, mastery: true } as unknown as AssessmentCompletion : run.respond(request, snapshot, target, async () => { void onDelta; }) };
    };
    const result = await f.service.start(f.input);
    assert.equal(result.evidenceCommitted, false); assert.equal(result.attempt.state.failure, 'assessment_completion_refused');
  }
});

test('cancellation during a pending draft write drains its intent and saves only cancelled incomplete output', async () => {
  const f = await attemptFixture(), reached = deferred(), release = deferred(), original = f.io.create.bind(f.io);
  f.provider.response = (snapshot, target) => {
    const proposal = proposalFor(snapshot, target); proposal.results.forEach(r => { r.rationale = 'x'.repeat(1024); });
    return streamResponse(responseSse(responseEvents(JSON.stringify(proposal))));
  };
  let held = false;
  f.io.create = async (path, text) => {
    const state = JSON.parse(text) as AssessmentAttempt;
    if (!held && path.includes('/Intent/') && state.status === 'dispatching' && state.draft) {
      held = true; reached.resolve(); await release.promise;
    }
    return original(path, text);
  };
  const task = f.service.start(f.input); await reached.promise; f.service.cancel(f.input.actionId); release.resolve();
  const result = await task;
  assert.equal(result.attempt.state.status, 'cancelled'); assert.equal(result.evidenceCommitted, false); assert.ok(result.attempt.state.draft.length > 2048);
  await f.service.settled(); assert.equal(await f.ledger.getEvent(f.input.actionId), undefined);
});

test('the full validated terminal checkpoint is the commit point; later cancellation can only finish that existing commit', async () => {
  const f = await attemptFixture(), original = f.io.create.bind(f.io);
  f.io.create = async (path, text) => {
    if (path.includes('/Intent/') && (JSON.parse(text) as AssessmentAttempt).status === 'validated') f.service.cancel(f.input.actionId);
    await original(path, text);
  };
  const result = await f.service.start(f.input);
  assert.equal(result.evidenceCommitted, true); assert.equal(result.attempt.state.status, 'validated');
  await f.service.recover(f.input.actionId); assert.equal(f.provider.sent.length, 1);
});

test('cancellation during pre-commit history checks wins until the validated intent write actually begins', async () => {
  const f = await attemptFixture(), load = f.store.load.bind(f.store); let cancelBeforeWrite = false;
  f.provider.afterTerminal = async () => { cancelBeforeWrite = true; };
  f.store.load = async id => {
    if (cancelBeforeWrite) { cancelBeforeWrite = false; f.service.cancel(f.input.actionId); }
    return load(id);
  };
  const result = await f.service.start(f.input);
  assert.equal(result.attempt.state.status, 'cancelled'); assert.equal(result.evidenceCommitted, false);
  assert.equal(result.attempt.state.completion, undefined); assert.ok(result.attempt.state.draft.length);
  assert.equal(await f.ledger.getEvent(f.input.actionId), undefined);
});

test('exclusive starts across two service instances permit at most one dispatch for the same action ID', async () => {
  const f = await attemptFixture(), second = new AssessmentService(new AssessmentStore(f.io, 'Learning'), f.ledger, f.catalog, f.provider, f.clock);
  const results = await Promise.allSettled([f.service.start(f.input), second.start(f.input)]);
  assert.ok(results.some(result => result.status === 'fulfilled'));
  assert.equal(f.provider.sent.length, 1);
  await f.service.recover(f.input.actionId);
  assert.equal((await f.ledger.project(f.input.competencyId, f.catalog)).observations.length, 1);
});

test('unconfirmed/torn initial creation is retained and never becomes dispatch authority on retry', async () => {
  for (const torn of [false, true]) {
    const f = await attemptFixture(), original = f.io.create.bind(f.io);
    f.io.create = async (path, text) => {
      if (path.endsWith('/Start.json')) { await original(path, torn ? text.slice(0, 100) : text); throw new Error('private IO failure'); }
      return original(path, text);
    };
    await assert.rejects(f.service.start(f.input), { message: 'assessment_storage_failed' });
    f.io.create = original;
    const before = new Map(f.memory.files), reopened = new AssessmentService(f.store, f.ledger, f.catalog, f.provider, f.clock);
    if (torn) await assert.rejects(reopened.start(f.input), /assessment_history_refused/);
    else { const result = await reopened.start(f.input); assert.equal(result.delivery, 'not_started'); assert.equal(result.evidenceCommitted, false); }
    assert.equal(f.provider.sent.length, 0); for (const [path, text] of before) assert.equal(f.memory.files.get(path), text);
  }
});

test('failed pre-dispatch snapshot/event/intent checkpoints never reach transport or gain a retry capability', async () => {
  for (const point of ['snapshot', 'submission', 'dispatch_intent', 'dispatch_final'] as const) {
    const f = await attemptFixture(); let failed = false;
    f.memory.failure = (operation, path, text) => {
      if (failed) return false;
      const dispatch = path.includes('/Assessments/') && text.includes('"status":"dispatching"');
      const matches = point === 'snapshot' ? operation === 'write' && path.includes('/Responses/') :
        point === 'submission' ? operation === 'append' && text.includes('response.submitted') :
        point === 'dispatch_intent' ? dispatch && path.includes('/Intent/') : dispatch && path.includes('/State/');
      if (matches) failed = true;
      return matches;
    };
    const result = await f.service.start(f.input);
    assert.equal(failed, true); assert.equal(result.evidenceCommitted, false); assert.equal(f.provider.sent.length, 0);
    f.memory.failure = undefined;
    await new AssessmentService(f.store, f.ledger, f.catalog, f.provider, f.clock).start(f.input);
    assert.equal(f.provider.sent.length, 0); assert.equal(await f.ledger.getEvent(f.input.actionId), undefined);
  }
});

test('late output from an uncooperative cancelled provider cannot change the saved attempt or commit evidence', async () => {
  const f = await attemptFixture(), reached = deferred(), release = deferred(), ended = deferred(), open = f.provider.open.bind(f.provider);
  f.provider.open = (operationId, identity, signal) => {
    const run = open(operationId, identity, signal);
    return { ...run, respond: async (request, snapshot, target, onDelta) => {
      f.provider.sent.push(request); reached.resolve(); await release.promise;
      try {
        const stream = new AssessmentResponseStream(operationId, request, snapshot, target);
        for (const event of responseEvents(JSON.stringify(proposalFor(snapshot, target)))) {
          const delta = stream.accept(event);
          if (delta !== undefined) await onDelta(delta, new AbortController().signal).catch(() => {});
        }
        return stream.completion;
      } finally { ended.resolve(); }
    } };
  };
  const pending = f.service.start(f.input); await reached.promise; f.service.cancel(f.input.actionId);
  const result = await pending, before = canonical(result.attempt);
  release.resolve(); await ended.promise; await f.service.settled();
  assert.equal(canonical(await f.store.load(f.input.actionId)), before);
  assert.equal(result.attempt.state.status, 'cancelled'); assert.equal(await f.ledger.getEvent(f.input.actionId), undefined);
});

test('a failed validated checkpoint leaves complete JSON private and cannot be recovered as accepted evidence', async () => {
  const f = await attemptFixture(); let failed = false;
  f.memory.failure = (_operation, path, text) => {
    if (!failed && path.includes('/Intent/') && text.includes('"status":"validated"')) { failed = true; return true; }
    return false;
  };
  const result = await f.service.start(f.input);
  assert.equal(result.attempt.state.status, 'failed'); assert.ok(result.attempt.state.draft.length);
  assert.equal(result.attempt.state.completion, undefined); assert.equal(result.evidenceCommitted, false);
  await new AssessmentService(f.store, f.ledger, f.catalog).recover(f.input.actionId);
  assert.equal(await f.ledger.getEvent(f.input.actionId), undefined); assert.equal(f.provider.sent.length, 1);
});

test('missing committed source evidence and foreign recovery ownership cannot silently report a complete assessment', async () => {
  const f = await attemptFixture(), result = await f.service.start(f.input);
  const foreign = new EvidenceLedger(f.io, 'Learning', newId(), hash(newId())); await foreign.initialize();
  await assert.rejects(new AssessmentService(f.store, foreign, f.catalog).recover(f.input.actionId), /assessment_owner_mismatch/);
  const path = `Learning/Records/Responses/${result.attempt.state.snapshot.id}.json`;
  f.memory.files.delete(path); await f.ledger.refresh([path]);
  await assert.rejects(f.service.inspect(f.input.actionId), /assessment_evidence_conflict/);
  f.service.stop(); await assert.rejects(f.service.recover(f.input.actionId), /assessment_service_stopped/);
});

test('torn final validated copies recover only from their complete matching intent, without another request', async () => {
  const f = await attemptFixture(), original = f.io.create.bind(f.io);
  let tornPath = '';
  f.io.create = async (path, text) => {
    if (path.includes('/State/') && (JSON.parse(text) as AssessmentAttempt).status === 'validated') {
      tornPath = path; await original(path, text.slice(0, 80)); throw new Error('Interrupted final copy');
    }
    return original(path, text);
  };
  const result = await f.service.start(f.input);
  assert.equal(result.evidenceCommitted, true); assert.equal(f.memory.files.get(tornPath)!.length, 80);
  await new AssessmentService(f.store, f.ledger, f.catalog).recover(f.input.actionId);
  assert.equal(f.provider.sent.length, 1); assert.equal(f.memory.files.get(tornPath)!.length, 80);
});

test('interrupted assessment ledger commits recover the one assigned event after restart, with no provider available', async () => {
  const f = await attemptFixture();
  let completing = false;
  f.memory.failure = (operation, path, text) => {
    if (operation === 'write' && path.includes('/Pending/') && text.includes('assessment.recorded')) completing = true;
    return completing && operation === 'write' && path.includes('/Commits/');
  };
  await assert.rejects(f.service.start(f.input), /assessment_storage_failed/);
  const state = (await f.store.load(f.input.actionId))!.state;
  assert.equal(state.status, 'validated'); assert.equal(await f.ledger.getEvent(f.input.actionId), undefined);
  f.memory.failure = undefined;
  const ledger = new EvidenceLedger(f.io, 'Learning', f.ledger.writerId, f.ledger.ownerKey); await ledger.initialize();
  const fresh = new AssessmentService(new AssessmentStore(f.io, 'Learning'), ledger, f.catalog);
  const result = await fresh.recover(f.input.actionId); await fresh.recover(f.input.actionId);
  assert.equal(result.evidenceCommitted, true); assert.deepEqual(await ledger.getEvent(f.input.actionId), state.event);
  assert.equal((await ledger.project(f.input.competencyId, f.catalog)).observations.length, 1); assert.equal(f.provider.sent.length, 1);
});

test('changed definitions before dispatch refuse; changes after response preserve pinned history but exclude current eligibility', async () => {
  const f = await attemptFixture();
  f.provider.afterTerminal = async () => {
    f.catalog.update(f.catalog.path(f.target.competency.id)!, createNote({ ...f.target.competency, definitionVersion: '2' }, 'Changed'));
  };
  const result = await f.service.start(f.input), state = result.attempt.state;
  assert.equal(state.target.competency.definitionVersion, '1'); assert.equal(result.evidenceCommitted, true);
  const projection = await f.ledger.project(f.input.competencyId, f.catalog);
  const decision = assessEducationalEligibility({ event: state.event, observation: projection.observations[0], catalog: f.catalog,
    admission: { target: state.target, snapshot: state.snapshot, capture: state.capture, rawProposal: state.draft } });
  assert.ok(decision.reasons.includes('target_unavailable_or_changed'));
  const before = await attemptFixture(), create = before.io.create.bind(before.io);
  before.io.create = async (path, text) => {
    await create(path, text);
    if (path.includes('/State/') && (JSON.parse(text) as AssessmentAttempt).status === 'dispatching')
      before.catalog.update(before.catalog.path(before.target.competency.id)!, createNote({ ...before.target.competency, definitionVersion: '2' }, 'Changed'));
  };
  const refused = await before.service.start(before.input);
  assert.equal(refused.attempt.state.failure, 'assessment_target_changed'); assert.equal(before.provider.sent.length, 0);
});

test('attempt schemas/chain refuse swapped requests, fake validated drafts, unknown files, forks and revision overflow', async () => {
  const f = await attemptFixture(), result = await f.service.start(f.input), state = result.attempt.state;
  assert.throws(() => assessmentAttemptSchema.parse({ ...state, request: { ...state.request, promptVersion: 'tutor.v2' } }));
  assert.throws(() => assessmentAttemptSchema.parse({ ...state, completion: undefined }));
  assert.throws(() => assessmentAttemptSchema.parse({ ...state, event: { ...state.event, id: newId() } }));
  assert.throws(() => assessmentAttemptSchema.parse({ ...state, capture: { ...state.capture, origin: 'native' } }));
  assert.throws(() => assessmentAttemptSchema.parse({ ...state, revision: ASSESSMENT_ATTEMPT_LIMITS.revisions }));
  const folder = `${f.store.folder}/${f.input.actionId}`;
  f.memory.files.set(`${folder}/Unknown.json`, '{}'); await assert.rejects(f.store.load(f.input.actionId), /assessment_history_refused/);
  f.memory.files.delete(`${folder}/Unknown.json`);
  const history = await f.store.history(f.input.actionId), previous = history[0]!;
  const fork = assessmentAttemptSchema.parse({ ...previous.state, revision: 1, previous: previous.digest, status: 'failed', failure: 'assessment_provider_failed' });
  f.memory.files.set(`${folder}/Intent/${hash(fork)}.json`, canonical(fork));
  await assert.rejects(f.store.load(f.input.actionId), /assessment_history_refused/);
});

test('fresh marked Linux filesystem preserves original notes and exact attempt/event bytes through a new store and ledger', async () => {
  const vault = await mkdtemp(join(tmpdir(), 'tutor-phase4-assessment-'));
  try {
    await writeFile(join(vault, VAULT_MARKER), VAULT_MARKER_TEXT);
    assert.equal(await realpath(vault), vault); assert.equal(await readFile(join(vault, VAULT_MARKER), 'utf8'), VAULT_MARKER_TEXT);
    const io = new NodeIO(vault, 'Learning'); await io.create('Learning/Original.md', 'Original authored note\r\n');
    const f = await attemptFixture('language', io), result = await f.service.start(f.input);
    const ledger = new EvidenceLedger(io, 'Learning', f.ledger.writerId, f.ledger.ownerKey); await ledger.initialize();
    const fresh = new AssessmentService(new AssessmentStore(io, 'Learning'), ledger, f.catalog);
    const recovered = await fresh.recover(f.input.actionId);
    assert.deepEqual(recovered.attempt, result.attempt); assert.equal(recovered.evidenceCommitted, true);
    assert.equal(await io.read('Learning/Original.md'), 'Original authored note\r\n');
    await assert.rejects(io.create(`${f.store.folder}/${f.input.actionId}/Start.json`, 'overwrite'));
    assert.equal(f.provider.sent.length, 1);
  } finally { await rm(vault, { recursive: true, force: true }); }
});
