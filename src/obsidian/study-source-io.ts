import { constants } from 'node:fs';
import { lstat, open, realpath } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { FileSystemAdapter, MarkdownView } from 'obsidian';
import type { App } from 'obsidian';
import { bytes, hash, newId } from '../core/canonical';
import { LIMITS, studySourceSchema } from '../core/schemas';
import type { SelectedSourceIO } from '../core/planning-context';
import { checkedMarkedVault } from './exclusive-create';

/** Read-only selected Markdown, including notes outside Learning. Reads cannot
 * allocate more than the note budget even if a file grows after stat. */
export class ObsidianStudySourceIO implements SelectedSourceIO {
  private readonly base: string;
  constructor(private app: App) {
    if (!(app.vault.adapter instanceof FileSystemAdapter)) throw new Error('study_desktop_adapter_required');
    this.base = resolve(app.vault.adapter.getBasePath());
  }
  private async inspect(path: string) {
    studySourceSchema.parse({ id: newId(), path, start: 0, end: 1, noteHash: hash(''), excerptHash: hash('') });
    await checkedMarkedVault(this.base, 'study'); let current = this.base;
    const parts = path.split('/');
    for (let i = 0; i < parts.length; i++) {
      current = join(current, parts[i]!);
      let info;
      try { info = await lstat(current); } catch (error) { if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined; throw error; }
      if (info.isSymbolicLink() || await realpath(current) !== current ||
          (i < parts.length - 1 ? !info.isDirectory() : !info.isFile() || info.nlink !== 1)) throw new Error('planning_source_path_refused');
      if (i === parts.length - 1) return info;
    }
    return undefined;
  }
  async stat(path: string) { const info = await this.inspect(path); return info ? { size: info.size } : undefined; }
  async read(path: string): Promise<string> {
    const info = await this.inspect(path);
    if (!info || info.size > LIMITS.noteBytes) throw new Error('planning_source_bounds_or_missing');
    const handle = await open(join(this.base, path), constants.O_RDONLY | constants.O_NOFOLLOW);
    let text: string;
    try {
      const stat = await handle.stat();
      if (!stat.isFile() || stat.nlink !== 1 || stat.size > LIMITS.noteBytes || stat.ino !== info.ino || stat.dev !== info.dev)
        throw new Error('planning_source_path_refused');
      const buffer = Buffer.alloc(LIMITS.noteBytes + 1); let size = 0;
      while (size < buffer.length) { const read = await handle.read(buffer, size, buffer.length - size, null); if (!read.bytesRead) break; size += read.bytesRead; }
      if (size > LIMITS.noteBytes) throw new Error('planning_source_bounds_or_missing');
      text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(buffer.subarray(0, size));
    } finally { await handle.close(); }
    const views = this.app.workspace.getLeavesOfType('markdown').map(leaf => leaf.view)
      .filter((view): view is MarkdownView => view instanceof MarkdownView && view.file?.path === path);
    const active = this.app.workspace.getActiveViewOfType(MarkdownView);
    if (active?.file?.path === path && !views.includes(active)) views.push(active);
    if (views.length > 1 || views.some(view => bytes(view.editor.getValue()) > LIMITS.noteBytes || view.editor.getValue() !== text))
      throw new Error('planning_source_unsaved');
    const current = await this.inspect(path);
    if (!current || current.ino !== info.ino || current.dev !== info.dev || current.size !== info.size || current.mtimeMs !== info.mtimeMs)
      throw new Error('study_source_stale');
    return text;
  }
}
