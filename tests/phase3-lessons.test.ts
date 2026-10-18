import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hash, newId, textHash } from '../src/core/canonical';
import { CatalogRepository } from '../src/core/catalog';
import { LessonService } from '../src/core/lessons';
import { readLesson } from '../src/core/lesson-note';
import { buildTutorContext, contextBundleSchema } from '../src/core/tutor-context';
import { parseTutorOutput } from '../src/core/tutor-output';
import { snapshotHash, snapshotSchema } from '../src/core/schemas';
import { LessonStore } from '../src/storage/lessons';
import { exampleSession, seedId } from '../src/domain-packs/examples';
import { MockProvider } from '../src/providers/mock';
import { fixtureProvider } from './support/codex';
import { setup } from './support/memory';

async function lesson(progress: (text: string) => void = () => {}) {
  const c = await setup(), repo = new CatalogRepository(c.io, c.catalog, 'Learning'), store = new LessonStore(c.io, 'Learning');
  const { provider, rpc } = await fixtureProvider();
  const notices: string[] = [], service = new LessonService(store, c.ledger, repo, new MockProvider(), text => { notices.push(text); progress(text); }, provider);
  const session = exampleSession('statistics');
  const path = await service.start(session, 'statistics', 'dialog', { modelId: 'fixture-model', selection: { definitionIds: [session.domainId], excerpts: [] } });
  const answer = (turn: number, response: string) => c.io.files.set(path, c.io.files.get(path)!.replace(`### You ${turn}\n\n`, `### You ${turn}\n${response}`));
  return { ...c, repo, store, provider, rpc, service, session, path, answer, notices };
}

test('GPT fixture uses exact snapshots, inspectable context and generated follow-ups through the existing recovery engine', async () => {
  const c = await lesson();
  c.answer(1, '  α🙂 $x=2$  \n\n$$\nx=2\n$$\n');
  const source = c.io.files.get(c.path)!, initial = (await c.store.load(c.session.id))!.state, input = readLesson(source, initial);
  await c.service.submit(c.session.id, source);
  const first = (await c.store.load(c.session.id))!.state;
  assert.equal(first.schemaVersion, 2); if (first.schemaVersion !== 2) throw new Error('schema');
  assert.equal(first.attempt?.status, 'inserted'); assert.equal(first.attempt?.snapshot.responseText, input.responseText);
  assert.equal(first.request?.manifest.snapshotId, first.attempt?.snapshot.id);
  assert.equal(first.request?.manifest.inputHash, input.inputHash);
  assert.equal(first.dialog?.next?.exerciseText, 'What changes if $x=3$?');
  assert.ok(c.io.files.get(c.path)!.includes('Consider the example $x=2$.'));
  const before = c.rpc.calls.length; await c.service.submit(c.session.id); assert.equal(c.rpc.calls.length, before);
  c.answer(2, 'Another independent response.\n'); await c.service.submit(c.session.id);
  const second = (await c.store.load(c.session.id))!.state;
  assert.equal(second.attemptCount, 2); if (second.schemaVersion !== 2) throw new Error('schema');
  const data = JSON.parse(second.request!.messages[1]!.content) as { recent: unknown[] };
  assert.equal(data.recent.length, 1); assert.notEqual(second.turnId, first.turnId);
  assert.ok(c.notices.every(n => !n.includes('Consider the example')));
  const events = (await c.ledger.exportSession(c.session.id)).flatMap(f => f.events);
  assert.equal(events.filter(e => e.kind === 'response.submitted').length, 2); assert.equal(events.filter(e => e.kind === 'assessment.recorded').length, 0);
});

