import { build } from 'esbuild';
import { mkdir, mkdtemp, readFile, writeFile, lstat, realpath, rm } from 'node:fs/promises';
import { resolve, relative, isAbsolute, join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { createRequire } from 'node:module';
import { markedVault } from '../phase1/disposable.mjs';

// Read-only collector: exact marked root plus an explicitly copied, redacted
// receipt. No credential store, browser, network or clipboard API is opened here.
let bundle;
try {
  const [vaultArg, mode, root = 'Learning', savedArg, ...extra] = process.argv.slice(2);
  if (!vaultArg || extra.length || !['--before', '--after'].includes(mode)) throw new Error();
  const vault = await markedVault(vaultArg), work = resolve('work'), rel = relative(vault, work);
  if (!rel || (!isAbsolute(rel) && rel !== '..' && !rel.startsWith('../') && !rel.startsWith('..\\'))) throw new Error();
  await mkdir(work, { recursive: true }); if (await realpath(work) !== work) throw new Error();
  bundle = await mkdtemp(join(work, 'native-unload-helper-'));
  await build({ entryPoints: { baseline: 'tools/phase3/baseline.ts', unload: 'src/obsidian/subscription-unload.ts' }, outdir: bundle,
    bundle: true, format: 'cjs', platform: 'node', target: 'node24', outExtension: { '.js': '.cjs' }, logLevel: 'warning' });
  const require = createRequire(import.meta.url), { captureBaseline, compareBaseline } = require(join(bundle, 'baseline.cjs'));
  const { nativeUnloadReportSchema, evaluateNativeUnload } = require(join(bundle, 'unload.cjs'));
  await rm(bundle, { recursive: true }); bundle = undefined;
  if (mode === '--before') {
    if (savedArg !== undefined) throw new Error();
    const path = `work/phase3-native-unload-${randomUUID()}.baseline.json`;
    await writeFile(path, JSON.stringify(await captureBaseline(vault, root), null, 2) + '\n', { flag: 'wx' });
    console.log(JSON.stringify({ kind: 'phase3.native-unload-baseline', baselineFile: path, helperAuthenticationRequests: 0, modelRequests: 0 }));
  } else {
    const path = resolve(savedArg ?? ''), name = relative(work, path);
    if (!/^phase3-native-unload-[a-f0-9-]{36}\.baseline\.json$/.test(name)) throw new Error();
    const info = await lstat(path);
    if (!info.isFile() || info.isSymbolicLink() || info.nlink !== 1 || info.size > 8 * 1024 * 1024 || await realpath(path) !== path) throw new Error();
    const chunks = []; let size = 0;
    for await (const chunk of process.stdin) { size += chunk.length; if (size > 24 * 1024) throw new Error(); chunks.push(chunk); }
    const copied = nativeUnloadReportSchema.parse(JSON.parse(Buffer.concat(chunks).toString('utf8').replace(/^\uFEFF/, '')));
    const baseline = JSON.parse(await readFile(path, 'utf8'));
    const preservation = compareBaseline(baseline, await captureBaseline(vault, root));
    if (copied.context.vaultIdentity !== baseline.vaultIdentity || copied.context.learningRoot !== baseline.root ||
      Date.parse(copied.receipt.preparedAt) < Date.parse(baseline.capturedAt) || Date.parse(copied.observedAt) > Date.now()) throw new Error();
    const result = evaluateNativeUnload(copied);
    const modelRequests = Math.max(copied.current.auth.modelRequests,
      ...[copied.receipt.prepared, copied.receipt.before, copied.receipt.after].map(snapshot => snapshot?.auth.modelRequests ?? 0));
    const report = { schemaVersion: 1, kind: 'phase3.native-unload-acceptance', observedAt: new Date().toISOString(), toolVersion: '0.3.7',
      nodeVersion: process.version, result, preservation, passed: result.passed && preservation.passed,
      helperAuthenticationRequests: 0, modelRequests, liveReadiness: 'blocked' };
    const output = `work/phase3-native-unload-${randomUUID()}.json`;
    await writeFile(output, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
    console.log(JSON.stringify(report, null, 2)); console.log(`Report saved: ${output}`);
    if (!report.passed) process.exitCode = 1;
  }
} catch {
  console.error('native_unload_check_refused; retain existing files and return this fixed error. Copy only the redacted unload report, never credentials or callback URLs.');
  process.exitCode = 1;
} finally {
  if (bundle) try { await rm(bundle, { recursive: true, force: true }); }
  catch { console.error('native_unload_helper_cleanup_failed; retain existing files.'); process.exitCode = 1; }
}
