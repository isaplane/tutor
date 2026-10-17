import { build } from 'esbuild';
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createRequire } from 'node:module';
import { randomUUID } from 'node:crypto';
import { markedVault, guardDestination } from './disposable.mjs';

// Validate the marker before reading stdin or creating any test/report files.
const vault = await markedVault(process.argv[2] ?? '/workspace/tutor-dev-vault-phase0');
const mode = process.argv[3] ?? '--all', root = process.argv[4] ?? 'Learning';
if (!['--all', '--audit', '--cache', '--authored', '--exports', '--session-stdin'].includes(mode)) throw new Error('Unknown acceptance mode');
await mkdir('work', { recursive: true });
await build({ entryPoints: ['tools/phase1/acceptance-run.ts', 'tests/support/node-io.ts', 'src/storage/io.ts'],
  outdir: 'work/acceptance', outbase: '.', outExtension: { '.js': '.cjs' },
  bundle: true, format: 'cjs', platform: 'node', target: 'node24', logLevel: 'warning' });
const require = createRequire(import.meta.url);
const checks = require(resolve('work/acceptance/tools/phase1/acceptance-run.cjs'));
const { NodeIO } = require(resolve('work/acceptance/tests/support/node-io.cjs'));
const { safeRoot } = require(resolve('work/acceptance/src/storage/io.cjs'));
safeRoot(root);
const io = new NodeIO(vault, root);

if (mode !== '--all') {
  try {
    if (mode === '--exports') console.log((await checks.statisticsExports(io, root)).join('\n'));
    else if (mode === '--cache') console.log(`PASS: ${await checks.checkCache(io, root)}`);
    else if (mode === '--authored') console.log(`PASS: ${await checks.checkAuthored(io, root)}`);
    else if (mode === '--session-stdin') {
      const chunks = []; let size = 0;
      for await (const chunk of process.stdin) {
        size += chunk.length;
        if (size > 256 * 1024) throw new Error('Copied note exceeds 256 KiB');
        chunks.push(chunk);
      }
      const source = Buffer.concat(chunks).toString('utf8');
      console.log(`PASS: ${await checks.checkSessionSource(io, root, source)}`);
    } else for (const pass of await checks.auditExisting(io, root)) console.log(`PASS: ${pass}`);
  } catch (error) {
    console.error(`FAIL: ${String(error.message).split(vault).join('<test-vault>')}`); process.exitCode = 1;
  }
} else {
  const runId = randomUUID(), runRoot = `FoundationAcceptance/${runId}`;
  await guardDestination(vault, resolve(vault, runRoot));
  // Exclusive allocation prevents a repeated run from writing into prior history.
  await mkdir(resolve(vault, runRoot), { recursive: false }).catch(async error => {
    if (error.code !== 'ENOENT') throw error;
    await mkdir(resolve(vault, 'FoundationAcceptance'), { recursive: true });
    await mkdir(resolve(vault, runRoot));
  });
  const report = { schemaVersion: 1, kind: 'phase1.acceptance', observedAt: new Date().toISOString(),
    platform: process.platform, arch: process.arch, node: process.version, runRoot, checks: [],
    limitsStatus: 'provisional; numeric review not completed',
    skipped: ['Manual Obsidian memory/startup/timing and responsiveness review (owner authorized skipping)',
      'Windows write-lock/crash and real sync checks', 'Actual Windows unsaved-buffer/owned-frontmatter write path'],
    providerTerms: 'unverified', authenticationLifecycle: 'unverified', productionIsolation: 'unverified',
    subscriptionFailureBehavior: 'unverified',
    windowsGptSmokeTest: 'previously passed; not rerun' };
  for (const [name, operation] of [
    ['Existing fixture audit (read-only)', () => checks.auditExisting(io, root)],
    ['Existing rebuilt cache (read-only)', async () => [await checks.checkCache(io, root)]],
    ['Isolated filesystem acceptance', () => checks.exerciseAcceptance(new NodeIO(vault, runRoot), runRoot)],
  ]) {
    try { report.checks.push({ name, status: 'PASS', details: await operation() }); }
    catch (error) { report.checks.push({ name, status: 'FAIL', error: String(error.message).split(vault).join('<test-vault>') }); }
  }
  try {
    const saved = JSON.parse(await readFile('work/phase1-scale.json', 'utf8'));
    assert.equal(saved.platform, process.platform, 'Stored benchmark is from a different platform');
    assert.deepEqual(saved.fixtures.map(fixture => fixture.events), [10000, 100000], 'Stored benchmark sizes differ');
    for (const fixture of saved.fixtures) {
      assert.equal(fixture.targetedSegmentReads, 1); assert.equal(fixture.fullIncrementalAgreement, true);
      assert.ok(safeRoot(fixture.root).startsWith('FoundationBenchmarks/'), 'Stored benchmark root is not a benchmark folder');
      await io.list(`${fixture.root}/Catalog`);
    }
    report.benchmark = { ...saved, status: 'RECORDED', note: 'Existing Node core report; not rerun and not an Obsidian measurement' };
  } catch (error) {
    if (error.code === 'ENOENT') report.benchmark = { status: 'NOT_AVAILABLE', note: 'Stored report or its vault fixtures are missing; no benchmark was rerun' };
    else report.checks.push({ name: 'Stored Node benchmark validation', status: 'FAIL', error: String(error.message).split(vault).join('<test-vault>') });
  }
  report.passed = report.checks.every(check => check.status === 'PASS');
  const path = `work/phase1-acceptance-${runId}.json`;
  await writeFile(path, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
  console.log(JSON.stringify(report, null, 2));
  console.log(`Report saved: ${path}`);
  if (!report.passed) process.exitCode = 1;
}
