import { lstat, mkdir, open, readFile, realpath } from 'node:fs/promises';
import { join } from 'node:path';
import { bytes } from '../core/canonical';
import { VAULT_MARKER, VAULT_MARKER_TEXT } from './disposable';

export async function checkedDirectory(folder: string, prefix: string): Promise<void> {
  const stat = await lstat(folder);
  if (!stat.isDirectory() || stat.isSymbolicLink() || await realpath(folder) !== folder)
    throw new Error(`${prefix}_create_path_refused`);
}
export async function checkedMarkedVault(base: string, prefix: string): Promise<void> {
  await checkedDirectory(base, prefix);
  const marker = join(base, VAULT_MARKER), stat = await lstat(marker);
  if (!stat.isFile() || stat.isSymbolicLink() || stat.size !== bytes(VAULT_MARKER_TEXT) ||
      await readFile(marker, 'utf8') !== VAULT_MARKER_TEXT) throw new Error(`${prefix}_test_vault_required`);
}
/** Callers retain their own narrow allowlist and byte budgets. No exists/write
 * emulation: an uncertain write/flush/close never grants a fresh capability. */
export async function exclusiveMarkedCreate(base: string, path: string, text: string, prefix: string): Promise<void> {
  if (path.split('/').some(part => !part || part === '.' || part === '..') || /[\\:\x00-\x1f]/.test(path))
    throw new Error(`${prefix}_create_path_refused`);
  await checkedMarkedVault(base, prefix);
  const parts = path.split('/'); let parent = base;
  for (const part of parts.slice(0, -1)) {
    parent = join(parent, part);
    try { await mkdir(parent); } catch (error) { if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error; }
    await checkedDirectory(parent, prefix);
  }
  const handle = await open(join(parent, parts.at(-1)!), 'wx', 0o600);
  try { await handle.writeFile(text, 'utf8'); await handle.sync(); }
  finally { await handle.close(); }
}
