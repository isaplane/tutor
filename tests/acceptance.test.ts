import assert from 'node:assert/strict';
import { test } from 'node:test';
import { auditExisting, checkAuthored, checkSessionSource, exerciseAcceptance, readOnlyRecords, statisticsExports } from '../tools/phase1/acceptance-run';
import { createNote } from '../src/core/catalog';
import { canonical } from '../src/core/canonical';
import { exampleFixture, exampleSession } from '../src/domain-packs/examples';
import { MemoryIO, setup } from './support/memory';

test('acceptance audit checks both fixture IDs/status/snapshots and leaves every existing file unchanged', async () => {
  const { io, ledger, fixture, session, writer } = await setup();
  io.files.set('Learning/Fixtures/statistics.json', canonical(fixture));
  await ledger.importFixture(fixture);
  const language = exampleSession('language');
  io.files.set(`Learning/Sessions/${language.id}.md`, createNote(language, '# Language fixture'));
  const languageFixture = exampleFixture('language', language, writer);
  io.files.set('Learning/Fixtures/language.json', canonical(languageFixture));
  await ledger.importFixture(languageFixture);
  const before = new Map(io.files);
  assert.equal((await auditExisting(io, 'Learning')).length, 3);
  assert.deepEqual(io.files, before);
  const source = createNote(session, '# Copied from Obsidian Source mode\n');
  assert.match(await checkSessionSource(io, 'Learning', source), /match automatically/);
  await assert.rejects(checkSessionSource(io, 'Learning', 'id: not-a-note'), /Source mode/);
  await assert.rejects(checkSessionSource(io, 'Learning', createNote({ ...session, targetCompetencyIds: language.targetCompetencyIds }, '')), /statistics competency/);
  await ledger.importFixture({ ...fixture, events: [{ ...fixture.events[0], confidence: 'high' }] });
  await assert.rejects(auditExisting(io, 'Learning'), /diagnostics/);
});

test('read-only acceptance adapter discards derived cache writes and refuses all authority mutations', async () => {
  const io = new MemoryIO(), view = readOnlyRecords(io, 'Learning');
  await view.write('Learning/Records/Cache/check.json', '{}');
  await assert.rejects(view.write('Learning/Records/Events/change.jsonl', '{}'), /refused a write/);
  await assert.rejects(view.append('Learning/Records/Events/change.jsonl', '{}'), /refused a write/);
  await assert.rejects(view.remove('Learning/Records/Responses/existing.json'), /refused a write/);
  assert.equal(io.files.size, 0);
});

test('isolated acceptance exercises actual conflict/rejection assertions and keeps pre-existing roots unchanged', async () => {
  const io = new MemoryIO(); io.files.set('Learning/Personal.md', '# Preserve this note');
  const passes = await exerciseAcceptance(io, 'FoundationAcceptance/test-run');
  assert.equal(passes.length, 6);
  assert.equal(io.files.get('Learning/Personal.md'), '# Preserve this note');
  assert.ok([...io.files.keys()].filter(path => path !== 'Learning/Personal.md').every(path => path.startsWith('FoundationAcceptance/test-run/')));
});

test('acceptance export queue includes snapshot-only parts and preservation check finds the note by ID', async () => {
  const { io, fixture, competencyId, catalog } = await setup();
  io.files.set('Learning/Fixtures/statistics.json', canonical(fixture));
  io.files.set('Learning/Records/Exports/part-1.json', canonical(fixture));
  io.files.set('Learning/Records/Exports/part-2.json', canonical({ ...fixture, events: [] }));
  assert.deepEqual(await statisticsExports(io, 'Learning'), [
    'Learning/Records/Exports/part-2.json', 'Learning/Records/Exports/part-1.json',
  ]);
  const original = catalog.path(competencyId)!, text = io.files.get(original)!;
  io.files.delete(original);
  io.files.set('Learning/Competencies/Renamed.md', text.replace(/^---\n/, '---\nuser_note: "Windows preservation check"\nuser_meta:\n  flag: keep\n# Keep this comment\n') + '\nKeep this authored paragraph.');
  assert.match(await checkAuthored(io, 'Learning'), /present/);
});
