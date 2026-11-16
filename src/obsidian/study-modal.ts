import { Modal, Notice, Setting } from 'obsidian';
import type { App } from 'obsidian';
import { bytes, hash } from '../core/canonical';
import type { NativeStudyAreas } from '../core/native-study';
import type { StudyAreaFields, StudyAreaRead } from '../core/study-areas';
import type { ApprovalRef, StudyProposal } from '../core/study-records';
import type { StudyHistoryEntry } from '../storage/study-history';
import type { PlanningAttemptView } from '../core/study-planning';
import { inspectPlanningOutput } from '../core/planning-output';

export interface StudyModalPort {
  native: NativeStudyAreas;
  task<T>(operation: () => Promise<T>): Promise<T>;
  closed(): void;
}
const errors: Record<string, string> = {
  planning_preparation_refused: 'Choose ChatGPT in settings, connect your personal sign-in, select a current model and review credit use off. Then refresh this area before trying a new request.',
  planning_source_unsaved: 'Save the selected source note and close duplicate panes before using it.',
  planning_source_range: 'Paste one exact, unique passage from the saved Markdown note (up to 4 KiB).',
  planning_source_bounds_or_missing: 'Choose an existing Markdown note no larger than 256 KiB.',
  study_source_stale: 'A selected source changed. Edit the brief and select its current passage before planning.',
  study_input_stale: 'This draft is out of date. Refresh the area and request a new draft.',
  planning_context_stale: 'This draft is out of date. Refresh the area and request a new draft.',
  study_draft_stale: 'This draft changed elsewhere. Refresh the area before deciding.',
  study_approval_conflict: 'Another approval or an incomplete local write needs review. Open Details and saved work.',
  catalog_edit_conflict: 'The area changed while you were editing. Your text is retained; reopen the current area before saving.',
  study_changes_required: 'Describe the changes you would like before asking the AI.',
  planning_cancelled: 'Planning cancelled. Saved work is retained.',
  study_brief_required: 'Enter a name (up to 200 characters) and a learning brief (up to 4 KiB).',
};
export const studyErrorMessage = (error: unknown) => errors[error instanceof Error ? error.message : ''] ??
  'This action could not finish. Saved work is retained. Details and saved work has the local status.';

const planningReasons: Record<string, string> = {
  subscription_http_timeout: 'The planning request timed out.',
  subscription_http_failed: 'The connection failed during planning.',
  subscription_http_rejected: 'The planning service refused the request.',
  subscription_http_response_bounds: 'The planning response exceeded Tutor’s transfer size limit.',
  subscription_event_bounds: 'The planning response exceeded Tutor’s stream limits.',
  subscription_output_bounds: 'The outline text exceeded Tutor’s size limit.',
  subscription_stream_interrupted: 'The response ended before Tutor could verify completion.',
  subscription_unexpected_capability: 'Tutor could not validate an event in the AI response.',
  subscription_stream_protocol: 'Tutor could not validate the AI response stream.',
  subscription_invalid_output: 'The AI response did not match the required planning format.',
  planning_output_refused: 'The AI response did not match the required planning format.',
  planning_context_count: 'The outline did not include enough distinct practice contexts.',
  planning_context_stale: 'The planning inputs changed during the request.',
  oauth_model_catalog_expired: 'The selected model list expired during planning.',
};
export function planningResultMessage(view: PlanningAttemptView): string {
  const state = view.attempt.state;
  if (state.status === 'validated') return view.published ? 'The outline is ready to review.' :
    'The outline was validated but could not be opened for review. Open Details and saved work to inspect it and recover locally.';
  if (state.status === 'cancelled') return 'Planning cancelled. Saved work is available in Details and saved work.';
  const output = planningOutputInspection(view);
  const reason = output?.code.startsWith('unapproved_') ? 'The AI tried to reuse an item that is not in the agreed outline.' :
    output?.code === 'input_hash_mismatch' ? 'The AI response did not match this planning request.' :
      planningReasons[state.diagnostic?.code ?? state.failure ?? ''] ?? 'Planning stopped before an outline was ready to review.';
  return `${reason} Your brief and any received text are saved. Open Details and saved work for the failure details. No automatic retry is running.`;
}
function planningOutputInspection(view: PlanningAttemptView) {
  const state = view.attempt.state;
  return state.status === 'failed' && (state.diagnostic?.code === 'subscription_invalid_output' &&
    state.diagnostic.transport?.stream?.rejectionStage === 'planning_output' || state.failure === 'planning_output_refused') ?
    inspectPlanningOutput(state.draft, state.context) : undefined;
}
/** A small copyable report, separate from the private request and draft below it. */
export function planningDiagnosticReport(view: PlanningAttemptView): string {
  const state = view.attempt.state, outputValidation = planningOutputInspection(view);
  return JSON.stringify({ version: 'study.planning-report.v1', status: state.status, delivery: view.delivery,
    failure: state.failure ?? null, diagnostic: state.diagnostic ?? null, receivedTextBytes: bytes(state.draft),
    ...(outputValidation ? { outputValidation } : {}) }, null, 2);
}

