import assert from 'node:assert/strict';
import { test } from 'node:test';
import { randomUUID } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { NativeUnloadJournal, evaluateNativeUnload, nativeUnloadReportSchema } from '../src/obsidian/subscription-unload';
import type { NativeUnloadContext, NativeUnloadSnapshot } from '../src/obsidian/subscription-unload';
import { VAULT_MARKER, VAULT_MARKER_TEXT } from '../src/obsidian/disposable';
import { hash } from '../src/core/canonical';

// Synthetic Windows/runtime fields validate report rules; they are not desktop
// evidence. Production commands obtain the actual Electron/runtime metadata.
function fixture() {
  let raw: unknown, now = Date.parse('2026-11-14T01:00:00Z'), reads = 0, writes = 0;
  const storage = { read() { reads++; return raw; }, write(value: string) { writes++; raw = value; } };
  const context: NativeUnloadContext = { toolVersion: '0.3.7', platform: 'win32', nodeVersion: 'v20.18.2',
    electronVersion: '34.2.0', chromeVersion: '132.0.6834.196', vaultIdentity: 'a'.repeat(64), learningRoot: 'Learning', exactMarkerVerified: true };
  const current: NativeUnloadSnapshot = { pendingTasks: 0, auth: { instanceId: randomUUID(), busy: null, connected: false, selected: false,
    modelSelected: false, factoryStarts: 0, cleanupFailed: false, lastFailure: null, observations: [], droppedObservations: 0,
    modelRequests: 0, waitingForCallback: false, listenersOpened: 0, listenersClosed: 0, signInCheckpointWritten: false } };
  const before: NativeUnloadSnapshot = { pendingTasks: 1, auth: { ...current.auth, instanceId: randomUUID(), busy: 'sign_in',
    factoryStarts: 1, waitingForCallback: true, listenersOpened: 1 } };
  const after: NativeUnloadSnapshot = { pendingTasks: 0, auth: { ...before.auth, busy: null, waitingForCallback: false,
    listenersClosed: 1, lastFailure: 'oauth_cancelled', observations: [
      { action: 'sign_in', outcome: 'cancelled', code: 'oauth_cancelled' }, { action: 'disconnect', outcome: 'passed', code: null },
    ] } };
  const old = new NativeUnloadJournal(storage, () => now), restored = new NativeUnloadJournal(storage, () => now);
  return { context, current, before, after, old, restored, storage, counts: () => ({ reads, writes }),
    setRaw(value: unknown) { raw = value; }, step() { now++; },
    async complete() {
      old.prepare(context, before); now++; old.begin(before); now++; old.finish(after, null); now++;
      return restored.collect(context, () => current, 0);
    } };
}

test('unload receipts survive a new journal instance using only bounded redacted memory', async () => {
  const f = fixture();
  f.old.begin(f.current); f.old.finish(f.current, null); assert.deepEqual(f.counts(), { reads: 0, writes: 0 });
  const report = await f.complete(), result = evaluateNativeUnload(report);
  assert.equal(result.passed, true); assert.equal(Object.keys(result.checks).length, 11);
  assert.equal(f.counts().writes, 3); assert.equal(typeof f.storage.read(), 'string');
  const text = JSON.stringify(report);
  for (const privateKey of ['callbackUrl', 'accessToken', 'refreshToken', 'clientId', 'subject', 'registrationId']) assert.ok(!text.includes(privateKey));
  assert.ok(text.length < 16 * 1024); assert.equal(nativeUnloadReportSchema.safeParse({ ...report, token: 'PRIVATE' }).success, false);
});

test('unload evaluation refuses stale, unfinished, mismatched, resumed or unclosed lifecycle evidence', async () => {
  const report = await fixture().complete();
  const changes: ((value: typeof report) => void)[] = [
    value => { value.context.platform = 'linux'; },
    value => { value.context.vaultIdentity = 'b'.repeat(64); },
    value => { value.context.nodeVersion = 'v24.20.0'; },
    value => { value.observedAt = '2026-11-14T02:00:00Z'; },
    value => { value.observedAt = '2000-01-01T00:00:00Z'; },
    value => { value.receipt.cleanupFinishedAt = null; value.receipt.after = null; },
    value => { value.current.auth.instanceId = value.receipt.prepared.auth.instanceId; },
    value => { value.receipt.before!.auth.waitingForCallback = false; },
    value => { value.receipt.before!.auth.listenersOpened = 2; },
    value => { value.receipt.after!.auth.listenersClosed = 0; },
    value => { value.receipt.after!.auth.observations[0]!.outcome = 'passed'; },
    value => { value.receipt.after!.pendingTasks = 1; },
    value => { value.receipt.cleanupFailure = 'oauth_cleanup_failed'; },
    value => { value.receipt.after!.auth.signInCheckpointWritten = true; },
    value => { value.current.auth.factoryStarts = 1; },
    value => { value.current.auth.modelRequests = 1; },
  ];
  for (const change of changes) { const value = structuredClone(report); change(value); assert.equal(evaluateNativeUnload(value).passed, false); }
});

