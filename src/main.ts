import { hostname } from 'node:os';
import { FileSystemAdapter, Modal, Notice, Plugin, PluginSettingTab, Setting, TFile } from 'obsidian';
import type { App, TAbstractFile } from 'obsidian';
import { z } from 'zod';
import { CatalogIndex, CatalogRepository } from './core/catalog';
import { bytes, canonical, hash, newId } from './core/canonical';
import { idSchema, LIMITS } from './core/schemas';
import { examples, exampleSession } from './domain-packs/examples';
import { ObsidianNoteIO, ObsidianRecordIO } from './obsidian/adapters';
import { requireDisposable } from './obsidian/disposable';
import { EvidenceLedger } from './storage/ledger';
import { safeFixturePath, safeRoot } from './storage/io';
import { entityFromNote } from './core/catalog';
import { LessonService } from './core/lessons';
import { LessonStore } from './storage/lessons';
import { MockProvider } from './providers/mock';
import { MarkdownView } from 'obsidian';

const settingsSchema = z.strictObject({ schemaVersion: z.literal(1), learningRoot: z.string(), writerId: idSchema });
type Settings = z.infer<typeof settingsSchema>;

class TextModal extends Modal {
  constructor(app: App, private title: string, private text: string, private closed: () => void) { super(app); }
  onOpen(): void {
    this.contentEl.createEl('h2', { text: this.title });
    this.contentEl.createEl('pre', { text: this.text });
  }
  onClose(): void { this.contentEl.empty(); this.closed(); }
}
class FixtureModal extends Modal {
  constructor(app: App, private path: string, private submit: (path: string) => void, private closed: () => void) { super(app); }
  onOpen(): void {
    this.contentEl.createEl('h2', { text: 'Import an evidence fixture' });
    new Setting(this.contentEl).setName('Fixture path').setDesc('Visible JSON file in this disposable vault.')
      .addText(input => input.setValue(this.path).onChange(value => { this.path = value; }))
      .addButton(button => button.setButtonText('Import').onClick(() => { this.submit(this.path); this.close(); }));
  }
  onClose(): void { this.contentEl.empty(); this.closed(); }
}

