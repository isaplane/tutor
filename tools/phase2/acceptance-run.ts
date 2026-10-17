import assert from 'node:assert/strict';
import { CatalogIndex, CatalogRepository, entityFromNote } from '../../src/core/catalog';
import type { NoteIO } from '../../src/core/catalog';
import { hash, newId, textHash } from '../../src/core/canonical';
import { LessonService } from '../../src/core/lessons';
import { insertContinuation, readLesson } from '../../src/core/lesson-note';
import { LessonStore } from '../../src/storage/lessons';
import { EvidenceLedger } from '../../src/storage/ledger';
import type { RecordIO } from '../../src/storage/io';
import { examples, exampleFixture, exampleSession, seedId } from '../../src/domain-packs/examples';
import { MockProvider } from '../../src/providers/mock';
import { lessonStateSchema } from '../../src/core/lesson-state';
import { readOnlyRecords } from '../phase1/acceptance-run';

type IO = RecordIO & NoteIO;
async function files(io: RecordIO, folder: string): Promise<string[]> {
  return io.list(folder).catch((error: unknown) => {
    if ((error as { code?: string }).code === 'ENOENT') return [];
    throw error;
  });
}
export async function fingerprints(io: RecordIO, root: string): Promise<Record<string, string>> {
  const result: Record<string, string> = {};
  for (const path of (await files(io, root)).sort()) result[path] = textHash(await io.read(path));
  return result;
}
export function noteIO(io: IO, root: string): NoteIO {
  return { read: p => io.read(p), create: (p, text) => io.create(p, text), process: (p, mutate) => io.process(p, mutate),
    list: async () => (await files(io, root)).filter(p => p.endsWith('.md') && !p.startsWith(`${root}/Records/`)) };
}
export async function exerciseLessons(io: IO, root: string) {
  const index = new CatalogIndex(), repo = new CatalogRepository(noteIO(io, root), index, root);
  for (const note of examples()) await repo.create(note.entity, note.body);
  // Pre-existing version-1 evidence, written by another installation, must remain intact.
  const prior = exampleSession('statistics'), priorPath = await repo.create(prior, '# Prior foundation session\n\nKeep authored history.\n');
  const priorWriter = newId(), priorLedger = new EvidenceLedger(io, root, priorWriter, hash('prior-foundation-installation'));
  await priorLedger.initialize();
  const priorFixture = exampleFixture('statistics', prior, priorWriter); await priorLedger.importFixture(priorFixture);
  const priorObservation = (await priorLedger.project(seedId('statistics:competency'), index)).observations[0]!;
  assert.equal(priorObservation.status, 'effective');
  const foundationFiles = await fingerprints(io, root);
  const writerId = newId(), owner = hash(root), store = new LessonStore(io, root);
  let ledger = new EvidenceLedger(io, root, writerId, owner); await ledger.initialize();
  let service = new LessonService(store, ledger, repo);
  const checks: string[] = [], sessions = [];
  for (const pack of ['statistics', 'language'] as const) {
    const session = exampleSession(pack), path = await service.start(session, pack);
    const state = (await store.load(session.id))!.state;
    await io.process(path, text => text.replace(`<!-- tutor:answer:${state.turnId}:start -->\n\n`,
      `<!-- tutor:answer:${state.turnId}:start -->\n  Exact ${pack} answer α\nsecond line  \n`) + '\nAuthored paragraph preserved.\n');
    const before = await io.read(path), input = readLesson(before, state);
    await service.audit(session.id); assert.equal((await ledger.exportSession(session.id)).length, 0);
    await service.submit(session.id);
    const submitted = (await store.load(session.id))!.state.attempt!;
    assert.equal(submitted.snapshot.responseText, input.responseText); assert.equal(submitted.snapshot.exerciseText, input.exerciseText);
    const baseline = await fingerprints(io, root);
    await Promise.all([service.submit(session.id), service.submit(session.id)]);
    assert.deepEqual(await fingerprints(io, root), baseline, 'Duplicate submissions must not add files or change content');
    await service.lifecycle(session.id, 'paused');
    ledger = new EvidenceLedger(io, root, writerId, owner); await ledger.initialize();
    service = new LessonService(store, ledger, repo); await service.resume(session.id);
    await service.lifecycle(session.id, 'completed');
    const stateAfter = (await store.load(session.id))!.state;
    assert.equal(stateAfter.status, 'completed'); assert.equal(stateAfter.attempt?.status, 'inserted');
    assert.equal(stateAfter.attempt?.snapshot.id, submitted.snapshot.id);
    const text = await io.read(path);
    assert.ok(text.endsWith('Authored paragraph preserved.\n'));
    assert.equal((text.match(/## Mock tutor continuation/g) ?? []).length, 1);
    const parts = await ledger.exportSession(session.id), events = parts.flatMap(p => p.events);
    assert.equal(events.filter(e => e.kind === 'response.submitted').length, 1);
    assert.equal(events.filter(e => e.kind === 'assessment.recorded').length, 0);
    assert.deepEqual(await ledger.getSnapshot(submitted.snapshot.id), submitted.snapshot);
    sessions.push({ pack, sessionId: session.id, submissionId: submitted.snapshot.submissionId,
      snapshotId: submitted.snapshot.id, status: stateAfter.status, turnStatus: stateAfter.attempt?.status,
      submissions: 1, tutorTurns: 1, path });
    checks.push(`${pack}: exact snapshot, edits without submission, duplicate clicks, pause/restart/resume/completion and authored preservation`);
  }
  const interrupted = exampleSession('language'); let cancel = () => {};
  const cancelling = new LessonService(store, ledger, repo, new MockProvider(), () => cancel());
  const path = await cancelling.start(interrupted, 'language'); cancel = () => cancelling.cancel(interrupted.id);
  const state = (await store.load(interrupted.id))!.state;
  await io.process(path, text => text.replace(`<!-- tutor:answer:${state.turnId}:start -->\n\n`,
    `<!-- tutor:answer:${state.turnId}:start -->\nCancellation answer\n`));
  await cancelling.submit(interrupted.id);
  const partial = (await store.load(interrupted.id))!.state.attempt!;
  assert.equal(partial.status, 'cancelled'); assert.ok(partial.draft);
  assert.ok(!(await io.read(path)).includes('## Mock tutor continuation'));
  await new LessonService(store, ledger, repo).resume(interrupted.id);
  assert.equal((await store.load(interrupted.id))!.state.attempt?.snapshot.id, partial.snapshot.id);
  checks.push('Cancelled draft is incomplete and recoverable; restart reuses the original submission');
  for (const [path, digest] of Object.entries(foundationFiles))
    assert.equal(textHash(await io.read(path)), digest, 'Earlier foundation file bytes must remain intact');
  const observation = (await ledger.project(seedId('statistics:competency'), index)).observations.find(o => o.eventId === priorObservation.eventId);
  assert.deepEqual(observation, priorObservation);
  assert.equal((await io.read(priorPath)).includes('Keep authored history.'), true);
  checks.push('Existing version-1 foundation notes, snapshot, event, provenance and effective status are unchanged');
  assert.deepEqual(index.diagnostics(), []); assert.deepEqual(ledger.diagnostics(), []);
  const allFiles = await files(io, root);
  const folders = [...new Set(allFiles.map(p => p.slice(root.length + 1).split('/')[0]))].sort();
  assert.ok(folders.includes('Records') && folders.includes('Sessions'));
  return { checks, sessions, folders, files: allFiles.length,
    foundationPreservation: { files: Object.keys(foundationFiles).length, eventId: priorObservation.eventId,
      snapshotId: priorFixture.snapshots[0]!.id, status: priorObservation.status } };
}

/** Audit saved desktop work read-only, optionally comparing the exact copied live buffer. */
export async function auditLessons(io: IO, root: string, source?: string) {
  const index = new CatalogIndex(); await index.rebuild(noteIO(io, root));
  const ledger = new EvidenceLedger(readOnlyRecords(io, root), root, newId(), hash('phase2-read-only-audit'));
  await ledger.rebuild();
  const store = new LessonStore(io, root), results = [];
  const copied = source === undefined ? undefined : entityFromNote(source.replace(/^\uFEFF/, ''));
  if (source !== undefined) assert.equal(copied?.kind, 'session', 'Copy the entire lesson in Source mode, including YAML');
  for (const entity of index.entities().filter(e => e.kind === 'session')) {
    const loaded = await store.load(entity.id); if (!loaded) continue;
    const s = loaded.state, path = index.path(entity.id); assert.ok(path, 'Lesson ID must resolve uniquely');
    assert.equal(entity.status, s.status, 'Saved session status must match lesson lifecycle');
    const sourceText = copied?.id === entity.id ? source!.replace(/^\uFEFF/, '') : await io.read(path);
    const input = readLesson(sourceText, s), a = s.attempt;
    if (a) {
      assert.deepEqual(await ledger.getSnapshot(a.snapshot.id), a.snapshot, 'Exact snapshot must be committed');
      assert.deepEqual(await ledger.getEvent(a.submittedEvent.id), a.submittedEvent);
      if (!a.invalidationEvent) assert.equal(input.inputHash, a.inputHash, 'Current exercise/answer differs; run Resume or submit a new attempt');
      else assert.deepEqual(await ledger.getEvent(a.invalidationEvent.id), a.invalidationEvent);
      if (a.status === 'inserted' && !a.invalidationEvent)
        assert.equal(insertContinuation(sourceText, s, a.inputHash, a.snapshot.submissionId, a.draft), sourceText, 'Saved tutor output must match exactly once');
    }
    const exported = (await ledger.exportSession(entity.id)).flatMap(p => p.events);
    assert.equal(new Set(exported.map(e => e.id)).size, exported.length);
    assert.equal(exported.filter(e => e.kind === 'response.submitted').length, s.attemptCount);
    assert.equal(exported.filter(e => e.kind === 'assessment.recorded').length, 0);
    const revisions = [];
    for (const p of await files(io, `${store.folder}/${s.sessionId}/Intent`)) {
      try { revisions.push(lessonStateSchema.parse(JSON.parse(await io.read(p)))); }
      catch { /* load() has already required a valid matching redundant copy. */ }
    }
    results.push({ pack: s.pack, sessionId: s.sessionId, status: s.status, turnStatus: a?.status ?? 'unsubmitted',
      hasCancelledDraft: revisions.some(r => r.attempt?.status === 'cancelled'),
      hasPause: exported.some(e => e.kind === 'session.status_changed' && e.status === 'paused'),
      attempts: s.attemptCount, path, exactCopiedBufferChecked: copied?.id === entity.id });
  }
  if (copied) assert.ok(results.some(r => r.sessionId === copied.id), 'Copied note must be a saved mock lesson in this root');
  else {
    for (const pack of ['statistics', 'language']) assert.ok(results.some(r => r.pack === pack && r.status === 'completed' && r.turnStatus === 'inserted'),
      `Complete one ${pack} mock lesson before the final desktop audit`);
    assert.ok(results.some(r => r.hasPause), 'Pause and resume one lesson before the final audit');
    assert.ok(results.some(r => r.hasCancelledDraft), 'Cancel one streaming continuation promptly, then resume and complete it');
  }
  assert.deepEqual(ledger.diagnostics(), [], 'Evidence diagnostics require inspection; nothing was changed');
  return results;
}
