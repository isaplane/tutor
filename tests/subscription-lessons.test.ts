import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bytes, canonical, hash, newId, textHash } from '../src/core/canonical';
import { CatalogRepository } from '../src/core/catalog';
import { LessonService } from '../src/core/lessons';
import { readLesson } from '../src/core/lesson-note';
import { lessonStateSchema } from '../src/core/lesson-state';
import { buildSubscriptionContext, subscriptionContextSchema } from '../src/core/subscription-context';
import { TUTOR_INSTRUCTIONS } from '../src/core/tutor-context';
import { LessonStore } from '../src/storage/lessons';
import { exampleSession, seedId } from '../src/domain-packs/examples';
import { setup } from './support/memory';
import { RESPONSE_TEXT, responseEvents, responseSse, streamResponse } from './support/subscription-responses';
import { FixtureSubscriptionLessons } from './support/subscription-lesson';
import FoundationPlugin from '../src/main';
import { AppStub, Plugin as PluginStub } from './support/obsidian';
import { VAULT_MARKER, VAULT_MARKER_TEXT } from '../src/obsidian/disposable';

async function fixture() {
  const c = await setup(), repo = new CatalogRepository(c.io, c.catalog, 'Learning'), store = new LessonStore(c.io, 'Learning');
  const provider = new FixtureSubscriptionLessons(newId()), sent = provider.sent, notices: string[] = [];
  const service = new LessonService(store, c.ledger, repo, undefined, text => notices.push(text), undefined, provider);
  const session = exampleSession('statistics');
  const path = await service.start(session, 'statistics', 'dialog', { provider: 'subscription',
    selection: { definitionIds: [session.domainId], excerpts: [] } });
  const answer = (turn: number, value: string) => {
    const expression = new RegExp(`(### You ${turn}\\r?\\n)\\r?\\n`), text = c.io.files.get(path)!;
    assert.match(text, expression); c.io.files.set(path, text.replace(expression, (_match, heading: string) => heading + value));
  };
  return { ...c, repo, store, service, session, path, answer, sent, notices, provider,
    response: (value: typeof provider.response) => { provider.response = value; }, beforeSend: (value: typeof provider.beforeSend) => { provider.beforeSend = value; },
    afterResponse: (value: typeof provider.afterResponse) => { provider.afterResponse = value; }, disconnect: () => provider.disconnect() };
}

test('direct lessons persist exact unsaved snapshot/intent/wire bytes before SSE and use bounded prior turns without duplicate sends', async () => {
  const c = await fixture(); c.answer(1, '  α🙂 $x=2$\r\n');
  const replyMarkdown = 'Feedback α🙂. Both means are $1$.\n\n$$\n\\frac{0+2}{2}=1,\\qquad \\frac{1+1}{2}=1.\n$$',
    nextQuestion = 'What is $\\frac{2+2}{2}$?';
  c.response(() => streamResponse(responseSse(responseEvents(JSON.stringify({ replyMarkdown, nextQuestion })))));
  const source = c.io.files.get(c.path)!, initial = (await c.store.load(c.session.id))!.state;
  const input = readLesson(source, initial);
  // Saved source differs: caller's immediate editor capture remains authoritative.
  c.io.files.set(c.path, source.replace('  α🙂 $x=2$', 'Different saved text'));
  c.beforeSend(async () => {
    const state = (await c.store.load(c.session.id))!.state;
    assert.equal(state.schemaVersion, 3); if (state.schemaVersion !== 3) throw new Error();
    assert.equal(state.attempt?.status, 'streaming');
    assert.ok(await c.ledger.getSnapshot(state.attempt!.snapshot.id));
    assert.ok(await c.ledger.getEvent(state.attempt!.submittedEvent.id));
    assert.equal(state.request!.request.requestHash, textHash(state.request!.request.body));
    // Simulates the live editor read used by insertion.
    c.io.files.set(c.path, source);
  });
  await c.service.submit(c.session.id, source);
  const first = (await c.store.load(c.session.id))!.state; if (first.schemaVersion !== 3) throw new Error();
  assert.equal(first.attempt!.snapshot.responseText, input.responseText); assert.equal(first.attempt!.status, 'inserted');
  assert.equal(c.sent[0], first.request!.request.body); assert.equal(first.request!.manifest.version, 2);
  assert.equal(first.request!.manifest.requestBytes, bytes(c.sent[0]!));
  assert.equal(first.request!.manifest.binding, first.provider.binding);
  assert.equal(first.request!.manifest.promptVersion, 'tutor.v2');
  assert.match(JSON.parse(c.sent[0]!).instructions, /Obsidian: use \$\.\.\.\$ for inline math and \$\$ on separate lines for display math/);
  assert.equal(first.output!.replyMarkdown, replyMarkdown); assert.equal(first.output!.nextQuestion, nextQuestion);
  assert.ok(c.io.files.get(c.path)!.replace(/\r\n/g, '\n').includes(replyMarkdown)); assert.ok(c.io.files.get(c.path)!.includes(nextQuestion));
  await c.service.submit(c.session.id); assert.equal(c.sent.length, 1);
  c.beforeSend(async () => {}); c.answer(2, 'Second response.\n'); await c.service.submit(c.session.id);
  const second = (await c.store.load(c.session.id))!.state; if (second.schemaVersion !== 3) throw new Error();
  assert.equal(second.attemptCount, 2); assert.notEqual(first.turnId, second.turnId);
  const selected = JSON.parse(JSON.parse(c.sent[1]!).input[0].content);
  assert.equal(selected.recent.length, 1); assert.equal(selected.recent[0].reply, first.output!.replyMarkdown);
  assert.equal(c.notices.some(n => n.includes('Feedback')), false);
  const events = (await c.ledger.exportSession(c.session.id)).flatMap(f => f.events);
  assert.equal(events.filter(e => e.kind === 'response.submitted').length, 2);
  assert.equal(events.some(e => e.kind === 'assessment.recorded'), false);
});

