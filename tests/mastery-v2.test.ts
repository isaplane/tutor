import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hash } from '../src/core/canonical';
import { createNote } from '../src/core/catalog';
import { defaultLearningPreferences } from '../src/core/learning-preferences';
import type { LearningRules } from '../src/core/learning-preferences';
import { configuredMasteryPolicy } from '../src/core/mastery-policy-v2';
import { projectSpacedMastery } from '../src/core/mastery-v2';
import { replay } from '../src/core/replay';
import { catalogSchema, eventSchema } from '../src/core/schemas';
import { masteryFixture } from './support/mastery';

const at = (hours: number) => new Date(Date.parse('2026-11-14T18:00:00.000Z') + hours * 3600000).toISOString();
async function fixture(rules: Partial<LearningRules> = {}, pack: 'statistics' | 'language' = 'statistics', native = true) {
  const f = await masteryFixture(pack, native), preferences = defaultLearningPreferences();
  Object.assign(preferences.defaults, { minimumSpacingHours: 24 }, rules);
  const policy = configuredMasteryPolicy(f.policy, preferences);
  return { ...f, policy, preferences, querySpaced: (limit = 32) => f.mastery.querySpaced(f.target.competency.id, policy, limit) };
}

test('spaced mastery counts the exact time boundary and explains too-close answers without moving the clock', async () => {
  const f = await fixture(), first = await f.add({ time: at(0) });
  const close = await f.add({ time: at(24 - 1 / 3600000), sessionId: f.secondSession.id, contextKey: 'b' });
  const boundary = await f.add({ time: at(24), contextKey: 'b', sessionId: f.secondSession.id });
  await f.add({ time: at(48) });
  const result = await f.querySpaced();
  assert.equal(result.stage, 'reliable_under_tested_conditions'); assert.equal(result.independentSuccesses, 3);
  assert.equal(result.evidence.find(e => e.eventId === close.attemptId)?.disposition, 'too_close');
  assert.ok(result.evidence.find(e => e.eventId === close.attemptId)?.reasons.includes('insufficient_elapsed_spacing'));
  assert.deepEqual(result.evidence.find(e => e.eventId === boundary.attemptId)?.spacing,
    { previousSuccessEventId: first.attemptId, elapsedHours: 24, requiredHours: 24 });
});

test('elapsed spacing uses submission time despite delayed or out-of-order grading and new sessions', async () => {
  const f = await fixture();
  const first = await f.add({ time: at(0), gradedAt: at(100), exerciseText: 'Same prompt' });
  const duplicate = await f.add({ time: at(1), gradedAt: at(2), exerciseText: 'Same prompt', sessionId: f.secondSession.id });
  const close = await f.add({ time: at(2), gradedAt: at(200), sessionId: f.secondSession.id, contextKey: 'b' });
  const result = await f.querySpaced();
  assert.equal(result.evidence[0]?.eventId, first.attemptId);
  assert.equal(result.evidence.find(e => e.eventId === duplicate.attemptId)?.disposition, 'duplicate');
  assert.equal(result.evidence.find(e => e.eventId === close.attemptId)?.disposition, 'too_close');
  assert.equal(result.independentSuccesses, 1); assert.equal(result.independentSessionIds.length, 1);
  assert.equal(result.evidence[0]?.assessedAt, at(100)); assert.equal(result.evidence[0]?.submittedAt, at(0));
});

test('rule changes recompute from the same observations with no provider, record writes or v1 reinterpretation', async () => {
  const f = await fixture(); await f.reliable();
  const v1 = await f.query(), files = [...f.memory.files], requests = f.provider.sent.length;
  const spaced = await f.querySpaced(); assert.equal(spaced.independentSuccesses, 1);
  f.preferences.defaults.minimumSpacingHours = 0;
  const zero = await f.mastery.querySpaced(f.target.competency.id, configuredMasteryPolicy(v1.policy, f.preferences));
  assert.equal(zero.stage, 'reliable_under_tested_conditions'); assert.equal(zero.independentSuccesses, 3);
  assert.notEqual(zero.policyHash, spaced.policyHash); assert.notEqual(zero.revision, spaced.revision);
  assert.deepEqual(await f.query(), v1); assert.deepEqual([...f.memory.files], files); assert.equal(f.provider.sent.length, requests);
});

