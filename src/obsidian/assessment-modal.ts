import { Modal, Setting } from 'obsidian';
import type { App } from 'obsidian';
import type { AssessmentWorkflow } from '../core/assessment-workflow';
import { assessmentConditionName } from '../core/native-assessment';
import type { AssessmentDraft, NativeAssessmentAction, captureAssessmentSource, nativeAssessmentChoices } from '../core/native-assessment';
import type { SpacedMasteryProjection } from '../core/mastery-v2';

export type NativeCapture = ReturnType<typeof captureAssessmentSource>;
export interface AssessmentModalPort {
  workflow: AssessmentWorkflow;
  choices(): ReturnType<typeof nativeAssessmentChoices>;
  capture(): Promise<NativeCapture>;
  prepare(capture: NativeCapture, selection: { competencyId: string; contextKey: string; assistance: string }): AssessmentDraft;
  submit(draft: AssessmentDraft): Promise<unknown>;
  task<T>(operation: () => Promise<T>): Promise<T>;
  cancel(): Promise<void>;
  closed(): void;
}
const stages: Record<string, string> = { not_introduced: 'Not introduced', introduced: 'Introduced', developing: 'Developing',
  reliable_under_tested_conditions: 'Reliable under tested conditions' };
const reasons: Record<string, string> = {
  insufficient_independent_successes: 'More distinct independent successes are required.',
  insufficient_sessions: 'Successful answers are needed in more sessions.', missing_condition_coverage: 'More context coverage is required.',
  unresolved_contradictions: 'A contradictory result still needs later supporting answers.',
  incomplete_evidence_window: 'The returned history is incomplete; it cannot establish reliability.',
  unresolved_evidence: 'Some saved evidence is conflicting or cannot be verified.', policy_definitions_changed: 'The saved rules no longer match the definitions.',
  insufficient_elapsed_spacing: 'Too close to the last counted success.', repeated_exercise_or_prompt: 'This question, exercise or turn was already used.',
  assisted_performance: 'Assisted work does not count as independent success.', assistance_unverified: 'Assistance was not explicitly declared.',
  confidence_not_accepted: 'Evaluator confidence is below the configured requirement.', generated_evidence: 'Generated fixture evidence is excluded.',
  technical_evidence_not_effective: 'The observation is superseded, invalidated, conflicting or unresolved.',
};
const errorMessages: Record<string, string> = {
  assessment_condition_required: 'Choose a competency and context before assessing.',
  assessment_answer_required: 'Write an answer in the lesson first.',
  assessment_subscription_lesson_required: 'Assessment requires a lesson started with ChatGPT. Select ChatGPT in tutor settings, connect, then start a new lesson.',
  assessment_current_answer_required: 'Use the current answer before submitting it to the tutor. Saved assessment results can still be inspected.',
  assessment_capture_changed: 'The question or answer changed. Review the current answer again before assessing.',
  assessment_cancelled: 'Assessment cancelled. Saved records are retained; reopening sends nothing.',
  assessment_rules_changed: 'Learning rules changed during the read. Refresh to use the current rules.',
  assessment_view_changed: 'The source or rules changed. Refresh the saved result.',
  mastery_evidence_changed_during_read: 'Evidence changed during the read. Refresh the saved result.',
  mastery_policy_refused: 'The current learning rules do not fit the configured contexts. Check Learning rules in settings.',
  assessment_policy_target_refused: 'This competency no longer has a matching assessment policy.',
  assessment_correction_recovery_required: 'A saved correction needs local recovery. Open its original result and choose Recover saved evidence.',
  assessment_correction_target_refused: 'Choose a completed, current replacement for the same answer and competency.',
  assessment_correction_already_claimed: 'This result already has a saved correction. Recover that correction instead.',
  assessment_completed_correction_required: 'Both assessments must have completed and saved evidence before a correction can be linked.',
  assessment_session_history_bounds: 'This session has reached its bounded assessment history limit. Keep it and start another lesson.',
  subscription_native_selection_required: 'Connect a personal ChatGPT sign-in, choose a model and confirm credit use is off in tutor settings.',
  oauth_selected_model_required: 'Reconnect the selected ChatGPT sign-in and choose a model before assessing.',
  oauth_model_catalog_expired: 'Your model list has expired. In tutor settings, click Refresh models, then confirm credit use is off.',
  assessment_capture_record_refused: 'A saved assessment or its source receipt could not be verified. Existing records are retained.',
  assessment_session_refused: 'The lesson identity is missing or conflicting. Restore a valid lesson before assessing.',
};
export function assessmentErrorMessage(error: unknown): string {
  return errorMessages[error instanceof Error ? error.message : ''] ?? 'The assessment action could not finish. Saved records are retained; no request will be retried automatically.';
}
const explanation = (reason: string) => reasons[reason] ?? reason.replaceAll('_', ' ');

