import assert from 'node:assert/strict';
import { CatalogIndex, CatalogRepository, entityFromNote } from '../../src/core/catalog';
import type { NoteIO } from '../../src/core/catalog';
import { canonical, hash, newId } from '../../src/core/canonical';
import { fixtureSchema } from '../../src/core/schemas';
import { examples, exampleFixture, exampleSession, seedId } from '../../src/domain-packs/examples';
import { EvidenceLedger } from '../../src/storage/ledger';
import type { RecordIO } from '../../src/storage/io';

type AcceptanceIO = RecordIO & NoteIO;

async function catalogAt(io: AcceptanceIO, root: string): Promise<CatalogIndex> {
  const catalog = new CatalogIndex();
  await catalog.rebuild({
    list: async () => (await io.list(root)).filter(path => path.endsWith('.md') && !path.startsWith(`${root}/Records/`)),
    read: path => io.read(path), create: (path, text) => io.create(path, text), process: (path, mutate) => io.process(path, mutate),
  });
  return catalog;
}

/** Scan existing authority without binding a writer, recovering journals or saving caches. */
export function readOnlyRecords(io: RecordIO, root: string): RecordIO {
  const refuse = async (): Promise<never> => { throw new Error('Existing-vault audit refused a write'); };
  return {
    read: path => io.read(path), stat: path => io.stat(path), list: folder => io.list(folder),
    write: async path => { if (!path.startsWith(`${root}/Records/Cache/`)) await refuse(); },
    append: refuse, mkdir: refuse, remove: refuse,
  };
}

export async function checkSessionSource(io: AcceptanceIO, root: string, source: string): Promise<string> {
  const session = entityFromNote(source.replace(/^\uFEFF/, ''));
  assert.equal(session?.kind, 'session', 'Copy the complete session note in Source mode, including its --- YAML delimiters');
  if (session?.kind !== 'session') throw new Error('Session required');
  const catalog = await catalogAt(io, root);
  const saved = catalog.resolve(session.id, 'session');
  assert.ok(saved?.kind === 'session', 'Copied session must resolve uniquely in the saved vault');
  assert.deepEqual(session.targetCompetencyIds, [seedId('statistics:competency')], 'Session must target the statistics competency used in step 6');
  assert.deepEqual(saved.targetCompetencyIds, session.targetCompetencyIds, 'Saved and copied session targets differ; save the note first');
  assert.equal(catalog.resolve(session.targetCompetencyIds[0]!, 'competency')?.kind, 'competency', 'Target competency must resolve');
  return 'Session YAML is valid; saved ID and statistics target match automatically.';
}

export async function checkCache(io: RecordIO, root: string): Promise<string> {
  const files = await io.list(`${root}/Records/Cache`);
  assert.ok(files.length > 0, 'Rebuilt Cache folder must contain derived files after fixture import');
  return 'Rebuilt Cache folder exists and contains derived files.';
}

