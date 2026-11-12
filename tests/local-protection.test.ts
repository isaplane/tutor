import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { mkdtemp, mkdir, readFile, readdir, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createWindowsProtector, DPAPI_SCRIPT, LocalProtectionFailure, PROTECTION_LIMITS, runPrivateProcess } from '../src/providers/local-protection';
import type { LocalDataProtector } from '../src/providers/local-protection';
import { createProtectionProbeDirectory, exerciseProtectionProbe } from '../tools/phase3/protection-probe';

test('Windows protector refuses unsupported platforms, unsafe roots and private input bounds before any process', async () => {
  let calls = 0;
  const runner = async () => { calls++; return Buffer.from('YQ=='); };
  assert.throws(() => createWindowsProtector('linux', {}, runner), /windows_protection_required/);
  for (const root of ['', 'relative', '\\\\server\\Windows'])
    assert.throws(() => createWindowsProtector('win32', { SystemRoot: root }, runner), /windows_system_root_required/);
  const p = createWindowsProtector('win32', { SystemRoot: 'C:\\Windows' }, runner);
  await assert.rejects(p.protect(Buffer.alloc(PROTECTION_LIMITS.plainBytes + 1), Buffer.alloc(32)), /input_bounds/);
  await assert.rejects(p.protect(Buffer.from('fixture'), Buffer.alloc(1)), /input_bounds/);
  await assert.rejects(p.unprotect(Buffer.alloc(0), Buffer.alloc(32)), /input_bounds/);
  const cancelled = new AbortController(); cancelled.abort();
  await assert.rejects(p.protect(Buffer.from('fixture'), Buffer.alloc(32), cancelled.signal), /cancelled/);
  assert.equal(calls, 0);
});

test('protector uses only the fixed absolute Windows bridge and private stdin; transient buffers are cleared', async () => {
  const plain = Buffer.from('private synthetic data'), entropy = Buffer.alloc(32, 3);
  let inputRef: Buffer | undefined, outputRef: Buffer | undefined, payload: string | undefined;
  const p = createWindowsProtector('win32', { SystemRoot: 'C:\\Windows' }, async (exe, args, input) => {
    assert.equal(exe, 'C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe');
    assert.deepEqual(args, ['-NoLogo', '-NoProfile', '-NonInteractive', '-Command', DPAPI_SCRIPT]);
    assert.ok(!args.join(' ').includes(plain.toString())); assert.ok(!args.join(' ').includes(plain.toString('base64')));
    assert.ok(!args.some(arg => /ExecutionPolicy|Bypass|EncodedCommand/i.test(arg)));
    inputRef = input; payload = input.toString('ascii'); outputRef = Buffer.from(Buffer.from('fixture cipher').toString('base64'));
    return outputRef;
  });
  assert.equal((await p.protect(plain, entropy)).toString(), 'fixture cipher');
  assert.equal(payload, `protect\n${plain.toString('base64')}\n${entropy.toString('base64')}\n`);
  assert.ok(inputRef!.every(x => x === 0)); assert.ok(outputRef!.every(x => x === 0));
  assert.equal(plain.toString(), 'private synthetic data');
});

test('malformed bridge output and raw exceptions expose fixed codes; uncertain cleanup prevents reuse', async () => {
  for (const value of ['PRIVATE ERROR', 'a', '\u00e1AAA', '']) {
    const p = createWindowsProtector('win32', { SystemRoot: 'C:\\Windows' }, async () => Buffer.from(value));
    await assert.rejects(p.protect(Buffer.from('fixture'), Buffer.alloc(32)), /^Error: local_protection_invalid_output$/);
  }
  const raw = createWindowsProtector('win32', { SystemRoot: 'C:\\Windows' }, async () => { throw new Error('private fixture output'); });
  await assert.rejects(raw.protect(Buffer.from('fixture'), Buffer.alloc(32)), /^Error: local_protection_failed$/);
  let calls = 0;
  const lost = createWindowsProtector('win32', { SystemRoot: 'C:\\Windows' }, async () => { calls++; throw new LocalProtectionFailure('local_protection_cleanup_failed'); });
  await assert.rejects(lost.protect(Buffer.from('fixture'), Buffer.alloc(32)), /cleanup_failed/);
  await assert.rejects(lost.unprotect(Buffer.from('fixture'), Buffer.alloc(32)), /cleanup_failed/);
  assert.equal(calls, 1);
});

