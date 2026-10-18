import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CatalogRepository } from '../src/core/catalog';
import { LessonService } from '../src/core/lessons';
import { readLesson } from '../src/core/lesson-note';
import { LessonStore } from '../src/storage/lessons';
import { exampleSession } from '../src/domain-packs/examples';
import { MockProvider } from '../src/providers/mock';
import { setup } from './support/memory';

async function dialog(pack: 'statistics' | 'language' = 'statistics', provider = new MockProvider(), progress: (text: string) => void = () => {}) {
  const c = await setup(pack), repo = new CatalogRepository(c.io, c.catalog, 'Learning'), store = new LessonStore(c.io, 'Learning');
  const service = new LessonService(store, c.ledger, repo, provider, progress), session = exampleSession(pack);
  const path = await service.start(session, pack);
  const answer = (turn: number, response: string) => c.io.files.set(path,
    c.io.files.get(path)!.replace(`### You ${turn}\n\n`, `### You ${turn}\n${response}`));
  return { ...c, repo, store, service, session, path, answer };
}

for (const pack of ['statistics', 'language'] as const) test(`${pack}: minimal Markdown dialog pairs replies and new responses without duplicate submission`, async () => {
  const notices: string[] = [], c = await dialog(pack, new MockProvider(), text => notices.push(text));
  assert.ok(!c.io.files.get(c.path)!.includes('<!--'));
  c.answer(1, '**First answer** with $x=2$.\n\n$$\n\\bar{x} = 2\n$$\n\n```md\n### You 1\n## Your notes\n```\n');
  const firstState = (await c.store.load(c.session.id))!.state, source = c.io.files.get(c.path)!;
  const firstInput = readLesson(source, firstState);
  await c.service.submit(c.session.id);
  let state = (await c.store.load(c.session.id))!.state;
  const first = state.attempt!.snapshot;
  assert.equal(first.responseText, firstInput.responseText);
  assert.ok(c.io.files.get(c.path)!.includes('### Tutor reply 1\nIn reply to **You 1**.'));
  assert.ok(c.io.files.get(c.path)!.includes('### You 2\n'));
  const count = c.io.files.size;
  await c.service.submit(c.session.id); await c.service.submit(c.session.id, source);
  assert.equal(c.io.files.size, count); assert.ok(notices.some(text => text.includes('already submitted')));
  assert.ok(notices.includes('Tutor is thinking…')); assert.ok(notices.includes('Tutor is replying…'));
  assert.ok(notices.every(text => !text.includes('Random sampling') && !text.includes('**First answer**')));
  c.answer(2, 'A second independent response.\n');
  await c.service.submit(c.session.id);
  state = (await c.store.load(c.session.id))!.state;
  assert.equal(state.dialog?.turn, 2); assert.equal(state.attemptCount, 2);
  assert.notEqual(state.attempt?.snapshot.turnId, first.turnId);
  assert.equal(state.attempt?.snapshot.previousSnapshotId, undefined, 'Different exercises do not share attempt lineage');
  assert.deepEqual(await c.ledger.getSnapshot(first.id), first);
  assert.ok(c.io.files.get(c.path)!.includes('### Tutor reply 2\nIn reply to **You 2**.'));
  await c.service.lifecycle(c.session.id, 'paused');
  const restart = new LessonService(c.store, c.ledger, c.repo); await restart.resume(c.session.id);
  assert.equal((await c.store.load(c.session.id))!.state.dialog?.next?.turn, 3);
  await restart.lifecycle(c.session.id, 'completed');
  const events = (await c.ledger.exportSession(c.session.id)).flatMap(p => p.events);
  assert.equal(events.filter(e => e.kind === 'response.submitted').length, 2);
  assert.equal(events.filter(e => e.kind === 'assessment.recorded').length, 0);
});

test('editing a prior dialog answer invalidates its exact snapshot without modifying its reply or later snapshots', async () => {
  const c = await dialog(); c.answer(1, 'First immutable answer.\n'); await c.service.submit(c.session.id);
  const first = (await c.store.load(c.session.id))!.state.attempt!.snapshot;
  c.answer(2, 'Second immutable answer.\n'); await c.service.submit(c.session.id);
  const second = (await c.store.load(c.session.id))!.state.attempt!.snapshot;
  c.io.files.set(c.path, c.io.files.get(c.path)!.replace('First immutable answer.', 'Edited prior answer.'));
  const authored = c.io.files.get(c.path)!; await c.service.audit(c.session.id);
  const count = c.io.files.size; await c.service.audit(c.session.id); assert.equal(c.io.files.size, count);
  const state = (await c.store.load(c.session.id))!.state;
  assert.equal(state.invalidations?.length, 1);
  assert.equal(state.invalidations?.[0]?.kind, 'response.invalidated');
  assert.equal(await c.ledger.getEvent(state.invalidations![0]!.id).then(e => e && 'snapshotId' in e ? e.snapshotId : undefined), first.id);
  assert.deepEqual(await c.ledger.getSnapshot(first.id), first); assert.deepEqual(await c.ledger.getSnapshot(second.id), second);
  assert.equal(c.io.files.get(c.path), authored);
});

