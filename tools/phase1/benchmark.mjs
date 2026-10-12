import { build } from 'esbuild';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createRequire } from 'node:module';
import { markedVault, guardDestination } from './disposable.mjs';

const vault = await markedVault(process.argv[2] ?? '/workspace/tutor-dev-vault-phase0');
await guardDestination(vault, resolve(vault, 'FoundationBenchmarks'));
await mkdir('work', { recursive: true });
await build({ entryPoints: ['tools/phase1/benchmark-run.ts'], bundle: true, platform: 'node', format: 'cjs', target: 'node24',
  outfile: 'work/benchmark-run.cjs', logLevel: 'warning' });
const { runBenchmarks } = createRequire(import.meta.url)(resolve('work/benchmark-run.cjs'));
const result = await runBenchmarks(vault);
await writeFile('work/phase1-scale.json', JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify(result, null, 2));