export default class FoundationPlugin extends Plugin {
  settings!: Settings;
  readonly catalog = new CatalogIndex();
  ledger!: EvidenceLedger;
  notes!: CatalogRepository;
  lessons!: LessonService;
  private draftNotice: Notice | undefined;
  private lessonSubmissions = new Set<string>();
  private lessonTasks = new Set<Promise<unknown>>();
  private running = true;
  private tasks: Promise<unknown> = Promise.resolve();
  private ready = false;
  private modals = new Set<Modal>();
  private changedFiles = new Map<string, { file: TAbstractFile; deleted: boolean }>();
  private refreshQueued = false;
  async onload(): Promise<void> {
    this.running = true;
    const io = new ObsidianRecordIO(this.app.vault.adapter);
    try {
      // Check before saving settings, creating folders or registering write commands.
      await requireDisposable(io);
      if (!this.running) return;
      const saved: unknown = await this.loadData();
      if (!this.running) return;
      this.settings = saved === null || saved === undefined ?
        { schemaVersion: 1, learningRoot: 'Learning', writerId: newId() } : settingsSchema.parse(saved);
      safeRoot(this.settings.learningRoot);
      if (!(this.app.vault.adapter instanceof FileSystemAdapter)) throw new Error('Desktop filesystem adapter required');
      const ownerKey = hash({ host: hostname(), vault: this.app.vault.adapter.getBasePath() });
      this.ledger = new EvidenceLedger(io, this.settings.learningRoot, this.settings.writerId, ownerKey);
      this.notes = new CatalogRepository(new ObsidianNoteIO(this.app, this.settings.learningRoot, () => this.running), this.catalog, this.settings.learningRoot);
      await this.catalog.rebuild(this.notes.io);
      if (!this.running) return;
      await this.ledger.initialize();
      if (!this.running) return;
      this.lessons = new LessonService(new LessonStore(io, this.settings.learningRoot), this.ledger, this.notes,
        new MockProvider({ delayMs: 600 }), text => {
          if (!this.running) return;
          if (text === 'Tutor is thinking…' || text === 'Tutor is replying…') {
            if (!this.draftNotice) this.draftNotice = new Notice(text, 0);
            else this.draftNotice.setMessage(text);
          } else { this.draftNotice?.hide(); this.draftNotice = undefined; new Notice(text, 5000); }
        });
      await this.saveData(this.settings);
      this.ready = true;
      this.registerEvent(this.app.vault.on('create', file => this.changed(file, false)));
      this.registerEvent(this.app.vault.on('modify', file => this.changed(file, false)));
      this.registerEvent(this.app.vault.on('delete', file => this.changed(file, true)));
      this.registerEvent(this.app.vault.on('rename', (file, oldPath) => {
        this.enqueue(async () => {
          this.catalog.update(oldPath); await this.ledger.refresh([oldPath, file.path]);
          await this.refreshNote(file);
        });
      }));
      this.registerEvent(this.app.workspace.on('editor-change', (_editor, view) => {
        if (this.running && view.editor && view.file?.path.startsWith(`${this.settings.learningRoot}/`)) {
          const text = view.editor.getValue(); this.catalog.update(view.file.path, text);
          try {
            const entity = entityFromNote(text);
            if (entity?.kind === 'session') this.lessonTask(async () => this.lessons.audit(entity.id, text));
          } catch { /* Invalid markers/YAML remain untouched; submission reports the error. */ }
        }
      }));
      this.addSettingTab(new FoundationSettings(this.app, this));
      this.command('initialize-examples', 'Initialize generic, statistics and language examples', () => this.initializeExamples());
      this.command('create-session', 'Create a session record for the active domain or competency', () => this.createSession());
      this.command('inspect-record', 'Inspect active catalog/session record', () => this.inspect());
      this.command('rebuild-index', 'Rebuild catalog and evidence indexes', async () => {
        await this.catalog.rebuild(this.notes.io); await this.ledger.rebuild(); await this.ledger.recover(); this.reportDiagnostics();
      });
      this.command('import-fixture', 'Import a validated evidence fixture', async () => {
        const modal = new FixtureModal(this.app, `${this.settings.learningRoot}/Fixtures/statistics.json`,
          path => this.enqueue(() => this.importPath(path)), () => this.modals.delete(modal));
        this.modals.add(modal); modal.open();
      });
      this.command('export-fixture', 'Export validated evidence for the active session', () => this.exportActive());
      this.command('storage-status', 'Inspect storage conflicts and unresolved records', async () => this.reportDiagnostics());
      this.command('start-mock-statistics', 'Start a statistics mock lesson', () => this.startLesson('statistics'));
      this.command('start-mock-language', 'Start a language mock lesson', () => this.startLesson('language'));
      // Capture the editor synchronously at invocation, before any queue or disk operation.
      for (const [id, name, fresh] of [
        ['submit-mock-answer', 'Submit mock lesson answer', false],
        ['new-mock-attempt', 'Submit as new mock attempt', true],
      ] as const) this.addCommand({ id, name, callback: () => {
        const view = this.app.workspace.getActiveViewOfType(MarkdownView), source = view?.editor.getValue();
        try {
          const entity = source === undefined ? undefined : entityFromNote(source);
          if (entity?.kind !== 'session' || !view?.file || this.catalog.path(entity.id) !== view.file.path)
            throw new Error('Open the unique mock lesson in an editable Markdown view');
          if (this.lessonSubmissions.has(entity.id)) { new Notice('Tutor is already replying. No second answer was submitted.'); return; }
          this.lessonSubmissions.add(entity.id);
          this.lessonTask(async () => {
            try { await this.lessons.submit(entity.id, source, fresh); }
            finally { this.lessonSubmissions.delete(entity.id); }
          });
        } catch (error) { new Notice(String(error)); }
      } });
      for (const [id, name, action] of [
        ['cancel-mock-turn', 'Cancel mock continuation', (id: string) => { this.lessons.cancel(id); return Promise.resolve(); }],
        ['pause-mock-lesson', 'Pause mock lesson', (id: string) => this.lessons.lifecycle(id, 'paused')],
        ['resume-mock-lesson', 'Resume mock lesson', (id: string) => this.lessons.resume(id)],
        ['complete-mock-lesson', 'Complete mock lesson', (id: string) => this.lessons.lifecycle(id, 'completed')],
      ] as const) this.addCommand({ id, name, callback: () => {
        try {
          const entity = this.activeEntity();
          if (entity.kind !== 'session') throw new Error('Open a mock lesson first');
          this.lessonTask(() => action(entity.id));
        } catch (error) { new Notice(String(error)); }
      } });
      this.command('open-recent-mock-lesson', 'Open most recent mock lesson (without submitting)', async () => {
        const sessions = this.catalog.entities().filter(e => e.kind === 'session').sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
        for (const session of sessions.slice(0, 50)) if (await this.lessons.store.load(session.id)) {
          const path = await this.lessons.reopen(session.id); await this.openPath(path); return;
        }
        throw new Error('No mock lesson among the 50 most recent sessions; open its note directly');
      });
      if (this.ledger.diagnostics().length || this.catalog.diagnostics().length) this.reportDiagnostics();
    } catch (error) {
      if (this.running) new Notice(`Adaptive Learning Foundation: ${error instanceof Error ? error.message : String(error)}`, 10000);
    }
  }
  onunload(): void {
    this.running = false; this.ready = false;
    this.lessons?.stop(); this.draftNotice?.hide(); this.draftNotice = undefined;
    for (const modal of this.modals) modal.close(); this.modals.clear();
    this.changedFiles.clear(); this.refreshQueued = false;
  }
  async settled(): Promise<void> {
    let current: Promise<unknown>;
    do { current = this.tasks; await current; } while (current !== this.tasks);
    if (this.ledger) await this.ledger.settled();
    await Promise.allSettled([...this.lessonTasks]);
    if (this.lessons) await this.lessons.settled();
  }
  private lessonTask(operation: () => Promise<void>): void {
    const task = (async () => {
      if (!this.running || !this.ready) return;
      await requireDisposable(this.ledger.io);
      if (this.running) await operation();
    })().catch(error => {
      if (this.running) new Notice(`Mock lesson: ${error instanceof Error ? error.message : String(error)}`, 10000);
    });
    this.lessonTasks.add(task); void task.finally(() => this.lessonTasks.delete(task));
  }
  private async openPath(path: string): Promise<void> {
    const file = this.app.vault.getAbstractFileByPath(path);
    if (this.running && file instanceof TFile) await this.app.workspace.getLeaf(false).openFile(file);
  }
  private async startLesson(pack: 'statistics' | 'language'): Promise<void> {
    await this.initializeExamples();
    const session = { ...exampleSession(pack), name: `${pack} mock lesson`, mode: 'guided' as const };
    await this.openPath(await this.lessons.start(session, pack));
  }
  private enqueue(operation: () => Promise<void>): void {
    this.tasks = this.tasks.then(async () => {
      if (this.running && this.ready) {
        await requireDisposable(this.ledger.io);
        if (this.running) await operation();
      }
    }).catch(error => {
      if (this.running) new Notice(`Foundation: ${error instanceof Error ? error.message : String(error)}`, 10000);
    });
  }
  private command(id: string, name: string, callback: () => Promise<void>): void {
    this.addCommand({ id, name, callback: () => this.enqueue(callback) });
  }
  private changed(file: TAbstractFile, deleted: boolean): void {
    if (!file.path.startsWith(`${this.settings.learningRoot}/`)) return;
    const records = `${this.settings.learningRoot}/Records/`;
    if (file.path.startsWith(records) && !['Events/', 'Responses/', 'Commits/', 'Conflicts/'].some(folder => file.path.startsWith(records + folder))) return;
    this.changedFiles.set(file.path, { file, deleted });
    if (this.refreshQueued) return;
    this.refreshQueued = true;
    this.enqueue(async () => {
      const files = [...this.changedFiles]; this.changedFiles.clear(); this.refreshQueued = false;
      await this.ledger.refresh(files.map(([path]) => path));
      for (const [path, entry] of files) {
        if (entry.deleted) this.catalog.update(path); else await this.refreshNote(entry.file);
      }
    });
  }
  private async refreshNote(file: TAbstractFile): Promise<void> {
    if (file instanceof TFile && file.extension === 'md' && file.path.startsWith(`${this.settings.learningRoot}/`) &&
        !file.path.startsWith(`${this.settings.learningRoot}/Records/`))
      this.catalog.update(file.path, await this.notes.io.read(file.path));
  }
  private show(title: string, value: unknown): void {
    if (!this.running) return;
    const modal = new TextModal(this.app, title, JSON.stringify(value, null, 2), () => this.modals.delete(modal));
    this.modals.add(modal); modal.open();
  }
  private reportDiagnostics(): void {
    const catalog = this.catalog.diagnostics(), records = this.ledger.diagnostics();
    this.show('Foundation storage status', { catalog: catalog.slice(0, 100), records: records.slice(0, 100),
      totalCatalogIssues: catalog.length, totalRecordIssues: records.length,
      providerTerms: 'unverified', authenticationLifecycle: 'unverified', productionIsolation: 'unverified' });
  }
  private async initializeExamples(): Promise<void> {
    let created = 0;
    for (const note of examples()) {
      if (this.catalog.entities().some(e => e.id === note.entity.id)) continue;
      await this.notes.create(note.entity, note.body); created++;
    }
    new Notice(`Created ${created} example definitions; existing notes were preserved.`);
  }
  private activeEntity() {
    const file = this.app.workspace.getActiveFile();
    if (!file) throw new Error('Open a catalog or session note first');
    const entity = this.catalog.entities().find(e => this.catalog.path(e.id) === file.path);
    if (!entity) throw new Error('Active note has no unique valid tutor ID');
    return entity;
  }
  private async createSession(): Promise<void> {
    const entity = this.activeEntity();
    const domainId = entity.kind === 'domain' ? entity.id : 'domainId' in entity ? entity.domainId : undefined;
    if (!domainId) throw new Error('Open a domain or competency note');
    const domain = this.catalog.resolve(domainId, 'domain');
    if (domain?.kind !== 'domain') throw new Error('Domain is unresolved');
    const targets = entity.kind === 'competency' ? [entity.id] : entity.kind === 'goal' ? entity.targetCompetencyIds : this.catalog.entities()
      .filter(e => e.kind === 'competency' && e.domainId === domainId).map(e => e.id).slice(0, 128);
    const session = { ...exampleSession(domain.pack.id), domainId, targetCompetencyIds: targets, name: `${domain.name} session`,
      ...(entity.kind === 'goal' ? { goalId: entity.id } : {}) };
    const path = await this.notes.create(session, `# ${session.name}\n\nSession record only. Write your notes here.\n\n${targets.map(id => `[[../Competencies/${id}|Competency]]`).join('\n')}\n`);
    const file = this.app.vault.getAbstractFileByPath(path);
    if (this.running && file instanceof TFile) await this.app.workspace.getLeaf(false).openFile(file);
  }
  private async inspect(): Promise<void> {
    const entity = this.activeEntity();
    const ids = entity.kind === 'competency' ? [entity.id] : entity.kind === 'session' || entity.kind === 'goal' ? entity.targetCompetencyIds :
      entity.kind === 'concept' ? entity.competencyIds : [];
    const evidence = [];
    for (const id of ids.slice(0, 16)) {
      const projection = await this.ledger.observations(id, this.catalog);
      evidence.push({ ...projection, diagnostics: projection.diagnostics.slice(0, 100), totalIssues: projection.diagnostics.length });
    }
    this.show('Catalog record and effective evidence', { entity, evidence, diagnostics: this.catalog.problemsFor(entity.id) });
  }
  private async importPath(value: string): Promise<void> {
    const path = safeFixturePath(value);
    const io = this.ledger.io;
    const stat = await io.stat(path);
    if (!stat || stat.size > LIMITS.bundleBytes) throw new Error('Fixture is missing or exceeds 2 MiB');
    const text = await io.read(path);
    if (bytes(text) > LIMITS.bundleBytes) throw new Error('Fixture exceeds 2 MiB');
    const result = await this.ledger.importFixture(JSON.parse(text));
    this.show('Fixture import result', result);
  }
  private async exportActive(): Promise<void> {
    const entity = this.activeEntity();
    if (entity.kind !== 'session') throw new Error('Open a session record');
    const fixtures = await this.ledger.exportSession(entity.id);
    const prefix = `${this.settings.learningRoot}/Records/Exports/${newId()}`;
    for (let i = 0; i < fixtures.length; i++) await this.ledger.io.write(`${prefix}-${i + 1}.json`, canonical(fixtures[i]));
    new Notice(`Exported ${fixtures.length} bounded fixture files under Records/Exports.`);
  }
  async changeRoot(value: string): Promise<void> {
    await requireDisposable(new ObsidianRecordIO(this.app.vault.adapter));
    if (!this.running) return;
    const root = safeRoot(value);
    await this.saveData({ ...this.settings, learningRoot: root });
    new Notice('Learning folder saved. Disable and enable the plugin to use it. Existing records remain at their original path.');
  }
}

class FoundationSettings extends PluginSettingTab {
  constructor(app: App, private plugin: FoundationPlugin) { super(app, plugin); }
  display(): void {
    this.containerEl.empty();
    this.containerEl.createEl('h2', { text: 'Adaptive Learning Foundation' });
    let value = this.plugin.settings.learningRoot;
    new Setting(this.containerEl).setName('Learning folder').setDesc('Visible vault-relative folder. Reload after saving; this does not move records.')
      .addText(text => text.setValue(value).onChange(next => { value = next; }))
      .addButton(button => button.setButtonText('Save').onClick(() => {
        void this.plugin.changeRoot(value).catch(error => new Notice(error instanceof Error ? error.message : String(error)));
      }));
    this.containerEl.createEl('p', { text: 'Phase 2 offers local scripted mock lessons. Submit explicitly; no grading, mastery or live provider.' });
  }
}
