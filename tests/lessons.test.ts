import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CatalogRepository } from '../src/core/catalog';
import { hash } from '../src/core/canonical';
import { LessonService } from '../src/core/lessons';
import { lessonMark, readLesson, slotMark } from '../src/core/lesson-note';
import { LESSON_LIMITS } from '../src/core/lesson-state';
import { LessonStore } from '../src/storage/lessons';
import { EvidenceLedger } from '../src/storage/ledger';
import { exampleSession } from '../src/domain-packs/examples';
import { MockProvider } from '../src/providers/mock';
import type { ModelProvider, TutorRequest, TutorStreamEvent } from '../src/providers/interface';
import { setup } from './support/memory';

export async function lessonSetup(pack: 'statistics' | 'language' = 'statistics', provider: ModelProvider = new MockProvider(),
  progress: (text: string) => void = () => {}) {
  const context = await setup(pack), { io, catalog, ledger } = context;
  const repo = new CatalogRepository(io, catalog, 'Learning'), store = new LessonStore(io, 'Learning');
  const service = new LessonService(store, ledger, repo, provider, progress), session = exampleSession(pack);
  const path = await service.start(session, pack, 'legacy');
  const state = (await store.load(session.id))!.state;
  const answer = (text: string, original = io.files.get(path)!) => original.replace(
    `<!-- tutor:answer:${state.turnId}:start -->\n\n`, `<!-- tutor:answer:${state.turnId}:start -->\n${text}`);
  return { ...context, repo, store, service, lesson: session, path, state, answer };
}
async function events(c: Awaited<ReturnType<typeof lessonSetup>>) {
  return (await c.ledger.exportSession(c.lesson.id)).flatMap(part => part.events);
}

