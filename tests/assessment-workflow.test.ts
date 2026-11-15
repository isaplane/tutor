import assert from 'node:assert/strict';
import { test } from 'node:test';
import { canonical, hash, newId } from '../src/core/canonical';
import { captureAssessmentSource, nativeAssessmentChoices, prepareNativeAssessment } from '../src/core/native-assessment';
import { AssessmentService } from '../src/core/assessments';
import { deferred } from './support/assessment-attempt';
import { workflowFixture } from './support/assessment-workflow';

test('native capture requires an unanswered direct lesson, explicit assistance, configured competency and meaningful context', async () => {
  const f = await workflowFixture(), before = [...f.io.files], capture = f.capture();
  assert.equal(capture.responseText, 'Generated independent answer.\n\n');
  assert.equal(nativeAssessmentChoices(f.catalog, f.session.id)[0]?.conditions.length, 2);
  assert.throws(() => f.prepare(''), /independent|hinted/);
  assert.throws(() => f.prepare('independent', 'invented'), /condition_required/);
  assert.throws(() => prepareNativeAssessment(f.catalog, capture, { competencyId: newId(), contextKey: 'statistics.sample_size', assistance: 'independent' }, f.writer, f.owner), /condition_required/);
  assert.throws(() => captureAssessmentSource({ ...f.state, status: 'completed' }, f.text()), /current_answer_required/);
  for (const schemaVersion of [1, 2])
    assert.throws(() => captureAssessmentSource({ ...f.state, schemaVersion } as never, f.text()), /subscription_lesson_required/);
  assert.throws(() => captureAssessmentSource({ ...f.state, attempt: { status: 'cancelled' } } as never, f.text()), /current_answer_required/);
  f.edit(f.text().replace('Generated independent answer.', ''));
  assert.throws(() => f.capture(), /answer_required/);
  assert.deepEqual([...f.io.files], before); assert.equal(f.provider.sent.length, 0);
});

test('one explicit native capture saves exact source and request, duplicate/reopened actions never resend', async () => {
  const f = await workflowFixture(), draft = f.prepare();
  const first = f.workflow.submit(draft), duplicate = f.workflow.submit(draft);
  assert.equal(first, duplicate); const result = await first;
  assert.equal(result?.evidenceCommitted, true); assert.equal(f.provider.sent.length, 1);
  assert.equal(result?.attempt.state.snapshot.responseText, draft.input.responseText);
  assert.equal(result?.attempt.state.request.body, f.provider.sent[0]?.body);
  assert.equal(await f.io.read(f.sessionPath), f.originalText);
  assert.deepEqual(await f.workflow.submit(draft), result);
  const reopened = f.createWorkflow(new AssessmentService(f.store, f.ledger, f.catalog));
  assert.deepEqual((await reopened.inspect(draft.action)).view, result);
  assert.deepEqual(await reopened.recover(draft.action), result);
  assert.equal(f.provider.sent.length, 1);
  const progress = await f.workflow.progress(draft.action);
  assert.equal(progress.stage, 'developing'); assert.equal(progress.independentSuccesses, 1);
});

test('changed answers invalidate immutable snapshots; explicit reassessment and correction preserve both results', async () => {
  const f = await workflowFixture(), first = f.prepare(), before = await f.workflow.submit(first);
  const originalFiles = [...f.io.files].filter(([path]) => path.startsWith(f.store.folder));
  f.edit(f.text().replace('Generated independent answer.', 'Corrected independent answer.'));
  await f.workflow.auditSession(f.session.id);
  assert.equal((await f.workflow.inspect(first.action)).excluded, true);
  assert.equal((await f.workflow.progress(first.action)).independentSuccesses, 0);
  const second = f.prepare(), after = await f.workflow.submit(second);
  assert.notEqual(after?.attempt.state.snapshot.id, before?.attempt.state.snapshot.id);
  await f.workflow.correct(first.action, second.action, 'Corrected the answer');
  const result = await f.workflow.progress(second.action);
  assert.equal(result.evidence.find(row => row.eventId === first.action.id)?.technicalStatus, 'superseded');
  assert.equal(result.independentSuccesses, 1);
  for (const [path, raw] of originalFiles) assert.equal(f.io.files.get(path), raw);
  assert.equal(f.provider.sent.length, 2); assert.equal(await f.io.read(f.sessionPath), f.originalText);
});

