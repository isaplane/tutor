import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { execFile } from 'node:child_process';
import { VAULT_MARKER, VAULT_MARKER_TEXT } from '../src/obsidian/disposable';

test('new direct lesson CLI uses real fixture files, preserves original bytes and refuses an unmarked vault', async () => {
  const vault = await mkdtemp(join(tmpdir(), 'tutor-direct-lessons-'));
  let reportPath: string | undefined;
  try {
    await assert.rejects(promisify(execFile)(process.execPath, ['tools/phase3/direct-lessons-check.mjs', vault]),
      (error: unknown) => { assert.match((error as { stderr: string }).stderr, /direct_lesson_check_refused/); return true; });
    assert.deepEqual(await readdir(vault), []);
    await writeFile(join(vault, VAULT_MARKER), VAULT_MARKER_TEXT);
    await mkdir(join(vault, 'Learning')); const original = Buffer.from([0xff, 0xfe, 0x00, 0x61, 0x0d, 0x0a]);
    await writeFile(join(vault, 'Learning', 'prior.bin'), original);
    const result = await promisify(execFile)(process.execPath, ['tools/phase3/direct-lessons-check.mjs', vault, 'Learning'], { maxBuffer: 64 * 1024 });
    reportPath = result.stdout.match(/Report saved: (work\/phase3-direct-lessons-[a-f0-9-]+\.json)/)?.[1]; assert.ok(reportPath);
    const report = JSON.parse(await readFile(reportPath, 'utf8'));
    assert.equal(report.passed, true); assert.equal(report.result.checks.length, 7);
    assert.equal(report.result.syntheticRequests, 5); assert.equal(report.modelRequests, 0); assert.equal(report.authenticationRequests, 0);
    assert.equal(report.liveReadiness, 'blocked'); assert.equal(report.preservation.unchanged, 1);
    assert.equal(report.preservation.changed, 0); assert.equal(report.preservation.missing, 0); assert.equal(report.preservation.added, 0);
    assert.deepEqual(await readFile(join(vault, 'Learning', 'prior.bin')), original);
    assert.equal(await readFile(join(vault, VAULT_MARKER), 'utf8'), VAULT_MARKER_TEXT);
    assert.equal(result.stdout.includes('Exact generated'), false); assert.equal(result.stdout.includes(vault), false);
    assert.deepEqual((await readdir(vault)).sort(), [VAULT_MARKER, 'DirectLessonFixtures', 'Learning'].sort());
  } finally { await rm(vault, { recursive: true, force: true }); if (reportPath) await rm(reportPath); }
});
