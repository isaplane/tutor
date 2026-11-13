import { build } from 'esbuild';
import { mkdir, realpath, writeFile } from 'node:fs/promises';
import { resolve, relative, isAbsolute } from 'node:path';
import { randomUUID } from 'node:crypto';
import { createRequire } from 'node:module';
import { markedVault, guardDestination } from '../phase1/disposable.mjs';

// New v3 durability check only. Historical acceptance/auth diagnostics are not
// invoked. Existing selected-root bytes are compared, never edited or repaired.
try {
  const [argument, root = 'Learning', ...extra] = process.argv.slice(2);
  if (!argument || extra.length) throw new Error();
  const vault = await markedVault(argument), work = resolve('work'), rel = relative(vault, work);
  if (!rel || (!isAbsolute(rel) && rel !== '..' && !rel.startsWith('../') && !rel.startsWith('..\\'))) throw new Error();
  await mkdir(work, { recursive: true }); if (await realpath(work) !== work) throw new Error();
  await build({ entryPoints: ['tools/phase3/direct-lessons-check.ts', 'tools/phase3/baseline.ts', 'tests/support/node-io.ts'],
    outdir: 'work/direct-lessons-helper', outbase: '.', outExtension: { '.js': '.cjs' }, bundle: true,
    format: 'cjs', platform: 'node', target: 'node24', logLevel: 'warning' });
  const require = createRequire(import.meta.url), base = resolve('work/direct-lessons-helper');
  const { captureBaseline, compareBaseline } = require(resolve(base, 'tools/phase3/baseline.cjs'));
  const { exerciseDirectLessons } = require(resolve(base, 'tools/phase3/direct-lessons-check.cjs'));
  const { NodeIO } = require(resolve(base, 'tests/support/node-io.cjs'));
  const baseline = await captureBaseline(vault, root), runId = randomUUID(), runRoot = `DirectLessonFixtures/${runId}`;
  const report = { schemaVersion: 1, kind: 'phase3.direct-lessons-check', observedAt: new Date().toISOString(), toolVersion: '0.3.4',
    platform: process.platform, nodeVersion: process.version, exactMarkerVerified: true, runRoot, modelRequests: 0, authenticationRequests: 0,
    passed: false, liveReadiness: 'blocked', result: null, preservation: null, failure: null };
  try {
    await guardDestination(vault, resolve(vault, runRoot));
    await mkdir(resolve(vault, 'DirectLessonFixtures'), { recursive: true }); await mkdir(resolve(vault, runRoot));
    report.result = await exerciseDirectLessons(new NodeIO(vault, runRoot), runRoot);
  } catch { report.failure = 'direct_lesson_fixture_failed'; }
  try { report.preservation = compareBaseline(baseline, await captureBaseline(vault, root)); }
  catch { report.failure = 'direct_lesson_preservation_unverified'; }
  report.passed = report.result?.passed === true && report.preservation?.passed === true && report.failure === null;
  const path = `work/phase3-direct-lessons-${runId}.json`;
  await writeFile(path, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
  console.log(JSON.stringify(report, null, 2)); console.log(`Report saved: ${path}`);
  if (!report.passed) process.exitCode = 1;
} catch {
  console.error('direct_lesson_check_refused; retain existing files and return this fixed error. No authentication or model request was made.');
  process.exitCode = 1;
}