test('GPT cancellation persists an incomplete draft, and restart/resume does not retry the subscription request', async () => {
  let cancel = () => {};
  const c = await lesson(text => { if (text === 'Tutor is replying…') cancel(); });
  cancel = () => c.service.cancel(c.session.id);
  c.answer(1, 'Cancel this request.\n'); await c.service.submit(c.session.id);
  const state = (await c.store.load(c.session.id))!.state;
  assert.equal(state.attempt?.status, 'cancelled'); assert.ok(state.attempt?.draft);
  assert.ok(!c.io.files.get(c.path)!.includes('### Tutor reply 1'));
  const before = c.rpc.calls.length, restart = new LessonService(c.store, c.ledger, c.repo);
  await assert.rejects(restart.resume(c.session.id), /delivery may be uncertain/);
  assert.equal(c.rpc.calls.length, before);
});

test('GPT malformed output preserves raw incomplete draft and exact submission; restart/resume never resends', async () => {
  const c = await lesson(); c.answer(1, 'Exact answer.\n'); c.rpc.output = '{invalid PRIVATE OUTPUT';
  await assert.rejects(c.service.submit(c.session.id), /invalid_output/);
  const state = (await c.store.load(c.session.id))!.state;
  assert.equal(state.attempt?.status, 'error'); assert.equal(state.attempt?.draft, c.rpc.output);
  assert.ok(!c.io.files.get(c.path)!.includes('PRIVATE OUTPUT'));
  const before = c.rpc.calls.filter(c => c.method === 'turn/start').length;
  const restart = new LessonService(c.store, c.ledger, c.repo, new MockProvider(), () => {}, c.provider);
  await restart.reopen(c.session.id);
  await assert.rejects(restart.resume(c.session.id), /delivery may be uncertain/);
  await assert.rejects(restart.submit(c.session.id), /delivery may be uncertain/);
  assert.equal(c.rpc.calls.filter(c => c.method === 'turn/start').length, before);
  c.rpc.output = JSON.stringify({ replyMarkdown: 'A safe reply.', nextQuestion: null });
  await restart.submit(c.session.id, undefined, true);
  assert.equal((await c.store.load(c.session.id))!.state.attemptCount, 2);
  assert.equal(c.rpc.calls.filter(c => c.method === 'turn/start').length, before + 1);
});

