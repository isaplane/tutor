import assert from 'node:assert/strict';
import { test } from 'node:test';
import { catalogSchema, eventSchema, fixtureSchema, snapshotHash, snapshotSchema } from '../src/core/schemas';
import { CatalogIndex, CatalogRepository, createNote, entityFromNote, updateOwned } from '../src/core/catalog';
import { examples, seedId } from '../src/domain-packs/examples';
import { MemoryIO, setup } from './support/memory';
import { safeRoot } from '../src/storage/io';

test('runtime schemas reject unknown versions, IDs, timestamps, enums, criteria and hash tampering', async () => {
  const { fixture } = await setup();
  const event = fixture.events[0]!;
  assert.throws(() => eventSchema.parse({ ...event, schemaVersion: 2 }));
  assert.throws(() => eventSchema.parse({ ...event, id: '../escape' }));
  assert.throws(() => eventSchema.parse({ ...event, recordedAt: 'yesterday' }));
  assert.throws(() => eventSchema.parse({ ...event, assistance: 'unknown' }));
  assert.throws(() => eventSchema.parse({ ...event, extra: true }));
  assert.throws(() => eventSchema.parse({ ...event, result: [{ criterionId: 'fake', dimensionId: 'explanation', level: 'supported', evidenceExcerpt: '', rationale: '' }] }));
  assert.throws(() => snapshotSchema.parse({ ...fixture.snapshots[0], responseText: 'changed' }));
  assert.throws(() => fixtureSchema.parse({ ...fixture, snapshots: Array(17).fill(fixture.snapshots[0]) }));
  assert.throws(() => catalogSchema.parse({ ...examples()[0]!.entity, updatedAt: '2000-01-01T00:00:00.000Z' }));
  const base = fixture.snapshots[0]!;
  const updated = { ...base, responseText: 'new exact response' };
  assert.equal(snapshotSchema.parse({ ...updated, contentHash: snapshotHash(updated) }).responseText, 'new exact response');
});

test('owned frontmatter updates preserve authored body and every unrelated YAML byte including CRLF/comments', () => {
  const note = examples()[0]!, entity = note.entity;
  const initial = createNote(entity, '# Authored body\n\nDo not erase this.\n').replace('tutor:', '# user comment\ncustom: "quoted" # keep\nnested:\n  list: [a, b]\ntutor:').replace('---\n\n# Authored', 'other: 42 # after tutor\n---\n\n# Authored');
  const windows = initial.replace(/\n/g, '\r\n');
  const changed = catalogSchema.parse({ ...entity, name: 'New name', updatedAt: '2026-10-12T00:00:00.000Z' });
  const result = updateOwned(windows, changed);
  assert.equal(entityFromNote(result)?.id, entity.id);
  assert.ok(result.includes('# user comment\r\ncustom: "quoted" # keep\r\nnested:\r\n  list: [a, b]\r\n'));
  assert.ok(result.endsWith('other: 42 # after tutor\r\n---\r\n\r\n# Authored body\r\n\r\nDo not erase this.\r\n'));
  assert.throws(() => updateOwned(windows, { ...changed, id: seedId('another') }));
  assert.throws(() => entityFromNote('---\ntutor: [\n---\nuser text'));
  assert.throws(() => entityFromNote('---\ntutor: x\ntutor: y\n---\n'));
  assert.throws(() => entityFromNote('---\ntutor: x\n'));
});

test('catalog resolves stable IDs after renames, rejects copied identities and retrieves session records', async () => {
  const io = new MemoryIO(), index = new CatalogIndex(), repo = new CatalogRepository(io, index, 'Learning');
  const note = examples()[0]!;
  const path = await repo.create(note.entity, note.body);
  await assert.rejects(repo.create(note.entity, note.body), /already exists/);
  const moved = 'Learning/Definitions/Renamed.md';
  const text = io.files.get(path)!; io.files.delete(path); io.files.set(moved, text);
  index.update(path); index.update(moved, text);
  assert.equal(index.path(note.entity.id), moved);
  const copy = 'Learning/Copy.md'; io.files.set(copy, text); index.update(copy, text);
  assert.equal(index.resolve(note.entity.id), undefined);
  assert.ok(index.diagnostics().some(d => d.code === 'catalog_id_conflict'));
  await assert.rejects(repo.update(note.entity), /conflicting/);
  index.update(copy); io.files.delete(copy);
  await repo.update(catalogSchema.parse({ ...note.entity, name: 'Updated' }));
  assert.equal(entityFromNote(io.files.get(moved)!)?.id, note.entity.id);
  const ready = await setup('language');
  assert.equal(ready.catalog.resolve(ready.session.id, 'session')?.kind, 'session');
});

test('typed references, cross-domain definitions and prerequisite cycles are diagnosed; general links add no prerequisite', async () => {
  const { io, catalog } = await setup();
  const comp = catalog.resolve(seedId('statistics:competency'), 'competency')!;
  const other = catalog.resolve(seedId('language:competency'), 'competency')!;
  assert.equal(comp.kind, 'competency'); if (comp.kind !== 'competency') return;
  const path = catalog.path(comp.id)!;
  io.files.set(path, createNote({ ...comp, conceptIds: [other.id] }, '[[Random link]]'));
  await catalog.rebuild(io);
  assert.ok(catalog.problemsFor(comp.id).some(d => d.code === 'unresolved_reference'));
  catalog.update(path, createNote({ ...comp, prerequisiteIds: [comp.id] }, '[[Random link]]'));
  assert.ok(catalog.problemsFor(comp.id).some(d => d.code === 'prerequisite_cycle'));
  catalog.update(path, createNote(comp, `[[${other.id}]]`));
  assert.equal(catalog.problemsFor(comp.id).length, 0);
});

test('learning root paths are Windows-safe and cannot escape into hidden or parent folders', () => {
  assert.equal(safeRoot('Learning/Subfolder'), 'Learning/Subfolder');
  for (const bad of ['', '/', '..', '../Primary', '.obsidian', 'C:\\vault', 'Learning/', 'A//B', 'CON', 'Learning/NUL.txt', 'A.'])
    assert.throws(() => safeRoot(bad));
});
