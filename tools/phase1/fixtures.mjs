import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { markedVault } from './disposable.mjs';

const vault = await markedVault(process.argv[2] ?? '/workspace/tutor-dev-vault-phase0');
await build({ entryPoints: ['tools/phase1/fixtures-run.ts'], outfile: 'work/fixtures-run.cjs',
  bundle: true, format: 'cjs', platform: 'node', target: 'node24', logLevel: 'warning' });
const { writeExamples } = createRequire(import.meta.url)(resolve('work/fixtures-run.cjs'));
console.log(await writeExamples(vault, process.argv[3] ?? 'Learning'));
