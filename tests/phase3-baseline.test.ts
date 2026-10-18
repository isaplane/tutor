import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtemp, mkdir, writeFile, rm, symlink, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { captureBaseline, compareBaseline } from '../tools/phase3/baseline';
import { VAULT_MARKER, VAULT_MARKER_TEXT } from '../src/obsidian/disposable';

test('cross-flow baseline fingerprints exact bytes and rejects changed/removed prior files; additions are allowed', async () => {
  const vault = await mkdtemp(join(tmpdir(), 'tutor-baseline-'));
  try {
    await writeFile(join(vault, VAULT_MARKER), VAULT_MARKER_TEXT); await mkdir(join(vault, 'Learning'));
    const path = join(vault, 'Learning/Prior.md'), data = Buffer.from([0xff, 0x0d, 0x0a, 0x00]); await writeFile(path, data);
    const before = await captureBaseline(vault, 'Learning');
    assert.deepEqual(await readFile(path), data);
    await writeFile(join(vault, 'Learning/New.md'), 'New lesson');
    const result = compareBaseline(before, await captureBaseline(vault, 'Learning'));
    assert.equal(result.passed, true); assert.equal(result.unchanged, 1); assert.equal(result.added, 1);
    await writeFile(path, Buffer.from([0xfe, 0x0d, 0x0a, 0x00]));
    assert.equal(compareBaseline(before, await captureBaseline(vault, 'Learning')).changed, 1);
    await rm(path); assert.equal(compareBaseline(before, await captureBaseline(vault, 'Learning')).missing, 1);
  } finally { await rm(vault, { recursive: true, force: true }); }
});

test('baseline is bound to exact marked vault/root and refuses duplicate/escaping paths', async () => {
  const vault = await mkdtemp(join(tmpdir(), 'tutor-baseline-'));
  try {
    await writeFile(join(vault, VAULT_MARKER), VAULT_MARKER_TEXT.trim());
    await assert.rejects(captureBaseline(vault, 'Learning'), /exact_disposable_marker_required/);
    await writeFile(join(vault, VAULT_MARKER), VAULT_MARKER_TEXT); await mkdir(join(vault, 'Learning'));
    await writeFile(join(vault, 'Learning/Prior.md'), 'Prior'); const before = await captureBaseline(vault, 'Learning');
    assert.throws(() => compareBaseline({ ...before, vaultIdentity: 'a'.repeat(64) }, before), /baseline_vault_or_root_mismatch/);
    assert.throws(() => compareBaseline({ ...before, files: [...before.files, ...before.files] }, before), /baseline_path_invalid/);
    assert.throws(() => compareBaseline({ ...before, files: [{ ...before.files[0], path: 'Learning/../Private.md' }] }, before), /baseline_path_invalid/);
    await assert.rejects(captureBaseline(vault, '../Private'), /vault-relative/);
  } finally { await rm(vault, { recursive: true, force: true }); }
});

test('baseline rejects symlinked roots and files before following them', { skip: process.platform === 'win32' }, async () => {
  const vault = await mkdtemp(join(tmpdir(), 'tutor-baseline-'));
  try {
    await writeFile(join(vault, VAULT_MARKER), VAULT_MARKER_TEXT); await mkdir(join(vault, 'Other'));
    await symlink(join(vault, 'Other'), join(vault, 'Learning'));
    await assert.rejects(captureBaseline(vault, 'Learning'), /baseline_symlink_refused/);
    await rm(join(vault, 'Learning')); await mkdir(join(vault, 'Learning'));
    await symlink(join(vault, VAULT_MARKER), join(vault, 'Learning/Link.md'));
    await assert.rejects(captureBaseline(vault, 'Learning'), /baseline_bounds_or_symlink/);
  } finally { await rm(vault, { recursive: true, force: true }); }
});
