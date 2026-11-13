import assert from 'node:assert/strict';
import { test } from 'node:test';
import { spawnSync } from 'node:child_process';
import { mkdtemp, mkdir, readFile, rm, writeFile, stat, readdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { evaluateNativeRenewal, nativeRenewalReportSchema, nativeRenewalStart } from '../tools/phase3/native-renewal-report';
import { VAULT_MARKER, VAULT_MARKER_TEXT } from '../src/obsidian/disposable';
import { hash, newId } from '../src/core/canonical';

// All Windows/runtime/account-status fields below are synthetic report inputs,
// not evidence that a Windows renewal was performed by this test.
const observation = (action: string, outcome = 'passed', code: string | null = null) => ({ action, outcome, code });
function reports() {
  const base = { schemaVersion: 1, kind: 'phase3.native-subscription-auth', observedAt: '2026-11-13T19:00:00Z', toolVersion: '0.3.5',
    platform: 'win32', nodeVersion: 'v20.18.2', electronVersion: '34.2.0', chromeVersion: '132.0.6834.196', exactMarkerVerified: true,
    instanceId: newId(), vaultIdentity: 'a'.repeat(64), learningRoot: 'Learning',
    connection: 'disconnected', busy: null, registrationCount: 1, selectedStatus: 'ready', accessReady: false, refreshDue: true,
    remoteRevocation: 'not_attempted', visibleModelCount: 0, modelSelected: false, cleanupFailed: false, lastFailure: null,
    observations: [observation('load'), observation('select'), observation('load')], droppedObservations: 0,
    modelRequests: 0, inference: 'blocked', evidence: 'Synthetic report fixture; no real Windows/auth/network test.' };
  return { before: base, after: { ...base, observedAt: '2026-11-13T19:00:30Z', connection: 'connected', accessReady: true, refreshDue: false,
    visibleModelCount: 1, observations: [...base.observations, observation('renew')] } };
}

test('renewal reports require a fresh naturally-due status and exactly one same-instance Renew with no selection change', () => {
  const { before, after } = reports(), result = evaluateNativeRenewal(before, after);
  assert.equal(result.passed, true); assert.equal(Object.keys(result.checks).length, 8);
  assert.equal(evaluateNativeRenewal({ ...before, toolVersion: '0.3.4' }, { ...after, toolVersion: '0.3.4' }).passed, true);
  const earlyLoads = [observation('load'), observation('load'), ...before.observations];
  assert.equal(evaluateNativeRenewal({ ...before, observations: earlyLoads }, { ...after, observations: [...earlyLoads, observation('renew')] }).passed, true);
  const fullHistory = Array.from({ length: 32 }, () => observation('load'));
  assert.equal(nativeRenewalStart({ ...before, observations: fullHistory }).reason, 'observation_capacity');
  assert.equal(evaluateNativeRenewal({ ...before, observations: fullHistory.slice(1) },
    { ...after, observations: [...fullHistory.slice(1), observation('renew')] }).passed, true);
  assert.equal(nativeRenewalStart(before).ready, true);
  assert.equal(nativeRenewalStart({ ...before, refreshDue: false }).reason, 'renewal_not_due');
  assert.equal(nativeRenewalStart({ ...before, selectedStatus: 'signed_out' }).reason, 'ready_selected_sign_in_required');
  assert.equal(nativeRenewalStart({ ...before, observations: before.observations.slice(0, -1) }).ready, false);
  for (const change of [{ instanceId: newId() }, { toolVersion: '0.3.4' }, { vaultIdentity: 'b'.repeat(64) }, { learningRoot: 'OtherLearning' }, { nodeVersion: 'v24.0.0' },
    { observedAt: before.observedAt }, { platform: 'linux' }, { cleanupFailed: true }, { busy: 'renew' }, { droppedObservations: 1 },
    { accessReady: false }, { refreshDue: true }, { visibleModelCount: 0 }, { modelSelected: true }, { registrationCount: 2 },
    { remoteRevocation: 'confirmed' }, { selectedStatus: 'refresh_pending' },
    { observations: [...before.observations, observation('select'), observation('renew')] },
    { observations: [...before.observations, observation('load'), observation('renew')] },
    { observations: [...before.observations, observation('renew'), observation('load')] },
    { observations: [...before.observations, observation('renew'), observation('renew')] },
    { observations: [observation('connect'), ...after.observations.slice(1)] },
    { observations: [...before.observations, observation('renew', 'failed', 'oauth_operation_failed')], lastFailure: 'oauth_operation_failed' }])
    assert.equal(evaluateNativeRenewal(before, { ...after, ...change }).passed, false);
  assert.equal(evaluateNativeRenewal({ ...before, refreshDue: false }, after).passed, false);
  for (const change of [{ modelRequests: 1 }, { token: 'PRIVATE' }, { toolVersion: '0.3.3' }, { toolVersion: '0.3.6' }])
    assert.equal(nativeRenewalReportSchema.safeParse({ ...before, ...change }).success, false);
  assert.match(result.evidence, /do not establish a newly issued ID token/);
});

test('renewal collector refuses early or historical checkpoints and combines only explicit redacted fixtures with byte preservation', async () => {
  const vault = await mkdtemp(join(tmpdir(), 'tutor-native-renewal-')), files: string[] = [];
  const invoke = (args: string[], input = '') => spawnSync(process.execPath, ['tools/phase3/native-renewal.mjs', vault, ...args], { encoding: 'utf8', input });
  try {
    const unmarked = invoke(['--before', 'Learning']); assert.equal(unmarked.status, 1); assert.deepEqual(await readdir(vault), []);
    await writeFile(join(vault, VAULT_MARKER), VAULT_MARKER_TEXT); await mkdir(join(vault, 'Learning'));
    const bytes = Buffer.from([0xff, 0x00, 0x0d, 0x0a]); await writeFile(join(vault, 'Learning', 'kept.bin'), bytes);
    const started = invoke(['--before', 'Learning']); assert.equal(started.status, 0, started.stderr);
    const baseline: string = JSON.parse(started.stdout).baselineFile; files.push(baseline);
    const firstPath = baseline.replace('.baseline.json', '.checkpoint.json'), { before, after } = reports();
    before.vaultIdentity = after.vaultIdentity = hash(vault);
    const historical = invoke(['--checkpoint', 'Learning', baseline], JSON.stringify({ ...before, observedAt: '2000-01-01T00:00:00Z' }));
    assert.equal(historical.status, 1); assert.match(historical.stderr, /native_renewal_check_refused/);
    before.observedAt = new Date().toISOString();
    const early = invoke(['--checkpoint', 'Learning', baseline], JSON.stringify({ ...before, refreshDue: false }));
    assert.equal(early.status, 1); assert.match(early.stderr, /renewal_not_due/); await assert.rejects(stat(firstPath), { code: 'ENOENT' });
    const invalid = invoke(['--checkpoint', 'Learning', baseline], '{"credential":"DO_NOT_PRINT"}');
    assert.equal(invalid.status, 1); assert.ok(!invalid.stdout.includes('DO_NOT_PRINT')); assert.ok(!invalid.stderr.includes('DO_NOT_PRINT'));
    const saved = invoke(['--checkpoint', 'Learning', baseline], JSON.stringify(before)); assert.equal(saved.status, 0, saved.stderr); files.push(firstPath);
    const repeated = invoke(['--checkpoint', 'Learning', baseline], JSON.stringify(before)); assert.equal(repeated.status, 1);
    after.observedAt = new Date().toISOString();
    const finished = invoke(['--after', 'Learning', baseline], JSON.stringify(after)); assert.equal(finished.status, 0, finished.stderr);
    const path = finished.stdout.match(/Report saved: ([^\r\n]+)/)![1]!; files.push(path);
    const report = JSON.parse(await readFile(path, 'utf8'));
    assert.equal(report.passed, true); assert.equal(report.toolVersion, '0.3.5'); assert.equal(report.result.before.accessReady, false); assert.equal(report.preservation.unchanged, 1);
    assert.equal(report.preservation.changed, 0); assert.equal(report.liveReadiness, 'blocked'); assert.equal(report.modelRequests, 0);
    assert.equal(report.helperAuthenticationRequests, 0); assert.match(report.result.before.evidence, /Synthetic/);
    assert.deepEqual(await readFile(join(vault, 'Learning', 'kept.bin')), bytes);
    await writeFile(join(vault, 'Learning', 'kept.bin'), 'Generated changed-file fixture');
    const changed = invoke(['--after', 'Learning', baseline], JSON.stringify(after)); assert.equal(changed.status, 1);
    assert.match(changed.stderr, /native_renewal_check_refused/);
    assert.equal(await readFile(join(vault, 'Learning', 'kept.bin'), 'utf8'), 'Generated changed-file fixture');
  } finally { await rm(vault, { recursive: true, force: true }); for (const file of files) await rm(file); }
});
