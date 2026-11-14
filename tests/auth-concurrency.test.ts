import assert from 'node:assert/strict';
import { test } from 'node:test';
import { randomBytes } from 'node:crypto';
import { mkdtemp, mkdir, readdir, readFile, writeFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { build } from 'esbuild';
import { exerciseAuthConcurrency, diagnoseAuthConcurrency } from '../tools/phase3/auth-concurrency-probe';
import { AuthConcurrencyFailure, exerciseConcurrencyChild, runConcurrencyChild } from '../tools/phase3/auth-concurrency-worker';
import type { ConcurrencyInput } from '../tools/phase3/auth-concurrency-worker';
import { LocalProtectionFailure, runPrivateProcess } from '../src/providers/local-protection';
import { fixtureProtector, FIXTURE_FILE_ACCESS } from './support/local-protection';
import { VAULT_MARKER, VAULT_MARKER_TEXT } from '../src/obsidian/disposable';

async function fixture() {
  const local = await mkdtemp(join(tmpdir(), 'tutor-concurrency-'));
  const prior = join(local, 'Tutor/SubscriptionAuth'), vault = join(local, 'vault'), source = join(local, 'source');
  await mkdir(prior, { recursive: true }); await writeFile(join(prior, 'untouched'), 'not a test credential store');
  await mkdir(join(vault, 'Learning'), { recursive: true }); await writeFile(join(vault, VAULT_MARKER), VAULT_MARKER_TEXT);
  await writeFile(join(vault, 'Learning/note.md'), 'unchanged learning text'); await mkdir(source);
  return { local, prior, vault, source, excluded: [vault, source], async remove() { await rm(local, { recursive: true, force: true }); } };
}

test('generated OAuth checkpoints contend, rotate and refuse cancelled replay across three real processes', async () => {
  const f = await fixture(), key = randomBytes(32), stages: string[] = [], childPids: number[] = [];
  const child = join(f.source, 'fixture-child.cjs');
  try {
    await build({ entryPoints: ['tests/support/auth-concurrency-child.ts'], outfile: child,
      bundle: true, platform: 'node', format: 'cjs', target: 'node24', logLevel: 'silent' });
    const result = await exerciseAuthConcurrency(f.local, f.excluded, { protector: fixtureProtector(key), access: FIXTURE_FILE_ACCESS },
      async input => {
        const childResult = await runConcurrencyChild(child, input, async (exe, args, bytes) => {
          const payload = Buffer.from(JSON.stringify({ fixtureKey: key.toString('hex'), input: JSON.parse(bytes.toString()) as unknown }));
          try { return await runPrivateProcess(exe, args, payload); } finally { payload.fill(0); }
        });
        childPids.push(childResult.pid); return childResult;
      }, stage => stages.push(stage));
    assert.deepEqual(stages, ['create', 'contend', 'reopen', 'cancel', 'pending', 'cleanup']);
    assert.equal(childPids.length, 3); for (const pid of childPids) assert.notEqual(pid, process.pid);
    assert.equal(result.childProcesses, 3); assert.equal(result.generatedTokenResponses, 3);
    assert.ok(Object.entries(result).filter(([key]) => !['childProcesses', 'generatedTokenResponses'].includes(key)).every(([, value]) => value === true));
    assert.deepEqual(await readdir(join(f.local, 'Tutor/ProtectionProbes')), []);
    assert.equal(await readFile(join(f.prior, 'untouched'), 'utf8'), 'not a test credential store');
    assert.equal(await readFile(join(f.vault, 'Learning/note.md'), 'utf8'), 'unchanged learning text');
    const report = JSON.stringify(result);
    for (const privatePart of [f.local, 'generated-', key.toString('hex'), 'subject-A', 'oaiapp_test']) assert.ok(!report.includes(privatePart));
  } finally { key.fill(0); await f.remove(); }
});

test('concurrency workers refuse the normal auth path and mismatched probe challenge before decryption', async () => {
  const f = await fixture(); let decryptions = 0;
  const backend = { protector: { async protect(): Promise<Buffer> { throw new Error('unexpected'); },
    async unprotect(): Promise<Buffer> { decryptions++; throw new Error('unexpected'); } }, access: FIXTURE_FILE_ACCESS };
  const input: ConcurrencyInput = { local: f.local, root: f.prior, excluded: f.excluded, proof: 'a'.repeat(64),
    id: '00000000-0000-4000-8000-000000000000', now: 1_800_000_000_000, revision: 2, mode: 'contend' };
  try {
    await assert.rejects(exerciseConcurrencyChild(input, backend), /auth_concurrency_path_refused/);
    await assert.rejects(exerciseAuthConcurrency(f.local, f.excluded, { protector: fixtureProtector(), access: FIXTURE_FILE_ACCESS }, async actual => {
      await assert.rejects(exerciseConcurrencyChild({ ...actual, proof: 'b'.repeat(64) }, backend), /auth_concurrency_check_failed/);
      throw new AuthConcurrencyFailure('fixture_stop');
    }), /credential_commit_uncertain/);
    assert.equal(decryptions, 0); assert.deepEqual(await readdir(join(f.local, 'Tutor/ProtectionProbes')), []);
    assert.equal(await readFile(join(f.prior, 'untouched'), 'utf8'), 'not a test credential store');
  } finally { await f.remove(); }
});

test('unknown child cleanup during a checkpoint retains only its new generated probe', async () => {
  const f = await fixture();
  try {
    await assert.rejects(exerciseAuthConcurrency(f.local, f.excluded, { protector: fixtureProtector(), access: FIXTURE_FILE_ACCESS }, async input => {
      await runConcurrencyChild('unused', input, async () => { throw new Error('private process failure'); });
      throw new Error('unreachable');
    }), /auth_concurrency_child_cleanup_failed/);
    const owned = await readdir(join(f.local, 'Tutor/ProtectionProbes')); assert.equal(owned.length, 1);
    assert.ok((await readdir(join(f.local, 'Tutor/ProtectionProbes', owned[0]!))).includes('store.json'));
    assert.equal(await readFile(join(f.prior, 'untouched'), 'utf8'), 'not a test credential store');
  } finally { await f.remove(); }
});

test('a failed cancellation checkpoint stops the helper without waiting for an unreachable fake response', async () => {
  const f = await fixture(), protector = fixtureProtector(); let writes = 0;
  const backend = { access: FIXTURE_FILE_ACCESS, protector: { ...protector,
    async protect(data: Buffer, entropy: Buffer) {
      if (++writes === 5) throw new LocalProtectionFailure('fixture_checkpoint_refused');
      return protector.protect(data, entropy);
    } } };
  try {
    await assert.rejects(exerciseAuthConcurrency(f.local, f.excluded, backend, input => exerciseConcurrencyChild(input, backend)), /fixture_checkpoint_refused/);
    assert.equal(writes, 5); assert.deepEqual(await readdir(join(f.local, 'Tutor/ProtectionProbes')), []);
  } finally { await f.remove(); }
});

test('Windows concurrency wrapper refuses on Linux with zero credential work and preserved marked files', { skip: process.platform === 'win32' }, async () => {
  const f = await fixture();
  try {
    const report = await diagnoseAuthConcurrency(f.vault, f.source, 'unused');
    assert.equal(report.passed, false); assert.equal(report.failure, 'windows_protection_required');
    assert.equal(report.realCredentialsAccessed, false); assert.equal(report.authenticationAttempted, false);
    assert.equal(report.openAiRequests, 0); assert.equal(report.modelRequests, 0);
    assert.ok('preservation' in report && report.preservation.passed && report.preservation.originalFiles === 1);
    assert.deepEqual(await readdir(join(f.local, 'Tutor')), ['SubscriptionAuth']);
  } finally { await f.remove(); }
});