test('post-insertion recovery preserves a newly typed next answer and reuses both dialog identities', async () => {
  const c = await dialog(); c.answer(1, 'Initial answer.\n');
  let hit = false;
  c.io.failure = (_op, path, text) => {
    if (!hit && path.includes('/Intent/') && text.includes('"status":"inserted"')) { hit = true; return true; }
    return false;
  };
  await assert.rejects(c.service.submit(c.session.id)); assert.ok(hit); c.io.failure = undefined;
  const before = (await c.store.load(c.session.id))!.state;
  await assert.rejects(c.service.submit(c.session.id, undefined, true), /already saved/);
  c.answer(2, 'UNSAVED next response survives recovery.\n'); const text = c.io.files.get(c.path)!;
  const restart = new LessonService(c.store, c.ledger, c.repo); await restart.resume(c.session.id);
  assert.equal(c.io.files.get(c.path)!.slice(c.io.files.get(c.path)!.indexOf('# Mock lesson')), text.slice(text.indexOf('# Mock lesson')));
  assert.deepEqual((await c.store.load(c.session.id))!.state.dialog?.next, before.dialog?.next);
  await restart.submit(c.session.id);
  const state = (await c.store.load(c.session.id))!.state;
  assert.equal(state.turnId, before.dialog?.next?.turnId); assert.match(state.attempt!.snapshot.responseText, /UNSAVED next response/);
  assert.equal((c.io.files.get(c.path)!.match(/### Tutor reply 1/g) ?? []).length, 1);
});

test('dialog cancellation and errors retain incomplete drafts and resume inserts one reply and one next question', async () => {
  for (const mode of ['cancel', 'error'] as const) {
    const hook = { cancel: () => {} };
    const c = await dialog('language', mode === 'error' ? new MockProvider({ failAfterChunks: 1 }) : new MockProvider(),
      text => { if (mode === 'cancel' && text === 'Tutor is replying…') hook.cancel(); });
    hook.cancel = () => c.service.cancel(c.session.id); c.answer(1, 'An answer.\n');
    if (mode === 'error') await assert.rejects(c.service.submit(c.session.id)); else await c.service.submit(c.session.id);
    const snapshot = (await c.store.load(c.session.id))!.state.attempt!.snapshot;
    assert.ok(!c.io.files.get(c.path)!.includes('### Tutor reply 1'));
    await new LessonService(c.store, c.ledger, c.repo).resume(c.session.id);
    assert.equal((await c.store.load(c.session.id))!.state.attempt?.snapshot.id, snapshot.id);
    assert.equal((c.io.files.get(c.path)!.match(/### Tutor 2/g) ?? []).length, 1);
  }
});

test('dialog headings are safe boundaries, with a finite eight-response lesson and no automatic completion', async () => {
  const c = await dialog(); c.answer(1, 'Answer.\n');
  const original = c.io.files.get(c.path)!;
  c.io.files.set(c.path, original.replace('### You 1', '### Renamed answer'));
  await assert.rejects(c.service.submit(c.session.id), /heading/);
  assert.equal((await c.store.load(c.session.id))!.state.attemptCount, 0);
  c.io.files.set(c.path, original);
  for (let turn = 1; turn <= 8; turn++) {
    if (turn > 1) c.answer(turn, `Answer ${turn}.\n`);
    await c.service.submit(c.session.id);
  }
  const state = (await c.store.load(c.session.id))!.state;
  assert.equal(state.status, 'active'); assert.equal(state.attemptCount, 8); assert.equal(state.dialog?.next, undefined);
  assert.ok(!c.io.files.get(c.path)!.includes('### You 9'));
  await c.service.lifecycle(c.session.id, 'completed');
});

test('CRLF Markdown and earlier-answer edit/revert are preserved without losing invalidation during a later reply', async () => {
  const hook = { run: () => {} }, c = await dialog('statistics', new MockProvider(), text => { if (text === 'Tutor is replying…') hook.run(); });
  c.answer(1, 'First answer with $x^2$.\n'); await c.service.submit(c.session.id);
  const firstId = (await c.store.load(c.session.id))!.state.attempt!.snapshot.id;
  c.answer(2, 'Second answer.\n');
  const baseline = c.io.files.get(c.path)!, queued: Promise<void>[] = [];
  hook.run = () => {
    hook.run = () => {};
    queued.push(c.service.audit(c.session.id, baseline.replace('First answer with', 'Edited answer with')));
    queued.push(c.service.audit(c.session.id, baseline));
  };
  await c.service.submit(c.session.id); await Promise.all(queued);
  const invalidations = (await c.ledger.exportSession(c.session.id)).flatMap(p => p.events).filter(e => e.kind === 'response.invalidated');
  assert.equal(invalidations.length, 1); assert.equal(invalidations[0]?.snapshotId, firstId);
  const windows = await dialog();
  windows.io.files.set(windows.path, windows.io.files.get(windows.path)!.replace(/\n/g, '\r\n').replace('### You 1\r\n\r\n', '### You 1\r\n  Answer α  \r\n'));
  const input = readLesson(windows.io.files.get(windows.path)!, (await windows.store.load(windows.session.id))!.state);
  await windows.service.submit(windows.session.id);
  assert.equal((await windows.store.load(windows.session.id))!.state.attempt?.snapshot.responseText, input.responseText);
  assert.ok(windows.io.files.get(windows.path)!.includes('### Tutor reply 1\r\n'));
});