class StudyDetailsModal extends Modal {
  constructor(app: App, private title: string, private draw: (body: HTMLElement) => void, private closed: () => void) { super(app); }
  onOpen(): void { this.contentEl.createEl('h2', { text: this.title }); this.draw(this.contentEl); }
  onClose(): void { this.contentEl.empty(); this.closed(); }
}
/** Plain text model/learner labels, no raw HTML or executable Markdown links. */
export class StudyAreasModal extends Modal {
  private opened = false; private busy = false; private editing = false; private stale = false;
  private status = 'Choose a study area or start with something you want to learn.';
  private diagnostic = ''; private offset = 0; private historyOffset = 0;
  private body!: HTMLElement; private statusEl!: HTMLElement;
  private area: StudyAreaRead | undefined; private proposal: StudyProposal | undefined;
  private approved = false; private pending: ApprovalRef | undefined; private changes = '';
  private fields: StudyAreaFields = { name: '', brief: '', sources: [], status: 'active' };
  private sourceOpen = false; private sourcePath = ''; private passage = '';
  private details = new Set<StudyDetailsModal>();
  constructor(app: App, private port: StudyModalPort, private initialArea?: string, private createNew = false) { super(app); }
  onOpen(): void {
    this.opened = true; this.contentEl.createEl('h2', { text: 'Study areas' });
    this.statusEl = this.contentEl.createEl('p', { attr: { role: 'status', 'aria-live': 'polite' } });
    this.body = this.contentEl.createEl('div', { attr: { class: 'tutor-settings tutor-study' } });
    this.editing = this.createNew; this.render();
    if (this.initialArea) this.action('Opening area…', () => this.load(this.initialArea!));
  }
  onClose(): void {
    this.opened = false; this.port.native.cancel(); for (const modal of this.details) modal.close();
    this.details.clear(); this.contentEl.empty(); this.port.closed();
  }
  invalidate(): void {
    if (this.busy || this.editing) return;
    this.stale = true; this.status = 'Saved inputs changed. Refresh before continuing.'; this.render();
  }
  private active = () => { if (!this.opened) throw new Error('study_closed'); };
  private action(status: string, operation: () => Promise<void>): void {
    if (!this.opened || this.busy) return;
    this.busy = true; this.status = status; this.diagnostic = ''; this.render();
    void this.port.task(async () => { this.active(); await operation(); })
      .catch(error => { if (this.opened) { this.diagnostic = error instanceof Error ? error.message : 'study_action_failed'; this.status = studyErrorMessage(error); } })
      .finally(() => { this.busy = false; this.render(); });
  }
  private async load(id: string): Promise<void> {
    const native = this.port.native; this.area = await native.areas.read(id); this.active();
    this.fields = { name: this.area.area.name, brief: this.area.area.brief, sources: structuredClone(this.area.area.sources), status: this.area.area.status };
    this.proposal = undefined; this.approved = false; this.pending = undefined; this.editing = false; this.stale = false;
    if (this.area.area.outline) {
      const selected = await native.workflow.selectedOutline(id); this.proposal = selected.proposal; this.approved = true;
    }
    const latest = native.history.page(id, 0, 'proposal').items[0];
    if (latest) {
      const draft = await native.store.proposal(latest.id);
      if (draft?.kind === 'study.outline-proposal' && draft.status === 'draft' && draft.id !== this.proposal?.id) {
        this.proposal = draft; this.approved = false;
      }
    }
    this.status = this.approved ? 'Outline approved. Lesson activities are not available in this build yet.' :
      this.proposal ? 'Review the outline, ask for changes, or approve it.' : 'Your brief is ready. Ask the AI to suggest a rough outline.';
  }
  private button(name: string, label: string, action: () => void, disabled = false): void {
    new Setting(this.body).setName(name).addButton(button => button.setButtonText(label).setDisabled(this.busy || disabled).onClick(action));
  }
  private render(): void {
    if (!this.opened) return; const body = this.body; body.empty(); body.setAttribute('aria-busy', String(this.busy)); this.statusEl.setText(this.status);
    if (this.busy) new Setting(body).setName('Working').addButton(button => button.setButtonText('Cancel').onClick(() => {
      this.port.native.cancel(); this.status = 'Cancelling…'; this.statusEl.setText(this.status);
    }));
    if (this.editing) { this.renderEditor(); return; }
    if (!this.area) {
      this.button('Get started', 'New study area', () => { this.editing = true; this.fields = { name: '', brief: '', sources: [], status: 'active' }; this.render(); });
      const page = this.port.native.areas.page(this.offset);
      for (const area of page.items) if (area.kind === 'study_area') this.button(area.name, 'Open area', () => this.action('Opening area…', () => this.load(area.id)));
      if (page.total > 32) new Setting(body).setName('Study areas')
        .addButton(b => b.setButtonText('Previous page').setDisabled(this.busy || !this.offset).onClick(() => { this.offset -= 32; this.render(); }))
        .addButton(b => b.setButtonText('Next page').setDisabled(this.busy || !page.remaining).onClick(() => { this.offset += 32; this.render(); }));
      return;
    }
    body.createEl('h3', { text: this.area.area.name });
    body.createEl('p', { text: this.area.area.brief });
    if (this.proposal?.kind === 'study.outline-proposal') {
      body.createEl('h3', { text: this.approved ? 'Agreed outline' : 'Proposed outline' });
      for (const [index, unit] of this.proposal.outline.units.entries()) {
        body.createEl('h4', { text: `${index + 1}. ${unit.title}` }); body.createEl('p', { text: unit.objective });
      }
      body.createEl('p', { text: this.proposal.outline.rationale });
      if (this.pending) this.button('Local approval', 'Finish local approval', () => this.action('Finishing approval…', async () => {
        await this.port.native.recoverApproval(this.area!.area.id, this.pending!, this.area!.textHash);
        await this.load(this.area!.area.id);
      }), this.stale);
      else if (!this.approved) this.button('Decision', 'Approve outline', () => this.action('Saving approval…', async () => {
        await this.port.native.approve(this.proposal!); await this.load(this.area!.area.id);
      }), this.stale);
      new Setting(body).setName('Changes you would like').addTextArea(input => input.setValue(this.changes).setDisabled(this.busy).onChange(value => { this.changes = value; }));
      this.button('AI planning', 'Ask for changes', () => this.request(), this.stale || !!this.pending);
      if (!this.approved && !this.pending) this.button('Draft', 'Decline draft', () => this.action('Declining draft…', async () => {
        await this.port.native.workflow.decline({ id: this.proposal!.id, hash: hash(this.proposal) }); await this.load(this.area!.area.id);
      }));
    } else this.button('AI planning', 'Suggest outline', () => this.request(), this.stale || this.area.area.status !== 'active');
    this.button('Brief', 'Edit brief', () => { this.editing = true; this.render(); });
    this.button('Saved work', 'Refresh area', () => this.action('Refreshing area…', () => this.load(this.area!.area.id)));
    this.button('More', 'Details and saved work', () => { this.historyOffset = 0; this.showDetails(); });
    this.button('Navigation', 'All study areas', () => { this.area = undefined; this.proposal = undefined; this.render(); });
  }
  private renderEditor(): void {
    const body = this.body;
    new Setting(body).setName('Name').addText(input => input.setValue(this.fields.name).setDisabled(this.busy).onChange(value => { this.fields.name = value; }));
    new Setting(body).setName('What would you like to learn?').setDesc('Include your interests, goals and any practical focus.')
      .addTextArea(input => input.setValue(this.fields.brief).setDisabled(this.busy).onChange(value => { this.fields.brief = value; }));
    this.button('Optional', this.sourceOpen ? 'Hide sources' : 'Add sources', () => { this.sourceOpen = !this.sourceOpen; this.render(); });
    if (this.sourceOpen) {
      for (const source of this.fields.sources) this.button(source.path, 'Remove passage', () => {
        this.fields.sources = this.fields.sources.filter(s => s.id !== source.id); this.render();
      });
      new Setting(body).setName('Markdown note path').setDesc('A saved note in this vault; it can be outside Learning.')
        .addText(input => input.setValue(this.sourcePath).setDisabled(this.busy).onChange(value => { this.sourcePath = value; }));
      new Setting(body).setName('Selected passage').setDesc('Paste one exact passage. Only selected passages are sent (two maximum).')
        .addTextArea(input => input.setValue(this.passage).setDisabled(this.busy).onChange(value => { this.passage = value; }));
      this.button('Source selection', 'Add passage', () => this.action('Checking selected passage…', async () => {
        const selected = await this.port.native.source(this.sourcePath, this.passage); this.active();
        this.fields.sources.push(selected.selection); this.sourcePath = ''; this.passage = ''; this.status = 'Passage selected. Save the brief to keep it.';
      }), this.fields.sources.length >= 2);
    }
    this.button('Save', 'Save study area', () => this.action('Saving study area…', async () => {
      if (!this.fields.name.trim() || this.fields.name.length > 200 || !this.fields.brief.trim() || bytes(this.fields.brief) > 4096)
        throw new Error('study_brief_required');
      const id = await this.port.native.save(this.fields, this.area, this.active); await this.load(id);
    }));
    this.button('Navigation', 'Cancel edit', () => { this.editing = false; this.render(); });
  }
  private request(): void {
    this.action('Planning your outline…', async () => {
      if (this.proposal && !this.changes.trim()) throw new Error('study_changes_required');
      const result = await this.port.native.suggest(this.area!.area.id, this.changes, this.proposal ?? null);
      this.active();
      if (result.published && result.proposal) {
        this.proposal = result.proposal; this.approved = false; this.stale = false; this.changes = ''; this.status = 'Review the outline, ask for changes, or approve it.';
      } else {
        this.diagnostic = result.attempt.state.diagnostic?.code ?? result.attempt.state.failure ?? 'planning_publication_pending';
        this.status = planningResultMessage(result);
      }
    });
  }
  private detailsModal(title: string, draw: (body: HTMLElement) => void): void {
    const modal = new StudyDetailsModal(this.app, title, draw, () => this.details.delete(modal)); this.details.add(modal); modal.open();
  }
  private showDetails(): void {
    this.detailsModal('Details and saved work', body => {
      if (this.diagnostic) body.createEl('p', { text: `Local status: ${this.diagnostic}` });
      if (this.proposal?.kind === 'study.outline-proposal') for (const definition of this.proposal.outline.definitions) {
        const entity = definition.entity;
        if (entity.kind === 'domain') body.createEl('p', { text: `Subject: ${entity.name}` });
        if (entity.kind === 'goal') { body.createEl('h3', { text: entity.name }); body.createEl('p', { text: entity.performanceStandard }); }
        if (entity.kind === 'competency') {
          body.createEl('h4', { text: entity.name }); body.createEl('p', { text: entity.rubric.criteria.map(c => c.description).join('\n') });
          const outline = this.proposal.outline;
          if (entity.prerequisiteIds.length) body.createEl('p', { text: `Builds on: ${entity.prerequisiteIds.map(id => outline.definitions.find(d => d.entity.id === id)?.entity.name ?? 'Unavailable skill').join(', ')}` });
          const contexts = outline.policies.find(p => p.competencyId === entity.id)?.contexts;
          if (contexts) body.createEl('p', { text: `Practice contexts:\n${contexts.map(c => c.description).join('\n')}` });
        }
      }
      for (const source of this.area!.area.sources) body.createEl('p', { text: `Selected source: ${source.path}` });
      body.createEl('p', { text: 'Planning uses this brief, selected passages, the agreed outline when present, and current learning rules and progress. It does not search the whole vault.' });
      const page = this.port.native.history.page(this.area!.area.id, this.historyOffset);
      for (const row of page.items) new Setting(body).setName(`${row.family === 'attempt' ? 'Planning request' : row.family === 'approval' ? 'Local approval' : 'Outline draft'} · ${new Date(row.createdAt).toLocaleString()}`)
        .addButton(button => button.setButtonText('Inspect saved work').onClick(() => {
          for (const modal of this.details) modal.close(); this.action('Reading saved work…', () => this.inspect(row));
        }));
      if (page.invalidFiles) body.createEl('p', { text: 'Some saved records could not be indexed. Existing files are retained; this list may be incomplete.' });
      if (page.total > 32) new Setting(body).setName('Saved work pages')
        .addButton(b => b.setButtonText('Previous page').setDisabled(!this.historyOffset).onClick(() => { this.historyOffset -= 32; for (const m of this.details) m.close(); this.showDetails(); }))
        .addButton(b => b.setButtonText('Next page').setDisabled(!page.remaining).onClick(() => { this.historyOffset += 32; for (const m of this.details) m.close(); this.showDetails(); }));
    });
  }
  private async inspect(row: StudyHistoryEntry): Promise<void> {
    const native = this.port.native;
    if (row.family === 'attempt') {
      const view = await native.planning.inspect(row.id); if (!view) throw new Error('planning_attempt_missing');
      this.detailsModal('Saved planning request', body => {
        body.createEl('p', { text: `Status: ${view.attempt.state.status}. Delivery: ${view.delivery}. Recovery sends nothing.` });
        body.createEl('p', { text: planningResultMessage(view) });
        if (view.delivery === 'uncertain') body.createEl('p', { text: 'A request may have been sent, but no validated completion was saved. Received text alone cannot establish completion.' });
        if (view.attempt.state.failure && !view.attempt.state.diagnostic) body.createEl('p', {
          text: 'This older attempt did not record a detailed failure reason. Updating Tutor cannot reconstruct it.' });
        const report = planningDiagnosticReport(view);
        body.createEl('pre', { text: report, attr: { class: 'tutor-report-text', tabindex: '0', 'aria-label': 'Planning diagnostic' } });
        new Setting(body).addButton(button => button.setButtonText('Copy diagnostic').onClick(async () => {
          try { await navigator.clipboard.writeText(report); new Notice('Diagnostic copied.'); }
          catch { new Notice('Copy unavailable; select the planning diagnostic text.'); }
        }));
        body.createEl('h3', { text: 'Saved request and received text' });
        body.createEl('pre', { text: JSON.stringify({ request: view.attempt.state.request, draft: view.attempt.state.draft, failure: view.attempt.state.failure }, null, 2),
          attr: { class: 'tutor-report-text', tabindex: '0' } });
        if (view.proposal && !view.published) new Setting(body).addButton(button => button.setButtonText('Recover saved draft').onClick(() => {
          for (const m of this.details) m.close(); this.action('Recovering saved draft…', async () => {
            await native.planning.recover(row.id); await this.load(row.areaId);
          });
        }));
      });
    } else if (row.family === 'proposal') {
      const proposal = await native.store.proposal(row.id); if (!proposal) throw new Error('study_draft_stale');
      if (proposal.status !== 'draft') { this.status = 'This draft was declined. It remains saved in local history.'; return; }
      this.proposal = proposal; this.pending = undefined; this.approved = false; this.stale = false;
      this.status = 'Saved draft opened. Approval will recheck its current inputs.';
    } else {
      const ref = { id: row.id, hash: row.hash, slot: row.slot! }, saved = await native.store.approval(row.areaId, ref);
      if (saved.committed && hash(this.area!.area.outline ?? null) === hash(ref)) { await this.load(row.areaId); return; }
      this.area = await native.areas.read(row.areaId); this.proposal = saved.intent.proposal;
      this.pending = ref; this.approved = false; this.stale = false; this.status = 'Review this saved approval, then finish it locally. No request is sent.';
    }
  }
}
