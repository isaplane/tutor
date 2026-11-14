import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtemp, mkdir, readFile, realpath, rm, stat, symlink, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { spawn } from 'node:child_process';
import { build } from 'esbuild';
import { FileSystemAdapter } from 'obsidian';
import { ObsidianAssessmentIO } from '../src/obsidian/assessment-io';
import { VAULT_MARKER, VAULT_MARKER_TEXT } from '../src/obsidian/disposable';
import { AssessmentStore } from '../src/storage/assessments';
import { EvidenceLedger } from '../src/storage/ledger';
import { AssessmentService } from '../src/core/assessments';
import { newId, hash } from '../src/core/canonical';
import { attemptFixture } from './support/assessment-attempt';
import { NodeIO } from './support/node-io';

async function fixture(marked = true) {
  const base = await realpath(await mkdtemp(join(tmpdir(), 'tutor-assessment-io-'))), node = new NodeIO(base, 'Learning');
  if (marked) { await writeFile(join(base, VAULT_MARKER), VAULT_MARKER_TEXT); assert.equal(await readFile(join(base, VAULT_MARKER), 'utf8'), VAULT_MARKER_TEXT); }
  const adapter = new FileSystemAdapter();
  adapter.getBasePath = () => base;
  adapter.read = path => node.read(path); adapter.write = (path, text) => node.write(path, text);
  adapter.append = (path, text) => node.append(path, text); adapter.mkdir = path => node.mkdir(path); adapter.remove = path => node.remove(path);
  adapter.exists = async path => !!await stat(join(base, path)).catch(() => undefined);
  adapter.stat = async path => { const info = await stat(join(base, path)).catch(() => undefined);
    return info ? { type: info.isFile() ? 'file' : 'folder', size: info.size, ctime: info.ctimeMs, mtime: info.mtimeMs } : null; };
  adapter.list = async path => ({ files: await node.list(path), folders: [] });
  return { base, node, adapter, io: new ObsidianAssessmentIO(adapter, 'Learning'), remove: () => rm(base, { recursive: true, force: true }) };
}

test('desktop assessment adapter completes generated durable attempts and fresh-service recovery in a new marked vault', async () => {
  const disk = await fixture();
  try {
    await disk.node.write('Learning/Original.md', 'Original generated learner note\n');
    const f = await attemptFixture('statistics', disk.io), result = await f.service.start(f.input);
    assert.equal(result.evidenceCommitted, true);
    const ledger = new EvidenceLedger(disk.io, 'Learning', f.ledger.writerId, f.ledger.ownerKey); await ledger.initialize();
    const reopened = new AssessmentService(new AssessmentStore(disk.io, 'Learning'), ledger, f.catalog);
    assert.deepEqual(await reopened.start(f.input), result);
    assert.equal(await disk.node.read('Learning/Original.md'), 'Original generated learner note\n');
    assert.equal(await disk.node.read(VAULT_MARKER), VAULT_MARKER_TEXT);
    assert.equal(f.provider.sent.length, 1);
  } finally { await disk.remove(); }
});

test('atomic desktop Start creation allows exactly one of two actual child processes', async () => {
  const disk = await fixture();
  try {
    const worker = resolve('work/assessment-io-worker.cjs');
    await build({ stdin: { contents: `import { FileSystemAdapter } from 'obsidian';
      import { ObsidianAssessmentIO } from './src/obsidian/assessment-io';
      const adapter = new FileSystemAdapter(); adapter.getBasePath = () => process.argv[2];
      new ObsidianAssessmentIO(adapter, 'Learning').create(process.argv[3], process.argv[4])
        .then(() => { process.exitCode = 0; }, () => { process.exitCode = 2; });`, resolveDir: process.cwd(), loader: 'ts' },
    bundle: true, platform: 'node', format: 'cjs', target: 'node24', outfile: worker,
    alias: { obsidian: './tests/support/obsidian.ts' }, logLevel: 'silent' });
    const path = `Learning/Records/Assessments/${newId()}/Start.json`;
    const child = (text: string) => new Promise<number | null>((done, reject) => {
      const processChild = spawn(process.execPath, [worker, disk.base, path, text], { stdio: 'ignore' });
      processChild.on('error', reject); processChild.on('exit', done);
    });
    assert.deepEqual((await Promise.all([child('first'), child('second')])).sort(), [0, 2]);
    assert.ok(['first', 'second'].includes(await disk.node.read(path)));
    await assert.rejects(disk.io.create(path, 'overwrite')); assert.ok(['first', 'second'].includes(await disk.node.read(path)));
  } finally { await disk.remove(); }
});

