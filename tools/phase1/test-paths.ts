import { basename, join } from 'node:path';

// The flat tests/*.test.ts glob is bundled into work/tests on every platform.
export function compiledTestFiles(entries: string[], paths = { basename, join }): string[] {
  return entries.map(entry => paths.join('work', 'tests', `${paths.basename(entry, '.ts')}.cjs`));
}