test('saved v1 prompt histories remain byte-exact and recover without resend; a new turn uses v2', async () => {
  for (const outcome of ['inserted', 'error'] as const) {
    const c = await fixture(); c.answer(1, 'Generated historical answer.\n');
    if (outcome === 'error') {
      c.response(() => streamResponse(responseSse(responseEvents('Generated invalid output'))));
      await assert.rejects(c.service.submit(c.session.id), /subscription_/);
    } else await c.service.submit(c.session.id);
    // Seed a generated pre-upgrade history, including its exact v1 request and
    // content-addressed revision chain. No real lesson or provider is accessed.
    const history = await c.store.history(c.session.id), folder = `${c.store.folder}/${c.session.id}`;
    for (const path of await c.io.list(folder)) c.io.files.delete(path);
    let previous: string | null = null;
    for (const { state } of history) {
      assert.equal(state.schemaVersion, 3); if (state.schemaVersion !== 3) throw new Error();
      if (state.request) {
        const request = state.request.request, manifest = state.request.manifest;
        request.body = canonical({ ...JSON.parse(request.body), instructions: TUTOR_INSTRUCTIONS });
        request.requestHash = textHash(request.body); request.requestBytes = bytes(request.body);
        manifest.promptVersion = 'tutor.v1'; manifest.requestHash = request.requestHash;
        manifest.requestBytes = request.requestBytes; manifest.estimatedTokens = Math.ceil(request.requestBytes / 3);
      }
      state.previous = previous; const digest = hash(state);
      for (const kind of ['Intent', 'State']) c.io.files.set(`${folder}/${kind}/${digest}.json`, canonical(state));
      previous = digest;
    }
    const preserved = new Map(c.io.files), restarted = new LessonService(c.store, c.ledger, c.repo, undefined, undefined, undefined, c.provider);
    await restarted.reopen(c.session.id);
    if (outcome === 'error') {
      await assert.rejects(restarted.resume(c.session.id), /delivery may be uncertain/);
      await assert.rejects(restarted.submit(c.session.id), /delivery may be uncertain/);
    } else {
      await restarted.resume(c.session.id); await restarted.submit(c.session.id);
    }
    assert.equal(c.sent.length, 1);
    for (const [path, value] of preserved) {
      // Reopen synchronizes app-owned session timestamps, preserving the body.
      const content = (text: string) => path === c.path ? text.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, '') : text;
      assert.equal(content(c.io.files.get(path)!), content(value));
    }
    if (outcome === 'inserted') {
      c.answer(2, 'A new explicitly submitted answer.\n'); await restarted.submit(c.session.id);
      const current = (await c.store.load(c.session.id))!.state; if (current.schemaVersion !== 3) throw new Error();
      assert.equal(c.sent.length, 2); assert.equal(current.request!.manifest.promptVersion, 'tutor.v2');
      for (const [path, value] of preserved) if (path.startsWith(folder)) assert.equal(c.io.files.get(path), value);
    }
  }
});

