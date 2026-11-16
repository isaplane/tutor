import { FileSystemAdapter } from 'obsidian';
import { lstat, open, opendir, realpath } from 'node:fs/promises';
import { constants } from 'node:fs';
import { join, resolve } from 'node:path';
import { bytes } from '../core/canonical';
import { STUDY_LIMITS } from '../core/study-records';
import { safeRoot } from '../storage/io';
import type { FileStat } from '../storage/io';
import type { StudyIO } from '../storage/study';
import { checkedMarkedVault, exclusiveMarkedCreate } from './exclusive-create';

const uuid = '[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}';
const digest = '[0-9a-f]{64}';
const filePattern = new RegExp(`^(?:(?:Domains|Goals|Competencies)/${uuid}\\.md|Records/(?:` +
  `(?:StudyPlanning|StudyLessons)/${uuid}/(?:Start\\.json|State/${digest}\\.json)|` +
  `StudyAttempts/${uuid}/(?:Start\\.json|(?:Intent|State)/${digest}\\.json)|` +
  `StudyApprovals/${uuid}/${digest}/${uuid}/(?:Intent|Commit)\\.json|StudyPolicies/${uuid}/Binding\\.json))$`);
const folderPattern = new RegExp(`^Records/(?:(?:StudyPlanning|StudyLessons)/${uuid}(?:/State)?|` +
  `StudyAttempts/${uuid}(?:/(?:Intent|State))?|` +
  `StudyApprovals/${uuid}/${digest}(?:/${uuid})?|StudyPolicies/${uuid})$`);

/** Dedicated local-record adapter; deliberately has no overwrite/delete methods.
 * No plugin command instantiates this until the native study-area milestone. */
export class ObsidianStudyIO implements StudyIO {
  private readonly base: string;
  private readonly prefix: string;
  constructor(adapter: FileSystemAdapter, root: string) {
    if (!(adapter instanceof FileSystemAdapter)) throw new Error('study_desktop_adapter_required');
    this.base = resolve(adapter.getBasePath()); this.prefix = `${safeRoot(root)}/`;
  }
  private allow(path: string, folder = false): void {
    if (!path.startsWith(this.prefix) || !(folder ? folderPattern : filePattern).test(path.slice(this.prefix.length)))
      throw new Error('study_create_path_refused');
  }
  private async inspect(path: string, folder = false) {
    this.allow(path, folder); await checkedMarkedVault(this.base, 'study');
    let current = this.base;
    const parts = path.split('/');
    for (let i = 0; i < parts.length; i++) {
      current = join(current, parts[i]!);
      let info;
      try { info = await lstat(current); }
      catch (error) { if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined; throw error; }
      if (info.isSymbolicLink() || await realpath(current) !== current ||
          (i < parts.length - 1 || folder ? !info.isDirectory() : !info.isFile() || info.nlink !== 1))
        throw new Error('study_create_path_refused');
      if (i === parts.length - 1) return info;
    }
    return undefined;
  }
  async create(path: string, text: string): Promise<void> {
    this.allow(path);
    if (bytes(text) > STUDY_LIMITS.recordBytes) throw new Error('study_record_bounds');
    await exclusiveMarkedCreate(this.base, path, text, 'study');
  }
  async stat(path: string): Promise<FileStat | undefined> {
    const info = await this.inspect(path); return info ? { size: info.size, mtime: info.mtimeMs } : undefined;
  }
  async read(path: string): Promise<string> {
    const info = await this.inspect(path);
    if (!info || info.size > STUDY_LIMITS.recordBytes) throw new Error('study_record_bounds_or_missing');
    const handle = await open(join(this.base, path), constants.O_RDONLY | constants.O_NOFOLLOW);
    try {
      const stat = await handle.stat();
      if (!stat.isFile() || stat.nlink !== 1 || stat.size > STUDY_LIMITS.recordBytes) throw new Error('study_record_bounds');
      const buffer = Buffer.alloc(STUDY_LIMITS.recordBytes + 1);
      let size = 0;
      while (size < buffer.length) {
        const read = await handle.read(buffer, size, buffer.length - size, null);
        if (!read.bytesRead) break; size += read.bytesRead;
      }
      if (size > STUDY_LIMITS.recordBytes) throw new Error('study_record_bounds');
      const text = buffer.subarray(0, size).toString('utf8');
      if (bytes(text) !== size) throw new Error('study_record_encoding');
      return text;
    } finally { await handle.close(); }
  }
  async list(folder: string, limit = STUDY_LIMITS.page * 2): Promise<string[]> {
    if (!Number.isInteger(limit) || limit < 1 || limit > 256) throw new Error('study_history_bounds');
    if (!await this.inspect(folder, true)) return [];
    const files: string[] = [], folders = [folder]; let entries = 0;
    for (let i = 0; i < folders.length; i++) {
      const parent = folders[i]!;
      this.allow(parent, true);
      const directory = await opendir(join(this.base, parent));
      for await (const entry of directory) {
        if (++entries > limit * 3 + 4) throw new Error('study_history_bounds');
        const path = `${parent}/${entry.name}`;
        if (entry.isSymbolicLink()) throw new Error('study_create_path_refused');
        if (entry.isDirectory()) {
          this.allow(path, true); await this.inspect(path, true); folders.push(path);
        } else {
          this.allow(path); await this.inspect(path); files.push(path);
          if (files.length > limit) throw new Error('study_history_bounds');
        }
      }
    }
    return files.sort();
  }
}
