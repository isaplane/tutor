import assert from 'node:assert/strict';
import { test } from 'node:test';
import { randomUUID } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { evaluateNativeIdentity, nativeIdentityReportSchema } from '../src/providers/subscription-identity';
import { VAULT_MARKER, VAULT_MARKER_TEXT } from '../src/obsidian/disposable';
import { hash } from '../src/core/canonical';

function fixture() {
  const context = { toolVersion: '0.3.8', platform: 'win32', nodeVersion: 'v20.18.2', electronVersion: '34.2.0',
    chromeVersion: '132.0.6834.196', vaultIdentity: 'a'.repeat(64), learningRoot: 'Learning', exactMarkerVerified: true };
  const before = { instanceId: randomUUID(), registrationCount: 1, selectedStatus: 'ready', selectedRevision: 2,
    hasValidatedIdentity: true, accessReady: false, connected: false, visibleModelCount: 0, busy: false, pendingTasks: 0,
    cleanupFailed: false, lastFailure: null, includedUseReviewed: false, modelRequests: 0, signInSequence: 0,
    waitingForCallback: false, listenersOpened: 0, listenersClosed: 0 };
  // Generated metadata, not a real Windows/account observation.
  return nativeIdentityReportSchema.parse({ schemaVersion: 1, kind: 'phase3.native-identity-report',
    preparedAt: '2026-11-14T02:00:00Z', observedAt: '2026-11-14T02:01:00Z', preparedContext: context, context,
    before, after: { ...before, selectedRevision: 4, accessReady: true, connected: true, visibleModelCount: 8,
      signInSequence: 1, listenersOpened: 1, listenersClosed: 1 },
    selectedRegistrationUnchanged: true, otherRegistrationsUnchanged: true, observationsDropped: false,
    observations: [{ action: 'sign_in', outcome: 'passed', code: null }],
    returningSignIn: { sequence: 1, identityMatched: true, registrationReused: true, protectedReadBack: true } });
}

test('identity evaluation refuses stale, missing, switched, unvalidated, unsettled or repeated sign-in evidence', () => {
  const report = fixture(); assert.equal(evaluateNativeIdentity(report).passed, true);
  const changes: ((value: typeof report) => void)[] = [
    value => { value.context.platform = 'linux'; }, value => { value.context.vaultIdentity = 'b'.repeat(64); },
    value => { value.after.instanceId = randomUUID(); }, value => { value.observedAt = '2026-11-14T02:16:00Z'; },
    value => { value.observedAt = '2026-11-14T01:59:00Z'; }, value => { value.before.hasValidatedIdentity = false; },
    value => { value.returningSignIn = null; }, value => { value.returningSignIn!.identityMatched = false; },
    value => { value.returningSignIn!.registrationReused = false; }, value => { value.returningSignIn!.protectedReadBack = false; },
    value => { value.returningSignIn!.sequence = 0; }, value => { value.selectedRegistrationUnchanged = false; },
    value => { value.otherRegistrationsUnchanged = false; }, value => { value.after.registrationCount = 2; },
    value => { value.after.selectedRevision = 6; }, value => { value.after.signInSequence = 2; },
    value => { value.observations.push({ action: 'load', outcome: 'passed', code: null }); }, value => { value.observationsDropped = true; },
    value => { value.observations[0]!.outcome = 'failed'; }, value => { value.after.visibleModelCount = 0; },
    value => { value.after.accessReady = false; }, value => { value.after.busy = true; }, value => { value.after.pendingTasks = 1; },
    value => { value.after.listenersClosed = 0; }, value => { value.after.cleanupFailed = true; },
    value => { value.after.includedUseReviewed = true; }, value => { value.after.modelRequests = 1; },
  ];
  for (const change of changes) { const value = structuredClone(report); change(value); assert.equal(evaluateNativeIdentity(value).passed, false); }
  assert.equal(nativeIdentityReportSchema.safeParse({ ...report, email: 'PRIVATE' }).success, false);
});

test('identity collector validates redacted evidence and original bytes with no authentication or credential access', async () => {
  const vault = await mkdtemp(join(tmpdir(), 'tutor-identity-report-')), files: string[] = [];
  const invoke = (args: string[], input = '') => spawnSync(process.execPath, ['tools/phase3/native-identity.mjs', vault, ...args], { encoding: 'utf8', input, timeout: 20000 });
  const saved = async (output: string) => {
    const path = output.match(/Report saved: ([^\r\n]+)/)![1]!; files.push(path); return JSON.parse(await readFile(path, 'utf8'));
  };
  try {
    assert.equal(invoke(['--before', 'Learning']).status, 1); assert.deepEqual(await readdir(vault), []);
    await writeFile(join(vault, VAULT_MARKER), VAULT_MARKER_TEXT); await mkdir(join(vault, 'Learning'));
    const original = Buffer.from([0xff, 0, 13, 10]); await writeFile(join(vault, 'Learning/kept.bin'), original);
    const started = invoke(['--before', 'Learning']); assert.equal(started.status, 0, started.stderr);
    const baseline: string = JSON.parse(started.stdout).baselineFile; files.push(baseline);
    const report = fixture(); report.context.vaultIdentity = report.preparedContext.vaultIdentity = hash(vault);
    report.preparedAt = report.observedAt = new Date().toISOString();
    const finished = invoke(['--after', 'Learning', baseline], JSON.stringify(report)); assert.equal(finished.status, 0, finished.stderr);
    const result = await saved(finished.stdout); assert.equal(result.passed, true); assert.equal(result.preservation.unchanged, 1);
    assert.equal(result.helperAuthenticationRequests, 0); assert.equal(result.modelRequests, 0); assert.equal(result.liveReadiness, 'blocked');
    const unexpected = structuredClone(report); unexpected.after.modelRequests = 1;
    const nonzero = invoke(['--after', 'Learning', baseline], JSON.stringify(unexpected)); assert.equal(nonzero.status, 1);
    assert.equal((await saved(nonzero.stdout)).modelRequests, 1);
    await writeFile(join(vault, 'Learning/kept.bin'), 'changed fixture');
    const changed = invoke(['--after', 'Learning', baseline], JSON.stringify(report)); assert.equal(changed.status, 1);
    assert.equal((await saved(changed.stdout)).preservation.changed, 1);
    for (const input of [JSON.stringify({ ...report, email: 'PRIVATE' }), 'PRIVATE'.repeat(5000)]) {
      const invalid = invoke(['--after', 'Learning', baseline], input); assert.equal(invalid.status, 1);
      assert.match(invalid.stderr, /native_identity_check_refused/); assert.ok(!invalid.stdout.includes('PRIVATE') && !invalid.stderr.includes('PRIVATE'));
    }
    assert.equal(invoke(['--after', 'Learning', '/not/a/permitted/baseline'], JSON.stringify(report)).status, 1);
    assert.equal((await readdir('work')).some(name => name.startsWith('native-identity-helper-')), false);
  } finally { for (const path of files) await rm(path, { force: true }); await rm(vault, { recursive: true, force: true }); }
});