test('exclusive assessment creation refuses arbitrary paths, excessive bytes and a preexisting torn file', async () => {
  const disk = await fixture();
  try {
    const id = newId(), path = `Learning/Records/Assessments/${id}/Start.json`;
    for (const invalid of ['../outside', '/outside', 'Learning/Original.md', 'Learning/Records/Assessments/../Start.json',
      `Learning/Records/Assessments/${id}/Other.json`, `Learning/Records/Assessments/${id}/State/not-a-hash.json`, path.replaceAll('/', '\\')])
      await assert.rejects(disk.io.create(invalid, '{}'), /path_refused/);
    await assert.rejects(disk.io.create(path, 'x'.repeat(128 * 1024 + 1)), /path_refused/);
    await disk.node.write(path, '{torn'); await assert.rejects(disk.io.create(path, '{}'));
    assert.equal(await disk.node.read(path), '{torn');
    await disk.io.create(`Learning/Records/Assessments/${id}/Intent/${hash('fixture')}.json`, '{}');
  } finally { await disk.remove(); }
});

test('unmarked roots and symlinks in marker, parent or target never write outside the marked fixture', async () => {
  for (const where of ['unmarked', 'marker', 'parent', 'target'] as const) {
    const disk = await fixture(where !== 'unmarked'), outside = await realpath(await mkdtemp(join(tmpdir(), 'tutor-assessment-outside-')));
    try {
      const id = newId(), path = `Learning/Records/Assessments/${id}/Start.json`, sentinel = join(outside, 'original');
      await writeFile(sentinel, 'preserve');
      if (where === 'marker') {
        await rm(join(disk.base, VAULT_MARKER)); await writeFile(join(outside, 'marker'), VAULT_MARKER_TEXT);
        await symlink(join(outside, 'marker'), join(disk.base, VAULT_MARKER));
      } else if (where === 'parent') await symlink(outside, join(disk.base, 'Learning'), 'dir');
      else if (where === 'target') {
        await mkdir(join(disk.base, 'Learning/Records/Assessments', id), { recursive: true }); await symlink(sentinel, join(disk.base, path));
      }
      await assert.rejects(disk.io.create(path, 'overwrite')); assert.equal(await readFile(sentinel, 'utf8'), 'preserve');
    } finally { await disk.remove(); await rm(outside, { recursive: true, force: true }); }
  }
});

test('desktop capture receipts and correction intents use exclusive creation without overwriting notes or existing metadata', async () => {
  const disk = await fixture();
  try {
    const sessionId = newId(), actionId = newId(); await disk.node.write('Learning/Original.md', 'Keep original\n');
    for (const path of [`Learning/Records/AssessmentActions/${sessionId}/${actionId}.json`,
      `Learning/Records/AssessmentChanges/${actionId}/Invalidation.json`, `Learning/Records/AssessmentChanges/${actionId}/Correction.json`]) {
      await disk.io.create(path, '{"generated":true}');
      await assert.rejects(disk.io.create(path, '{"overwrite":true}'));
      assert.equal(await disk.node.read(path), '{"generated":true}');
    }
    for (const path of [`Learning/Records/AssessmentActions/${sessionId}/arbitrary.json`,
      `Learning/Records/AssessmentChanges/${actionId}/Other.json`, `Learning/Records/AssessmentChanges/${actionId}/../Original.md`])
      await assert.rejects(disk.io.create(path, '{}'), /path_refused/);
    await assert.rejects(disk.io.create(`Learning/Records/AssessmentActions/${sessionId}/${newId()}.json`, 'x'.repeat(16 * 1024 + 1)), /path_refused/);
    assert.equal(await disk.node.read('Learning/Original.md'), 'Keep original\n'); assert.equal(await disk.node.read(VAULT_MARKER), VAULT_MARKER_TEXT);
  } finally { await disk.remove(); }
});
