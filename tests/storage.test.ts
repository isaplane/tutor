import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bytes, canonical, newId, hash } from '../src/core/canonical';
import { eventSchema, LIMITS, snapshotHash, snapshotSchema } from '../src/core/schemas';
import { EvidenceLedger } from '../src/storage/ledger';
import { setup } from './support/memory';
import type { EvidenceFixture } from '../src/core/schemas';
import { replay } from '../src/core/replay';

test('persisted records survive restart and deletion of all rebuildable caches', async () => {
  const { io, catalog, writer, owner, ledger, fixture, competencyId } = await setup();
  const result = await ledger.importFixture(fixture);
  assert.equal(result.accepted.length, 1);
  const before = await ledger.project(competencyId, catalog);
  for (const path of [...io.files.keys()]) if (path.includes('/Cache/')) io.files.delete(path);
  const restarted = new EvidenceLedger(io, 'Learning', writer, owner);
  await restarted.initialize();
  assert.deepEqual(await restarted.project(competencyId, catalog), before);
  assert.equal((await restarted.getSnapshot(fixture.snapshots[0]!.id))?.responseText, fixture.snapshots[0]!.responseText);
  assert.equal((await restarted.exportSession(fixture.events[0]!.sessionId))[0]?.events.length, 1);
});

test('same-ID canonical imports deduplicate, conflicting content is durable and neither variant silently wins', async () => {
  const { io, catalog, ledger, fixture, writer, owner, competencyId } = await setup();
  const results = await Promise.all([ledger.importFixture(fixture), ledger.importFixture(fixture)]);
  assert.equal(results[0]!.accepted.length, 1); assert.equal(results[1]!.duplicates.length, 1);
  const reversed = Object.fromEntries(Object.entries(fixture.events[0]!).reverse());
  assert.equal((await ledger.importFixture({ ...fixture, events: [reversed] })).duplicates.length, 1);
  const conflict = { ...fixture, events: [{ ...fixture.events[0], confidence: 'high' }] };
  const result = await ledger.importFixture(conflict);
  assert.equal(result.accepted.length, 0); assert.equal(result.conflicts.length, 1);
  assert.ok([...io.files].some(([path, text]) => path.includes('/Conflicts/') && text.includes('high') && text.includes('low')));
  assert.equal((await ledger.project(competencyId, catalog)).observations[0]?.status, 'conflict');
  const restarted = new EvidenceLedger(io, 'Learning', writer, owner); await restarted.initialize();
  assert.equal((await restarted.project(competencyId, catalog)).observations[0]?.status, 'conflict');
  await assert.rejects(restarted.exportSession(fixture.events[0]!.sessionId), /Conflicting/);
});

test('conflicting IDs inside a single batch reject the entire transaction and preserve both raw variants', async () => {
  const { io, ledger, fixture } = await setup();
  const result = await ledger.importFixture({ ...fixture, events: [fixture.events[0], { ...fixture.events[0], confidence: 'high' }] });
  assert.equal(result.accepted.length, 0); assert.equal(result.conflicts.length, 1);
  assert.ok(![...io.files.keys()].some(p => p.includes('/Events/') && p.endsWith('.jsonl')));
  assert.ok([...io.files.keys()].some(p => p.includes('/Imports/conflict-')));
});

