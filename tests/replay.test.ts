import assert from 'node:assert/strict';
import { test } from 'node:test';
import { replay } from '../src/core/replay';
import { eventSchema, snapshotHash, snapshotSchema } from '../src/core/schemas';
import type { LearningEvent } from '../src/core/schemas';
import { newId } from '../src/core/canonical';
import { setup } from './support/memory';
import { seedId } from '../src/domain-packs/examples';
import { createNote } from '../src/core/catalog';

test('statistics and language use the same schemas and deterministic source-linked replay', async () => {
  for (const pack of ['statistics', 'language']) {
    const { catalog, fixture } = await setup(pack);
    const projection = replay({ catalog, events: fixture.events, snapshots: fixture.snapshots });
    assert.equal(projection.observations[0]?.status, 'effective');
    assert.equal(projection.observations[0]?.source.kind, 'native_text');
    assert.equal(projection.diagnostics.length, 0);
    assert.ok(!('mastery' in projection));
    const repeated = replay({ catalog, events: [...fixture.events, ...fixture.events].reverse(), snapshots: fixture.snapshots });
    assert.deepEqual(repeated, projection);
  }
});

function envelope(event: LearningEvent) {
  const { schemaVersion, writerId, recordedAt, domainId, sessionId, transactionId } = event;
  return { schemaVersion, id: newId(), writerId, recordedAt, domainId, sessionId, transactionId };
}
test('corrections, invalidation, missing replacements, forks and cycles are explicit', async () => {
  const { catalog, fixture } = await setup();
  const original = fixture.events[0]!, replacement = eventSchema.parse({ ...original, id: newId() });
  const correction = eventSchema.parse({ ...envelope(original), kind: 'assessment.superseded',
    originalEventId: original.id, replacementEventId: replacement.id, reason: 'Correction' });
  const input = { catalog, snapshots: fixture.snapshots, events: [original, replacement, correction] };
  const correct = replay(input);
  assert.deepEqual(replay({ ...input, events: [...input.events].reverse() }), correct);
  assert.equal(correct.observations.find(o => o.eventId === original.id)?.status, 'superseded');
  assert.equal(correct.observations.find(o => o.eventId === replacement.id)?.status, 'effective');
  const pending = replay({ ...input, events: [original, correction] });
  assert.equal(pending.observations[0]?.status, 'unresolved');
  const invalidation = eventSchema.parse({ ...envelope(original), kind: 'response.invalidated',
    snapshotId: fixture.snapshots[0]!.id, reason: 'edited_after_submission' });
  assert.equal(replay({ ...input, events: [...input.events, invalidation] }).observations.find(o => o.eventId === replacement.id)?.status, 'invalidated');
  const reverse = eventSchema.parse({ ...envelope(original), kind: 'assessment.superseded',
    originalEventId: replacement.id, replacementEventId: original.id, reason: 'Cycle' });
  assert.ok(replay({ ...input, events: [...input.events, reverse] }).observations.every(o => o.status === 'unresolved'));
  const other = eventSchema.parse({ ...replacement, id: newId() });
  const fork = eventSchema.parse({ ...correction, id: newId(), replacementEventId: other.id });
  assert.ok(replay({ ...input, events: [...input.events, other, fork] }).observations.every(o => o.status === 'unresolved'));
  const cross = eventSchema.parse({ ...replacement, competencyId: seedId('language:competency') });
  assert.ok(replay({ ...input, events: [original, cross, correction] }).observations.every(o => o.status === 'unresolved'));
  const conflict = eventSchema.parse({ ...original, confidence: 'high' });
  const conflicted = replay({ ...input, events: [...input.events, conflict] });
  assert.deepEqual(replay({ ...input, events: [conflict, ...input.events].reverse() }), conflicted);
  assert.equal(conflicted.observations.find(o => o.eventId === replacement.id)?.status, 'unresolved');
});

test('snapshot/session/content/assistance mismatches, duplicates and missing references never become applicable evidence', async () => {
  const { catalog, fixture } = await setup();
  const event = fixture.events[0]!, snapshot = fixture.snapshots[0]!;
  assert.equal(replay({ catalog, events: [event], snapshots: [] }).observations[0]?.status, 'unresolved');
  const changed = eventSchema.parse({ ...event, assistance: 'guided' });
  assert.equal(replay({ catalog, events: [changed], snapshots: [snapshot] }).observations[0]?.status, 'unresolved');
  assert.equal(replay({ catalog, events: [event, changed], snapshots: [snapshot] }).observations[0]?.status, 'conflict');
  const second = { ...snapshot, id: newId() };
  const conflict = snapshotSchema.parse({ ...second, contentHash: snapshotHash(second) });
  assert.equal(replay({ catalog, events: [event], snapshots: [snapshot, conflict] }).observations[0]?.status, 'unresolved');
  const comp = catalog.resolve(seedId('statistics:competency'))!;
  if (comp.kind !== 'competency') throw new Error('fixture');
  const before = replay({ catalog, events: [event], snapshots: [snapshot] });
  catalog.update(catalog.path(comp.id)!, createNote({ ...comp, definitionVersion: '2' }, '# Revised definition'));
  const after = replay({ catalog, events: [event], snapshots: [snapshot] });
  assert.notEqual(after.revision, before.revision);
  assert.equal(after.observations[0]?.rubricVersion, '1');
});