test('direct invalid output keeps private raw draft and never resends on reopen/resume/duplicate submit', async () => {
  const c = await fixture(); c.answer(1, 'Exact response.\n');
  c.response(() => streamResponse(responseSse(responseEvents('INVALID PRIVATE GENERATED OUTPUT'))));
  await assert.rejects(c.service.submit(c.session.id), /subscription_/);
  const failed = (await c.store.load(c.session.id))!.state;
  assert.equal(failed.attempt?.status, 'error'); assert.equal(failed.attempt?.draft, 'INVALID PRIVATE GENERATED OUTPUT');
  assert.ok(!c.io.files.get(c.path)!.includes('PRIVATE GENERATED'));
  assert.ok(!failed.attempt!.error!.includes('PRIVATE'));
  const restart = new LessonService(c.store, c.ledger, c.repo, undefined, undefined, undefined, c.provider);
  await restart.reopen(c.session.id);
  await assert.rejects(restart.resume(c.session.id), /delivery may be uncertain/);
  await assert.rejects(restart.submit(c.session.id), /delivery may be uncertain/); assert.equal(c.sent.length, 1);
  c.response(() => streamResponse()); await restart.submit(c.session.id, undefined, true);
  const state = (await c.store.load(c.session.id))!.state;
  assert.equal(c.sent.length, 2); assert.equal(state.attemptCount, 2);
  assert.equal(state.attempt!.snapshot.previousSnapshotId, failed.attempt!.snapshot.id);
});

test('direct cancellation drains an in-flight intent write before recovery; no late State, promotion or insertion', async () => {
  const c = await fixture(); c.answer(1, 'Cancel during a durable checkpoint.\n');
  const raw = JSON.stringify({ replyMarkdown: 'x'.repeat(1500), nextQuestion: null });
  c.response(() => streamResponse(responseSse(responseEvents(raw))));
  const original = c.io.write.bind(c.io); let hit = false, cancelledIntent = '';
  c.io.write = async (path, text) => {
    if (!hit && path.includes('/Intent/') && text.includes('"status":"streaming"') && text.includes('x'.repeat(100))) {
      hit = true; cancelledIntent = path;
      c.service.cancel(c.session.id);
      await new Promise(resolve => setTimeout(resolve, 15));
    }
    await original(path, text);
  };
  await c.service.submit(c.session.id);
  assert.equal(hit, true); assert.ok(c.io.files.has(cancelledIntent));
  assert.ok(!c.io.files.has(cancelledIntent.replace('/Intent/', '/State/')));
  const state = (await c.store.load(c.session.id))!.state;
  assert.equal(state.attempt?.status, 'cancelled'); assert.equal(state.attempt?.draft, raw);
  assert.ok(!c.io.files.get(c.path)!.includes('### Tutor reply 1'));
  const before = c.sent.length, restart = new LessonService(c.store, c.ledger, c.repo);
  await assert.rejects(restart.resume(c.session.id), /delivery may be uncertain/); assert.equal(c.sent.length, before);
});

test('Disconnect after complete HTTP and before validation/insertion retains incomplete output without a late reply', async () => {
  const c = await fixture(); c.answer(1, 'Disconnect at completion.\n');
  c.afterResponse(async () => c.disconnect());
  await c.service.submit(c.session.id);
  const state = (await c.store.load(c.session.id))!.state;
  assert.equal(state.attempt?.status, 'cancelled'); assert.equal(state.attempt?.draft, RESPONSE_TEXT);
  assert.equal('output' in state, false); assert.ok(!c.io.files.get(c.path)!.includes('### Tutor reply 1'));
});