for (const stage of ['snapshot', 'event', 'torn_event', 'commit', 'torn_commit', 'cleanup'] as const) {
  test(`interrupted ${stage} write leaves incomplete evidence ineligible and recovers on restart`, async () => {
    const { io, ledger, fixture, catalog, writer, owner, competencyId } = await setup();
    let failed = false;
    io.failure = (op, path, text) => {
      const matches = stage === 'snapshot' ? op === 'write' && path.includes('/Responses/') :
        stage === 'event' || stage === 'torn_event' ? op === 'append' :
        stage === 'commit' || stage === 'torn_commit' ? op === 'write' && path.includes('/Commits/') : false;
      if (failed || !matches) return false;
      failed = true;
      if (stage === 'torn_event') io.files.set(path, (io.files.get(path) ?? '') + text.slice(0, Math.floor(text.length / 2)));
      if (stage === 'torn_commit') io.files.set(path, text.slice(0, Math.floor(text.length / 2)));
      return true;
    };
    if (stage === 'cleanup') {
      const original = io.remove.bind(io);
      io.remove = async path => { if (!failed) { failed = true; throw new Error('Injected crash'); } await original(path); };
    }
    await assert.rejects(ledger.importFixture(fixture), /Injected/);
    if (stage !== 'cleanup') assert.equal((await ledger.project(competencyId, catalog)).observations.length, 0);
    io.failure = undefined;
    const restarted = new EvidenceLedger(io, 'Learning', writer, owner);
    await restarted.initialize();
    const value = await restarted.project(competencyId, catalog);
    assert.equal(value.observations.length, 1); assert.equal(value.observations[0]?.status, 'effective');
    assert.equal((await io.list('Learning/Records/Pending')).length, 0);
    if (stage === 'torn_event') assert.ok([...io.files.values()].some(text => text.includes('segment.header') && !text.endsWith('\n')));
    if (stage === 'torn_commit') assert.ok(restarted.diagnostics().some(d => d.path?.includes('/Commits/') && d.code === 'invalid_record'));
  });
}

test('unknown schemas, malformed/torn records and foreign journals remain intact and visible', async () => {
  const { io, ledger, fixture, writer, owner } = await setup();
  const unknown = { ...fixture, schemaVersion: 2 };
  await assert.rejects(ledger.importFixture(unknown));
  assert.ok([...io.files.values()].includes(canonical(unknown)));
  const id = newId(), path = `Learning/Records/Pending/${id}.json`;
  const text = canonical({ schemaVersion: 1, kind: 'transaction.pending', id, writerId: newId(), fixture });
  io.files.set(path, text);
  const restarted = new EvidenceLedger(io, 'Learning', writer, owner); await restarted.initialize();
  assert.equal(io.files.get(path), text);
  assert.ok(restarted.diagnostics().some(d => d.code === 'pending_transaction'));
  const bad = `Learning/Records/Responses/${fixture.snapshots[0]!.id}.json`;
  const raw = canonical({ ...fixture.snapshots[0], schemaVersion: 9 }); io.files.set(bad, raw);
  await restarted.refresh([bad]);
  assert.equal(io.files.get(bad), raw); assert.ok(restarted.diagnostics().some(d => d.path === bad));
});

test('record and byte rollover stay bounded, and oversized records are rejected without truncation', async () => {
  const { io, ledger, fixture } = await setup();
  for (let batch = 0; batch < 3; batch++) {
    const events = Array.from({ length: 100 }, () => eventSchema.parse({ ...fixture.events[0], id: newId() }));
    await ledger.importFixture({ ...fixture, events });
  }
  const segments = [...io.files].filter(([p]) => p.includes('/Events/') && p.endsWith('.jsonl'));
  assert.equal(segments.length, 2);
  assert.equal(segments.reduce((n, [, text]) => n + text.trimEnd().split('\n').length - 1, 0), 300);
  for (const [, text] of segments) { assert.ok(bytes(text) <= LIMITS.segmentBytes); assert.ok(text.trimEnd().split('\n').length - 1 <= LIMITS.segmentRecords); }
  const event = fixture.events[0]!;
  if (event.kind !== 'assessment.recorded') throw new Error('Fixture');
  const huge = { ...event, id: newId(), result: [{ ...event.result[0], evidenceExcerpt: 'a'.repeat(8192), rationale: 'b'.repeat(8192) },
    { criterionId: 'extra', dimensionId: 'explanation', level: 'supported', evidenceExcerpt: 'c'.repeat(8192), rationale: 'd'.repeat(8192) }],
    rubricSnapshot: { ...event.rubricSnapshot, criteria: [...event.rubricSnapshot.criteria, { ...event.rubricSnapshot.criteria[0], id: 'extra' }] } };
  assert.ok(bytes(canonical(huge)) > LIMITS.eventBytes);
  await assert.rejects(ledger.importFixture({ ...fixture, events: [huge] }), /exceeds 32/);
  assert.ok([...io.files.values()].some(t => t === canonical({ ...fixture, events: [huge] })));
  // Large but valid manual records roll at the byte cap before the record cap.
  const big = eventSchema.parse({ ...event, id: newId(), provenance: { kind: 'manual', reason: 'Storage fixture', sourceHash: hash('source') },
    result: [{ ...event.result[0], rationale: 'x'.repeat(8192), evidenceExcerpt: 'y'.repeat(8192) }] });
  await ledger.importFixture({ schemaVersion: 1, kind: 'evidence.fixture', events: Array.from({ length: 80 }, () => ({ ...big, id: newId() })), snapshots: [] });
  for (const [path, text] of io.files) if (path.includes('/Events/') && path.endsWith('.jsonl')) assert.ok(bytes(text) <= LIMITS.segmentBytes);
});

