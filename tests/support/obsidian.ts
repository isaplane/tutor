import type { App, Command, PluginManifest } from 'obsidian';
import { MemoryIO } from './memory';

export class ElementStub {
  children: ElementStub[] = [];
  settings: Setting[] = [];
  style = { cssText: '' };
  attributes: Record<string, string> = {};
  constructor(public tag = 'div', public text = '') {}
  createEl(tag: string, options: { text?: string; attr?: Record<string, string> } = {}): ElementStub {
    const child = new ElementStub(tag, options.text); child.attributes = { ...options.attr }; this.children.push(child); return child;
  }
  setText(text: string): void { this.text = text; }
  setAttribute(name: string, value: string): void { this.attributes[name] = value; }
  empty(): void { this.children = []; this.settings = []; }
}
type Ref = { off: () => void };
export class EventsStub {
  callbacks = new Map<string, Set<(...args: unknown[]) => unknown>>();
  on<T extends unknown[]>(event: string, cb: (...args: T) => unknown): Ref {
    const callbacks = this.callbacks.get(event) ?? new Set<(...args: unknown[]) => unknown>();
    const callback = cb as (...args: unknown[]) => unknown;
    callbacks.add(callback); this.callbacks.set(event, callbacks);
    return { off: () => { callbacks.delete(callback); } };
  }
  emit(event: string, ...args: unknown[]): void { for (const callback of this.callbacks.get(event) ?? []) callback(...args); }
  listenerCount(): number { return [...this.callbacks.values()].reduce((n, callbacks) => n + callbacks.size, 0); }
}
export class TFile {
  extension: string;
  constructor(public path: string) { this.extension = path.split('.').pop()!; }
}
export class FileSystemAdapter {
  constructor(readonly io: MemoryIO) {}
  getBasePath(): string { return '/disposable/mock/vault'; }
  read(path: string): Promise<string> { return this.io.read(path); }
  write(path: string, text: string): Promise<void> { return this.io.write(path, text); }
  append(path: string, text: string): Promise<void> { return this.io.append(path, text); }
  async exists(path: string): Promise<boolean> { return this.io.files.has(path) || [...this.io.files.keys()].some(p => p.startsWith(`${path}/`)); }
  async stat(path: string) { const stat = await this.io.stat(path); return stat ? { ...stat, type: 'file' } : null; }
  async list(folder: string) {
    return { files: [...this.io.files.keys()].filter(p => p.startsWith(`${folder}/`)), folders: [] };
  }
  async mkdir(): Promise<void> { /* Directories are implicit. */ }
  remove(path: string): Promise<void> { return this.io.remove(path); }
}
export class EditorStub {
  edits = 0;
  constructor(public text: string) {}
  getValue(): string { return this.text; }
  offsetToPos(offset: number) {
    const prefix = this.text.slice(0, offset).split('\n'); return { line: prefix.length - 1, ch: prefix.at(-1)!.length };
  }
  replaceRange(text: string, from: { line: number; ch: number }, to: { line: number; ch: number }): void {
    const offset = (pos: { line: number; ch: number }) => this.text.split('\n').slice(0, pos.line).reduce((n, line) => n + line.length + 1, 0) + pos.ch;
    const start = offset(from), end = offset(to); this.text = this.text.slice(0, start) + text + this.text.slice(end); this.edits++;
  }
}
export class MarkdownView {
  constructor(public file: TFile, public editor: EditorStub) {}
}
export class VaultStub extends EventsStub {
  readonly adapter: FileSystemAdapter;
  constructor(readonly io: MemoryIO) { super(); this.adapter = new FileSystemAdapter(io); }
  getFiles(): TFile[] { return [...this.io.files.keys()].map(p => new TFile(p)); }
  getMarkdownFiles(): TFile[] { return [...this.io.files.keys()].filter(p => p.endsWith('.md')).map(p => new TFile(p)); }
  getAbstractFileByPath(path: string): TFile | null { return this.io.files.has(path) ? new TFile(path) : null; }
  read(file: TFile): Promise<string> { return this.io.read(file.path); }
  async create(path: string, text: string): Promise<TFile> { await this.io.create(path, text); const file = new TFile(path); this.emit('create', file); return file; }
  async process(file: TFile, mutate: (text: string) => string): Promise<void> { await this.io.process(file.path, mutate); this.emit('modify', file); }
}
export class WorkspaceStub extends EventsStub {
  active: TFile | undefined;
  view: MarkdownView | undefined;
  leaves: { view: MarkdownView }[] = [];
  getLeavesOfType(): { view: MarkdownView }[] { return this.leaves; }
  getActiveFile(): TFile | undefined { return this.active; }
  getActiveViewOfType(): MarkdownView | undefined { return this.view; }
  getLeaf() { return { openFile: async (file: TFile) => { this.active = file; } }; }
}
export class AppStub {
  vault: VaultStub;
  workspace = new WorkspaceStub();
  saved: unknown = null;
  constructor(readonly io = new MemoryIO()) { this.vault = new VaultStub(io); }
  asApp(): App { return this as unknown as App; }
}
export class Plugin {
  commands: Command[] = [];
  refs: Ref[] = [];
  settingsTabs: unknown[] = [];
  constructor(public app: App, public manifest: PluginManifest) {}
  async loadData(): Promise<unknown> { return (this.app as unknown as AppStub).saved; }
  async saveData(value: unknown): Promise<void> { (this.app as unknown as AppStub).saved = value; }
  addCommand(command: Command): void { this.commands.push(command); }
  registerEvent(ref: Ref): void { this.refs.push(ref); }
  addSettingTab(tab: unknown): void { this.settingsTabs.push(tab); }
  onunload(): void { /* Overridden by plugin. */ }
  unload(): void { this.onunload(); for (const ref of this.refs) ref.off(); this.refs = []; this.commands = []; }
}
export class PluginSettingTab {
  containerEl = new ElementStub();
  constructor(public app: App, public plugin: unknown) {}
}
export class Modal {
  contentEl = new ElementStub();
  static shown: Modal[] = [];
  constructor(public app: App) {}
  onOpen(): void { /* Overridden. */ }
  onClose(): void { /* Overridden. */ }
  open(): void { Modal.shown.push(this); this.onOpen(); }
  close(): void { this.onClose(); }
}
export class Notice {
  static messages: string[] = [];
  constructor(message: string) { Notice.messages.push(message); }
  setMessage(message: string): void { Notice.messages.push(message); }
  hide(): void { /* UI-only operation. */ }
}
export class ControlStub {
  value = ''; disabled = false;
  placeholder = '';
  change: (value: string) => void = () => {};
  setValue(value: string): this { this.value = value; return this; }
  setPlaceholder(value: string): this { this.placeholder = value; return this; }
  setDisabled(value: boolean): this { this.disabled = value; return this; }
  addOption(): this { return this; }
  onChange(callback: (value: string) => void): this { this.change = callback; return this; }
}
export class ButtonStub {
  text = ''; disabled = false;
  callback: () => unknown = () => {};
  setButtonText(value: string): this { this.text = value; return this; }
  setDisabled(value: boolean): this { this.disabled = value; return this; }
  onClick(callback: () => unknown): this { this.callback = callback; return this; }
  click(): void { if (!this.disabled) void this.callback(); }
}
export class Setting {
  name = ''; description = '';
  buttons: ButtonStub[] = []; inputs: ControlStub[] = []; dropdowns: ControlStub[] = [];
  constructor(public element: ElementStub) { element.settings.push(this); }
  setName(value: string): this { this.name = value; return this; }
  setDesc(value: string): this { this.description = value; return this; }
  addText(callback: (control: ControlStub) => unknown): this { const control = new ControlStub(); this.inputs.push(control); callback(control); return this; }
  addTextArea(callback: (control: ControlStub) => unknown): this { return this.addText(callback); }
  addDropdown(callback: (control: ControlStub) => unknown): this { const control = new ControlStub(); this.dropdowns.push(control); callback(control); return this; }
  addButton(callback: (button: ButtonStub) => unknown): this { const button = new ButtonStub(); this.buttons.push(button); callback(button); return this; }
}
export const normalizePath = (path: string): string => path;
