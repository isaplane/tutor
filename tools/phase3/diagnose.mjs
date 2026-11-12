import { build } from 'esbuild';
import { mkdir, writeFile, readFile, lstat, realpath } from 'node:fs/promises';
import { resolve, relative, isAbsolute, sep } from 'node:path';
import { createRequire } from 'node:module';
import { randomUUID } from 'node:crypto';
import { parseArgs } from 'node:util';
import { markedVault } from '../phase1/disposable.mjs';

const entry = process.argv[3];
if (!process.argv[2] || !entry) throw new Error('Use: npm run diagnose:phase3 -- "marked vault" "absolute official bin/codex.js" [--root Learning] [--connect]');
const { values } = parseArgs({ args: process.argv.slice(4), options: {
  root: { type: 'string', default: 'Learning' }, connect: { type: 'boolean', default: false },
} });
const vault = await markedVault(process.argv[2]);
const output = resolve('work'), rel = relative(vault, output);
if (!rel || (!isAbsolute(rel) && rel !== '..' && !rel.startsWith(`..${sep}`))) throw new Error('Diagnostic output must be outside the disposable vault');
await mkdir('work', { recursive: true });
if ((await lstat(output)).isSymbolicLink() || await realpath(output) !== output) throw new Error('Symlinked diagnostic output refused');
await build({ entryPoints: ['tools/phase3/diagnose-run.ts'], outfile: 'work/phase3-diagnose.cjs',
  bundle: true, platform: 'node', format: 'cjs', target: 'node24', logLevel: 'warning' });
const { diagnoseCodexPreservingFiles } = createRequire(import.meta.url)(resolve('work/phase3-diagnose.cjs'));
let report;
try { report = await diagnoseCodexPreservingFiles(entry, vault, values.root, values.connect); }
catch { report = { schemaVersion: 2, kind: 'phase3.codex-diagnostic', observedAt: new Date().toISOString(),
  platform: process.platform, node: process.version, failure: 'preservation_check_failed', passed: false,
  evidence: 'Marker, selected-root or preservation check failed; no preservation or utility success is claimed.' }; }
report.toolVersion = JSON.parse(await readFile('package.json', 'utf8')).version;
const path = `work/phase3-diagnostic-${randomUUID()}.json`;
await writeFile(path, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify(report, null, 2)); console.log(`Report saved: ${path}`);
if (!report.passed) process.exitCode = 1;
