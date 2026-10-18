import { build } from 'esbuild';
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile, lstat, realpath } from 'node:fs/promises';
import { resolve, relative } from 'node:path';
import { createRequire } from 'node:module';
import { randomUUID } from 'node:crypto';
import { markedVault, guardDestination } from '../phase1/disposable.mjs';

const vault = await markedVault(process.argv[2] ?? '/workspace/tutor-dev-vault-phase0');
const mode = process.argv[3] ?? '--fixtures', root = process.argv[4] ?? 'Learning';
if (!['--fixtures', '--audit', '--source-base64', '--baseline', '--compare'].includes(mode)) throw new Error('Use --fixtures, --audit, --source-base64, --baseline or --compare');
await mkdir('work', { recursive: true });
await build({ entryPoints: ['tools/phase3/acceptance-run.ts', 'tools/phase3/baseline.ts', 'tests/support/node-io.ts', 'src/storage/io.ts', 'src/providers/readiness.ts'],
  outdir: 'work/phase3-acceptance', outbase: '.', outExtension: { '.js': '.cjs' }, bundle: true, format: 'cjs', platform: 'node', target: 'node24', logLevel: 'warning' });
const require = createRequire(import.meta.url), checks = require(resolve('work/phase3-acceptance/tools/phase3/acceptance-run.cjs'));
const { NodeIO } = require(resolve('work/phase3-acceptance/tests/support/node-io.cjs'));
const { safeRoot } = require(resolve('work/phase3-acceptance/src/storage/io.cjs')); safeRoot(root);
const { PROVIDER_GATES } = require(resolve('work/phase3-acceptance/src/providers/readiness.cjs'));
const { captureBaseline, compareBaseline } = require(resolve('work/phase3-acceptance/tools/phase3/baseline.cjs'));
const io = new NodeIO(vault, root), runId = randomUUID();
const report = { schemaVersion: 1, kind: 'phase3.acceptance', observedAt: new Date().toISOString(),
  toolVersion: JSON.parse(await readFile('package.json', 'utf8')).version,
  platform: process.platform, node: process.version, mode, gates: PROVIDER_GATES,
  evidence: mode === '--fixtures' ? 'Synthetic GPT protocol plus actual disposable filesystem; no Codex, login, network or inference' : 'Read-only saved GPT lesson data; no provider or desktop interaction',
  limits: 'provisional', modelRequests: 0, priorWindowsAcceptanceRerun: false, checks: [] };
try {
  const baseline = ['--baseline', '--compare'].includes(mode) ? undefined : await checks.fingerprints(io, root);
  if (mode === '--baseline') {
    const captured = await captureBaseline(vault, root), path = `work/phase3-baseline-${runId}.json`;
    if (!relative(vault, resolve(path)).startsWith('..')) throw new Error('Baseline must be outside the vault');
    await writeFile(path, JSON.stringify(captured, null, 2) + '\n', { flag: 'wx' });
    report.result = { baselineFile: path, originalFiles: captured.files.length, capturedAt: captured.capturedAt };
  } else if (mode === '--compare') {
    const file = resolve(process.argv[5] ?? ''), rel = relative(resolve('work'), file), info = await lstat(file);
    if (!/^phase3-baseline-[a-f0-9-]{36}\.json$/.test(rel) || await realpath(file) !== file || !info.isFile() || info.size > 8 * 1024 * 1024)
      throw new Error('Choose the saved work/phase3-baseline report from this machine');
    report.result = compareBaseline(JSON.parse(await readFile(file, 'utf8')), await captureBaseline(vault, root));
    assert.ok(report.result.passed);
  } else if (mode === '--fixtures') {
    const runRoot = `GptIntegrationFixtures/${runId}`; report.runRoot = runRoot;
    await guardDestination(vault, resolve(vault, runRoot));
    await mkdir(resolve(vault, 'GptIntegrationFixtures'), { recursive: true }); await mkdir(resolve(vault, runRoot));
    report.result = await checks.exerciseGptFixtures(new NodeIO(vault, runRoot), runRoot);
  } else {
    let source;
    if (mode === '--source-base64') {
      const chunks = []; let size = 0;
      for await (const chunk of process.stdin) { size += chunk.length; if (size > 350 * 1024) throw new Error('source_budget'); chunks.push(chunk); }
      const encoded = Buffer.concat(chunks).toString('utf8').trim();
      if (!/^[a-zA-Z0-9+/]*={0,2}$/.test(encoded)) throw new Error('source_encoding');
      source = Buffer.from(encoded, 'base64').toString('utf8');
      if (Buffer.byteLength(source) > 256 * 1024) throw new Error('source_budget');
    }
    report.result = await checks.auditGptLessons(io, root, source);
  }
  report.checks.push({ name: ['--baseline', '--compare'].includes(mode) ? 'Bounded file baseline capture/comparison' : 'Bounded GPT integration fixtures or saved-data audit', status: 'PASS' });
  if (baseline) {
    assert.deepEqual(await checks.fingerprints(io, root), baseline);
    report.checks.push({ name: 'Original selected-root paths/SHA-256 preserved', status: 'PASS', files: Object.keys(baseline).length });
  }
  report.passed = true;
} catch {
  // Assertion diffs can contain full snapshots. Keep learner/model text out of reports.
  report.checks.push({ name: 'Phase 3 integration check', status: 'FAIL', error: 'fixture_or_saved_data_check_failed; inspect locally without posting learner text' });
  report.passed = false; process.exitCode = 1;
}
const path = `work/phase3-acceptance-${runId}.json`;
await writeFile(path, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify(report, null, 2)); console.log(`Report saved: ${path}`);
