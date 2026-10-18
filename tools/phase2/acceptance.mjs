import { build } from 'esbuild';
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createRequire } from 'node:module';
import { randomUUID } from 'node:crypto';
import { markedVault, guardDestination } from '../phase1/disposable.mjs';

const vault = await markedVault(process.argv[2] ?? '/workspace/tutor-dev-vault-phase0');
const mode = process.argv[3] ?? '--all', root = process.argv[4] ?? 'Learning';
if (!['--all', '--audit', '--source-stdin', '--source-base64'].includes(mode)) throw new Error('Use --all, --audit, --source-stdin or --source-base64');
await mkdir('work', { recursive: true });
await build({ entryPoints: ['tools/phase2/acceptance-run.ts', 'tests/support/node-io.ts', 'src/storage/io.ts'],
  outdir: 'work/phase2-acceptance', outbase: '.', outExtension: { '.js': '.cjs' },
  bundle: true, format: 'cjs', platform: 'node', target: 'node24', logLevel: 'warning' });
const require = createRequire(import.meta.url);
const checks = require(resolve('work/phase2-acceptance/tools/phase2/acceptance-run.cjs'));
const { NodeIO } = require(resolve('work/phase2-acceptance/tests/support/node-io.cjs'));
const { safeRoot } = require(resolve('work/phase2-acceptance/src/storage/io.cjs')); safeRoot(root);
const io = new NodeIO(vault, root), runId = randomUUID();
const report = { schemaVersion: 1, kind: 'phase2.acceptance', observedAt: new Date().toISOString(),
  toolVersion: JSON.parse(await readFile('package.json', 'utf8')).version,
  auditDiagnosticVersion: 1,
  platform: process.platform, node: process.version, mode, checks: [],
  evidence: 'Node filesystem/core mock checks; real Obsidian interaction is separately owner-observed',
  limits: 'provisional; Windows performance review waived',
  unverified: ['provider terms', 'authentication lifecycle', 'production isolation', 'subscription failure behavior', 'Windows sync/locks'],
  previouslyPassed: ['Phase 1 Windows bounded acceptance', 'GPT Windows live smoke test'], rerun: false };
try {
  const baseline = await checks.fingerprints(io, root);
  if (mode === '--all') {
    const runRoot = `MockLessonAcceptance/${runId}`; report.runRoot = runRoot;
    await guardDestination(vault, resolve(vault, runRoot));
    await mkdir(resolve(vault, 'MockLessonAcceptance'), { recursive: true });
    await mkdir(resolve(vault, runRoot));
    report.result = await checks.exerciseLessons(new NodeIO(vault, runRoot), runRoot);
    report.checks.push({ name: 'Statistics/language lesson flow and cancellation recovery', status: 'PASS' });
  } else {
    let source;
    if (mode === '--source-stdin' || mode === '--source-base64') {
      const chunks = []; let size = 0;
      for await (const chunk of process.stdin) {
        size += chunk.length; if (size > 350 * 1024) throw new Error('Copied note exceeds its input budget'); chunks.push(chunk);
      }
      source = Buffer.concat(chunks).toString('utf8');
      if (mode === '--source-base64') {
        const encoded = source.trim();
        if (!/^[a-zA-Z0-9+/]*={0,2}$/.test(encoded)) throw new Error('Expected a base64 clipboard from the documented PowerShell command');
        source = Buffer.from(encoded, 'base64').toString('utf8');
      }
      if (Buffer.byteLength(source, 'utf8') > 256 * 1024) throw new Error('Copied note exceeds 256 KiB');
    }
    report.result = await checks.auditLessons(io, root, source);
    report.checks.push({ name: 'Saved lesson IDs, counts, lifecycle, snapshot hashes and output', status: 'PASS' });
  }
  assert.deepEqual(await checks.fingerprints(io, root), baseline, 'Existing learning files must remain byte-for-byte unchanged');
  report.checks.push({ name: 'Existing root file paths and SHA-256 preservation', status: 'PASS', files: Object.keys(baseline).length });
  report.passed = true;
} catch (error) {
  if (error.auditIssue) report.auditIssue = error.auditIssue;
  report.checks.push({ name: 'Phase 2 checks', status: 'FAIL', error: String(error.message).split(vault).join('<test-vault>') });
  report.passed = false; process.exitCode = 1;
}
const path = `work/phase2-acceptance-${runId}.json`;
await writeFile(path, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify(report, null, 2)); console.log(`Report saved: ${path}`);
