import { build } from 'esbuild';
import { mkdir, readFile, writeFile, lstat, realpath } from 'node:fs/promises';
import { resolve, relative, isAbsolute } from 'node:path';
import { randomUUID } from 'node:crypto';
import { createRequire } from 'node:module';
import { markedVault } from '../phase1/disposable.mjs';

// Reads only the marked Learning root and explicitly supplied redacted clipboard
// reports. No auth store, browser, model or historical acceptance is invoked.
try {
  const [vaultArg, mode, rootArg, savedArg] = process.argv.slice(2);
  if (!vaultArg || !['--before', '--checkpoint', '--after'].includes(mode)) throw new Error();
  const vault = await markedVault(vaultArg), root = rootArg ?? 'Learning', work = resolve('work');
  const rel = relative(vault, work);
  if (!rel || (!isAbsolute(rel) && rel !== '..' && !rel.startsWith('../') && !rel.startsWith('..\\'))) throw new Error();
  await mkdir(work, { recursive: true });
  if (await realpath(work) !== work) throw new Error();
  await build({ entryPoints: ['tools/phase3/baseline.ts', 'tools/phase3/native-auth-report.ts'], outdir: 'work/native-auth-helper',
    bundle: true, format: 'cjs', platform: 'node', target: 'node24', outExtension: { '.js': '.cjs' }, logLevel: 'warning' });
  const require = createRequire(import.meta.url), { captureBaseline, compareBaseline } = require(resolve('work/native-auth-helper/baseline.cjs'));
  const { nativeAuthReportSchema, evaluateNativeAuth } = require(resolve('work/native-auth-helper/native-auth-report.cjs'));
  if (mode === '--before') {
    const path = `work/phase3-native-auth-${randomUUID()}.baseline.json`;
    await writeFile(path, JSON.stringify(await captureBaseline(vault, root), null, 2) + '\n', { flag: 'wx' });
    console.log(JSON.stringify({ kind: 'phase3.native-auth-baseline', baselineFile: path, modelRequests: 0 }));
  } else {
    const path = resolve(savedArg ?? ''), name = relative(work, path);
    if (!/^phase3-native-auth-[a-f0-9-]{36}\.baseline\.json$/.test(name) || await realpath(path) !== path ||
      !(await lstat(path)).isFile() || (await lstat(path)).size > 8 * 1024 * 1024) throw new Error();
    const chunks = []; let size = 0;
    for await (const chunk of process.stdin) { size += chunk.length; if (size > 16 * 1024) throw new Error(); chunks.push(chunk); }
    const copied = nativeAuthReportSchema.parse(JSON.parse(Buffer.concat(chunks).toString('utf8').replace(/^\uFEFF/, '')));
    const baseline = JSON.parse(await readFile(path, 'utf8'));
    const preservation = compareBaseline(baseline, await captureBaseline(vault, root));
    if (copied.vaultIdentity !== baseline.vaultIdentity || copied.learningRoot !== baseline.root) throw new Error();
    const firstPath = path.replace('.baseline.json', '.checkpoint.json');
    if (mode === '--checkpoint') {
      await writeFile(firstPath, JSON.stringify(copied, null, 2) + '\n', { flag: 'wx' });
      console.log(JSON.stringify({ kind: 'phase3.native-auth-checkpoint', saved: true, modelRequests: 0 }));
    } else {
      if (await realpath(firstPath) !== firstPath || !(await lstat(firstPath)).isFile() || (await lstat(firstPath)).size > 16 * 1024) throw new Error();
      const result = evaluateNativeAuth(JSON.parse(await readFile(firstPath, 'utf8')), copied);
      const report = { schemaVersion: 1, kind: 'phase3.native-auth-acceptance', observedAt: new Date().toISOString(), toolVersion: '0.3.3',
        nodeVersion: process.version, result, preservation, passed: result.passed && preservation.passed, modelRequests: 0, liveReadiness: 'blocked' };
      const reportPath = `work/phase3-native-auth-${randomUUID()}.json`;
      await writeFile(reportPath, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
      console.log(JSON.stringify(report, null, 2)); console.log(`Report saved: ${reportPath}`);
      if (!report.passed) process.exitCode = 1;
    }
  }
} catch {
  console.error('native_auth_check_refused; retain existing files and return this fixed error. Do not post clipboard contents unless they are the redacted plugin report.');
  process.exitCode = 1;
}
