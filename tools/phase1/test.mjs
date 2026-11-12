import { build } from 'esbuild';
import { globSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { compiledTestFiles } from './test-paths.ts';

const entries = globSync('tests/*.test.ts');
await build({
  entryPoints: entries, outdir: 'work/tests', outExtension: { '.js': '.cjs' },
  bundle: true, platform: 'node', format: 'cjs', target: 'node24',
  external: ['esbuild'],
  alias: { obsidian: './tests/support/obsidian.ts' }, logLevel: 'warning',
});
const result = spawnSync(process.execPath, ['--test', '--test-isolation=none', ...compiledTestFiles(entries)], { stdio: 'inherit' });
process.exitCode = result.status ?? 1;