test('context count and successes per context apply to spaced successes only', async () => {
  const f = await fixture({ minimumConditions: 1, successesPerCondition: 2 });
  await f.add({ time: at(0) }); await f.add({ time: at(24), sessionId: f.secondSession.id }); await f.add({ time: at(48) });
  let result = await f.querySpaced(); assert.equal(result.stage, 'reliable_under_tested_conditions'); assert.equal(result.satisfiedConditions, 1);
  const policy = { ...f.policy, minimumConditions: 2 };
  result = await f.mastery.querySpaced(f.target.competency.id, policy);
  assert.ok(result.reliabilityBlockers.includes('missing_condition_coverage'));
  await f.add({ time: at(49), contextKey: 'b' }); await f.add({ time: at(72), contextKey: 'b' });
  assert.equal((await f.mastery.querySpaced(f.target.competency.id, policy)).satisfiedConditions, 1);
  await f.add({ time: at(96), contextKey: 'b' });
  assert.equal((await f.mastery.querySpaced(f.target.competency.id, policy)).stage, 'reliable_under_tested_conditions');
});

test('contradictions survive duplicates and short gaps; repair needs later spaced successes in the same context', async () => {
  const f = await fixture(), first = await f.add({ time: at(0) });
  const failed = await f.add({ time: at(23), failure: true, exerciseText: first.snapshot.exerciseText });
  const tooSoon = await f.add({ time: at(24), sessionId: f.secondSession.id });
  await f.add({ time: at(48), contextKey: 'b' });
  const repair1 = await f.add({ time: at(72) });
  let result = await f.querySpaced();
  assert.equal(result.evidence.find(e => e.eventId === failed.attemptId)?.disposition, 'contradiction');
  assert.deepEqual(result.contradictions[0]?.tooSoonAfterFailureEventIds, [tooSoon.attemptId]);
  assert.deepEqual(result.contradictions[0]?.laterSuccessEventIds, [repair1.attemptId]);
  assert.ok(result.reliabilityBlockers.includes('unresolved_contradictions'));
  const repair2 = await f.add({ time: at(96) }); result = await f.querySpaced();
  assert.equal(result.stage, 'reliable_under_tested_conditions');
  assert.deepEqual(result.contradictions[0]?.laterSuccessEventIds, [repair1.attemptId, repair2.attemptId]);
});

test('zero gap still requires strictly later capture for repair, not a later grading time', async () => {
  const f = await fixture({ minimumSpacingHours: 0, minimumConditions: 1 });
  await f.add({ time: at(0), failure: true });
  await f.add({ time: at(0), gradedAt: at(24), sessionId: f.secondSession.id });
  await f.add({ time: at(1) });
  let result = await f.querySpaced(); assert.equal(result.contradictions[0]?.laterSuccessEventIds.length, 1);
  await f.add({ time: at(2) }); result = await f.querySpaced();
  assert.equal(result.contradictions[0]?.resolved, true); assert.equal(result.independentSuccesses, 3);
});

test('too-close and assisted prompts cannot be recycled into distinct independent successes', async () => {
  const f = await fixture();
  await f.add({ time: at(0), assistance: 'hinted', exerciseText: 'Seen with help' });
  const recycled = await f.add({ time: at(24), exerciseText: 'Seen with help' });
  await f.add({ time: at(25) });
  const close = await f.add({ time: at(26), exerciseText: 'Seen too soon' });
  const again = await f.add({ time: at(72), exerciseText: close.snapshot.exerciseText });
  const low = await f.add({ time: at(96), confidence: 'low' });
  const result = await f.querySpaced();
  for (const state of [recycled, again]) assert.equal(result.evidence.find(e => e.eventId === state.attemptId)?.disposition, 'duplicate');
  assert.equal(result.evidence.find(e => e.eventId === low.attemptId)?.disposition, 'introduction');
  assert.equal(result.independentSuccesses, 1);
});