test('corrections/invalidation span segments and targeted/full replay agree after changed and missing records', async () => {
  const { io, ledger, fixture, catalog, competencyId, writer, owner } = await setup();
  await ledger.importFixture(fixture);
  const original = fixture.events[0]!, replacement = eventSchema.parse({ ...original, id: newId() });
  const envelope = { schemaVersion: 1, id: newId(), writerId: writer, recordedAt: original.recordedAt,
    domainId: original.domainId, sessionId: original.sessionId, transactionId: newId() };
  const restarted = new EvidenceLedger(io, 'Learning', writer, owner); await restarted.initialize();
  const correction = eventSchema.parse({ ...envelope, kind: 'assessment.superseded', originalEventId: original.id, replacementEventId: replacement.id, reason: 'correction' });
  await restarted.importFixture({ schemaVersion: 1, kind: 'evidence.fixture', events: [replacement, correction], snapshots: [] });
  let targeted = await restarted.project(competencyId, catalog), full = await restarted.fullReplay(catalog);
  assert.deepEqual(targeted.observations, full.observations);
  assert.equal(targeted.observations.filter(o => o.status === 'effective').length, 1);
  const segmentPath = [...io.files.keys()].find(p => p.includes('/Events/') && io.files.get(p)!.includes(original.id))!;
  const raw = io.files.get(segmentPath)!;
  io.files.set(segmentPath, raw.replace('"confidence":"low"', '"confidence":"high"'));
  await restarted.refresh([segmentPath]);
  targeted = await restarted.project(competencyId, catalog); full = await restarted.fullReplay(catalog);
  assert.deepEqual(targeted.observations, full.observations);
  assert.ok(restarted.diagnostics().some(d => d.code === 'incomplete_transaction'));
  assert.ok([...io.files].some(([p, text]) => p.includes('/Conflicts/') && text.includes('low') && text.includes('high')));
  io.files.delete(segmentPath); await restarted.refresh([segmentPath]);
  assert.ok(restarted.diagnostics().some(d => d.code === 'missing_record_file'));
  assert.ok((await restarted.project(competencyId, catalog)).observations.every(o => o.status !== 'effective'));
});

test('copied writer identity blocks writes while retained history stays readable', async () => {
  const { io, ledger, fixture, catalog, competencyId, writer } = await setup();
  await ledger.importFixture(fixture);
  const copied = new EvidenceLedger(io, 'Learning', writer, hash('different machine or vault')); await copied.initialize();
  await assert.rejects(copied.importFixture(fixture), /read-only/);
  assert.ok(copied.diagnostics().some(d => d.code === 'writer_identity_conflict'));
  assert.equal((await copied.project(competencyId, catalog)).observations[0]?.status, 'effective');
});

