import assert from 'node:assert/strict';
import { test } from 'node:test';
import { canonical, hash, newId } from '../src/core/canonical';
import { createNote } from '../src/core/catalog';
import { eventSchema } from '../src/core/schemas';
import { deferred } from './support/assessment-attempt';
import { planningFixture } from './support/planning';

test('native planner verifies exact current sources and receipts without writes, model requests or recovery', async () => {
  const f = await planningFixture(); await f.reliable();
  const files = new Map(f.io.files), requests = f.provider.sent.length, identities = f.provider.identities;
  f.ledger.recover = async () => { throw new Error('Recovery forbidden'); };
  f.receipts.list = async () => { throw new Error('Whole-session receipt listing forbidden'); };
  const plan = await f.plan(); assert.equal(plan.goals[0]?.satisfied, true);
  assert.equal(plan.progress[0]?.mastery?.independentSuccesses, 3);
  assert.deepEqual(f.io.files, files); assert.equal(f.provider.sent.length, requests); assert.equal(f.provider.identities, identities);
});

test('guided native work remains introduced and leaves choice explicit', async () => {
  const f = await planningFixture(); await f.add({ assistance: 'guided' });
  const plan = await f.plan(); assert.equal(plan.progress[0]?.mastery?.stage, 'introduced');
  assert.equal(plan.progress[0]?.mastery?.independentSuccesses, 0);
  assert.equal((await f.planner.choose(plan, plan.recommendedId!)).candidate.activity, 'practice');
});

test('unnotified saved and unsaved source edits refuse old selections and do not append invalidations', async () => {
  const f = await planningFixture(), result = await f.add(), plan = await f.plan();
  const text = await f.io.read(result.path); f.io.files.set(result.path, text.replace('Generated answer 1.', 'Edited answer.'));
  const before = new Map(f.io.files), sends = f.provider.sent.length;
  await assert.rejects(f.planner.choose(plan, plan.recommendedId!), /planner_selection_stale/);
  const unknown = await f.plan(); assert.equal(unknown.recommendedId, null);
  assert.ok(unknown.progress[0]?.issues.includes('planner_source_changed'));
  assert.deepEqual(f.io.files, before); assert.equal(f.provider.sent.length, sends);
  f.io.files.set(result.path, text);
  const read = f.notes.io.read.bind(f.notes.io);
  f.notes.io.read = async path => path === result.path ? text.replace('Generated answer 1.', 'Unsaved buffer edit.') : read(path);
  assert.ok((await f.plan()).progress[0]?.issues.includes('planner_source_changed'));
  assert.equal(f.io.files.get(result.path), text);
});

test('missing source, receipt and malformed metadata cannot establish readiness', async () => {
  const f = await planningFixture(), result = await f.add();
  const receipt = [...f.io.files.keys()].find(path => path.includes('/AssessmentActions/') && path.endsWith(`${result.action.id}.json`))!;
  const original = f.io.files.get(receipt)!; f.io.files.delete(receipt);
  assert.ok((await f.plan()).progress[0]?.issues.includes('planner_receipt_unavailable'));
  f.io.files.set(receipt, '{'); assert.equal((await f.plan()).recommendedId, null);
  f.io.files.set(receipt, original); f.io.files.delete(result.path);
  assert.equal((await f.plan()).recommendedId, null);
});

test('pending change intent stays read-only and an already committed invalidation keeps old edited evidence excluded', async () => {
  const f = await planningFixture(), result = await f.add();
  const event = eventSchema.parse({ ...result.attempt.state.submittedEvent, id: newId(), transactionId: newId(),
    kind: 'response.invalidated', reason: 'edited_after_submission' });
  await f.receipts.claimChange({ version: 'native-assessment-change.v1', actionId: result.action.id, event }, () => {});
  let plan = await f.plan(); assert.ok(plan.progress[0]?.issues.includes('planner_recovery_required'));
  assert.equal(await f.ledger.getEvent(event.id), undefined);
  await f.ledger.importFixture({ schemaVersion: 1, kind: 'evidence.fixture', snapshots: [], events: [event] });
  f.io.files.set(result.path, (await f.io.read(result.path)).replace('Generated answer 1.', 'Edited answer.'));
  plan = await f.plan(); assert.equal(plan.progress[0]?.mastery?.independentSuccesses, 0);
  assert.equal(plan.progress[0]?.mastery?.evidence[0]?.disposition, 'excluded'); assert.equal(plan.progress[0]?.evidenceKnown, true);
});

