import { build } from 'esbuild';
import { mkdir, lstat, realpath, readFile, writeFile } from 'node:fs/promises';
import { resolve, relative, isAbsolute, sep } from 'node:path';
import { createRequire } from 'node:module';
import { randomUUID } from 'node:crypto';
import { markedVault } from '../phase1/disposable.mjs';

if (!process.argv[2] || process.argv.length > 4) throw new Error('Use: npm run diagnose:phase3-protection -- "local marked disposable vault" [Learning]');
const vault = await markedVault(process.argv[2]);
const output = resolve('work'), rel = relative(vault, output);
if (!rel || (!isAbsolute(rel) && rel !== '..' && !rel.startsWith(`..${sep}`))) throw new Error('Diagnostic output must be outside the vault');
await mkdir(output, { recursive: true });
if ((await lstat(output)).isSymbolicLink() || await realpath(output) !== output) throw new Error('Symlinked diagnostic output refused');
const id = randomUUID(), bundle = resolve(output, `phase3-protection-${id}.cjs`);
await build({ entryPoints: ['tools/phase3/protection-probe.ts'], outfile: bundle, bundle: true,
  platform: 'node', format: 'cjs', target: 'node24', logLevel: 'warning' });
const { diagnoseLocalProtection } = createRequire(import.meta.url)(bundle);
const report = { ...await diagnoseLocalProtection(vault, process.cwd(), process.argv[3] ?? 'Learning'),
  toolVersion: JSON.parse(await readFile('package.json', 'utf8')).version };
const path = `work/phase3-protection-${id}.json`;
await writeFile(path, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify(report, null, 2)); console.log(`Report saved: ${path}`);
if (!report.passed) process.exitCode = 1;
