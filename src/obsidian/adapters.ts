import { MarkdownView, TFile, normalizePath } from 'obsidian';
import type { App, DataAdapter } from 'obsidian';
import type { NoteIO } from '../core/catalog';
import type { FileStat, RecordIO } from '../storage/io';

export class ObsidianRecordIO implements RecordIO {
  constructor(private adapter: DataAdapter) {}
  read(path: string): Promise<string> { return this.adapter.read(normalizePath(path)); }
  async mkdir(folder: string): Promise<void> {
    let path = '';
    for (const part of folder.split('/')) {
      path = path ? `${path}/${part}` : part;
      if (!await this.adapter.exists(path)) await this.adapter.mkdir(path);
    }
  }
  async write(path: string, text: string): Promise<void> {
    await this.mkdir(path.slice(0, path.lastIndexOf('/')));
    await this.adapter.write(normalizePath(path), text);
  }
  async append(path: string, text: string): Promise<void> { await this.adapter.append(normalizePath(path), text); }
  async stat(path: string): Promise<FileStat | undefined> {
    const stat = await this.adapter.stat(normalizePath(path));
    return stat?.type === 'file' ? { size: stat.size, mtime: stat.mtime } : undefined;
  }
  async list(folder: string): Promise<string[]> {
    if (!await this.adapter.exists(folder)) return [];
    const files: string[] = [], queue = [folder];
    for (let i = 0; i < queue.length; i++) {
      const entries = await this.adapter.list(queue[i]!);
      files.push(...entries.files); queue.push(...entries.folders);
    }
    return files;
  }
  async remove(path: string): Promise<void> {
    // Removal is intentionally limited to derived caches and completed journals.
    if (!/\/Records\/(Pending|Cache)\//.test(path)) throw new Error('Authoritative record deletion refused');
    await this.adapter.remove(normalizePath(path));
  }
}
export class ObsidianNoteIO implements NoteIO {
  constructor(private app: App, private root: string, private active: () => boolean) {}
  private view(path: string): MarkdownView | undefined {
    const views = this.app.workspace.getLeavesOfType('markdown').map(leaf => leaf.view)
      .filter((view): view is MarkdownView => view instanceof MarkdownView && view.file?.path === path);
    const active = this.app.workspace.getActiveViewOfType(MarkdownView);
    if (active?.file?.path === path && !views.includes(active)) views.push(active);
    if (views.length > 1) throw new Error('Close duplicate panes for this note before updating; buffers preserved');
    return views[0];
  }
  async list(): Promise<string[]> {
    return this.app.vault.getMarkdownFiles().filter(f => f.path.startsWith(`${this.root}/`) && !f.path.startsWith(`${this.root}/Records/`)).map(f => f.path);
  }
  private file(path: string): TFile {
    const file = this.app.vault.getAbstractFileByPath(path);
    if (!(file instanceof TFile)) throw new Error('Catalog note is missing');
    return file;
  }
  async read(path: string): Promise<string> {
    const view = this.view(path);
    return view?.file?.path === path ? view.editor.getValue() : this.app.vault.read(this.file(path));
  }
  async create(path: string, text: string): Promise<void> {
    if (!this.active()) throw new Error('Plugin unloaded');
    const io = new ObsidianRecordIO(this.app.vault.adapter);
    await io.mkdir(path.slice(0, path.lastIndexOf('/')));
    if (!this.active()) throw new Error('Plugin unloaded');
    await this.app.vault.create(path, text);
  }
  async process(path: string, mutate: (text: string) => string): Promise<void> {
    if (!this.active()) throw new Error('Plugin unloaded');
    const view = this.view(path);
    if (view?.file?.path === path) {
      const before = view.editor.getValue(), after = mutate(before);
      let start = 0;
      while (start < before.length && before[start] === after[start]) start++;
      let end = before.length, newEnd = after.length;
      while (end > start && newEnd > start && before[end - 1] === after[newEnd - 1]) { end--; newEnd--; }
      if (before !== after) view.editor.replaceRange(after.slice(start, newEnd), view.editor.offsetToPos(start), view.editor.offsetToPos(end));
    } else await this.app.vault.process(this.file(path), text => {
      if (!this.active()) throw new Error('Plugin unloaded');
      return mutate(text);
    });
  }
}