test('restoring edited text does not revive invalidated evidence; exclusion and its intent are idempotent', async () => {
  const f = await workflowFixture(), draft = f.prepare(); await f.workflow.submit(draft);
  f.edit(f.text().replace('Generated independent answer.', 'Edited.')); await f.workflow.audit(draft.action);
  const change = await f.receipts.change(draft.action.id, 'Invalidation'); assert.ok(change);
  f.edit(f.originalText); await f.workflow.audit(draft.action); await f.workflow.exclude(draft.action);
  assert.deepEqual(await f.receipts.change(draft.action.id, 'Invalidation'), change);
  assert.equal(hash(await f.ledger.getEvent(change.event.id)), hash(change.event));
  assert.equal((await f.workflow.progress(draft.action)).independentSuccesses, 0); assert.equal(f.provider.sent.length, 1);
});

test('source changes at the final native checkpoint prevent the first model request', async () => {
  const f = await workflowFixture(), draft = f.prepare();
  f.beforeCheckpoint(async () => { f.edit(f.text().replace('Generated independent answer.', 'Changed before HTTP.'), false); });
  const result = await f.workflow.submit(draft);
  assert.equal(result?.attempt.state.status, 'failed'); assert.equal(result?.evidenceCommitted, false); assert.equal(f.provider.sent.length, 0);
  assert.equal((await f.workflow.inspect(draft.action)).excluded, true);
});

test('cancellation while checking the marker prevents a receipt or request; active cancellation retains an uncertain attempt', async () => {
  const f = await workflowFixture(), held = deferred(), entered = deferred(), draft = f.prepare();
  f.beforeWrite(async () => { entered.resolve(); await held.promise; });
  const pending = f.workflow.submit(draft), rejected = assert.rejects(pending, /cancelled/); await entered.promise;
  f.workflow.cancel(); held.resolve(); await rejected;
  assert.equal(await f.receipts.action(f.session.id, draft.action.id), undefined); assert.equal(f.provider.sent.length, 0);
  f.beforeWrite(async () => {});
  const started = deferred(), release = deferred(); f.provider.beforeSend = async () => { started.resolve(); await release.promise; };
  const next = f.prepare(), operation = f.workflow.submit(next); await started.promise;
  f.workflow.cancel(); const result = await operation; release.resolve();
  assert.equal(result?.attempt.state.status, 'cancelled'); assert.equal(result?.delivery, 'uncertain');
  const calls = f.provider.opens; await f.workflow.recover(next.action);
  assert.equal(f.provider.opens, calls); assert.equal(f.provider.sent.length, 0);
});

test('a receipt whose attempt Start failed cannot gain send permission when reopened', async () => {
  const f = await workflowFixture(), draft = f.prepare();
  f.io.failure = (_operation, path) => path.endsWith('/Start.json');
  await assert.rejects(f.workflow.submit(draft), /storage_failed/); f.io.failure = undefined;
  assert.ok(await f.receipts.action(f.session.id, draft.action.id)); assert.equal(await f.store.load(draft.action.id), undefined);
  const opens = f.provider.opens; assert.equal(await f.workflow.submit(draft), undefined); assert.equal(f.provider.opens, opens);
  assert.equal(f.provider.sent.length, 0);
});

test('a saved correction intent recovers after a failed local commit without regrading or changing its bytes', async () => {
  const f = await workflowFixture(), first = f.prepare(); await f.workflow.submit(first);
  const second = f.prepare(); await f.workflow.submit(second);
  const append = f.ledger.importFixture.bind(f.ledger);
  f.ledger.importFixture = async value => {
    if ((value as { events: { kind: string }[] }).events.some(event => event.kind === 'assessment.superseded')) throw new Error('interrupted correction');
    return append(value);
  };
  await assert.rejects(f.workflow.correct(first.action, second.action, 'Rechecked the grade'), /interrupted/);
  const saved = await f.receipts.change(first.action.id, 'Correction'); assert.ok(saved);
  await assert.rejects(f.workflow.progress(second.action), /correction_recovery_required/);
  f.ledger.importFixture = append;
  const reopened = f.createWorkflow(new AssessmentService(f.store, f.ledger, f.catalog)); await reopened.recover(first.action);
  assert.equal(hash(await f.ledger.getEvent(saved.event.id)), hash(saved.event));
  assert.deepEqual(await f.receipts.change(first.action.id, 'Correction'), saved);
  await reopened.correct(first.action, second.action, 'A repeat click cannot change the saved reason');
  const third = f.prepare(); await f.workflow.submit(third);
  await assert.rejects(reopened.correct(first.action, third.action, 'Different replacement'), /already_claimed/);
  assert.equal(f.provider.sent.length, 3);
});

