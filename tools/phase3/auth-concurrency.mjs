import { build } from 'esbuild';
import { mkdir, lstat, realpath, readFile, writeFile } from 'node:fs/promises';
import { resolve, relative, isAbsolute, sep } from 'node:path';
import { createRequire } from 'node:module';
import { randomUUID } from 'node:crypto';
import { markedVault } from '../phase1/disposable.mjs';

try {
  if (!process.argv[2] || process.argv.length > 4) throw new Error('arguments');
  const vault = await markedVault(process.argv[2]), output = resolve('work'), rel = relative(vault, output);
  if (!rel || (!isAbsolute(rel) && rel !== '..' && !rel.startsWith(`..${sep}`))) throw new Error('output_overlap');
  await mkdir(output, { recursive: true });
  if ((await lstat(output)).isSymbolicLink() || await realpath(output) !== output) throw new Error('output_link');
  const id = randomUUID(), name = `phase3-auth-concurrency-${id}`, childName = `phase3-auth-concurrency-child-${id}`;
  const bundle = resolve(output, `${name}.cjs`), child = resolve(output, `${childName}.cjs`);
  await build({ entryPoints: { [name]: 'tools/phase3/auth-concurrency-probe.ts', [childName]: 'tools/phase3/auth-concurrency-child.ts' },
    outdir: output, outExtension: { '.js': '.cjs' }, bundle: true, platform: 'node', format: 'cjs', target: 'node24', logLevel: 'warning' });
  const { diagnoseAuthConcurrency } = createRequire(import.meta.url)(bundle);
  const messages = { create: '1/6 Creating fresh generated records.', contend: '2/6 Checking the competing process.',
    reopen: '3/6 Reopening the completed rotation.', cancel: '4/6 Cancelling a generated renewal.',
    pending: '5/6 Checking that the interrupted renewal cannot replay.', cleanup: '6/6 Finishing owned cleanup.' };
  const report = { ...await diagnoseAuthConcurrency(vault, process.cwd(), child, process.argv[3] ?? 'Learning', stage => console.log(messages[stage])),
    toolVersion: JSON.parse(await readFile('package.json', 'utf8')).version };
  const path = `work/phase3-auth-concurrency-${id}.json`;
  await writeFile(path, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
  console.log(JSON.stringify(report, null, 2)); console.log(`Report saved: ${path}`);
  if (!report.passed) process.exitCode = 1;
} catch {
  console.error('auth_concurrency_check_refused; preserve existing files and return this fixed error.'); process.exitCode = 1;
}