export async function checkAuthored(io: AcceptanceIO, root: string): Promise<string> {
  const catalog = await catalogAt(io, root), path = catalog.path(seedId('statistics:competency'));
  assert.ok(path, 'Statistics competency must resolve uniquely, including after a rename');
  const text = await io.read(path);
  assert.match(text, /user_note: ["']?Windows preservation check["']?/);
  assert.match(text, /user_meta:\r?\n\s+flag: keep/);
  assert.ok(text.includes('# Keep this comment'), 'Authored YAML comment is missing');
  assert.ok(text.includes('Keep this authored paragraph.'), 'Authored paragraph is missing');
  return 'Authored YAML values, comment and paragraph are present in the statistics note.';
}

export async function statisticsExports(io: RecordIO, root: string): Promise<string[]> {
  const fixture = fixtureSchema.parse(JSON.parse(await io.read(`${root}/Fixtures/statistics.json`)));
  const sessionId = fixture.events[0]?.sessionId;
  assert.ok(sessionId, 'Statistics fixture session is missing');
  const files = (await io.list(`${root}/Records/Exports`)).filter(path => path.endsWith('.json')).sort().reverse();
  const matches: string[] = [];
  for (const path of files) {
    const part = fixtureSchema.parse(JSON.parse(await io.read(path)));
    if ((part.events.length || part.snapshots.length) && part.events.every(event => event.sessionId === sessionId) &&
        part.snapshots.every(snapshot => snapshot.sessionId === sessionId)) matches.push(path);
  }
  assert.ok(matches.length, 'Export the statistics synthetic session from Obsidian first');
  return matches;
}

export async function auditExisting(io: AcceptanceIO, root: string): Promise<string[]> {
  const catalog = await catalogAt(io, root);
  assert.deepEqual(catalog.diagnostics(), [], 'Catalog must have valid, unique IDs and resolved references');
  const ledger = new EvidenceLedger(readOnlyRecords(io, root), root, newId(), hash('read-only-acceptance-audit'));
  await ledger.rebuild();
  assert.deepEqual(ledger.diagnostics(), [], 'Existing records have diagnostics; retained files were left unchanged');
  const passes = ['Existing catalog IDs and references resolve, including renamed notes'];
  const counts = new Map<string, number>();
  for (const path of await io.list(`${root}/Records/Events`)) {
    if (!path.endsWith('.jsonl')) continue;
    for (const line of (await io.read(path)).trimEnd().split('\n').slice(1)) {
      const event = JSON.parse(line) as { id: string };
      counts.set(event.id, (counts.get(event.id) ?? 0) + 1);
    }
  }
  for (const pack of ['statistics', 'language']) {
    const fixture = fixtureSchema.parse(JSON.parse(await io.read(`${root}/Fixtures/${pack}.json`)));
    assert.equal(fixture.events.length, 1, `${pack}: expected the original single-event fixture`);
    const event = fixture.events[0]!;
    assert.equal(event.kind, 'assessment.recorded');
    if (event.kind !== 'assessment.recorded') throw new Error('Assessment fixture required');
    assert.equal(counts.get(event.id), 1, `${pack}: fixture event must be stored exactly once`);
    const observations = (await ledger.project(event.competencyId, catalog)).observations.filter(value => value.eventId === event.id);
    assert.equal(observations.length, 1, `${pack}: expected one fixture observation`);
    const observation = observations[0]!;
    assert.equal(observation.status, 'effective', `${pack}: fixture evidence must remain effective`);
    assert.equal(observation.sessionId, event.sessionId);
    assert.equal(observation.source.kind, 'native_text');
    if (observation.source.kind !== 'native_text') throw new Error('Native snapshot evidence required');
    assert.equal(observation.source.snapshotId, fixture.snapshots[0]?.id);
    for (const snapshot of fixture.snapshots) assert.deepEqual(await ledger.getSnapshot(snapshot.id), snapshot, `${pack}: exact snapshot changed`);
    passes.push(`${pack}: one stored event, effective observation, matching session/snapshot and intact response`);
  }
  return passes;
}

/** All mutations are confined to a newly allocated acceptance root by the caller. */
export async function exerciseAcceptance(io: AcceptanceIO, root: string): Promise<string[]> {
  const catalog = new CatalogIndex(), repo = new CatalogRepository(io, catalog, root);
  for (const note of examples()) await repo.create(note.entity, note.body);
  const session = exampleSession('statistics');
  await repo.create(session, '# Automated acceptance session\n');
  const writer = newId(), owner = hash('isolated-acceptance-run');
  let ledger = new EvidenceLedger(io, root, writer, owner);
  await ledger.initialize();
  const fixture = exampleFixture('statistics', session, writer), event = fixture.events[0]!;
  const competencyId = seedId('statistics:competency');
  const passes: string[] = [];

  assert.deepEqual((await ledger.importFixture(fixture)).accepted, [event.id]);
  const before = await ledger.project(competencyId, catalog);
  assert.deepEqual((await ledger.importFixture(fixture)).duplicates, [event.id]);
  assert.deepEqual(await ledger.project(competencyId, catalog), before);
  passes.push('Repeated fixture import preserves one effective observation');

  for (const part of (await ledger.exportSession(session.id)).reverse()) {
    const result = await ledger.importFixture(part);
    assert.deepEqual(result.accepted, []); assert.deepEqual(result.conflicts, []);
  }
  assert.deepEqual(await ledger.project(competencyId, catalog), before);
  passes.push('Export parts reimport in reverse order without new evidence');

  for (const path of await io.list(`${root}/Records/Cache`)) await io.remove(path);
  ledger = new EvidenceLedger(io, root, writer, owner); await ledger.initialize();
  assert.deepEqual(await ledger.project(competencyId, catalog), before);
  await checkCache(io, root);
  passes.push('Fresh ledger and deleted caches rebuild the same evidence');

  const original = catalog.path(competencyId)!;
  const authored = (await io.read(original)).replace(/^---\n/, '---\nuser_note: keep\n# Keep this comment\n') + '\nKeep this authored paragraph.\n';
  await io.write(original, authored); catalog.update(original, authored);
  const entity = catalog.resolve(competencyId)!;
  await repo.update({ ...entity, updatedAt: '2026-10-17T00:00:00.000Z' });
  const preserved = await io.read(original);
  assert.ok(preserved.includes('user_note: keep\n# Keep this comment\n'));
  assert.ok(preserved.endsWith('\nKeep this authored paragraph.\n'));
  const copy = `${root}/Competencies/Deliberate acceptance copy.md`;
  await io.create(copy, preserved);
  const conflictingCatalog = await catalogAt(io, root);
  assert.ok(conflictingCatalog.diagnostics().some(issue => issue.code === 'catalog_id_conflict' && issue.id === competencyId));
  assert.equal(conflictingCatalog.resolve(competencyId), undefined);
  assert.equal(await io.read(original), preserved); assert.equal(await io.read(copy), preserved);
  passes.push('Copied catalog ID is diagnosed without a winner; both authored notes remain intact');

  const originalEvents = await Promise.all((await io.list(`${root}/Records/Events`)).map(async path => [path, await io.read(path)] as const));
  const originalSnapshot = await io.read(`${root}/Records/Responses/${fixture.snapshots[0]!.id}.json`);
  const conflict = { ...fixture, events: [{ ...event, confidence: 'high' }] };
  const result = await ledger.importFixture(conflict);
  assert.deepEqual(result.accepted, []); assert.deepEqual(result.conflicts, [event.id]);
  assert.equal((await ledger.project(competencyId, catalog)).observations[0]?.status, 'conflict');
  const retained = await Promise.all((await io.list(`${root}/Records/Conflicts`)).map(path => io.read(path)));
  assert.ok(retained.some(text => text.includes('"confidence":"low"') && text.includes('"confidence":"high"')));
  for (const [path, text] of originalEvents) assert.equal(await io.read(path), text);
  assert.equal(await io.read(`${root}/Records/Responses/${fixture.snapshots[0]!.id}.json`), originalSnapshot);
  passes.push('Conflicting event is ineligible; both variants and original event/snapshot bytes are retained');

  const unknown = { ...fixture, schemaVersion: 2 };
  await assert.rejects(ledger.importFixture(unknown));
  const rejected = (await io.list(`${root}/Records/Imports`)).filter(path => path.includes('/rejected-'));
  assert.ok(rejected.length > 0);
  assert.ok((await Promise.all(rejected.map(path => io.read(path)))).includes(canonical(unknown)));
  ledger = new EvidenceLedger(io, root, writer, owner); await ledger.initialize();
  assert.ok(ledger.diagnostics().some(issue => issue.code === 'rejected_import'));
  assert.equal((await ledger.project(competencyId, catalog)).observations[0]?.status, 'conflict');
  passes.push('Unknown schema is rejected verbatim and conflict/rejection diagnostics survive a fresh ledger');
  return passes;
}
