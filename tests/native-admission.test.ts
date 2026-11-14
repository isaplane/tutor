import assert from 'node:assert/strict';
import { test } from 'node:test';
import { newId } from '../src/core/canonical';
import { prepareSubscriptionRequest } from '../src/core/subscription-request';
import { NativeSubscriptionAdmission } from '../src/providers/subscription-native-admission';
import { SubscriptionResponseClient, SUBSCRIPTION_RESPONSES_ENDPOINT } from '../src/providers/subscription-responses';
import { streamResponse } from './support/subscription-responses';

const selection = () => ({ registration: newId(), model: 'fixture-model', ready: true, reviewed: true });
const request = () => prepareSubscriptionRequest('fixture-model', JSON.stringify({ question: 'Generated', answer: 'Generated', definitions: [], excerpts: [], recent: [] }));

test('normal native admission requires Windows and explicit ready reviewed selection before provider access', () => {
  const selected = selection(); let opened = 0;
  const native = new NativeSubscriptionAdmission(() => selected, () => true);
  assert.throws(() => new NativeSubscriptionAdmission(() => selected, () => false).assertReady(), /native_selection_required/);
  const provider = native.wrap({ identity: () => { opened++; throw new Error('unexpected identity'); }, open: () => { opened++; throw new Error('unexpected open'); } }, async () => {});
  for (const key of ['ready', 'reviewed'] as const) {
    selected[key] = false; assert.throws(() => provider.identity(newId()), /native_selection_required/); selected[key] = true;
  }
  for (const key of ['registration', 'model'] as const) {
    const original = selected[key]; selected[key] = ''; assert.throws(() => native.assertReady(), /native_selection_required/); selected[key] = original;
  }
  assert.equal(opened, 0); native.assertReady();
});

test('native HTTP admits only one exact owned body after checkpoint; failures and selection changes send nothing', async () => {
  for (const outcome of ['success', 'checkpoint_failure', 'selection_change', 'revoked'] as const) {
    const selected = selection(), native = new NativeSubscriptionAdmission(() => selected, () => true), id = newId();
    let calls = 0, entered!: () => void, release!: () => void;
    const started = new Promise<void>(resolve => { entered = resolve; }), checkpoint = new Promise<void>(resolve => { release = resolve; });
    const fetcher = native.fetch(async () => { calls++; return streamResponse(); });
    const client = new SubscriptionResponseClient(fetcher, native);
    const provider = native.wrap({ identity: () => ({ id: 'subscription', modelId: selected.model, binding: 'a'.repeat(64), transport: 'subscription.responses.v1' }),
      open: (_id, _identity, signal) => ({ signal, close() {}, assertActive() {}, respond: (payload, delta) => client.respond(payload, 'generated', signal, delta) }) },
    async () => { entered(); await checkpoint; if (outcome === 'checkpoint_failure') throw new Error('checkpoint refused'); });
    const payload = request(), owner = new AbortController(), run = provider.open(id, provider.identity(id), owner.signal);
    assert.throws(() => provider.open(newId(), provider.identity(id), owner.signal), /request_in_progress/);
    const operation = run.respond(payload, async () => {}), rejection = outcome === 'success' ? undefined : assert.rejects(operation);
    await started;
    for (const body of [payload.body, payload.body + ' ']) await assert.rejects(fetcher(SUBSCRIPTION_RESPONSES_ENDPOINT,
      { method: 'POST', body, signal: owner.signal }), /native_request_refused/);
    assert.equal(calls, 0);
    if (outcome === 'selection_change') selected.registration = newId();
    if (outcome === 'revoked') native.close();
    release(); if (rejection) await rejection; else await operation;
    assert.equal(calls, outcome === 'success' ? 1 : 0);
    await assert.rejects(run.respond(payload, async () => {}));
    await assert.rejects(fetcher(SUBSCRIPTION_RESPONSES_ENDPOINT, { method: 'POST', body: payload.body, signal: owner.signal }));
    run.close(); native.close();
  }
});

test('native revocation aborts owned HTTP, discards a late body and cannot revive a run after reconnect', async () => {
  const selected = selection(), native = new NativeSubscriptionAdmission(() => selected, () => true), id = newId();
  let entered!: () => void, release!: (response: Response) => void, cleaned = false;
  const started = new Promise<void>(resolve => { entered = resolve; });
  const client = new SubscriptionResponseClient(native.fetch(async () => { entered(); return new Promise(resolve => { release = resolve; }); }), native);
  const provider = native.wrap({ identity: () => ({ id: 'subscription', modelId: selected.model, binding: 'a'.repeat(64), transport: 'subscription.responses.v1' }),
    open: (_id, _identity, signal) => ({ signal, close() {}, assertActive() {}, respond: (payload, delta) => client.respond(payload, 'generated', signal, delta) }) }, async () => {});
  const run = provider.open(id, provider.identity(id), new AbortController().signal);
  const operation = run.respond(request(), async () => { assert.fail('Late output'); }); await started;
  native.close(); await assert.rejects(operation, /subscription_cancelled/);
  release(new Response(new ReadableStream({ cancel() { cleaned = true; } })));
  await new Promise(resolve => setImmediate(resolve)); assert.equal(cleaned, true);
  native.assertReady(); assert.throws(run.assertActive, /subscription_cancelled/); run.close();
  const next = provider.open(id, provider.identity(id), new AbortController().signal); next.assertActive(); next.close();
});