test('forged receipt assistance and misbound committed change metadata are refused', async () => {
  const f = await planningFixture(), result = await f.add();
  const receipt = [...f.io.files.keys()].find(path => path.includes('/AssessmentActions/') && path.endsWith(`${result.action.id}.json`))!;
  f.io.files.set(receipt, canonical({ ...result.action, assistance: 'guided' }));
  assert.equal((await f.plan()).recommendedId, null);
  f.io.files.set(receipt, canonical(result.action));
  const event = eventSchema.parse({ ...result.attempt.state.submittedEvent, id: newId(), transactionId: newId(), snapshotId: newId(),
    kind: 'response.invalidated', reason: 'manual_correction' });
  await f.receipts.claimChange({ version: 'native-assessment-change.v1', actionId: result.action.id, event }, () => {});
  await f.ledger.importFixture({ schemaVersion: 1, kind: 'evidence.fixture', snapshots: [], events: [event] });
  assert.ok((await f.plan()).progress[0]?.issues.includes('planner_receipt_unavailable'));
});

test('definitions are checked against saved notes before planning and choosing', async () => {
  const f = await planningFixture(), plan = await f.plan(), path = f.catalog.path(f.goalId)!;
  const goal = f.catalog.resolve(f.goalId)!; f.io.files.set(path, createNote({ ...goal, name: 'Changed on disk' } as typeof goal, 'Preserve body'));
  await assert.rejects(f.planner.choose(plan, plan.recommendedId!), /planner_inputs_changed/);
  assert.equal(f.planner.isCurrent(plan), false);
  const next = await f.plan(); assert.equal(next.graph.goals[0]?.name, 'Changed on disk');
});

test('source mutations during mastery reads cannot reuse the first audit', async () => {
  const f = await planningFixture(), result = await f.add(), read = f.mastery.querySpaced.bind(f.mastery);
  f.mastery.querySpaced = async (...args) => {
    const projection = await read(...args);
    f.io.files.set(result.path, (await f.io.read(result.path)).replace('Generated answer 1.', 'Edited while reading.'));
    return projection;
  };
  const plan = await f.plan(); assert.equal(plan.recommendedId, null); assert.ok(plan.progress[0]?.issues.includes('planner_source_changed'));
});

test('unnotified session-definition edits cannot be hidden by an unchanged question and answer', async () => {
  const f = await planningFixture(), result = await f.add();
  const text = await f.io.read(result.path);
  f.io.files.set(result.path, text.replace('name: statistics practice record', 'name: Changed session definition'));
  assert.notEqual(await f.io.read(result.path), text);
  assert.ok((await f.plan()).progress[0]?.issues.includes('planner_source_changed'));
});

test('pending correction requires explicit existing recovery and is never committed by planning', async () => {
  const f = await planningFixture(), result = await f.add();
  const event = eventSchema.parse({ schemaVersion: 1, kind: 'assessment.superseded', id: newId(), transactionId: newId(),
    writerId: f.writer, recordedAt: result.action.createdAt, domainId: result.action.source.domainId, sessionId: result.action.source.sessionId,
    originalEventId: result.action.id, replacementEventId: newId(), reason: 'Generated pending correction' });
  await f.receipts.claimChange({ version: 'native-assessment-change.v1', actionId: result.action.id, event }, () => {});
  const files = new Map(f.io.files), plan = await f.plan();
  assert.ok(plan.progress[0]?.issues.includes('planner_recovery_required'));
  assert.equal(await f.ledger.getEvent(event.id), undefined); assert.deepEqual(f.io.files, files);
});

test('native invalidation and stop reject pending reads before a late result can be used', async () => {
  for (const stop of [false, true]) {
    const f = await planningFixture(), pending = deferred(), reached = deferred(), read = f.mastery.querySpaced.bind(f.mastery);
    f.mastery.querySpaced = async (...args) => { const result = await read(...args); reached.resolve(); await pending.promise; return result; };
    const task = f.plan(); await reached.promise;
    if (stop) f.planner.stop(); else f.planner.invalidate();
    pending.resolve(); await assert.rejects(task, /planner_(inputs_changed|closed)/);
  }
});

test('native window conflicts and stricter current settings do not modify assessment bytes', async () => {
  const f = await planningFixture(), results = await f.reliable();
  const plan = await f.plan(), bytes = hash(results.map(result => result.attempt.state));
  f.preferences.defaults.minimumSpacingHours = 24;
  assert.equal(f.planner.isCurrent(plan), false); assert.equal((await f.plan()).goals[0]?.satisfied, false);
  await f.ledger.importFixture({ schemaVersion: 1, kind: 'evidence.fixture', snapshots: [],
    events: [eventSchema.parse({ ...results[0]!.attempt.state.event, confidence: 'high' })] });
  const conflicted = await f.plan(); assert.equal(conflicted.goals[0]?.satisfied, false); assert.equal(conflicted.progress[0]?.evidenceKnown, false);
  assert.equal(hash(results.map(result => result.attempt.state)), bytes);
});