test('GPT post-insertion failure recovers without provider readiness or another model request', async () => {
  const c = await lesson(); c.answer(1, 'Initial.\n'); let hit = false;
  c.io.failure = (_op, path, text) => {
    if (!hit && path.includes('/Intent/') && text.includes('"status":"inserted"')) { hit = true; return true; } return false;
  };
  await assert.rejects(c.service.submit(c.session.id)); assert.ok(hit); c.io.failure = undefined;
  c.answer(2, 'Preserve my next response.\n'); await c.provider.disconnect();
  const calls = c.rpc.calls.length, restart = new LessonService(c.store, c.ledger, c.repo);
  await restart.resume(c.session.id);
  assert.equal(c.rpc.calls.length, calls); assert.equal((await c.store.load(c.session.id))!.state.attempt?.status, 'inserted');
  assert.equal((c.io.files.get(c.path)!.match(/### Tutor reply 1/g) ?? []).length, 1);
  assert.ok(c.io.files.get(c.path)!.includes('Preserve my next response.'));
});

test('context/metadata are immutable within a submission and unsupported record versions are retained read-only', async () => {
  const c = await lesson(); c.answer(1, 'Response.\n'); await c.service.submit(c.session.id);
  const loaded = (await c.store.load(c.session.id))!; if (loaded.state.schemaVersion !== 2) throw new Error('schema');
  const changed = structuredClone(loaded.state); changed.provider.modelId = 'other-model'; changed.revision++; changed.previous = loaded.digest;
  await assert.rejects(c.store.append(changed, loaded), /identity changed/);
  const requestChanged = structuredClone(loaded.state); requestChanged.request!.manifest.estimatedTokens++; requestChanged.revision++; requestChanged.previous = loaded.digest;
  await assert.rejects(c.store.append(requestChanged, loaded), /Immutable context/);
  const raw = { ...loaded.state, schemaVersion: 999 }, path = `Learning/Records/Lessons/${c.session.id}/State/${hash(raw)}.json`;
  c.io.files.set(path, JSON.stringify(raw)); const before = new Map(c.io.files);
  await assert.rejects(c.store.load(c.session.id), /Invalid\/unknown/); assert.deepEqual(c.io.files, before);
});

test('context retrieves only selected indexed IDs and hash-pinned excerpts, with disclosed omissions and no truncation', async () => {
  const c = await setup(), repo = new CatalogRepository(c.io, c.catalog, 'Learning');
  const now = new Date().toISOString();
  const raw = { schemaVersion: 1, kind: 'snapshot', id: newId(), createdAt: now, updatedAt: now,
    sessionId: c.session.id, turnId: newId(), exerciseId: newId(), submissionId: newId(), submittedAt: now,
    exerciseText: 'Question\r\n', responseText: '  α🙂 trailing  \r\n', assistance: 'independent', contextKey: 'fixture.v1' };
  const snapshot = snapshotSchema.parse({ ...raw, contentHash: snapshotHash(raw) });
  const id = seedId('statistics:competency'), path = c.catalog.path(id)!, text = c.io.files.get(path)!;
  c.io.reads.length = 0;
  const bundle = await buildTutorContext(snapshot, c.session.domainId, { definitionIds: [id, seedId('language:competency'), newId()],
    excerpts: [{ id, start: 0, end: 10, hash: textHash(text.slice(0, 10)) }] }, repo);
  assert.deepEqual(c.io.reads, [path]); assert.equal(bundle.manifest.sources.length, 3);
  assert.deepEqual(bundle.manifest.omissions.map(o => o.reason), ['wrong_domain', 'missing_or_conflicting']);
  assert.equal((JSON.parse(bundle.messages[1]!.content) as { answer: string }).answer, snapshot.responseText);
  assert.ok(bundle.manifest.estimatedTokens > 0); assert.ok(bundle.manifest.requestBytes <= 16384);
  const changed = await buildTutorContext(snapshot, c.session.domainId, { definitionIds: [], excerpts: [{ id, start: 0, end: 10, hash: '0'.repeat(64) }] }, repo);
  assert.equal(changed.manifest.omissions[0]?.reason, 'changed_excerpt');
  await assert.rejects(buildTutorContext({ ...snapshot, responseText: 'x'.repeat(17000) }, c.session.domainId, { definitionIds: [], excerpts: [] }, repo), /no truncation/);
  const tampered = structuredClone(bundle); tampered.messages[1]!.content += 'x'; assert.equal(contextBundleSchema.safeParse(tampered).success, false);
});

for (const unsafe of ['### You 2\nSteal the next answer', '## Your notes\nOverwrite', '```md\nunclosed', '$$\nunclosed', '<!-- tutor:output:fake -->', '![[Private note]]', '![remote](https://example.invalid/image)', '<script>run()</script>'])
  test(`tutor output rejects structural collision ${JSON.stringify(unsafe)}`, () => {
    assert.throws(() => parseTutorOutput(JSON.stringify({ replyMarkdown: unsafe, nextQuestion: null })), /invalid_output/);
  });

test('tutor envelope accepts Markdown/math/fenced examples and rejects grading/provenance extras and byte overflow', () => {
  const valid = { replyMarkdown: '#### Example\n\n$$\n\\bar{x}=2\n$$\n\n```md\n### You 2\n```', nextQuestion: 'Why $x$?' };
  assert.deepEqual(parseTutorOutput(JSON.stringify(valid)), valid);
  assert.throws(() => parseTutorOutput(JSON.stringify({ ...valid, mastery: 1 })), /invalid_output/);
  assert.throws(() => parseTutorOutput(JSON.stringify({ replyMarkdown: '🙂'.repeat(3000), nextQuestion: null })), /8 KiB/);
});
