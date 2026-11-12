import assert from 'node:assert/strict';
import { test } from 'node:test';
import { OwnedOperation } from '../src/providers/owned-operation';
import { ProviderFailure } from '../src/providers/codex-rpc';

test('cancelling before the owned operation begins starts nothing', async () => {
  const operation = new OwnedOperation(); let calls = 0;
  const result = operation.run(async () => { calls++; });
  const rejected = assert.rejects(result, /cancelled/); await operation.cancel(); await rejected;
  assert.equal(calls, 0); assert.equal(operation.running, false);
});

test('owned cancellation waits for cleanup and refuses overlapping starts', async () => {
  const operation = new OwnedOperation(); let started!: () => void, finish!: () => void, signal: AbortSignal | undefined;
  const ready = new Promise<void>(resolve => { started = resolve; }), cleanup = new Promise<void>(resolve => { finish = resolve; });
  const result = operation.run(async value => { signal = value; started(); await cleanup; throw new ProviderFailure('cancelled'); });
  const rejected = assert.rejects(result, /cancelled/); await ready;
  let cancelled = false; const cancel = operation.cancel().then(() => { cancelled = true; });
  assert.ok(signal?.aborted); assert.equal(cancelled, false); assert.ok(operation.running);
  await assert.rejects(operation.run(async () => {}), /operation_in_progress/);
  finish(); await cancel; await rejected; assert.equal(cancelled, true);
  assert.equal(await operation.run(async () => 'next bounded check'), 'next bounded check');
});

test('unconfirmed cleanup is retained and prevents another owned operation', async () => {
  const operation = new OwnedOperation();
  await assert.rejects(operation.run(async () => { throw new ProviderFailure('cleanup_failed'); }), /cleanup_failed/);
  await assert.rejects(operation.cancel(), /cleanup_failed/);
  await assert.rejects(operation.run(async () => assert.fail('Must not launch again')), /cleanup_failed/);
});