test('spaced mastery stays deterministic across arrival order and equal submission timestamps', async () => {
  const f = await fixture();
  const states = [await f.add({ time: at(0) }), await f.add({ time: at(0) }), await f.add({ time: at(24), contextKey: 'b', sessionId: f.secondSession.id })];
  const window = await f.ledger.assessmentWindow(f.target.competency.id, f.catalog), attempts = new Map(states.map(s => [s.attemptId, s]));
  const first = projectSpacedMastery({ catalog: f.catalog, window, policy: f.policy, attempts });
  const events = [...window.events].reverse(), snapshots = [...window.snapshots].reverse();
  const second = projectSpacedMastery({ catalog: f.catalog, window: { ...window, events, snapshots,
    projection: replay({ catalog: f.catalog, events, snapshots }) }, policy: f.policy, attempts: new Map([...attempts].reverse()) });
  assert.deepEqual(second, first);
  assert.equal(first.evidence[0]?.eventId, states.slice(0, 2).map(s => s.attemptId).sort()[0]);
  assert.equal(first.evidence[1]?.disposition, 'too_close');
});

test('invalidation and correction recompute spacing anchors while original evidence stays intact', async () => {
  const f = await fixture(), original = await f.add({ time: at(0) }), close = await f.add({ time: at(1) });
  await f.add({ time: at(25), contextKey: 'b', sessionId: f.secondSession.id });
  assert.equal((await f.querySpaced()).evidence.find(e => e.eventId === close.attemptId)?.disposition, 'too_close');
  await f.append([f.invalidate(original)]);
  assert.equal((await f.querySpaced()).evidence.find(e => e.eventId === close.attemptId)?.disposition, 'success');
  const replacement = await f.add({ time: at(49), exerciseText: close.snapshot.exerciseText });
  await f.append([f.supersede(close, replacement.attemptId)]);
  const result = await f.querySpaced();
  assert.equal(result.evidence.find(e => e.eventId === close.attemptId)?.technicalStatus, 'superseded');
  assert.equal(result.evidence.find(e => e.eventId === replacement.attemptId)?.disposition, 'success');
  assert.equal(hash(await f.ledger.getEvent(original.attemptId)), hash(original.event));
});

test('v2 retains complete-window, durable-attempt, definition and generated-evidence exclusions', async () => {
  const f = await fixture({ minimumSpacingHours: 0 }); const states = await f.reliable();
  assert.equal((await f.querySpaced(2)).stage, 'developing');
  const load = f.store.load.bind(f.store);
  f.store.load = async id => { if (id === states[0]!.attemptId) throw new Error('corrupt'); return load(id); };
  assert.ok((await f.querySpaced()).reliabilityBlockers.includes('unresolved_evidence')); f.store.load = load;
  const competency = catalogSchema.parse({ ...f.target.competency, definitionVersion: '2' });
  f.catalog.update(`Learning/${competency.id}.md`, createNote(competency, 'Changed definition'));
  assert.equal((await f.querySpaced()).stage, null);
  const generated = await fixture({ minimumSpacingHours: 0 }, 'language', false); await generated.reliable();
  const result = await generated.querySpaced(); assert.equal(result.stage, 'not_introduced');
  assert.ok(result.evidence.every(e => e.reasons.includes('generated_evidence')));
});

test('conflicts and a changed ledger during the bounded v2 read cannot claim reliability', async () => {
  const f = await fixture({ minimumSpacingHours: 0 }), states = await f.reliable();
  await f.append([eventSchema.parse({ ...states[0]!.event, confidence: 'high' })]);
  let result = await f.querySpaced(); assert.equal(result.coverage.complete, false); assert.equal(result.stage, 'developing');
  const g = await fixture({ minimumSpacingHours: 0 }), other = await g.reliable(), load = g.store.load.bind(g.store);
  let changed = false;
  g.store.load = async id => { if (!changed) { changed = true; await g.append([g.invalidate(other[0]!)]); } return load(id); };
  await assert.rejects(g.querySpaced(), /mastery_evidence_changed_during_read/);
  result = await g.querySpaced(); assert.equal(result.independentSuccesses, 2);
});
