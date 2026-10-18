import assert from 'node:assert/strict';
import { CatalogIndex, CatalogRepository } from '../../src/core/catalog';
import type { NoteIO } from '../../src/core/catalog';
import { hash, newId } from '../../src/core/canonical';
import { LessonService } from '../../src/core/lessons';
import { insertContinuation, readLesson } from '../../src/core/lesson-note';
import { contextBundleSchema } from '../../src/core/tutor-context';
import { LessonStore } from '../../src/storage/lessons';
import { EvidenceLedger } from '../../src/storage/ledger';
import type { RecordIO } from '../../src/storage/io';
import { examples, exampleSession } from '../../src/domain-packs/examples';
import { MockProvider } from '../../src/providers/mock';
import { fixtureProvider } from '../../tests/support/codex';
import { fingerprints, noteIO } from '../phase2/acceptance-run';
import { readOnlyRecords } from '../phase1/acceptance-run';

type IO = RecordIO & NoteIO;
export { fingerprints };
export async function auditGptLessons(io: IO, root: string, source?: string) {
  const index = new CatalogIndex(), notes = noteIO(io, root); await index.rebuild(notes);
  const sessions = index.entities().filter(e => e.kind === 'session'), store = new LessonStore(io, root), rows = [];
  const ledger = new EvidenceLedger(readOnlyRecords(io, root), root, newId(), hash('read-only-gpt-audit')); await ledger.rebuild();
  let copiedBufferCompared = false;
  for (const session of sessions) {
    const loaded = await store.load(session.id);
    if (loaded?.state.schemaVersion !== 2) continue;
    const state = loaded.state, path = index.path(session.id)!;
    const bySnapshot = new Map<string, typeof state>();
    for (const revision of await store.history(session.id)) if (revision.state.schemaVersion === 2 && revision.state.attempt)
      bySnapshot.set(revision.state.attempt.snapshot.id, revision.state);
    for (const saved of bySnapshot.values()) {
      const a = saved.attempt!; contextBundleSchema.parse(saved.request);
      assert.equal(saved.request!.manifest.snapshotId, a.snapshot.id);
      // Read-only audit resolves exact authoritative snapshot and committed submission.
      assert.deepEqual(await ledger.getSnapshot(a.snapshot.id), a.snapshot);
      assert.deepEqual(await ledger.getEvent(a.submittedEvent.id), a.submittedEvent);
      if (!a.invalidationEvent && !(state.invalidations ?? []).some(e => e.kind === 'response.invalidated' && e.snapshotId === a.snapshot.id)) {
        assert.equal(readLesson(await io.read(path), saved).inputHash, a.inputHash, 'Saved question/answer mismatch');
        if (source && source.includes(session.id)) {
          assert.equal(readLesson(source, saved).inputHash, a.inputHash, 'Copied Source-mode buffer differs from exact snapshot'); copiedBufferCompared = true;
        }
      }
      if (a.status === 'inserted') {
        const text = await io.read(path);
        assert.equal(insertContinuation(text, saved, a.inputHash, a.snapshot.submissionId, a.draft), text, 'Saved tutor output differs');
      }
    }
    rows.push({ sessionId: state.sessionId, path, schemaVersion: 2, provider: state.provider.id, model: state.provider.modelId,
      status: state.status, turnStatus: state.attempt?.status ?? 'no_submission', submissions: bySnapshot.size,
      snapshotIds: [...bySnapshot.keys()], contextHashes: [...bySnapshot.values()].map(s => s.request!.manifest.requestHash) });
  }
  assert.ok(rows.length, 'No GPT lesson records in the selected root');
  if (source !== undefined) assert.ok(copiedBufferCompared, 'Copied Source-mode note did not match a submitted GPT lesson');
  return { sessions: rows, copiedBufferCompared, evidence: 'Saved data only; no claim of unsaved capture or desktop interaction' };
}

/** Independent Phase 3 synthetic integration, never a live provider acceptance. */
export async function exerciseGptFixtures(io: IO, root: string) {
  const index = new CatalogIndex(), repo = new CatalogRepository(noteIO(io, root), index, root);
  for (const note of examples()) await repo.create(note.entity, note.body);
  const writer = newId(), ledger = new EvidenceLedger(io, root, writer, hash(root)); await ledger.initialize();
  const store = new LessonStore(io, root), { rpc, provider } = await fixtureProvider();
  const service = new LessonService(store, ledger, repo, new MockProvider(), () => {}, provider);
  // Preserve a pre-existing v1 lesson and an authored paragraph inside this isolated root.
  const prior = exampleSession('language'), priorPath = await service.start(prior, 'language');
  await io.process(priorPath, text => text + '\nPrior authored text must remain exact.\n');
  const baseline = await fingerprints(io, root);
  const session = exampleSession('statistics'), path = await service.start(session, 'statistics', 'dialog', {
    modelId: 'fixture-model', selection: { definitionIds: [session.domainId], excerpts: [] } });
  await io.process(path, text => text.replace('### You 1\n\n', '### You 1\n  Exact α🙂 answer  \n') + '\nKeep authored text.\n');
  const input = readLesson(await io.read(path), (await store.load(session.id))!.state);
  await service.submit(session.id);
  const first = (await store.load(session.id))!.state;
  assert.equal(first.attempt?.snapshot.responseText, input.responseText);
  const calls = rpc.calls.length; await service.submit(session.id); assert.equal(rpc.calls.length, calls);
  await io.process(path, text => text.replace('### You 2\n\n', '### You 2\nSecond response.\n'));
  rpc.output = '{invalid fixture output';
  await assert.rejects(service.submit(session.id), /invalid_output/);
  const count = rpc.calls.length, restart = new LessonService(store, ledger, repo, new MockProvider(), () => {}, provider);
  await restart.reopen(session.id); await assert.rejects(restart.resume(session.id), /delivery may be uncertain/);
  assert.equal(rpc.calls.length, count);
  rpc.output = JSON.stringify({ replyMarkdown: 'A safe fixture reply.', nextQuestion: null });
  await restart.submit(session.id, undefined, true); await restart.lifecycle(session.id, 'completed');
  const current = await fingerprints(io, root);
  for (const [path, digest] of Object.entries(baseline)) assert.equal(current[path], digest, 'Prior v1 files must remain exact');
  assert.ok((await io.read(path)).endsWith('Keep authored text.\n'));
  await provider.disconnect();
  const audited = await auditGptLessons(io, root);
  return { ...audited, originalFixtureFilesPreserved: Object.keys(baseline).length,
    checks: ['exact snapshots and context hashes', 'generated follow-up', 'duplicate submission does not call provider',
      'invalid output remains an incomplete draft', 'restart does not resend uncertain requests', 'explicit new attempt and completion', 'version-1 files preserved'],
    modelRequests: 0, syntheticTurns: rpc.calls.filter(c => c.method === 'turn/start').length };
}