test('unload journal refuses premature preparation, private/missing data and reused pending receipts; waits remain bounded', async () => {
  const f = fixture();
  assert.throws(() => f.old.prepare(f.context, f.current), /pending_new_sign_in_required/);
  await assert.rejects(f.restored.collect(f.context, () => f.current, 0), /receipt_missing/);
  f.setRaw('{"credential":"PRIVATE"}');
  await assert.rejects(f.restored.collect(f.context, () => f.current, 0), /^Error: native_unload_report_refused$/);
  f.setRaw(undefined); f.old.prepare(f.context, f.before);
  assert.throws(() => f.restored.prepare(f.context, f.before), /previous_check_pending/);
  f.step(); f.old.begin(f.before);
  assert.equal(evaluateNativeUnload(await f.restored.collect(f.context, () => f.current, 0)).passed, false);
  const timer = setTimeout(() => { f.step(); f.old.finish(f.after, null); }, 5);
  try { assert.equal(evaluateNativeUnload(await f.restored.collect(f.context, () => f.current, 100)).passed, true); }
  finally { clearTimeout(timer); }
  await assert.rejects(f.restored.collect(f.context, () => f.current, 10001), /wait_refused/);
});

test('unload collector recomputes copied metadata and original byte preservation without authentication', async () => {
  const vault = await mkdtemp(join(tmpdir(), 'tutor-unload-report-')), files: string[] = [];
  const invoke = (args: string[], input = '') => spawnSync(process.execPath, ['tools/phase3/native-unload.mjs', vault, ...args], { encoding: 'utf8', input, timeout: 20000 });
  try {
    assert.equal(invoke(['--before', 'Learning']).status, 1); assert.deepEqual(await readdir(vault), []);
    await writeFile(join(vault, VAULT_MARKER), VAULT_MARKER_TEXT); await mkdir(join(vault, 'Learning'));
    const original = Buffer.from([0xff, 0, 13, 10]); await writeFile(join(vault, 'Learning/kept.bin'), original);
    const started = invoke(['--before', 'Learning']); assert.equal(started.status, 0, started.stderr);
    const baseline: string = JSON.parse(started.stdout).baselineFile; files.push(baseline);
    const report = await fixture().complete(), time = new Date().toISOString();
    report.context.vaultIdentity = report.receipt.context.vaultIdentity = hash(vault);
    report.observedAt = report.receipt.preparedAt = report.receipt.unloadStartedAt = report.receipt.cleanupFinishedAt = time;
    const finished = invoke(['--after', 'Learning', baseline], JSON.stringify(report)); assert.equal(finished.status, 0, finished.stderr);
    const output = finished.stdout.match(/Report saved: ([^\r\n]+)/)![1]!; files.push(output);
    const result = JSON.parse(await readFile(output, 'utf8'));
    assert.equal(result.passed, true); assert.equal(result.preservation.unchanged, 1);
    assert.equal(result.helperAuthenticationRequests, 0); assert.equal(result.modelRequests, 0); assert.equal(result.liveReadiness, 'blocked');
    const unexpected = structuredClone(report); unexpected.current.auth.modelRequests = 1;
    const nonzero = invoke(['--after', 'Learning', baseline], JSON.stringify(unexpected)); assert.equal(nonzero.status, 1);
    const nonzeroPath = nonzero.stdout.match(/Report saved: ([^\r\n]+)/)![1]!; files.push(nonzeroPath);
    const refused = JSON.parse(await readFile(nonzeroPath, 'utf8')); assert.equal(refused.modelRequests, 1); assert.equal(refused.result.checks.zeroInference, false);
    await writeFile(join(vault, 'Learning/kept.bin'), 'modified fixture');
    const changed = invoke(['--after', 'Learning', baseline], JSON.stringify(report)); assert.equal(changed.status, 1);
    const changedPath = changed.stdout.match(/Report saved: ([^\r\n]+)/)![1]!; files.push(changedPath);
    assert.equal(JSON.parse(await readFile(changedPath, 'utf8')).preservation.changed, 1);
    const invalid = invoke(['--after', 'Learning', baseline], JSON.stringify({ ...report, credential: 'PRIVATE' }));
    assert.equal(invalid.status, 1); assert.match(invalid.stderr, /native_unload_check_refused/);
    assert.ok(!invalid.stdout.includes('PRIVATE') && !invalid.stderr.includes('PRIVATE'));
  } finally { for (const path of files) await rm(path, { force: true }); await rm(vault, { recursive: true, force: true }); }
});