test('snapshot conflicts, submission-key reuse and oversized exact responses are retained explicitly', async () => {
  const { io, ledger, fixture, catalog, competencyId, writer, owner } = await setup();
  await ledger.importFixture(fixture);
  const base = fixture.snapshots[0]!;
  const changed = { ...base, responseText: 'Different exact submitted text' };
  const snapshot = snapshotSchema.parse({ ...changed, contentHash: snapshotHash(changed) });
  const conflict = await ledger.importFixture({ ...fixture, snapshots: [snapshot] });
  assert.ok(conflict.conflicts.includes(base.id));
  assert.equal((await ledger.project(competencyId, catalog)).observations[0]?.status, 'unresolved');
  assert.equal(io.files.get(`Learning/Records/Responses/${base.id}.json`), canonical(base));
  const restarted = new EvidenceLedger(io, 'Learning', writer, owner); await restarted.initialize();
  assert.equal((await restarted.project(competencyId, catalog)).observations[0]?.status, 'unresolved');
  const fresh = await setup();
  await fresh.ledger.importFixture(fresh.fixture);
  const duplicateKey = { ...fresh.fixture.snapshots[0]!, id: newId() };
  const duplicateSnapshot = snapshotSchema.parse({ ...duplicateKey, contentHash: snapshotHash(duplicateKey) });
  assert.equal((await fresh.ledger.importFixture({ ...fresh.fixture, snapshots: [duplicateSnapshot] })).conflicts.length, 2);
  const largeContent = { ...base, id: newId(), submissionId: newId(), responseText: '😀'.repeat(32768) };
  const large = snapshotSchema.parse({ ...largeContent, contentHash: snapshotHash(largeContent) });
  assert.ok(bytes(canonical(large)) > LIMITS.snapshotBytes);
  await assert.rejects(ledger.importFixture({ schemaVersion: 1, kind: 'evidence.fixture', snapshots: [large], events: [] }), /exceeds 128/);
});

test('cache write failure never becomes a failure of authoritative transaction persistence', async () => {
  const { io, ledger, fixture, catalog, competencyId } = await setup();
  io.failure = (op, path) => op === 'write' && path.includes('/Cache/');
  assert.equal((await ledger.importFixture(fixture)).accepted.length, 1);
  assert.equal((await ledger.project(competencyId, catalog)).observations[0]?.status, 'effective');
  assert.ok(ledger.diagnostics().some(d => d.code === 'cache_unavailable'));
  assert.equal((await io.list('Learning/Records/Pending')).length, 0);
});

test('uncommitted recent records never displace earlier committed observations from a cold window', async () => {
  const { io, ledger, fixture, catalog, competencyId } = await setup();
  await ledger.importFixture(fixture);
  const original = fixture.events[0]!;
  const later = new Date(Date.parse(original.recordedAt) + 1000).toISOString();
  const pending = eventSchema.parse({ ...original, id: newId(), recordedAt: later, assessedAt: later });
  io.failure = (op, path) => op === 'write' && path.includes('/Commits/');
  await assert.rejects(ledger.importFixture({ ...fixture, events: [pending] }), /Injected/);
  const recent = await ledger.observations(competencyId, catalog, 1);
  assert.equal(recent.observations.length, 1);
  assert.equal(recent.observations[0]?.eventId, original.id);
  assert.equal(recent.observations[0]?.status, 'effective');
  assert.ok(ledger.diagnostics().some(d => d.code === 'uncommitted_event' && d.id === pending.id));
});

