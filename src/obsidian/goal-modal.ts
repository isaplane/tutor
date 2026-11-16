import { Modal, Setting } from 'obsidian';
import type { App } from 'obsidian';
import type { CatalogIndex } from '../core/catalog';
import type { GoalEdit, GoalEditor } from '../core/goals';

export interface GoalModalPort {
  catalog: CatalogIndex; editor: GoalEditor;
  task<T>(operation: () => Promise<T>): Promise<T>;
  saved(path: string): void; closed(): void;
}
const errors: Record<string, string> = {
  goal_fields_refused: 'Enter a name, at least one target, a priority from 0 to 100 and valid field lengths.',
  goal_domain_required: 'Choose an existing, unique subject.',
  goal_targets_refused: 'Every target must be an existing, unique competency in this subject.',
  catalog_edit_conflict: 'The goal or its definitions changed. Your draft is retained. Reopen the current goal before saving.',
  goal_unavailable: 'The goal is missing or has a conflicting identity. Existing notes are preserved.',
};
export const goalErrorMessage = (error: unknown) => errors[error instanceof Error ? error.message : ''] ??
  'The goal could not be saved. Your draft and existing notes are retained.';

/** Explicit owned-frontmatter edits. No HTML rendering of authored labels. */
export class GoalModal extends Modal {
  private opened = false;
  private busy = false;
  private status = 'Edit the goal, then save explicitly.';
  private domainOffset = 0;
  private targetOffset = 0;
  private target = '';
  private priority: string;
  private body: HTMLElement | undefined;
  private statusEl: HTMLElement | undefined;
  constructor(app: App, private readonly draft: GoalEdit, private readonly port: GoalModalPort) {
    super(app); this.draft = structuredClone(draft); this.priority = String(draft.fields.priority);
  }
  onOpen(): void {
    this.opened = true; this.contentEl.createEl('h2', { text: this.draft.id ? 'Edit goal' : 'New goal' });
    this.statusEl = this.contentEl.createEl('p', { attr: { role: 'status', 'aria-live': 'polite' } });
    this.body = this.contentEl.createEl('div', { attr: { class: 'tutor-settings tutor-planner' } }); this.render();
  }
  onClose(): void { this.opened = false; this.contentEl.empty(); this.port.closed(); }
  private render(): void {
    if (!this.opened || !this.body || !this.statusEl) return;
    const body = this.body; body.empty(); body.setAttribute('aria-busy', String(this.busy)); this.statusEl.setText(this.status);
    const fields = this.draft.fields;
    if (!this.draft.id) {
      const domains = this.port.catalog.page('domain', this.domainOffset);
      new Setting(body).setName('Subject').addDropdown(dropdown => {
        dropdown.addOption('', 'Choose subject');
        const current = this.port.catalog.resolve(fields.domainId, 'domain');
        if (current?.kind === 'domain') dropdown.addOption(current.id, current.name);
        for (const domain of domains.items) if (domain.kind === 'domain') dropdown.addOption(domain.id, domain.name);
        dropdown.setValue(fields.domainId).setDisabled(this.busy).onChange(id => {
          fields.domainId = id; fields.targetCompetencyIds = []; this.target = ''; this.targetOffset = 0; this.render();
        });
      });
      if (domains.total > 32) this.pages(body, 'Subjects', domains.total, this.domainOffset, value => { this.domainOffset = value; });
    } else {
      const domain = this.port.catalog.resolve(fields.domainId, 'domain');
      body.createEl('p', { text: `Subject: ${domain?.kind === 'domain' ? domain.name : 'Unavailable'}.` });
    }
    new Setting(body).setName('Name').addText(input => input.setValue(fields.name).setDisabled(this.busy).onChange(value => { fields.name = value; }));
    new Setting(body).setName('Description').addText(input => input.setValue(fields.description).setDisabled(this.busy).onChange(value => { fields.description = value; }));
    new Setting(body).setName('Desired performance').setDesc('Describe what you want to be able to do.')
      .addText(input => input.setValue(fields.performanceStandard).setDisabled(this.busy).onChange(value => { fields.performanceStandard = value; }));
    new Setting(body).setName('Priority').setDesc('0–100; higher values rank first among ready activities.')
      .addText(input => input.setValue(this.priority).setDisabled(this.busy).onChange(value => { this.priority = value; }));
    new Setting(body).setName('Status').addDropdown(dropdown => {
      for (const status of ['active', 'paused', 'completed', 'archived']) dropdown.addOption(status, status.charAt(0).toUpperCase() + status.slice(1));
      dropdown.setValue(fields.status).setDisabled(this.busy).onChange(value => { fields.status = value as typeof fields.status; });
    });
    const existing = this.draft.id ? this.port.catalog.resolve(this.draft.id, 'goal') : undefined;
    if (existing?.kind === 'goal' && existing.deadline) body.createEl('p', { text: `Existing deadline retained: ${new Date(existing.deadline).toLocaleString()}.` });
    body.createEl('h3', { text: `Targets (${fields.targetCompetencyIds.length})` });
    for (const id of fields.targetCompetencyIds) {
      const competency = this.port.catalog.resolve(id, 'competency');
      new Setting(body).setName(competency?.kind === 'competency' ? competency.name : `Unavailable target: ${id}`)
        .addButton(button => button.setButtonText('Remove target').setDisabled(this.busy).onClick(() => {
          fields.targetCompetencyIds = fields.targetCompetencyIds.filter(value => value !== id); this.render();
        }));
    }
    if (fields.domainId) {
      const targets = this.port.catalog.page('competency', this.targetOffset, 32, fields.domainId);
      new Setting(body).setName('Add target').addDropdown(dropdown => {
        dropdown.addOption('', 'Choose competency');
        for (const item of targets.items) if (item.kind === 'competency' && !fields.targetCompetencyIds.includes(item.id)) dropdown.addOption(item.id, item.name);
        dropdown.setValue(this.target).setDisabled(this.busy).onChange(id => { this.target = id; });
      }).addButton(button => button.setButtonText('Add target').setDisabled(this.busy || fields.targetCompetencyIds.length >= 128).onClick(() => {
        if (this.target && !fields.targetCompetencyIds.includes(this.target)) fields.targetCompetencyIds.push(this.target);
        this.target = ''; this.render();
      }));
      if (targets.total > 32) this.pages(body, 'Competencies', targets.total, this.targetOffset, value => { this.targetOffset = value; this.target = ''; });
    }
    new Setting(body).setName('Save goal').setDesc('Changes only this goal definition. Learning evidence and other note content are preserved.')
      .addButton(button => button.setButtonText('Save goal').setDisabled(this.busy).onClick(() => this.save()))
      .addButton(button => button.setButtonText('Cancel').onClick(() => this.close()));
  }
  private pages(body: HTMLElement, label: string, total: number, offset: number, change: (value: number) => void): void {
    new Setting(body).setName(label).setDesc(`${offset + 1}–${Math.min(offset + 32, total)} of ${total}`)
      .addButton(button => button.setButtonText('Previous page').setDisabled(this.busy || !offset).onClick(() => { change(Math.max(0, offset - 32)); this.render(); }))
      .addButton(button => button.setButtonText('Next page').setDisabled(this.busy || offset + 32 >= total).onClick(() => { change(offset + 32); this.render(); }));
  }
  private save(): void {
    if (!this.opened || this.busy) return;
    this.draft.fields.priority = /^\d{1,3}$/.test(this.priority) ? Number(this.priority) : NaN;
    this.busy = true; this.status = 'Saving goal…'; this.render();
    const guard = () => { if (!this.opened) throw new Error('planner_closed'); };
    void this.port.task(async () => {
      guard(); const path = await this.port.editor.save(this.draft, guard);
      if (this.opened) { this.port.saved(path); this.close(); }
    }).catch(error => { if (this.opened) this.status = goalErrorMessage(error); })
      .finally(() => { this.busy = false; this.render(); });
  }
}
