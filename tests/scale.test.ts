import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MemoryIO } from './support/memory';
import { generateScale } from './support/scale';
import { EvidenceLedger } from '../src/storage/ledger';
import { canonical, hash, newId } from '../src/core/canonical';
import { eventSchema } from '../src/core/schemas';
import { createNote } from '../src/core/catalog';

test('10,000 records: ordinary targeted reads select one bounded segment; warm reads and unrelated changes do not replay history', async () => {
  const io = new MemoryIO(), root = 'ScaleLearning';
  const { catalog, competencyIds, firstEvent } = await generateScale(io, root, 10000);
  const ledger = new EvidenceLedger(io, root, newId(), hash('scale-test-installation')); await ledger.initialize();
  io.reads.length = 0;
  const targeted = await ledger.project(competencyIds[0]!, catalog);
  assert.equal(targeted.observations.length, 100);
  assert.equal(io.reads.filter(p => p.includes('/Events/')).length, 1);
  io.reads.length = 0;
  assert.equal((await ledger.observations(competencyIds[0]!, catalog)).observations.length, 50);
  assert.equal(io.reads.length, 0);
  const full = await ledger.fullReplay(catalog);
  assert.equal(full.observations.length, 10000);
  assert.deepEqual(full.observations.filter(o => o.competencyId === competencyIds[0]), targeted.observations);
  const replacement = eventSchema.parse({ ...firstEvent, id: newId() });
  const correction = eventSchema.parse({ schemaVersion: 1, id: newId(), writerId: firstEvent.writerId,
    recordedAt: firstEvent.recordedAt, domainId: firstEvent.domainId, sessionId: firstEvent.sessionId, transactionId: newId(),
    kind: 'assessment.superseded', originalEventId: firstEvent.id, replacementEventId: replacement.id, reason: 'Scale correction' });
  await ledger.importFixture({ schemaVersion: 1, kind: 'evidence.fixture', events: [replacement, correction], snapshots: [] });
  io.reads.length = 0;
  const changed = await ledger.project(competencyIds[0]!, catalog);
  assert.equal(io.reads.filter(p => p.includes('/Events/')).length, 2);
  assert.deepEqual((await ledger.fullReplay(catalog)).observations.filter(o => o.competencyId === competencyIds[0]), changed.observations);
  const entity = catalog.resolve(competencyIds[0]!)!;
  if (entity.kind !== 'competency') throw new Error('Fixture');
  catalog.update(catalog.path(entity.id)!, createNote({ ...entity, definitionVersion: '2' }, '# Changed'));
  const revised = await ledger.project(entity.id, catalog); assert.notEqual(revised.revision, changed.revision);
  const unrelated = [...io.files.keys()].find(p => p.includes('/Events/') && !io.files.get(p)!.includes(firstEvent.id))!;
  const lines = io.files.get(unrelated)!.trimEnd().split('\n');
  const modified = { ...JSON.parse(lines[1]!) as Record<string, unknown>, confidence: 'high' };
  lines[1] = canonical(modified); io.files.set(unrelated, lines.join('\n') + '\n');
  io.reads.length = 0; await ledger.refresh([unrelated]);
  const eventReads = io.reads.filter(p => p.includes('/Events/'));
  assert.deepEqual(eventReads, [unrelated]);
  assert.ok(ledger.diagnostics().some(d => d.code === 'incomplete_transaction'));
});

test('a concentrated 10,000-observation target uses a bounded recent window and agrees with full replay', async () => {
  const io = new MemoryIO(), root = 'ConcentratedLearning';
  const { catalog, competencyIds, firstEvent } = await generateScale(io, root, 10000);
  const commits = new Map<string, { id: string; contentHash: string }[]>();
  for (const [path, text] of io.files) if (path.includes('/Events/')) {
    const lines = text.trimEnd().split('\n');
    for (let i = 1; i < lines.length; i++) {
      const event = eventSchema.parse({ ...JSON.parse(lines[i]!) as Record<string, unknown>, competencyId: competencyIds[0], sessionId: firstEvent.sessionId });
      lines[i] = canonical(event);
      const members = commits.get(event.transactionId) ?? []; members.push({ id: event.id, contentHash: hash(event) }); commits.set(event.transactionId, members);
    }
    io.files.set(path, lines.join('\n') + '\n');
  }
  for (const [path, text] of io.files) if (path.includes('/Commits/')) {
    const commit = JSON.parse(text) as { id: string };
    io.files.set(path, canonical({ ...commit, events: commits.get(commit.id) }));
  }
  const ledger = new EvidenceLedger(io, root, newId(), hash('concentrated')); await ledger.initialize();
  io.reads.length = 0;
  const recent = await ledger.observations(competencyIds[0]!, catalog);
  assert.equal(recent.observations.length, 50); assert.equal(recent.coverage, 'recent_with_dependencies');
  assert.ok(io.reads.filter(p => p.includes('/Events/')).length <= 50);
  assert.deepEqual(recent.observations, (await ledger.fullReplay(catalog)).observations.slice(-50));
});