test('a saved invalidation intent finishes after interruption without deleting or resending the old assessment', async () => {
  const f = await workflowFixture(), draft = f.prepare(); await f.workflow.submit(draft);
  const append = f.ledger.importFixture.bind(f.ledger);
  f.ledger.importFixture = async value => {
    if ((value as { events: { kind: string }[] }).events.some(event => event.kind === 'response.invalidated')) throw new Error('interrupted invalidation');
    return append(value);
  };
  f.edit(f.text().replace('Generated independent answer.', 'Edited.'));
  await assert.rejects(f.workflow.audit(draft.action), /interrupted/);
  const saved = await f.receipts.change(draft.action.id, 'Invalidation'); assert.ok(saved);
  f.ledger.importFixture = append; await f.workflow.recover(draft.action);
  assert.equal(hash(await f.ledger.getEvent(saved.event.id)), hash(saved.event));
  assert.equal(f.provider.sent.length, 1); assert.equal((await f.workflow.progress(draft.action)).independentSuccesses, 0);
});

test('changed native receipts and missing receipt authority cannot establish a native progress view', async () => {
  const f = await workflowFixture(), draft = f.prepare(); await f.workflow.submit(draft);
  const path = `Learning/Records/AssessmentActions/${f.session.id}/${draft.action.id}.json`, original = f.io.files.get(path)!;
  f.io.files.set(path, canonical({ ...draft.action, contextKey: 'statistics.repeated_sampling' }));
  await assert.rejects(f.workflow.progress(draft.action), /capture_record_refused/);
  f.io.files.delete(path); await assert.rejects(f.workflow.progress(draft.action), /capture_record_refused/);
  f.io.files.set(path, original + '\n'); await assert.rejects(f.receipts.list(f.session.id), /metadata_refused/);
  f.io.files.set(path, original);
  for (let i = 0; i < 64; i++) { const id = newId(); f.io.files.set(`Learning/Records/AssessmentActions/${f.session.id}/${id}.json`, canonical({ ...draft.action, id })); }
  await assert.rejects(f.receipts.list(f.session.id), /history_bounds/);
});

test('native progress uses current subject settings and refuses rules or source changes during its asynchronous read', async () => {
  const f = await workflowFixture(), draft = f.prepare(); await f.workflow.submit(draft);
  const first = await f.workflow.progress(draft.action), files = [...f.io.files], requests = f.provider.sent.length;
  f.preferences.domainOverrides = [{ domainId: f.session.domainId, rules: { minimumSuccesses: 5, minimumSpacingHours: 24 } }];
  const after = await f.workflow.progress(draft.action);
  assert.equal(after.policy.minimumSuccesses, 5); assert.equal(after.policy.minimumSpacingHours, 24);
  assert.notEqual(after.policyHash, first.policyHash); assert.deepEqual([...f.io.files], files); assert.equal(f.provider.sent.length, requests);
  const query = f.mastery.querySpaced.bind(f.mastery);
  f.mastery.querySpaced = async (...args) => { const result = await query(...args); f.preferences.defaults.minimumSessions = 3; return result; };
  await assert.rejects(f.workflow.progress(draft.action), /rules_changed/);
  f.mastery.querySpaced = async (...args) => { const result = await query(...args); f.edit(f.text().replace('Generated independent answer.', 'Changed during read.')); return result; };
  await assert.rejects(f.workflow.progress(draft.action), /evidence_changed/);
});

test('shutdown stops new captures and still drains already-owned provider work', async () => {
  const f = await workflowFixture(), started = deferred(), cleanup = deferred(), draft = f.prepare();
  f.provider.beforeSend = async () => { started.resolve(); };
  f.drain(() => cleanup.promise);
  const pending = f.workflow.submit(draft); await started.promise; f.workflow.stop();
  let settled = false; const drain = f.workflow.settled().then(() => { settled = true; });
  await new Promise(resolve => setImmediate(resolve)); assert.equal(settled, false);
  cleanup.resolve(); await pending; await drain; assert.equal(settled, true);
  await assert.rejects(f.workflow.submit(f.prepare()), /stopped/);
});
