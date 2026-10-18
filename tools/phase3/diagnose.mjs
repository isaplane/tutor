import { build } from 'esbuild';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createRequire } from 'node:module';
import { randomUUID } from 'node:crypto';
import { markedVault } from '../phase1/disposable.mjs';

const entry = process.argv[3];
if (!process.argv[2] || !entry || process.argv.slice(4).some(arg => arg !== '--connect')) throw new Error('Use: npm run diagnose:phase3 -- "marked vault" "absolute official bin/codex.js" [--connect]');
const vault = await markedVault(process.argv[2]);
await mkdir('work', { recursive: true });
await build({ entryPoints: ['tools/phase3/diagnose-run.ts'], outfile: 'work/phase3-diagnose.cjs',
  bundle: true, platform: 'node', format: 'cjs', target: 'node24', logLevel: 'warning' });
const { diagnoseCodex } = createRequire(import.meta.url)(resolve('work/phase3-diagnose.cjs'));
const report = { ...await diagnoseCodex(entry, vault, process.argv.includes('--connect')),
  toolVersion: JSON.parse(await readFile('package.json', 'utf8')).version };
const path = `work/phase3-diagnostic-${randomUUID()}.json`;
await writeFile(path, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify(report, null, 2)); console.log(`Report saved: ${path}`);
if (!report.passed) process.exitCode = 1;
