import { lstat, mkdir, readFile, readdir, stat, writeFile, appendFile, unlink } from 'node:fs/promises';
import { resolve, dirname, relative, sep } from 'node:path';
import type { RecordIO, FileStat } from '../../src/storage/io';
import type { NoteIO } from '../../src/core/catalog';

/** Benchmark-only adapter. Caller must validate the exact disposable-vault marker. */
export class NodeIO implements RecordIO, NoteIO {
  reads: string[] = [];
  constructor(readonly vault: string, readonly noteRoot: string) {}
  private full(path: string): string {
    const full = resolve(this.vault, path);
    if (!full.startsWith(`${resolve(this.vault)}${sep}`)) throw new Error('Vault-relative path required');
    return full;
  }
  private async guarded(path: string): Promise<string> {
    const full = this.full(path); let current = resolve(this.vault);
    for (const part of relative(this.vault, full).split(sep)) {
      current = resolve(current, part);
      try { if ((await lstat(current)).isSymbolicLink()) throw new Error('Symlink inside fixture refused'); }
      catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error; }
    }
    return full;
  }
  async read(path: string): Promise<string> { this.reads.push(path); return readFile(await this.guarded(path), 'utf8'); }
  async write(path: string, text: string): Promise<void> { const full = await this.guarded(path); await mkdir(dirname(full), { recursive: true }); await writeFile(full, text); }
  async append(path: string, text: string): Promise<void> { await appendFile(await this.guarded(path), text); }
  async stat(path: string): Promise<FileStat | undefined> {
    try { const s = await stat(await this.guarded(path)); return s.isFile() ? { size: s.size, mtime: s.mtimeMs } : undefined; }
    catch (error) { if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined; throw error; }
  }
  async list(folder?: string): Promise<string[]> {
    const root = await this.guarded(folder ?? `${this.noteRoot}/Catalog`), results: string[] = [], queue = [root];
    for (let i = 0; i < queue.length; i++) {
      const entries = await readdir(queue[i]!, { withFileTypes: true });
      for (const entry of entries) {
        const path = resolve(queue[i]!, entry.name);
        if (entry.isSymbolicLink()) throw new Error('Symlink inside fixture refused');
        if (entry.isDirectory()) queue.push(path);
        else results.push(relative(this.vault, path).split(sep).join('/'));
      }
    }
    return results;
  }
  async mkdir(folder: string): Promise<void> { await mkdir(await this.guarded(folder), { recursive: true }); }
  async remove(path: string): Promise<void> {
    if (!path.includes('/Records/Cache/') && !path.includes('/Records/Pending/')) throw new Error('Authoritative removal refused');
    await unlink(await this.guarded(path));
  }
  async create(path: string, text: string): Promise<void> {
    const full = await this.guarded(path); await mkdir(dirname(full), { recursive: true }); await writeFile(full, text, { flag: 'wx' });
  }
  async process(path: string, mutate: (text: string) => string): Promise<void> { await this.write(path, mutate(await this.read(path))); }
}
