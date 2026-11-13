import assert from 'node:assert/strict';
import { CatalogIndex, CatalogRepository } from '../../src/core/catalog';
import type { NoteIO } from '../../src/core/catalog';
import { hash, newId, textHash } from '../../src/core/canonical';
import { LessonService } from '../../src/core/lessons';
import { readLesson } from '../../src/core/lesson-note';
import { subscriptionContextSchema } from '../../src/core/subscription-context';
import { LessonStore } from '../../src/storage/lessons';
import { EvidenceLedger } from '../../src/storage/ledger';
import type { RecordIO } from '../../src/storage/io';
import { examples, exampleSession } from '../../src/domain-packs/examples';
import { FixtureSubscriptionLessons } from '../../tests/support/subscription-lesson';
import { responseEvents, responseSse, streamResponse } from '../../tests/support/subscription-responses';
import { noteIO } from '../phase2/acceptance-run';

type IO = RecordIO & NoteIO;
/** Run only in a fresh, marker-guarded fixture root. This uses the actual v3
 * lesson/ledger/file adapters and strict SSE parser, with an in-memory HTTP stub.
 * Authentication, protected stores and real network/provider calls are absent. */
export async function exerciseDirectLessons(io: IO, root: string) {
  const index = new CatalogIndex(), repo = new CatalogRepository(noteIO(io, root), index, root);
  for (const note of examples()) await repo.create(note.entity, note.body);
  const writer = newId(), owner = hash(root);
  let ledger = new EvidenceLedger(io, root, writer, owner);
  await ledger.initialize();
  const store = new LessonStore(io, root), provider = new FixtureSubscriptionLessons(root);
  let service = new LessonService(store, ledger, repo, undefined, undefined, undefined, provider);
  const checks: { name: string; passed: true }[] = [];
  const pass = (name: string) => checks.push({ name, passed: true });
  const start = async () => {
    const session = exampleSession('statistics');
    const path = await service.start(session, 'statistics', 'dialog', { provider: 'subscription',
      selection: { definitionIds: [session.domainId], excerpts: [] } });
    await io.process(path, text => text.replace('### You 1\n\n', '### You 1\nExact generated α🙂 response.\n') + '\nPreserve this generated authored paragraph.\n');
    return { session, path };
  };
  const first = await start(), input = readLesson(await io.read(first.path), (await store.load(first.session.id))!.state);
  provider.beforeSend = async () => {
    const state = (await store.load(first.session.id))!.state;
    assert.equal(state.schemaVersion, 3); if (state.schemaVersion !== 3) throw new Error();
    const attempt = state.attempt!; assert.equal(attempt.status, 'streaming');
    assert.deepEqual(await ledger.getSnapshot(attempt.snapshot.id), attempt.snapshot);
    assert.deepEqual(await ledger.getEvent(attempt.submittedEvent.id), attempt.submittedEvent);
    subscriptionContextSchema.parse(state.request); assert.equal(state.request!.manifest.requestHash, textHash(state.request!.request.body));
  };
  await service.submit(first.session.id);
  let saved = (await store.load(first.session.id))!.state; if (saved.schemaVersion !== 3) throw new Error();
  assert.equal(saved.attempt!.snapshot.responseText, input.responseText);
  assert.equal(provider.sent[0], saved.request!.request.body); assert.equal(saved.attempt!.status, 'inserted');
  pass('v3 snapshot, evidence, intent and exact v2 wire hash persisted before synthetic HTTP');
  const calls = provider.sent.length; await service.submit(first.session.id); assert.equal(provider.sent.length, calls);
  pass('duplicate submission sends nothing');

  provider.beforeSend = async () => {};
  await io.process(first.path, text => text.replace('### You 2\n\n', '### You 2\nGenerated second response.\n'));
  provider.response = () => streamResponse(responseSse(responseEvents('INVALID GENERATED OUTPUT')));
  await assert.rejects(service.submit(first.session.id), /subscription_/);
  saved = (await store.load(first.session.id))!.state; if (saved.schemaVersion !== 3) throw new Error();
  assert.equal(saved.attempt!.status, 'error'); assert.equal(saved.attempt!.draft, 'INVALID GENERATED OUTPUT');
  assert.ok(!(await io.read(first.path)).includes('INVALID GENERATED OUTPUT'));
  const recent = JSON.parse(JSON.parse(saved.request!.request.body).input[0].content).recent;
  assert.equal(recent.length, 1); assert.equal(saved.dialog!.turn, 2);
  pass('bounded prior turn included; invalid SSE output retained only as an incomplete draft');

  await ledger.settled();
  const restartLedger = new EvidenceLedger(io, root, writer, owner); await restartLedger.initialize();
  service.stop(); await service.settled();
  ledger = restartLedger; service = new LessonService(store, ledger, repo, undefined, undefined, undefined, provider);
  const restarted = new LessonService(new LessonStore(io, root), restartLedger, repo);
  const beforeRestart = provider.sent.length;
  await restarted.reopen(first.session.id); await assert.rejects(restarted.resume(first.session.id), /delivery may be uncertain/);
  await assert.rejects(restarted.submit(first.session.id), /delivery may be uncertain/);
  assert.equal(provider.sent.length, beforeRestart);
  pass('new service/store/ledger refuses uncertain resend without any provider');

  provider.response = () => streamResponse();
  const explicit = new LessonService(store, restartLedger, repo, undefined, undefined, undefined, provider);
  await explicit.submit(first.session.id, undefined, true);
  const retried = (await store.load(first.session.id))!.state;
  assert.equal(retried.attemptCount, 3); assert.equal(retried.attempt?.status, 'inserted');
  assert.equal(retried.attempt!.snapshot.previousSnapshotId, saved.attempt!.snapshot.id);
  assert.ok((await io.read(first.path)).endsWith('Preserve this generated authored paragraph.\n'));
  pass('only explicit new attempt sends again; previous snapshot and authored paragraph retained');

  const cancel = await start(), raw = JSON.stringify({ replyMarkdown: 'x'.repeat(1500), nextQuestion: null });
  provider.response = () => streamResponse(responseSse(responseEvents(raw)));
  const originalWrite = io.write.bind(io); let cancelledIntent = '';
  io.write = async (path, text) => {
    if (!cancelledIntent && path.includes('/Intent/') && text.includes('"status":"streaming"') && text.includes('x'.repeat(100))) {
      cancelledIntent = path; service.cancel(cancel.session.id);
      // Force the transport cancellation to race an owned filesystem write.
      await new Promise(resolve => setTimeout(resolve, 15));
    }
    await originalWrite(path, text);
  };
  try { await service.submit(cancel.session.id); } finally { io.write = originalWrite; }
  assert.ok(cancelledIntent); assert.ok(await io.stat(cancelledIntent));
  assert.equal(await io.stat(cancelledIntent.replace('/Intent/', '/State/')), undefined);
  const cancelled = (await store.load(cancel.session.id))!.state;
  assert.equal(cancelled.attempt!.status, 'cancelled'); assert.equal(cancelled.attempt!.draft, raw);
  assert.ok(!(await io.read(cancel.path)).includes('### Tutor reply 1'));
  await assert.rejects(restarted.resume(cancel.session.id), /delivery may be uncertain/);
  pass('cancelled in-flight Intent is recoverable; no late final copy, output promotion, insertion or resend');

  provider.response = () => streamResponse();
  const recovery = await start(); let failed = false;
  io.write = async (path, text) => {
    if (!failed && path.includes('/Intent/') && text.includes('"status":"inserted"')) { failed = true; throw new Error('Generated fixture write failure'); }
    await originalWrite(path, text);
  };
  try { await assert.rejects(service.submit(recovery.session.id), /subscription_lesson_failed/); }
  finally { io.write = originalWrite; }
  assert.ok(failed);
  await io.process(recovery.path, text => text.replace('### You 2\n\n', '### You 2\nPreserve next generated answer.\n'));
  const beforeRecovery = provider.sent.length; await restarted.resume(recovery.session.id);
  assert.equal(provider.sent.length, beforeRecovery);
  assert.equal((await store.load(recovery.session.id))!.state.attempt!.status, 'inserted');
  const text = await io.read(recovery.path);
  assert.equal((text.match(/### Tutor reply 1/g) ?? []).length, 1); assert.ok(text.includes('Preserve next generated answer.'));
  pass('validated insertion recovers offline exactly once after an injected storage fault');
  service.stop(); explicit.stop(); restarted.stop(); provider.disconnect();
  await Promise.all([service.settled(), explicit.settled(), restarted.settled(), ledger.settled(), restartLedger.settled()]);
  return { passed: checks.length === 7, checks, syntheticRequests: provider.sent.length, modelRequests: 0, authenticationRequests: 0,
    evidence: 'Synthetic direct Responses/SSE with actual local v3 lesson files. No browser, credentials, network, real model, Obsidian editor, token renewal or live eligibility attestation.' };
}
