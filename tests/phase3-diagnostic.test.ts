import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtemp, mkdir, writeFile, readFile, rm, stat } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { VAULT_MARKER, VAULT_MARKER_TEXT } from '../src/obsidian/disposable';
import { withDiagnosticPreservation } from '../tools/phase3/diagnostic-preservation';
import { diagnoseCodexPreservingFiles } from '../tools/phase3/diagnose-run';
import { syntheticInstallation } from './support/codex-installation';

async function fixture() {
  const vault = await mkdtemp(join(tmpdir(), 'tutor-diagnostic-'));
  await writeFile(join(vault, VAULT_MARKER), VAULT_MARKER_TEXT);
  await mkdir(join(vault, 'Learning'));
  await writeFile(join(vault, 'Learning/Prior.md'), Buffer.from([0xff, 0x0d, 0x0a, 0x00]));
  return { vault, remove: () => rm(vault, { recursive: true, force: true }) };
}

test('installation preservation checks exact bytes and reports only counts, with no paths or contents', async () => {
  const f = await fixture();
  try {
    const checked = await withDiagnosticPreservation(f.vault, 'Learning', async () => 'utility-result');
    assert.equal(checked.result, 'utility-result'); assert.equal(checked.preservation.passed, true);
    assert.equal(checked.preservation.originalFiles, 1); assert.equal(checked.preservation.unchanged, 1);
    assert.equal(checked.preservation.added, 0); assert.equal(checked.preservation.exactMarkerVerified, true);
    assert.ok(!JSON.stringify(checked).includes('Prior.md')); assert.ok(!JSON.stringify(checked).includes('sha256'));
    assert.deepEqual(await readFile(join(f.vault, 'Learning/Prior.md')), Buffer.from([0xff, 0x0d, 0x0a, 0x00]));
  } finally { await f.remove(); }
});

test('installation preservation refuses additions, changes and removals without repairing any file', async () => {
  for (const change of ['added', 'changed', 'missing'] as const) {
    const f = await fixture();
    try {
      const checked = await withDiagnosticPreservation(f.vault, 'Learning', async () => {
        if (change === 'added') await writeFile(join(f.vault, 'Learning/New.md'), 'Unexpected new file');
        else if (change === 'changed') await writeFile(join(f.vault, 'Learning/Prior.md'), 'Unexpected edit');
        else await rm(join(f.vault, 'Learning/Prior.md'));
      });
      assert.equal(checked.preservation.passed, false); assert.equal(checked.preservation[change], 1);
      if (change === 'changed') assert.equal(await readFile(join(f.vault, 'Learning/Prior.md'), 'utf8'), 'Unexpected edit');
    } finally { await f.remove(); }
  }
});

test('invalid marker or hidden/escaping root stops before any diagnostic operation', async () => {
  const f = await fixture(); let operations = 0;
  const operation = async () => { operations++; };
  try {
    for (const root of ['../Private', '.obsidian', 'Learning/../Private'])
      await assert.rejects(withDiagnosticPreservation(f.vault, root, operation), /vault-relative/);
    await writeFile(join(f.vault, VAULT_MARKER), VAULT_MARKER_TEXT.trim());
    await assert.rejects(withDiagnosticPreservation(f.vault, 'Learning', operation), /exact_disposable_marker_required/);
    assert.equal(operations, 0);
  } finally { await f.remove(); }
});

test('native installation report combines utility cleanup and preservation without starting app-server', { skip: process.platform === 'win32' }, async () => {
  const f = await fixture(), install = await syntheticInstallation();
  try {
    const report = await diagnoseCodexPreservingFiles(install.entry, f.vault, 'Learning');
    assert.equal(report.schemaVersion, 2); assert.equal(report.passed, true);
    assert.equal(report.preservation.unchanged, 1); assert.equal(report.cleanup, 'confirmed');
    assert.equal(report.authenticationAttempted, false); assert.equal(report.modelRequests, 0);
    assert.equal(report.connection, 'not_requested'); assert.equal(report.inference, 'blocked');
    await assert.rejects(stat(join(dirname(install.executable), 'started.json')), { code: 'ENOENT' });
    await writeFile(install.scenarioPath, JSON.stringify({ ...install.scenario, version: '0.999.0' }));
    const failed = await diagnoseCodexPreservingFiles(install.entry, f.vault, 'Learning');
    assert.equal(failed.passed, false); assert.equal(failed.failure, 'unsupported_cli_version');
    assert.equal(failed.preservation.passed, true); assert.equal(failed.authenticationAttempted, false);
  } finally { await install.remove(); await f.remove(); }
});