test('native Disconnect waits for a cancelled durable writer to drain and retain its draft', async () => {
  const c = await fixture(), app = new AppStub(c.io); c.io.files.set(VAULT_MARKER, VAULT_MARKER_TEXT);
  const plugin = new FoundationPlugin(app.asApp(), { id: 'adaptive-learning-foundation', name: 'Tutor', version: '0.3.4',
    minAppVersion: '1.11.4', author: 'test', description: 'fixture', isDesktopOnly: true });
  await plugin.onload(); plugin.lessons = c.service;
  c.answer(1, 'Cancel a pending file write.\n');
  c.response(() => streamResponse(responseSse(responseEvents(JSON.stringify({ replyMarkdown: 'x'.repeat(1500), nextQuestion: null })))));
  let entered!: () => void, release!: () => void, waiting = false;
  const started = new Promise<void>(resolve => { entered = resolve; }), blocked = new Promise<void>(resolve => { release = resolve; });
  const original = c.io.write.bind(c.io);
  c.io.write = async (path, text) => {
    if (!waiting && path.includes('/Intent/') && text.includes('"status":"streaming"') && text.includes('x'.repeat(100))) {
      waiting = true; entered(); await blocked;
    }
    await original(path, text);
  };
  try {
    const submission = c.service.submit(c.session.id); await started;
    let finished = false;
    const disconnect = plugin.subscriptionControl('disconnect').then(() => { finished = true; });
    await new Promise(resolve => setTimeout(resolve, 5)); assert.equal(finished, false);
    release(); await Promise.all([submission, disconnect]); assert.equal(finished, true);
    assert.equal((await c.store.load(c.session.id))!.state.attempt!.status, 'cancelled');
    assert.ok(!c.io.files.get(c.path)!.includes('### Tutor reply 1'));
  } finally { release(); (plugin as unknown as PluginStub).unload(); await plugin.settled(); }
});

