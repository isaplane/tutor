import { createHash } from 'node:crypto';
import { lstat, readFile, readdir, realpath } from 'node:fs/promises';
import { resolve, relative, isAbsolute, sep } from 'node:path';
import { z } from 'zod';
import { hash } from '../../src/core/canonical';
import { safeRoot } from '../../src/storage/io';
import { VAULT_MARKER, VAULT_MARKER_TEXT } from '../../src/obsidian/disposable';

// Operational bounds remain provisional, not measured performance promises.
const LIMIT = { files: 16_384, fileBytes: 16 * 1024 * 1024, totalBytes: 128 * 1024 * 1024 };
const digest = z.string().regex(/^[a-f0-9]{64}$/);
export const baselineSchema = z.strictObject({ schemaVersion: z.literal(1), kind: z.literal('phase3.file-baseline'),
  capturedAt: z.iso.datetime(), vaultIdentity: digest, root: z.string().max(120),
  files: z.array(z.strictObject({ path: z.string().max(1024), bytes: z.number().int().min(0).max(LIMIT.fileBytes), sha256: digest })).max(LIMIT.files),
});
export type FileBaseline = z.infer<typeof baselineSchema>;

/** Byte fingerprints, no file contents. Every read stays inside the selected
 * marked disposable root; symlinked components and non-regular files fail. */
export async function captureBaseline(value: string, root: string): Promise<FileBaseline> {
  safeRoot(root);
  const vault = resolve(value);
  if (await realpath(vault) !== vault || !(await lstat(resolve(vault, VAULT_MARKER))).isFile() ||
      await readFile(resolve(vault, VAULT_MARKER), 'utf8') !== VAULT_MARKER_TEXT) throw new Error('exact_disposable_marker_required');
  const directory = resolve(vault, root), rel = relative(vault, directory);
  if (!rel || isAbsolute(rel) || rel.startsWith(`..${sep}`)) throw new Error('baseline_root_refused');
  let current = vault;
  for (const component of rel.split(sep)) {
    current = resolve(current, component);
    try { if ((await lstat(current)).isSymbolicLink()) throw new Error('baseline_symlink_refused'); }
    catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error; }
  }
  const files: FileBaseline['files'] = [], queue = [directory]; let total = 0, entries = 0;
  for (let i = 0; i < queue.length; i++) {
    let children;
    try { children = await readdir(queue[i]!, { withFileTypes: true }); }
    catch (error) { if (i === 0 && (error as NodeJS.ErrnoException).code === 'ENOENT') break; throw error; }
    for (const child of children) {
      if (++entries > LIMIT.files || child.isSymbolicLink()) throw new Error('baseline_bounds_or_symlink');
      const path = resolve(queue[i]!, child.name);
      if (child.isDirectory()) { queue.push(path); continue; }
      const info = await lstat(path);
      if (!info.isFile() || info.isSymbolicLink() || info.size > LIMIT.fileBytes || (total += info.size) > LIMIT.totalBytes) throw new Error('baseline_file_bounds');
      const data = await readFile(path);
      if (data.length !== info.size) throw new Error('baseline_changed_during_capture');
      files.push({ path: relative(vault, path).split(sep).join('/'), bytes: data.length, sha256: createHash('sha256').update(data).digest('hex') });
    }
  }
  files.sort((a, b) => a.path.localeCompare(b.path));
  return baselineSchema.parse({ schemaVersion: 1, kind: 'phase3.file-baseline', capturedAt: new Date().toISOString(), vaultIdentity: hash(vault), root, files });
}
export function compareBaseline(raw: unknown, current: FileBaseline) {
  const previous = baselineSchema.parse(raw); safeRoot(previous.root);
  if (previous.vaultIdentity !== current.vaultIdentity || previous.root !== current.root) throw new Error('baseline_vault_or_root_mismatch');
  const oldPaths = new Set<string>(), now = new Map(current.files.map(file => [file.path, file]));
  let unchanged = 0, changed = 0, missing = 0;
  for (const file of previous.files) {
    if (!file.path.startsWith(`${previous.root}/`) || file.path.includes('\\') || file.path.split('/').some(p => !p || p === '.' || p === '..') || oldPaths.has(file.path))
      throw new Error('baseline_path_invalid');
    oldPaths.add(file.path);
    const found = now.get(file.path);
    if (!found) missing++;
    else if (found.bytes !== file.bytes || found.sha256 !== file.sha256) changed++;
    else unchanged++;
  }
  return { passed: changed === 0 && missing === 0, originalFiles: previous.files.length, unchanged, changed, missing,
    added: current.files.filter(file => !oldPaths.has(file.path)).length, capturedAt: previous.capturedAt,
    evidence: 'Original file-byte baseline comparison; new files allowed. Does not attest manual actions. Disable plugin before capture, then reload to start a fresh event segment.' };
}