for (const pack of ['statistics', 'language'] as const) test(`${pack}: exact unsaved submission, double submit, explicit attempt, lifecycle and restart`, async () => {
  const c = await lessonSetup(pack), { io, path, lesson, service, store, state } = c;
  const before = io.files.get(path)!, unsaved = c.answer('  unsaved α\r\nline two  \n');
  const input = readLesson(unsaved, state);
  assert.equal(readLesson(before, state).responseText, '\n');
  // Unsaved editor capture is authoritative; a closed stale disk target is safely refused.
  await assert.rejects(service.submit(lesson.id, unsaved), /edited after submission/);
  let current = (await store.load(lesson.id))!.state;
  assert.equal(current.attempt?.snapshot.responseText, input.responseText);
  assert.equal(current.attempt?.snapshot.exerciseText, input.exerciseText);
  assert.equal((await c.ledger.getSnapshot(current.attempt!.snapshot.id))?.contentHash, current.attempt?.snapshot.contentHash);
  assert.equal(current.attempt?.status, 'conflict');
  // This simulates the same active editor after the snapshot was saved.
  io.files.set(path, unsaved);
  // Invalidation was conservatively appended when the available target differed.
  await service.submit(lesson.id, unsaved, true);
  const completedAttempt = (await store.load(lesson.id))!.state.attempt!;
  const countBefore = io.files.size;
  await Promise.all([service.submit(lesson.id, unsaved), service.submit(lesson.id, unsaved)]);
  assert.equal(io.files.size, countBefore, 'Repeated submit creates no records or tutor turns');
  assert.equal((await events(c)).filter(e => e.kind === 'response.submitted').length, 2);
  assert.equal((io.files.get(path)!.match(/## Mock tutor continuation/g) ?? []).length, 1);
  await service.lifecycle(lesson.id, 'paused');
  const ledger = new EvidenceLedger(io, 'Learning', c.writer, c.owner); await ledger.initialize();
  const restart = new LessonService(new LessonStore(io, 'Learning'), ledger, c.repo);
  assert.equal((await restart.store.load(lesson.id))!.state.status, 'paused');
  await restart.resume(lesson.id); await restart.lifecycle(lesson.id, 'completed');
  current = (await store.load(lesson.id))!.state;
  assert.equal(current.status, 'completed'); assert.equal(current.attempt?.snapshot.id, completedAttempt.snapshot.id);
  assert.equal(c.catalog.resolve(lesson.id)?.kind, 'session');
  const counts = io.files.size; await restart.lifecycle(lesson.id, 'completed'); assert.equal(io.files.size, counts);
  await assert.rejects(restart.resume(lesson.id), /completed/);
  assert.ok((await events(c)).every(e => e.kind !== 'assessment.recorded'));
});

test('ordinary edits do not submit; later edits append one invalidation and new attempts retain lineage', async () => {
  const c = await lessonSetup();
  const first = c.answer('first\n'); c.io.files.set(c.path, first);
  await c.service.audit(c.lesson.id, first);
  assert.equal((await events(c)).length, 0);
  await c.service.submit(c.lesson.id);
  const old = (await c.store.load(c.lesson.id))!.state.attempt!.snapshot;
  const edited = c.io.files.get(c.path)!.replace('first\n', 'second\n'); c.io.files.set(c.path, edited);
  await c.service.audit(c.lesson.id); await c.service.audit(c.lesson.id);
  assert.equal((await events(c)).filter(e => e.kind === 'response.invalidated').length, 1);
  await assert.rejects(c.service.submit(c.lesson.id), /new mock attempt/);
  await c.service.submit(c.lesson.id, undefined, true);
  const next = (await c.store.load(c.lesson.id))!.state.attempt!.snapshot;
  assert.equal(next.previousSnapshotId, old.id); assert.notEqual(next.submissionId, old.submissionId);
  assert.deepEqual(await c.ledger.getSnapshot(old.id), old);
});

test('streaming cancellation keeps partial output incomplete; restart retries same snapshot and inserts once', async () => {
  const hook = { cancel: () => {} };
  const c = await lessonSetup('statistics', new MockProvider(), text => { if (text === 'Tutor is replying…') hook.cancel(); });
  hook.cancel = () => c.service.cancel(c.lesson.id);
  c.io.files.set(c.path, c.answer('answer\n'));
  await c.service.submit(c.lesson.id);
  let state = (await c.store.load(c.lesson.id))!.state;
  assert.equal(state.status, 'active'); assert.equal(state.attempt?.status, 'cancelled'); assert.ok(state.attempt?.draft);
  assert.ok(!c.io.files.get(c.path)!.includes('## Mock tutor continuation'));
  const snapshot = state.attempt!.snapshot;
  const restart = new LessonService(c.store, c.ledger, c.repo);
  await restart.resume(c.lesson.id); state = (await c.store.load(c.lesson.id))!.state;
  assert.equal(state.attempt?.status, 'inserted'); assert.deepEqual(state.attempt?.snapshot, snapshot);
  assert.equal((await events(c)).filter(e => e.kind === 'response.submitted').length, 1);
});

test('mock failures, incomplete completion and oversized output never insert success', async () => {
  for (const provider of [new MockProvider({ failAfterChunks: 1 }), {
    id: 'mock', processing: 'mock', async *stream(): AsyncIterable<TutorStreamEvent> { yield { type: 'text_delta', text: 'partial' }; },
  }, { id: 'mock', processing: 'mock', async *stream(): AsyncIterable<TutorStreamEvent> {
    yield { type: 'text_delta', text: 'x'.repeat(LESSON_LIMITS.draftBytes + 1) };
  } }] as ModelProvider[]) {
    const c = await lessonSetup('statistics', provider); c.io.files.set(c.path, c.answer('answer\n'));
    await assert.rejects(c.service.submit(c.lesson.id));
    const state = (await c.store.load(c.lesson.id))!.state;
    assert.equal(state.status, 'active'); assert.equal(state.attempt?.status, 'error');
    assert.ok(!c.io.files.get(c.path)!.includes('## Mock tutor continuation'));
    await new LessonService(c.store, c.ledger, c.repo).resume(c.lesson.id);
    assert.equal((await c.store.load(c.lesson.id))!.state.attempt?.status, 'inserted');
  }
});

test('async edits, rename, missing markers and duplicate IDs preserve text and drafts', async () => {
  for (const change of ['body', 'answer', 'marker', 'rename', 'copy', 'missing'] as const) {
    let apply: (() => void) | undefined;
    const c = await lessonSetup('statistics', new MockProvider(), () => { apply?.(); apply = undefined; });
    c.io.files.set(c.path, c.answer('answer\n')); let target = c.path;
    apply = () => {
      const text = c.io.files.get(c.path)!;
      if (change === 'body') c.io.files.set(c.path, text + '\nUNSAVED author paragraph\n');
      if (change === 'answer') c.io.files.set(c.path, text.replace('\nanswer\n', '\nedited\n'));
      if (change === 'marker') c.io.files.set(c.path, text.replace(slotMark(c.state), 'User replaced the slot'));
      if (change === 'rename') {
        target = 'Learning/Sessions/Renamed lesson.md'; c.io.files.set(target, text); c.io.files.delete(c.path);
        c.catalog.update(c.path); c.catalog.update(target, text);
      }
      if (change === 'copy') c.catalog.update('Learning/Sessions/copy.md', text);
      if (change === 'missing') { c.io.files.delete(c.path); c.catalog.update(c.path); }
    };
    if (change === 'body' || change === 'rename') {
      await c.service.submit(c.lesson.id); assert.equal((await c.store.load(c.lesson.id))!.state.attempt?.status, 'inserted');
      if (change === 'body') assert.ok(c.io.files.get(target)!.endsWith('UNSAVED author paragraph\n'));
    } else {
      await assert.rejects(c.service.submit(c.lesson.id));
      const state = (await c.store.load(c.lesson.id))!.state;
      assert.equal(state.attempt?.status, 'conflict'); assert.ok(state.attempt?.draft);
      assert.ok(!c.io.files.get(target)?.includes('## Mock tutor continuation'));
      if (change === 'answer') assert.equal(state.attempt?.invalidationEvent?.kind, 'response.invalidated');
    }
  }
});

test('submission intent, snapshot/event interruption and torn final lesson writes recover with original IDs', async () => {
  for (const stage of ['intent', 'snapshot', 'event', 'final', 'inserted'] as const) {
    const c = await lessonSetup(); c.io.files.set(c.path, c.answer('answer\n'));
    let hit = false;
    c.io.failure = (op, path, text) => {
      const matches = stage === 'intent' ? path.includes('/Intent/') && text.includes('"status":"pending"') :
        stage === 'snapshot' ? path.includes('/Responses/') : stage === 'event' ? op === 'append' :
          stage === 'final' ? path.includes('/State/') && text.includes('"status":"streaming"') :
            path.includes('/Intent/') && text.includes('"status":"inserted"');
      if (!hit && matches) {
        hit = true;
        if (stage === 'final') c.io.files.set(path, '{"torn":');
        return true;
      }
      return false;
    };
    await assert.rejects(c.service.submit(c.lesson.id)); assert.ok(hit, `Injected ${stage}`);
    c.io.failure = undefined;
    const before = await c.store.load(c.lesson.id), snapshotId = before?.state.attempt?.snapshot.id;
    const ledger = new EvidenceLedger(c.io, 'Learning', c.writer, c.owner); await ledger.initialize();
    const restarted = new LessonService(c.store, ledger, c.repo);
    if (stage === 'intent') await restarted.submit(c.lesson.id); else await restarted.resume(c.lesson.id);
    const state = (await c.store.load(c.lesson.id))!.state;
    assert.equal(state.attempt?.status, 'inserted');
    if (snapshotId) assert.equal(state.attempt?.snapshot.id, snapshotId);
    assert.equal((c.io.files.get(c.path)!.match(/## Mock tutor continuation/g) ?? []).length, 1);
    if (stage === 'final') assert.ok([...c.io.files.values()].includes('{"torn":'));
  }
});

test('unknown versions, forked lesson revisions and oversized inputs fail closed without replacing records', async () => {
  const c = await lessonSetup(), loaded = (await c.store.load(c.lesson.id))!;
  const prefix = `${c.store.folder}/${c.lesson.id}/State/`;
  const unknown = { ...loaded.state, schemaVersion: 2, revision: 1, previous: loaded.digest };
  c.io.files.set(`${prefix}${hash(unknown)}.json`, JSON.stringify(unknown));
  const original = new Map(c.io.files); await assert.rejects(c.service.resume(c.lesson.id), /read-only/);
  assert.deepEqual(c.io.files, original);
  c.io.files.delete(`${prefix}${hash(unknown)}.json`);
  const one = { ...loaded.state, revision: 1, previous: loaded.digest, status: 'paused' as const };
  const two = { ...one, status: 'completed' as const };
  c.io.files.set(`${prefix}${hash(one)}.json`, JSON.stringify(one));
  c.io.files.set(`${prefix}${hash(two)}.json`, JSON.stringify(two));
  await assert.rejects(c.store.load(c.lesson.id), /fork/);
  c.io.files.delete(`${prefix}${hash(one)}.json`); c.io.files.delete(`${prefix}${hash(two)}.json`);
  await assert.rejects(c.service.submit(c.lesson.id, c.answer('x'.repeat(LESSON_LIMITS.requestBytes) + '\n')), /budget/);
  assert.equal((await c.store.load(c.lesson.id))!.state.attemptCount, 0);
  assert.ok(c.io.files.get(c.path)!.includes(lessonMark(c.state)));
});

test('mock contract is deterministic and cancellation before/after deltas has no terminal success', async () => {
  const messages: TutorRequest['messages'] = [{ role: 'system', content: 'statistics' }, { role: 'user', content: 'example' }];
  const request: TutorRequest = { requestId: 'test', modelId: 'scripted.v1', messages,
    context: { inputHash: hash(messages), sourceIds: [], characterBudget: LESSON_LIMITS.requestBytes } };
  const collect = async (controller = new AbortController()) => {
    const values = []; for await (const event of new MockProvider().stream(request, controller.signal)) values.push(event); return values;
  };
  assert.deepEqual(await collect(), await collect());
  const controller = new AbortController(); controller.abort(); assert.deepEqual(await collect(controller), []);
});

test('eight attempts and note limits reject without truncation or losing the completion action', async () => {
  const c = await lessonSetup(); c.io.files.set(c.path, c.answer('answer\n'));
  for (let i = 0; i < 8; i++) await c.service.submit(c.lesson.id, undefined, i > 0);
  const before = new Map(c.io.files);
  await assert.rejects(c.service.submit(c.lesson.id, undefined, true), /Eight-attempt/);
  assert.deepEqual(c.io.files, before);
  await c.service.lifecycle(c.lesson.id, 'completed');
  assert.equal((await c.store.load(c.lesson.id))!.state.status, 'completed');
  const large = await lessonSetup();
  const authored = large.answer('answer\n') + 'x'.repeat(255 * 1024);
  large.io.files.set(large.path, authored);
  await assert.rejects(large.service.submit(large.lesson.id), /256 KiB/);
  assert.equal(large.io.files.get(large.path), authored);
});

test('rapid edit and revert during streaming still invalidate the submitted snapshot with a bounded audit queue', async () => {
  let apply: (() => void) | undefined;
  const c = await lessonSetup('statistics', new MockProvider(), () => { const run = apply; apply = undefined; run?.(); });
  const text = c.answer('answer\n'); c.io.files.set(c.path, text);
  const queued: Promise<void>[] = [];
  apply = () => {
    queued.push(c.service.audit(c.lesson.id, text.replace('\nanswer\n', '\nedited\n')));
    for (let i = 0; i < 100; i++) queued.push(c.service.audit(c.lesson.id, text));
  };
  await c.service.submit(c.lesson.id); await Promise.all(queued);
  assert.equal((await events(c)).filter(e => e.kind === 'response.invalidated').length, 1);
  assert.equal((await c.store.load(c.lesson.id))!.state.attemptCount, 1);
});

test('restart commits prior lifecycle/submission intents before a new action can replace their current-state fields', async () => {
  const c = await lessonSetup(); c.io.files.set(c.path, c.answer('answer\n'));
  let fail = true;
  c.io.failure = (_op, path) => path.includes('/Imports/') && fail ? (fail = false, true) : false;
  await assert.rejects(c.service.submit(c.lesson.id));
  c.io.failure = undefined;
  const old = (await c.store.load(c.lesson.id))!.state.attempt!.snapshot;
  let restarted = new LessonService(c.store, c.ledger, c.repo);
  await restarted.submit(c.lesson.id, undefined, true);
  assert.deepEqual(await c.ledger.getSnapshot(old.id), old);
  assert.equal((await events(c)).filter(e => e.kind === 'response.submitted').length, 2);
  fail = true;
  c.io.failure = (_op, path, text) => path.includes('/Imports/') && text.includes('"status":"paused"') && fail ? (fail = false, true) : false;
  await assert.rejects(restarted.lifecycle(c.lesson.id, 'paused'));
  assert.equal((await c.store.load(c.lesson.id))!.state.status, 'paused');
  c.io.failure = undefined;
  restarted = new LessonService(c.store, c.ledger, c.repo); await restarted.resume(c.lesson.id);
  const saved = await events(c);
  assert.equal(saved.filter(e => e.kind === 'session.status_changed' && e.status === 'paused').length, 1);
  assert.equal(saved.filter(e => e.kind === 'session.status_changed' && e.status === 'active').length, 1);
});