/** Text nodes only: model rationale/source excerpts never become active HTML,
 * images, links or tools. Exact answers remain in their saved snapshots. */
export class AssessmentModal extends Modal {
  private opened = false;
  private busy = false;
  private revision = 0;
  private operation = 0;
  private status = 'Ready.';
  private actions: NativeAssessmentAction[] = [];
  private capture: NativeCapture | undefined;
  private draft: AssessmentDraft | undefined;
  private selection = { competencyId: '', contextKey: '', assistance: '' };
  private inspected: Awaited<ReturnType<AssessmentWorkflow['inspect']>> | undefined;
  private progress: SpacedMasteryProjection | undefined;
  private progressError = '';
  private originalId = '';
  private correctionReason = '';
  private body: HTMLElement | undefined;
  private statusEl: HTMLElement | undefined;
  constructor(app: App, private readonly sessionId: string, private readonly port: AssessmentModalPort,
    private readonly initial?: NativeCapture) { super(app); }
  onOpen(): void {
    this.opened = true;
    this.contentEl.empty(); this.contentEl.createEl('h2', { text: 'Assessment' });
    this.statusEl = this.contentEl.createEl('p', { attr: { role: 'status', 'aria-live': 'polite', 'aria-atomic': 'true' } });
    this.body = this.contentEl.createEl('div', { attr: { class: 'tutor-settings tutor-assessment' } });
    this.run('Loading saved assessments…', async () => {
      this.actions = await this.port.workflow.store.list(this.sessionId);
      const matching = this.initial && this.actions.find(action => action.source.turnId === this.initial!.source.turnId && action.inputHash === this.initial!.inputHash);
      if (matching || (!this.initial && this.actions[0])) await this.load(matching ?? this.actions[0]!);
      else if (this.initial) this.capture = this.initial;
      this.status = this.capture ? 'Review the exact answer and choose its assessment conditions.' : 'Saved assessments loaded. No model request was sent.';
    });
  }
  onClose(): void {
    this.opened = false; this.revision++; this.operation++; this.contentEl.empty(); this.body = undefined; this.statusEl = undefined;
    void this.port.cancel().catch(() => {}); this.port.closed();
  }
  invalidate(): void {
    this.revision++; this.progress = undefined; this.progressError = 'The source, evidence or learning rules changed. Refresh the saved result.';
    if (this.inspected) this.status = 'The saved result needs a refresh.';
    this.render();
  }
  private run(status: string, operation: () => Promise<void>): void {
    if (!this.opened || this.busy) return;
    const operationId = ++this.operation;
    this.busy = true; this.status = status; this.render();
    void this.port.task(async () => {
      if (!this.opened || operationId !== this.operation) throw new Error('assessment_cancelled');
      await operation();
    }).catch(error => { if (this.opened) this.status = assessmentErrorMessage(error); })
      .finally(() => { this.busy = false; this.render(); });
  }
  private async load(action: NativeAssessmentAction): Promise<void> {
    const revision = this.revision;
    this.capture = undefined; this.draft = undefined; this.progress = undefined; this.progressError = '';
    this.inspected = await this.port.workflow.inspect(action);
    try { this.progress = await this.port.workflow.progress(action); }
    catch (error) { this.progressError = assessmentErrorMessage(error); }
    if (revision !== this.revision) { this.progress = undefined; this.progressError = errorMessages.assessment_view_changed!; }
  }
  private async fresh(): Promise<void> {
    const capture = await this.port.capture();
    if (capture.source.sessionId !== this.sessionId) throw new Error('assessment_current_answer_required');
    this.capture = capture; this.draft = undefined; this.inspected = undefined; this.progress = undefined;
    this.selection = { competencyId: '', contextKey: '', assistance: '' }; this.originalId = ''; this.correctionReason = '';
    this.status = 'Review the current answer. Assess sends one new model request.';
  }
  private render(): void {
    if (!this.opened || !this.body || !this.statusEl) return;
    const container = this.body; container.empty(); container.setAttribute('aria-busy', String(this.busy));
    this.statusEl.setText(this.status);
    if (this.busy) new Setting(container).setName('In progress').addButton(button => button.setButtonText('Cancel assessment').onClick(() => {
      this.operation++; this.status = 'Cancelling assessment and waiting for cleanup…'; this.render();
      void this.port.cancel().catch(error => { if (this.opened) { this.status = assessmentErrorMessage(error); this.render(); } });
    }));
    if (this.actions.length) new Setting(container).setName('Saved assessments').setDesc('Opening results sends no model request. Original evidence and private drafts remain saved.')
      .addDropdown(dropdown => {
        dropdown.addOption('', 'Choose a saved assessment');
        for (const action of this.actions) dropdown.addOption(action.id,
          `${new Date(action.createdAt).toLocaleString()} · answer ${action.source.dialog.turn} · ${assessmentConditionName(action.contextKey)}`);
        dropdown.setValue(this.inspected?.action.id ?? '').setDisabled(this.busy).onChange(id => {
          const action = this.actions.find(action => action.id === id); if (action) this.run('Reading saved result…', async () => { await this.load(action); this.status = 'Saved result loaded. No model request was sent.'; });
        });
      });
    if (this.capture) this.renderCapture(container);
    else {
      if (this.inspected) this.renderResult(container);
      else container.createEl('p', { text: 'No saved assessments in this lesson.' });
      new Setting(container).setName('Current answer').setDesc('Capture the current lesson answer before submitting it to the tutor. Assessment is a separate, explicit model request.')
        .addButton(button => button.setButtonText('Review current answer').setDisabled(this.busy).onClick(() => this.run('Reading current answer…', () => this.fresh())));
    }
  }
  private renderCapture(container: HTMLElement): void {
    const capture = this.capture!;
    container.createEl('h3', { text: 'Question' }); container.createEl('pre', { text: capture.exerciseText });
    container.createEl('h3', { text: 'Your exact answer' }); container.createEl('pre', { text: capture.responseText });
    let choices: ReturnType<typeof nativeAssessmentChoices>;
    try { choices = this.port.choices(); if (!choices.length) throw new Error('assessment_policy_target_refused'); }
    catch (error) { container.createEl('p', { text: assessmentErrorMessage(error) }); return; }
    const chosen = choices.find(choice => choice.id === this.selection.competencyId);
    new Setting(container).setName('Competency').addDropdown(dropdown => {
      dropdown.addOption('', 'Choose competency'); for (const choice of choices) dropdown.addOption(choice.id, choice.name);
      dropdown.setValue(this.selection.competencyId).setDisabled(this.busy).onChange(id => { this.selection.competencyId = id; this.selection.contextKey = ''; this.draft = undefined; this.render(); });
    });
    new Setting(container).setName('Context').setDesc('Choose what this question tests. This declaration is not proof of transfer to other situations.')
      .addDropdown(dropdown => {
        dropdown.addOption('', 'Choose context'); for (const condition of chosen?.conditions ?? []) dropdown.addOption(condition.contextKey, condition.name);
        dropdown.setValue(this.selection.contextKey).setDisabled(this.busy).onChange(value => { this.selection.contextKey = value; this.draft = undefined; });
      });
    new Setting(container).setName('Assistance').setDesc('Declare the help used for this answer. Only independent work can count toward independent mastery.')
      .addDropdown(dropdown => {
        dropdown.addOption('', 'Choose assistance').addOption('independent', 'Independent — no help')
          .addOption('hinted', 'Used hints').addOption('guided', 'Worked through with guidance').addOption('solution_shown', 'Saw the solution');
        dropdown.setValue(this.selection.assistance).setDisabled(this.busy).onChange(value => { this.selection.assistance = value; this.draft = undefined; });
      });
    if (chosen) container.createEl('p', { text: `Rubric: ${chosen.policy.criteria.map(rule => `${rule.criterionId}: ${rule.acceptedLevels.join(' or ')}`).join('; ')}. The model must cite evidence from this exact answer.` });
    new Setting(container).setName('Assess answer').setDesc('Sends one additional request using the selected ChatGPT sign-in/model: this question, answer, chosen context, assistance and pinned rubric. Saved lessons are not regraded automatically.')
      .addButton(button => button.setButtonText('Assess').setDisabled(this.busy).onClick(() => {
        if (!this.selection.competencyId || !this.selection.contextKey || !this.selection.assistance) { this.status = 'Choose competency, context and assistance first.'; this.render(); return; }
        this.run('Assessing…', async () => {
          this.draft ??= this.port.prepare(capture, this.selection);
          const draft = this.draft; await this.port.submit(draft);
          this.actions = await this.port.workflow.store.list(this.sessionId); await this.load(draft.action);
          const state = this.inspected?.view?.attempt.state;
          this.status = state?.status === 'validated' ? 'Assessment saved.' : 'Assessment stopped without a new validated result. Saved records are retained.';
        });
      }))
      .addButton(button => button.setButtonText('Refresh answer').setDisabled(this.busy).onClick(() => this.run('Reading current answer…', () => this.fresh())));
  }
  private renderResult(container: HTMLElement): void {
    const inspected = this.inspected!, { action, view } = inspected, state = view?.attempt.state;
    container.createEl('h3', { text: 'Saved result' });
    container.createEl('p', { text: state ? `Status: ${state.status}. Delivery: ${view!.delivery}. ${view!.evidenceCommitted ? 'Evidence committed.' : 'No committed assessment evidence.'}` : 'The capture was saved, but no durable assessment attempt is available. This receipt cannot resend it.' });
    if (inspected.excluded) container.createEl('p', { text: 'This response was invalidated or excluded. Its original content is retained.' });
    if (inspected.supersededBy) container.createEl('p', { text: 'A saved correction supersedes this assessment. Both results are retained.' });
    if (inspected.correctionPending) container.createEl('p', { text: 'A correction intent is saved but not committed. Choose Recover saved evidence; no model request is sent.' });
    if (state) {
      container.createEl('p', { text: `${assessmentConditionName(action.contextKey)} · ${action.assistance.replaceAll('_', ' ')} · captured ${new Date(state.snapshot.submittedAt).toLocaleString()}` });
      container.createEl('h4', { text: 'Question' }); container.createEl('pre', { text: state.snapshot.exerciseText });
      container.createEl('h4', { text: 'Exact assessed answer' }); container.createEl('pre', { text: state.snapshot.responseText });
      if (state.event) for (const result of state.event.result) {
        container.createEl('h4', { text: `${result.criterionId}: ${result.level}` });
        container.createEl('p', { text: state.target.competency.rubric.criteria.find(criterion => criterion.id === result.criterionId)?.description ?? '' });
        container.createEl('blockquote', { text: result.evidenceExcerpt }); container.createEl('p', { text: result.rationale });
      }
      if (state.event) container.createEl('p', { text: `Evaluator confidence: ${state.event.confidence}. This is not a mastery probability.` });
    }
    this.renderProgress(container);
    new Setting(container).setName('Saved evidence').setDesc('Refresh and recovery use local records. Recovery never repeats a model request.')
      .addButton(button => button.setButtonText('Refresh result').setDisabled(this.busy).onClick(() => this.run('Refreshing saved result…', async () => { await this.load(action); this.status = 'Saved result refreshed.'; })))
      .addButton(button => button.setButtonText('Recover saved evidence').setDisabled(this.busy || !state).onClick(() => this.run('Recovering saved evidence…', async () => {
        await this.port.workflow.recover(action); await this.load(action); this.status = 'Saved evidence inspected/recovered. No model request was sent.';
      })))
      .addButton(button => button.setButtonText('Exclude from progress').setDisabled(this.busy || !state || inspected.excluded).onClick(() => this.run('Excluding saved evidence…', async () => {
        await this.port.workflow.exclude(action); await this.load(action); this.status = 'Exclusion recorded. Original evidence retained.';
      })));
    if (state?.status === 'validated' && view?.evidenceCommitted && !inspected.excluded && !inspected.supersededBy) {
      new Setting(container).setName('Use this result as a correction').setDesc('Choose an older assessment of the same answer/competency and describe the correction. Both records remain; no model request is sent.')
        .addDropdown(dropdown => {
          dropdown.addOption('', 'Choose original assessment');
          for (const original of this.actions.filter(row => row.id !== action.id && row.source.turnId === action.source.turnId && row.competencyId === action.competencyId && row.createdAt <= action.createdAt))
            dropdown.addOption(original.id, `${new Date(original.createdAt).toLocaleString()} · ${assessmentConditionName(original.contextKey)}`);
          dropdown.setValue(this.originalId).setDisabled(this.busy).onChange(id => { this.originalId = id; });
        })
        .addText(text => text.setPlaceholder('Correction reason').setValue(this.correctionReason).setDisabled(this.busy).onChange(value => { this.correctionReason = value; }))
        .addButton(button => button.setButtonText('Record correction').setDisabled(this.busy).onClick(() => {
          const original = this.actions.find(row => row.id === this.originalId);
          if (!original || !this.correctionReason.trim() || this.correctionReason.trim().length > 200) {
            this.status = 'Choose an original assessment and enter a correction reason (1–200 characters).'; this.render(); return;
          }
          this.run('Recording correction…', async () => { await this.port.workflow.correct(original, action, this.correctionReason); await this.load(action); this.status = 'Correction recorded. Both assessments retained.'; });
        }));
    }
  }
  private renderProgress(container: HTMLElement): void {
    container.createEl('h3', { text: 'Progress under current rules' });
    if (!this.progress) { container.createEl('p', { text: this.progressError || 'Progress is unavailable.' }); return; }
    const p = this.progress, policy = p.policy;
    container.createEl('p', { text: p.stage ? stages[p.stage] ?? p.stage : 'No current state: definitions or rules do not match.' });
    container.createEl('p', { text: `${p.independentSuccesses} of ${policy.minimumSuccesses} independent successes; ${p.independentSessionIds.length} of ${policy.minimumSessions} sessions; ${p.satisfiedConditions} of ${policy.minimumConditions} contexts. Minimum gap: ${policy.minimumSpacingHours} hours. Contradiction repair: ${policy.contradictionRecoverySuccesses} later successes in the same context.` });
    for (const condition of p.conditions) container.createEl('p', { text: `${assessmentConditionName(condition.contextKey)}: ${condition.supportingEventIds.length} of ${condition.minimumSuccesses} successes.` });
    for (const blocker of p.reliabilityBlockers) container.createEl('p', { text: explanation(blocker) });
    const selected = p.evidence.find(row => row.eventId === this.inspected?.action.id);
    if (selected) {
      container.createEl('p', { text: `This assessment: ${selected.disposition.replaceAll('_', ' ')}. ${selected.reasons.map(explanation).join(' ')}` });
      if (selected.spacing) container.createEl('p', { text: `Gap from the prior counted success: ${selected.spacing.elapsedHours.toFixed(2)} hours; required ${selected.spacing.requiredHours}.` });
    }
    const evidence = container.createEl('details'); evidence.createEl('summary', { text: `Evidence in this calculation (${p.evidence.length})` });
    for (const item of p.evidence) {
      evidence.createEl('p', { text: `${item.submittedAt ? new Date(item.submittedAt).toLocaleString() : 'Unverified capture'} · ${assessmentConditionName(item.contextKey)} · ${item.disposition.replaceAll('_', ' ')}. ${item.reasons.map(explanation).join(' ')}` });
      evidence.createEl('p', { text: item.criteria.map(criterion => `${criterion.criterionId}: ${criterion.level || 'unavailable'} (${criterion.accepted ? 'meets rule' : 'does not meet rule'})`).join('; ') });
    }
    for (const failure of p.contradictions) container.createEl('p', { text: `Contradiction in ${assessmentConditionName(failure.contextKey)} (${failure.criterionId}): ${failure.resolved ? 'resolved' : 'unresolved'}; ${failure.laterSuccessEventIds.length} later counted successes, ${failure.tooSoonAfterFailureEventIds.length} too near the failure to repair it.` });
    container.createEl('p', { text: `Coverage: ${p.coverage.includedEventIds.length} of ${p.coverage.indexedAssessments} currently indexed assessments; ${p.coverage.omittedAssessments} omitted. ${p.coverage.complete ? 'Complete within the current local index.' : 'Incomplete; reliability is withheld.'} This is not lifetime or offline-machine coverage.` });
    if (!p.coverage.complete) {
      container.createEl('p', { text: `Withheld assessments: ${p.coverage.withheldEventIds.length}. Storage diagnostics: ${p.coverage.diagnosticCodes.join(', ') || 'none'}. Storage issues can affect coverage even when every assessment is counted.` });
      if (p.coverage.diagnosticCodes.length) container.createEl('p', { text: 'For local details, run tutor: Inspect storage conflicts and unresolved records. No new assessment is needed.' });
    }
    container.createEl('p', { text: `Rules: ${policy.version} · ${policy.revision}. Provisional thresholds; assistance is learner-declared and the submission clock is local. No claim about future retention or untested situations.` });
  }
}