test('snapshot ancestry is exported, missing lineage is unresolved and cycles are rejected on replay', async () => {
  const { ledger, fixture, catalog, competencyId } = await setup();
  const parent = fixture.snapshots[0]!;
  const content = { ...parent, id: newId(), submissionId: newId(), previousSnapshotId: parent.id };
  const child = snapshotSchema.parse({ ...content, contentHash: snapshotHash(content) });
  const original = fixture.events[0]!;
  const event = eventSchema.parse({ ...original, provenance: { kind: 'native_text', snapshotId: child.id } });
  await ledger.importFixture({ ...fixture, snapshots: [child], events: [event] });
  assert.equal((await ledger.project(competencyId, catalog)).observations[0]?.status, 'unresolved');
  await ledger.importFixture({ ...fixture, snapshots: [parent], events: [] });
  assert.equal((await ledger.project(competencyId, catalog)).observations[0]?.status, 'effective');
  const exported = await ledger.exportSession(original.sessionId);
  assert.equal(new Set(exported.flatMap(b => b.snapshots.map(s => s.id))).size, 2);
  const restored = await setup();
  for (const batch of [...exported].reverse()) await restored.ledger.importFixture(batch);
  assert.deepEqual((await restored.ledger.project(competencyId, catalog)).observations, (await ledger.project(competencyId, catalog)).observations);
  const self = { ...parent, previousSnapshotId: parent.id };
  assert.throws(() => snapshotSchema.parse({ ...self, contentHash: snapshotHash(self) }));
  const ancestor = { ...parent, previousSnapshotId: child.id };
  const cycleParent = snapshotSchema.parse({ ...ancestor, contentHash: snapshotHash(ancestor) });
  assert.equal(replay({ catalog, events: [event], snapshots: [cycleParent, child] }).observations[0]?.status, 'unresolved');
});

test('a same-writer concurrent run and copied segment filename are reported and retained', async () => {
  const { io, ledger, fixture, writer } = await setup();
  const segmentId = newId(), runId = newId();
  const path = `Learning/Records/Events/${writer}/${segmentId}.jsonl`;
  const raw = canonical({ schemaVersion: 1, kind: 'segment.header', writerId: writer, runId, segmentId }) + '\n';
  io.files.set(path, raw); await ledger.refresh([path]);
  await assert.rejects(ledger.importFixture(fixture), /read-only/);
  assert.equal(io.files.get(path), raw);
  assert.ok(ledger.diagnostics().some(d => d.detail.includes('Concurrent')));
  const second = await setup(); await second.ledger.importFixture(second.fixture);
  const source = [...second.io.files.keys()].find(p => p.includes('/Events/') && p.endsWith('.jsonl'))!;
  const copy = source.replace('.jsonl', '-sync-conflict.jsonl'); second.io.files.set(copy, second.io.files.get(source)!);
  await second.ledger.refresh([copy]);
  assert.ok(second.ledger.diagnostics().some(d => d.path === copy && d.detail.includes('mismatch')));
  second.io.files.set(copy, second.io.files.get(copy)!.replace('"confidence":"low"', '"confidence":"high"'));
  await second.ledger.refresh([copy]);
  assert.equal((await second.ledger.project(second.competencyId, second.catalog)).observations[0]?.status, 'conflict');
});

test('exports are bounded and import order does not change deterministic replay', async () => {
  const first = await setup();
  const fixture: EvidenceFixture = { ...first.fixture, events: Array.from({ length: 140 }, () => eventSchema.parse({ ...first.fixture.events[0], id: newId() })) };
  await first.ledger.importFixture({ ...fixture, events: fixture.events.slice(0, 128) });
  await first.ledger.importFixture({ ...fixture, events: fixture.events.slice(128) });
  const output = await first.ledger.exportSession(first.session.id);
  assert.equal(output.length, 2);
  for (const batch of output) assert.ok(bytes(canonical(batch)) <= LIMITS.bundleBytes && batch.events.length <= LIMITS.batchRecords);
  const second = await setup();
  second.catalog.update(first.sessionPath, first.io.files.get(first.sessionPath)!);
  for (const batch of [...output].reverse()) await second.ledger.importFixture({ ...batch, events: [...batch.events].reverse() });
  assert.deepEqual((await second.ledger.project(second.competencyId, second.catalog)).observations,
    (await first.ledger.project(first.competencyId, first.catalog)).observations);
});
