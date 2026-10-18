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
    await io.process(path, text => text.replace(`### You 1\n\n`,
      `### You 1\n  Exact ${pack} answer α\nsecond line  \n`) + '\nAuthored paragraph preserved.\n');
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
    assert.equal((await store.load(session.id))!.state.attempt?.snapshot.id, submitted.snapshot.id);
    // Continue with a distinct response to a distinct question, retaining the first pair.
    await io.process(path, text => text.replace('### You 2\n\n', '### You 2\nA second dialog response.\n'));
    await service.submit(session.id);
    await service.lifecycle(session.id, 'completed');
    const stateAfter = (await store.load(session.id))!.state;
    assert.equal(stateAfter.status, 'completed'); assert.equal(stateAfter.attempt?.status, 'inserted');
    assert.equal(stateAfter.dialog?.turn, 2); assert.notEqual(stateAfter.attempt?.snapshot.id, submitted.snapshot.id);
    const text = await io.read(path);
    assert.ok(text.endsWith('Authored paragraph preserved.\n'));
    assert.equal((text.match(/### Tutor reply /g) ?? []).length, 2);
    const parts = await ledger.exportSession(session.id), events = parts.flatMap(p => p.events);
    assert.equal(events.filter(e => e.kind === 'response.submitted').length, 2);
    assert.equal(events.filter(e => e.kind === 'assessment.recorded').length, 0);
    assert.deepEqual(await ledger.getSnapshot(submitted.snapshot.id), submitted.snapshot);
    sessions.push({ pack, sessionId: session.id, submissionId: submitted.snapshot.submissionId,
      snapshotId: submitted.snapshot.id, status: stateAfter.status, turnStatus: stateAfter.attempt?.status,
      submissions: 2, tutorTurns: 2, path });
    checks.push(`${pack}: two dialog turns, exact snapshot, edits without submission, duplicate clicks, pause/restart/resume/completion and authored preservation`);
  }
  const interrupted = exampleSession('language'); let cancel = () => {};
  const cancelling = new LessonService(store, ledger, repo, new MockProvider(), text => { if (text === 'Tutor is replying…') cancel(); });
  const path = await cancelling.start(interrupted, 'language'); cancel = () => cancelling.cancel(interrupted.id);
  await io.process(path, text => text.replace('### You 1\n\n', '### You 1\nCancellation answer\n'));
  await cancelling.submit(interrupted.id);
  const partial = (await store.load(interrupted.id))!.state.attempt!;
  assert.equal(partial.status, 'cancelled'); assert.ok(partial.draft);
  assert.ok(!(await io.read(path)).includes('### Tutor reply '));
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
    const history = await store.history(entity.id), loaded = history.at(-1); if (!loaded) continue;
    const s = loaded.state, path = index.path(entity.id); assert.ok(path, 'Lesson ID must resolve uniquely');
    assert.equal(entity.status, s.status, 'Saved session status must match lesson lifecycle');
    const sourceText = copied?.id === entity.id ? source!.replace(/^\uFEFF/, '') : await io.read(path);
    readLesson(sourceText, s);
    const a = s.attempt, attempts = [...new Map(history.filter(r => r.state.attempt).map(r => [r.state.attempt!.snapshot.id, r.state])).values()];
    let historicalLegacyAttempts = 0, historicalLegacyInputDifferences = 0;
    for (const [index, previous] of attempts.entries()) {
      const submitted = previous.attempt!;
      assert.deepEqual(await ledger.getSnapshot(submitted.snapshot.id), submitted.snapshot, 'Exact snapshot must be committed');
      assert.deepEqual(await ledger.getEvent(submitted.submittedEvent.id), submitted.submittedEvent);
      // Legacy attempts reuse a single editable region. Its current text belongs
      // to the latest attempt, while older answers remain authoritative snapshots.
      // LessonStore already validates the revision chain; check explicit lineage
      // here as well before treating a legacy attempt as historical.
      const historicalLegacy = !s.dialog && index < attempts.length - 1;
      if (historicalLegacy) {
        assert.equal(attempts[index + 1]!.attempt!.snapshot.previousSnapshotId, submitted.snapshot.id, 'Historical legacy attempt must have a linked successor');
        historicalLegacyAttempts++;
        if (readLesson(sourceText, previous).inputHash !== submitted.inputHash) historicalLegacyInputDifferences++;
      }
      const invalidation = submitted.invalidationEvent ?? s.invalidations?.find(e => e.kind === 'response.invalidated' && e.snapshotId === submitted.snapshot.id);
      if (!invalidation) {
        const current = readLesson(sourceText, previous);
        if (!historicalLegacy && current.inputHash !== submitted.inputHash) {
          // Identify the exact saved region without printing learner text or misleading
          // owners into resubmitting a completed lesson just to make an audit pass.
          const normalize = (text: string) => text.replace(/\r\n/g, '\n');
          throw Object.assign(new Error('Current exercise/answer differs from its saved snapshot; see auditIssue. Exact snapshots are preserved and this audit changed nothing.'), {
            auditIssue: { code: 'submitted_input_changed_without_invalidation', sessionId: s.sessionId, path,
              format: s.dialog ? 'markdown-dialog' : 'legacy-markers', status: s.status,
              turn: previous.dialog?.turn ?? null, snapshotId: submitted.snapshot.id, turnStatus: submitted.status,
              isCurrentAttempt: submitted.snapshot.id === a?.snapshot.id, currentSnapshotId: a?.snapshot.id, attempts: s.attemptCount,
              source: copied?.id === entity.id ? 'copied-buffer' : 'saved-note',
              exerciseChanged: current.exerciseText !== submitted.snapshot.exerciseText,
              answerChanged: current.responseText !== submitted.snapshot.responseText,
              lineEndingsOnly: normalize(current.exerciseText) === normalize(submitted.snapshot.exerciseText) &&
                normalize(current.responseText) === normalize(submitted.snapshot.responseText) },
          });
        }
        if (submitted.status === 'inserted')
          // For historical legacy output, validate that attempt's exact block
          // against its stored draft without associating it with the latest answer.
          assert.ok(insertContinuation(sourceText, previous, historicalLegacy ? current.inputHash : submitted.inputHash,
            submitted.snapshot.submissionId, submitted.draft) === sourceText, 'Saved tutor output must match exactly once');
      } else assert.deepEqual(await ledger.getEvent(invalidation.id), invalidation);
    }
    const exported = (await ledger.exportSession(entity.id)).flatMap(p => p.events);
    assert.equal(new Set(exported.map(e => e.id)).size, exported.length);
    assert.equal(exported.filter(e => e.kind === 'response.submitted').length, s.attemptCount);
    assert.equal(exported.filter(e => e.kind === 'assessment.recorded').length, 0);
    results.push({ pack: s.pack, sessionId: s.sessionId, status: s.status, turnStatus: a?.status ?? 'unsubmitted',
      format: s.dialog ? 'markdown-dialog' : 'legacy-markers', dialogTurns: s.dialog?.turn ?? 1,
      hasCancelledDraft: history.some(r => r.state.attempt?.status === 'cancelled'),
      hasPause: exported.some(e => e.kind === 'session.status_changed' && e.status === 'paused'),
      attempts: s.attemptCount, historicalLegacyAttempts, historicalLegacyInputDifferences, path, exactCopiedBufferChecked: copied?.id === entity.id });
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