test('private subprocess transport preserves bytes, drains private stderr and bounds timeout/output/cancellation', async () => {
  const value = Buffer.from([0xff, 0, 0x0d, 0x0a]);
  const fixture = resolve('tools/phase3/fixtures/private-process.mjs');
  const echo = await runPrivateProcess(process.execPath, [fixture, 'echo'], value);
  assert.deepEqual(echo, value);
  await assert.rejects(runPrivateProcess(process.execPath, [fixture, 'fail'], value), /^Error: local_protection_failed$/);
  await assert.rejects(runPrivateProcess(process.execPath, [fixture, 'overflow'], value), /overflow/);
  await assert.rejects(runPrivateProcess(process.execPath, [fixture, 'stall'], value, undefined, 100), /timeout/);
  const controller = new AbortController();
  const pending = runPrivateProcess(process.execPath, [fixture, 'stall'], value, controller.signal);
  controller.abort(); await assert.rejects(pending, /cancelled/);
  await assert.rejects(runPrivateProcess('node', [], value), /start_failed/);
});

// Deliberately a fixture cipher, not DPAPI or a Windows success claim.
function fixtureProtector(): LocalDataProtector {
  const key = randomBytes(32);
  return {
    async protect(data, entropy) {
      const iv = randomBytes(12), cipher = createCipheriv('aes-256-gcm', key, iv); cipher.setAAD(entropy);
      const ciphertext = Buffer.concat([cipher.update(data), cipher.final()]);
      return Buffer.concat([iv, ciphertext, cipher.getAuthTag()]);
    },
    async unprotect(data, entropy) {
      try {
        const cipher = createDecipheriv('aes-256-gcm', key, data.subarray(0, 12)); cipher.setAAD(entropy); cipher.setAuthTag(data.subarray(-16));
        return Buffer.concat([cipher.update(data.subarray(12, -16)), cipher.final()]);
      } catch { throw new LocalProtectionFailure('local_protection_failed'); }
    },
  };
}

test('owned generated-data probe preserves existing files and removes only its encrypted scratch', async () => {
  const local = await mkdtemp(join(tmpdir(), 'tutor-protection-'));
  try {
    await mkdir(join(local, 'Tutor')); await writeFile(join(local, 'Tutor/Existing.txt'), 'Do not alter');
    const result = await exerciseProtectionProbe(local, [join(local, 'separate-vault'), join(local, 'separate-source')], fixtureProtector());
    assert.deepEqual(result, { roundtrip: true, tamperRejected: true, wrongEntropyRejected: true, ciphertextOnly: true, fileCleanup: true });
    assert.equal(await readFile(join(local, 'Tutor/Existing.txt'), 'utf8'), 'Do not alter');
    assert.deepEqual(await readdir(join(local, 'Tutor/ProtectionProbes')), []);
    assert.ok(!JSON.stringify(result).includes('sha256'));
  } finally { await rm(local, { recursive: true, force: true }); }
});

test('probe rejects vault/source/sync overlap and symlinked local storage before creation', async () => {
  const local = await mkdtemp(join(tmpdir(), 'tutor-protection-'));
  try {
    for (const root of [local, join(local, 'Tutor'), join(local, 'Tutor/ProtectionProbes')])
      await assert.rejects(createProtectionProbeDirectory(local, [root]), /path_overlap/);
    assert.deepEqual(await readdir(local), []);
    if (process.platform !== 'win32') {
      await mkdir(join(local, 'Actual')); await symlink(join(local, 'Actual'), join(local, 'Tutor'));
      await assert.rejects(createProtectionProbeDirectory(local, []), /path_refused/);
      assert.deepEqual(await readdir(join(local, 'Actual')), []);
    }
  } finally { await rm(local, { recursive: true, force: true }); }
});

test('probe refuses plaintext echo and cannot count timeout as a cryptographic negative check', async () => {
  const local = await mkdtemp(join(tmpdir(), 'tutor-protection-'));
  try {
    const echo: LocalDataProtector = { async protect(data) { return Buffer.from(data); }, async unprotect(data) { return Buffer.from(data); } };
    await assert.rejects(exerciseProtectionProbe(local, [], echo), /plaintext_refused/);
    const cipher = fixtureProtector(); let count = 0;
    const failed: LocalDataProtector = { protect: cipher.protect, async unprotect(data, entropy) {
      if (++count === 2) throw new LocalProtectionFailure('local_protection_timeout');
      return cipher.unprotect(data, entropy);
    } };
    await assert.rejects(exerciseProtectionProbe(local, [], failed), /timeout/);
    assert.deepEqual(await readdir(join(local, 'Tutor/ProtectionProbes')), []);
  } finally { await rm(local, { recursive: true, force: true }); }
});
