import { build } from 'esbuild';
import { mkdir, readFile, writeFile, lstat, realpath } from 'node:fs/promises';
import { resolve, relative, isAbsolute } from 'node:path';
import { randomUUID } from 'node:crypto';
import { createRequire } from 'node:module';
import { markedVault } from '../phase1/disposable.mjs';

// Read-only collector of explicitly copied redacted plugin reports. This process
// never opens the authentication store, browser or network and cannot renew.
try {
  const [vaultArg, mode, rootArg = 'Learning', savedArg, ...extra] = process.argv.slice(2);
  if (!vaultArg || extra.length || !['--before', '--checkpoint', '--after'].includes(mode)) throw new Error();
  const vault = await markedVault(vaultArg), work = resolve('work'), rel = relative(vault, work);
  if (!rel || (!isAbsolute(rel) && rel !== '..' && !rel.startsWith('../') && !rel.startsWith('..\\'))) throw new Error();
  await mkdir(work, { recursive: true }); if (await realpath(work) !== work) throw new Error();
  await build({ entryPoints: ['tools/phase3/baseline.ts', 'tools/phase3/native-renewal-report.ts'], outdir: 'work/native-renewal-helper',
    bundle: true, format: 'cjs', platform: 'node', target: 'node24', outExtension: { '.js': '.cjs' }, logLevel: 'warning' });
  const require = createRequire(import.meta.url), { captureBaseline, compareBaseline } = require(resolve('work/native-renewal-helper/baseline.cjs'));
  const { nativeRenewalReportSchema, nativeRenewalStart, evaluateNativeRenewal } = require(resolve('work/native-renewal-helper/native-renewal-report.cjs'));
  if (mode === '--before') {
    if (savedArg !== undefined) throw new Error();
    const path = `work/phase3-native-renewal-${randomUUID()}.baseline.json`;
    await writeFile(path, JSON.stringify(await captureBaseline(vault, rootArg), null, 2) + '\n', { flag: 'wx' });
    console.log(JSON.stringify({ kind: 'phase3.native-renewal-baseline', baselineFile: path, helperAuthenticationRequests: 0, modelRequests: 0 }));
  } else {
    const path = resolve(savedArg ?? ''), name = relative(work, path);
    if (!/^phase3-native-renewal-[a-f0-9-]{36}\.baseline\.json$/.test(name) || await realpath(path) !== path ||
      !(await lstat(path)).isFile() || (await lstat(path)).size > 8 * 1024 * 1024) throw new Error();
    const chunks = []; let size = 0;
    for await (const chunk of process.stdin) { size += chunk.length; if (size > 16 * 1024) throw new Error(); chunks.push(chunk); }
    const copied = nativeRenewalReportSchema.parse(JSON.parse(Buffer.concat(chunks).toString('utf8').replace(/^\uFEFF/, '')));
    const baseline = JSON.parse(await readFile(path, 'utf8'));
    const preservation = compareBaseline(baseline, await captureBaseline(vault, rootArg));
    if (copied.vaultIdentity !== baseline.vaultIdentity || copied.learningRoot !== baseline.root || !preservation.passed ||
      Date.parse(copied.observedAt) < Date.parse(baseline.capturedAt) || Date.parse(copied.observedAt) > Date.now()) throw new Error();
    const firstPath = path.replace('.baseline.json', '.checkpoint.json');
    if (mode === '--checkpoint') {
      const start = nativeRenewalStart(copied);
      if (!start.ready) {
        console.error(`native_renewal_not_ready: ${start.reason}; no checkpoint created. Keep the selected registration and use the documented readiness steps. Do not force renewal.`);
        process.exitCode = 1;
      } else {
        await writeFile(firstPath, JSON.stringify(copied, null, 2) + '\n', { flag: 'wx' });
        console.log(JSON.stringify({ kind: 'phase3.native-renewal-checkpoint', saved: true, helperAuthenticationRequests: 0, modelRequests: 0 }));
      }
    } else {
      if (await realpath(firstPath) !== firstPath || !(await lstat(firstPath)).isFile() || (await lstat(firstPath)).size > 16 * 1024) throw new Error();
      const result = evaluateNativeRenewal(JSON.parse(await readFile(firstPath, 'utf8')), copied);
      const report = { schemaVersion: 1, kind: 'phase3.native-renewal-acceptance', observedAt: new Date().toISOString(), toolVersion: '0.3.5',
        nodeVersion: process.version, result, preservation, passed: result.passed && preservation.passed,
        helperAuthenticationRequests: 0, modelRequests: 0, liveReadiness: 'blocked' };
      const reportPath = `work/phase3-native-renewal-${randomUUID()}.json`;
      await writeFile(reportPath, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
      console.log(JSON.stringify(report, null, 2)); console.log(`Report saved: ${reportPath}`);
      if (!report.passed) process.exitCode = 1;
    }
  }
} catch {
  console.error('native_renewal_check_refused; retain all files and return this fixed error. Copy only the redacted plugin report, never credentials or callback URLs.');
  process.exitCode = 1;
}
