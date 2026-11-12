import assert from 'node:assert/strict';
import { test } from 'node:test';
import { spawnSync } from 'node:child_process';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { evaluateNativeAuth, nativeAuthReportSchema } from '../tools/phase3/native-auth-report';
import { VAULT_MARKER, VAULT_MARKER_TEXT } from '../src/obsidian/disposable';
import { hash, newId } from '../src/core/canonical';

const observation = (action: string, outcome = 'passed') => ({ action, outcome, code: outcome === 'cancelled' ? 'oauth_cancelled' : null });
function reports() {
  const base = { schemaVersion: 1, kind: 'phase3.native-subscription-auth', observedAt: '2026-11-12T21:00:00Z', toolVersion: '0.3.3',
    platform: 'win32', nodeVersion: 'v24.0.0', electronVersion: 'fixture', chromeVersion: 'fixture', exactMarkerVerified: true,
    instanceId: newId(), vaultIdentity: 'a'.repeat(64), learningRoot: 'Learning',
    connection: 'disconnected', busy: null, registrationCount: 1, selectedStatus: 'ready', accessReady: true, refreshDue: false,
    remoteRevocation: 'not_attempted', visibleModelCount: 0, modelSelected: false, cleanupFailed: false, lastFailure: null,
    observations: [observation('sign_in', 'cancelled'), observation('disconnect'), observation('sign_in'), observation('model'), observation('disconnect')],
    droppedObservations: 0, modelRequests: 0, inference: 'blocked', evidence: 'Synthetic report fixture; not Windows evidence.' };
  return { before: base, after: { ...base, instanceId: newId(), observedAt: '2026-11-12T21:01:00Z', selectedStatus: 'signed_out', accessReady: false,
    remoteRevocation: 'confirmed', observations: [observation('load'), observation('select'), observation('connect'), observation('model'), observation('sign_out')] } };
}

test('native report checks ordered control evidence and rejects private/unknown fields without claiming identity or renewal', () => {
  const { before, after } = reports(); assert.equal(evaluateNativeAuth(before, after).passed, true);
  for (const change of [{ observations: after.observations.slice(1) }, { cleanupFailed: true }, { remoteRevocation: 'unconfirmed' },
    { platform: 'linux' }, { droppedObservations: 1 }, { observedAt: before.observedAt }, { instanceId: before.instanceId }, { vaultIdentity: 'b'.repeat(64) }])
    assert.equal(evaluateNativeAuth(before, { ...after, ...change }).passed, false);
  assert.equal(nativeAuthReportSchema.safeParse({ ...before, token: 'PRIVATE' }).success, false);
  assert.equal(nativeAuthReportSchema.safeParse({ ...before, modelRequests: 1 }).success, false);
  assert.equal(nativeAuthReportSchema.safeParse({ ...before, lastFailure: 'https://private/callback?code=PRIVATE' }).success, false);
  assert.match(evaluateNativeAuth(before, after).evidence, /do not establish identity continuity/);
});

test('native auth helper combines only explicit redacted fixtures and raw-byte preservation; malformed clipboard is not printed', async () => {
  const vault = await mkdtemp(join(tmpdir(), 'tutor-native-auth-')), files: string[] = [];
  const invoke = (args: string[], input = '') => spawnSync(process.execPath, ['tools/phase3/native-auth.mjs', vault, ...args], { encoding: 'utf8', input });
  try {
    await writeFile(join(vault, VAULT_MARKER), VAULT_MARKER_TEXT); await mkdir(join(vault, 'Learning'));
    await writeFile(join(vault, 'Learning', 'kept.md'), 'Unchanged generated fixture.\n');
    const started = invoke(['--before', 'Learning']); assert.equal(started.status, 0, started.stderr);
    const baseline: string = JSON.parse(started.stdout).baselineFile; files.push(baseline);
    const { before, after } = reports(); before.vaultIdentity = hash(vault); after.vaultIdentity = hash(vault);
    const saved = invoke(['--checkpoint', 'Learning', baseline], JSON.stringify(before)); assert.equal(saved.status, 0, saved.stderr);
    files.push(baseline.replace('.baseline.json', '.checkpoint.json'));
    const finished = invoke(['--after', 'Learning', baseline], JSON.stringify(after)); assert.equal(finished.status, 0, finished.stderr);
    const path = finished.stdout.match(/Report saved: ([^\r\n]+)/)![1]!; files.push(path);
    const report = JSON.parse(await readFile(path, 'utf8'));
    assert.equal(report.passed, true); assert.equal(report.preservation.unchanged, 1); assert.equal(report.preservation.changed, 0);
    assert.equal(report.liveReadiness, 'blocked'); assert.equal(report.modelRequests, 0);
    assert.match(report.result.before.evidence, /Synthetic/);
    const invalid = invoke(['--after', 'Learning', baseline], '{"private":"DO_NOT_PRINT"}');
    assert.equal(invalid.status, 1); assert.ok(!invalid.stdout.includes('DO_NOT_PRINT')); assert.ok(!invalid.stderr.includes('DO_NOT_PRINT'));
    assert.equal(await readFile(join(vault, 'Learning', 'kept.md'), 'utf8'), 'Unchanged generated fixture.\n');
  } finally { await rm(vault, { recursive: true, force: true }); for (const file of files) await rm(file); }
});
