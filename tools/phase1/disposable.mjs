import { lstat, readFile, realpath } from 'node:fs/promises';
import { resolve, relative, sep } from 'node:path';

export async function markedVault(value) {
  const vault = resolve(value);
  if (await realpath(vault) !== vault) throw new Error('Symlinked vault target refused');
  const marker = resolve(vault, '.tutor-phase0-test-vault');
  if (!(await lstat(marker)).isFile() || await readFile(marker, 'utf8') !== 'Disposable Adaptive Learning Phase 0 vault\n')
    throw new Error('Exact disposable-vault marker required; target was left unchanged');
  return vault;
}
/** Check every existing component before mkdir/copy can follow a symlink. */
export async function guardDestination(vault, destination) {
  const rel = relative(vault, destination);
  if (!rel || rel.startsWith('..') || resolve(vault, rel) !== destination) throw new Error('Vault-relative destination required');
  let path = vault;
  for (const part of rel.split(sep)) {
    path = resolve(path, part);
    try { if ((await lstat(path)).isSymbolicLink()) throw new Error('Symlinked destination refused'); }
    catch (error) { if (error.code !== 'ENOENT') throw error; }
  }
}