test('direct validated insertion recovers offline after a post-insertion storage failure and preserves typed next text', async () => {
  const c = await fixture(); c.answer(1, 'Initial answer.\n'); let hit = false;
  c.io.failure = (_op, path, text) => {
    if (!hit && path.includes('/Intent/') && text.includes('"status":"inserted"')) { hit = true; return true; } return false;
  };
  await assert.rejects(c.service.submit(c.session.id), /subscription_lesson_failed/); assert.equal(hit, true);
  c.io.failure = undefined; c.answer(2, 'Preserve next answer.\n'); c.disconnect();
  const restart = new LessonService(c.store, c.ledger, c.repo);
  await restart.resume(c.session.id);
  assert.equal(c.sent.length, 1); assert.equal((await c.store.load(c.session.id))!.state.attempt?.status, 'inserted');
  assert.equal((c.io.files.get(c.path)!.match(/### Tutor reply 1/g) ?? []).length, 1);
  assert.ok(c.io.files.get(c.path)!.includes('Preserve next answer.'));
});

test('an edited target retains its old validated reply and only an explicit new attempt replaces the unused follow-up', async () => {
  const c = await fixture(); c.answer(1, 'Original submitted answer.\n');
  c.beforeSend(async () => {
    c.io.files.set(c.path, c.io.files.get(c.path)!.replace('Original submitted answer.', 'Revised while waiting.'));
  });
  await assert.rejects(c.service.submit(c.session.id), /subscription_lesson_failed/);
  const previous = (await c.store.load(c.session.id))!.state; if (previous.schemaVersion !== 3) throw new Error();
  assert.equal(previous.attempt!.status, 'conflict'); assert.ok(previous.attempt!.invalidationEvent);
  assert.equal(previous.output!.nextQuestion, 'Why?'); assert.ok(previous.dialog!.next);
  assert.ok(!c.io.files.get(c.path)!.includes('### Tutor reply 1'));
  await assert.rejects(c.service.resume(c.session.id), /Submitted answer was edited/); assert.equal(c.sent.length, 1);
  c.beforeSend(async () => {});
  c.response(() => streamResponse(responseSse(responseEvents(JSON.stringify({ replyMarkdown: 'Feedback on revision.', nextQuestion: 'A different next question?' })))));
  await c.service.submit(c.session.id, undefined, true);
  const state = (await c.store.load(c.session.id))!.state; if (state.schemaVersion !== 3) throw new Error();
  assert.equal(state.attempt!.status, 'inserted'); assert.equal(state.attemptCount, 2);
  assert.equal(state.attempt!.snapshot.previousSnapshotId, previous.attempt!.snapshot.id);
  assert.notEqual(state.dialog!.next!.turnId, previous.dialog!.next!.turnId);
  assert.equal(state.dialog!.next!.exerciseText, 'A different next question?');
  assert.ok((await c.store.history(c.session.id)).some(row => row.state.schemaVersion === 3 && hash(row.state.output ?? null) === hash(previous.output)));
});

test('direct manifests enforce snapshot, wire, model, source and local binding; schema transitions cannot retarget saved lessons', async () => {
  const c = await fixture(); c.answer(1, 'Exact response.\n'); await c.service.submit(c.session.id);
  const loaded = (await c.store.load(c.session.id))!; if (loaded.state.schemaVersion !== 3) throw new Error();
  const tamper = (mutate: (s: typeof loaded.state & { schemaVersion: 3 }) => void) => {
    const value = structuredClone(loaded.state); if (value.schemaVersion !== 3) throw new Error(); mutate(value);
    assert.equal(lessonStateSchema.safeParse(value).success, false);
  };
  tamper(s => { s.request!.manifest.binding = '0'.repeat(64); });
  tamper(s => { s.request!.manifest.sources[0]!.hash = '0'.repeat(64); });
  tamper(s => { s.request!.manifest.sources[0]!.revision = 'wrong'; });
  tamper(s => { s.request!.manifest.domainId = newId(); });
  tamper(s => { s.request!.request.body += ' '; });
  tamper(s => { s.request!.manifest.promptVersion = 'tutor.v1'; });
  tamper(s => { s.selection.definitionIds = []; });
  tamper(s => { delete s.output; s.attempt!.status = 'pending'; });
  const changed = structuredClone(loaded.state); changed.provider.binding = '0'.repeat(64); changed.request!.manifest.binding = changed.provider.binding;
  changed.previous = loaded.digest; changed.revision++;
  await assert.rejects(c.store.append(changed, loaded), /identity changed/);
  const unknown = { ...loaded.state, schemaVersion: 4 }, path = `Learning/Records/Lessons/${c.session.id}/State/${hash(unknown)}.json`;
  c.io.files.set(path, JSON.stringify(unknown)); const before = new Map(c.io.files);
  await assert.rejects(c.store.load(c.session.id), /Invalid\/unknown/); assert.deepEqual(c.io.files, before);
});

test('direct context measures the entire wire envelope and reads only explicit, pinned excerpts', async () => {
  const c = await fixture(); c.answer(1, 'Exact response.\r\n'); await c.service.submit(c.session.id);
  const state = (await c.store.load(c.session.id))!.state; if (state.schemaVersion !== 3) throw new Error();
  const snapshot = state.attempt!.snapshot, id = seedId('statistics:competency'), path = c.catalog.path(id)!, note = c.io.files.get(path)!;
  c.io.reads.length = 0;
  const context = await buildSubscriptionContext(snapshot, state.domainId, { definitionIds: [id, seedId('language:competency'), newId()],
    excerpts: [{ id, start: 0, end: 10, hash: textHash(note.slice(0, 10)) }] }, state.provider, c.repo);
  assert.deepEqual(c.io.reads, [path]); assert.deepEqual(context.manifest.omissions.map(o => o.reason), ['wrong_domain', 'missing_or_conflicting']);
  assert.equal(context.manifest.requestBytes, bytes(context.request.body));
  assert.equal(JSON.parse(JSON.parse(context.request.body).input[0].content).answer, snapshot.responseText);
  await assert.rejects(buildSubscriptionContext({ ...snapshot, responseText: '🙂'.repeat(5000) }, state.domainId,
    { definitionIds: [], excerpts: [] }, state.provider, c.repo), /no truncation/);
  const tampered = structuredClone(context); tampered.manifest.sources[1]!.hash = '0'.repeat(64);
  assert.equal(subscriptionContextSchema.safeParse(tampered).success, false);
});
