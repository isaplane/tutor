import { Modal, Setting } from 'obsidian';
import type { App } from 'obsidian';
import type { CatalogIndex } from '../core/catalog';
import type { CandidatePlan } from '../core/planner';
import { planningLessonPack } from '../core/native-planner';
import type { ActivityChoice } from '../core/native-planner';

export interface PlannerModalPort {
  catalog: CatalogIndex;
  plan(goalIds: string[]): Promise<CandidatePlan>;
  choose(plan: CandidatePlan, candidateId: string, override: boolean): Promise<ActivityChoice>;
  current(plan: CandidatePlan): boolean;
  start(plan: CandidatePlan, choice: ActivityChoice, active: () => void): Promise<void>;
  open(id: string): Promise<void>;
  edit(id?: string): Promise<void>;
  task<T>(operation: () => Promise<T>): Promise<T>;
  closed(): void;
}
const messages: Record<string, string> = {
  planner_closed: 'The planner was closed. Reopen it to continue.',
  planner_inputs_changed: 'Learning data changed during the read. Refresh the plan.',
  planner_selection_stale: 'This plan is out of date. Refresh it before choosing or starting.',
  planner_refresh_pending: 'Storage updates are still pending. Refresh after they finish.',
  planner_source_unavailable: 'A source definition is unavailable. Inspect storage status and refresh.',
  planner_override_required: 'Choose an explicit override to select a different or blocked activity.',
  planner_lesson_unsupported: 'This competency has no configured lesson starter. Open its definition to study it.',
  planner_subscription_selection_required: 'Connect your personal ChatGPT sign-in, select a model and confirm credit use is off before starting a ChatGPT lesson.',
  planner_provider_unavailable: 'The selected provider is unavailable. Choose a supported provider in tutor settings.',
};
export const plannerErrorMessage = (error: unknown) => messages[error instanceof Error ? error.message : ''] ??
  'The planning action could not finish. Existing notes and evidence are retained; refresh to try again.';
const reasons: Record<string, string> = {
  mastery_policy_missing: 'No assessment rule is configured for this competency.',
  mastery_read_refused: 'Saved evidence could not be verified.', mastery_evidence_unknown: 'Evidence coverage or validity is incomplete.',
  mastery_read_limit: 'This competency is outside the bounded evidence read.',
  planner_source_changed: 'The saved answer differs from its current lesson. Review the existing assessment; planning changes no evidence.',
  planner_receipt_unavailable: 'An assessment receipt is missing or inconsistent.',
  planner_recovery_required: 'A saved evidence change needs local recovery through the assessment results window.',
  incomplete_evidence_window: 'The bounded history is incomplete.', unresolved_evidence: 'Some evidence is conflicting or unresolved.',
  insufficient_independent_successes: 'More distinct independent successes are required.',
  insufficient_sessions: 'More independent sessions are required.', missing_condition_coverage: 'More configured contexts are required.',
  unresolved_contradictions: 'A contradictory result still needs supporting evidence.',
  prerequisites_not_satisfied: 'One or more prerequisites are not satisfied.',
  graph_invalid: 'The selected prerequisite graph has unresolved definitions or relationships.',
  graph_truncated: 'The graph exceeds this plan’s bounds.', invalid_catalog_notes: 'An unreadable catalog note prevents graph validation.',
  goal_not_active: 'This goal is paused, completed or archived.', goal_has_no_targets: 'The goal has no explicit targets.',
};
const explain = (reason: string) => reasons[reason] ?? reason.replaceAll('_', ' ');
const stages: Record<string, string> = { not_introduced: 'Not introduced', introduced: 'Introduced', developing: 'Developing',
  reliable_under_tested_conditions: 'Reliable under tested conditions' };
const activityReasons = { study: 'Study this topic because it has not been introduced yet.',
  practice: 'Practice this skill to build independent understanding.',
  inspect_evidence: 'Review the available evidence before relying on this recommendation.' };

class PlannerDetailsModal extends Modal {
  constructor(app: App, private readonly renderBody: (body: HTMLElement) => void, private readonly closed: () => void) { super(app); }
  onOpen(): void {
    this.contentEl.createEl('h2', { text: 'Progress and details' });
    const body = this.contentEl.createEl('div', { attr: { class: 'tutor-settings tutor-planner' } });
    this.renderBody(body);
    new Setting(body).addButton(button => button.setButtonText('Back').onClick(() => this.close()));
  }
  onClose(): void { this.contentEl.empty(); this.closed(); }
}

export class PlannerModal extends Modal {
  private opened = false;
  private busy = false;
  private generation = 0;
  private offset = 0;
  private goalId = '';
  private candidateId = '';
  private override = false;
  private plan: CandidatePlan | undefined;
  private choice: ActivityChoice | undefined;
  private status = 'Choose a goal, then plan activities. Planning sends nothing.';
  private body: HTMLElement | undefined;
  private statusEl: HTMLElement | undefined;
  private details: PlannerDetailsModal | undefined;
  constructor(app: App, private readonly port: PlannerModalPort) { super(app); }
  onOpen(): void {
    this.opened = true; this.contentEl.createEl('h2', { text: 'Learning goals' });
    this.statusEl = this.contentEl.createEl('p', { attr: { role: 'status', 'aria-live': 'polite' } });
    this.body = this.contentEl.createEl('div', { attr: { class: 'tutor-settings tutor-planner' } }); this.render();
  }
  onClose(): void { this.opened = false; this.generation++; this.closeDetails(); this.contentEl.empty(); this.port.closed(); }
  useGoal(id: string): void { this.goalId = id; this.invalidate(); }
  invalidate(): void {
    this.closeDetails();
    this.generation++; this.plan = undefined; this.choice = undefined; this.candidateId = ''; this.override = false;
    this.status = 'Learning data changed. Refresh the plan.'; this.render();
  }
  private run(status: string, action: (guard: () => void) => Promise<void>): void {
    if (!this.opened || this.busy) return;
    const generation = this.generation;
    const guard = () => { if (!this.opened) throw new Error('planner_closed'); if (generation !== this.generation) throw new Error('planner_inputs_changed'); };
    this.busy = true; this.status = status; this.render();
    void this.port.task(async () => { guard(); await action(guard); })
      .catch(error => { if (this.opened) this.status = plannerErrorMessage(error); })
      .finally(() => { this.busy = false; this.render(); });
  }
  private render(): void {
    if (!this.opened || !this.body || !this.statusEl) return;
    const body = this.body; body.empty(); body.setAttribute('aria-busy', String(this.busy)); this.statusEl.setText(this.status);
    const page = this.port.catalog.page('goal', this.offset), goal = this.port.catalog.resolve(this.goalId, 'goal');
    new Setting(body).setName('Goal').addDropdown(dropdown => {
      dropdown.addOption('', 'Choose goal');
      if (goal?.kind === 'goal') dropdown.addOption(goal.id, `${goal.name} · ${goal.status}`);
      for (const item of page.items) if (item.kind === 'goal') dropdown.addOption(item.id, `${item.name} · ${item.status}`);
      dropdown.setValue(this.goalId).setDisabled(this.busy).onChange(id => { this.goalId = id; this.invalidate(); });
    }).addButton(button => button.setButtonText('New goal').setDisabled(this.busy).onClick(() => this.run('Opening goal editor…', () => this.port.edit())))
      .addButton(button => button.setButtonText('Edit goal').setDisabled(this.busy || !this.goalId).onClick(() => this.run('Opening goal editor…', () => this.port.edit(this.goalId))));
    if (page.total > 32) new Setting(body).setName('Goals').setDesc(`${this.offset + 1}–${Math.min(this.offset + 32, page.total)} of ${page.total}`)
      .addButton(button => button.setButtonText('Previous page').setDisabled(this.busy || !this.offset).onClick(() => { this.offset = Math.max(0, this.offset - 32); this.render(); }))
      .addButton(button => button.setButtonText('Next page').setDisabled(this.busy || !page.remaining).onClick(() => { this.offset += 32; this.render(); }));
    if (!page.total) body.createEl('p', { text: 'No goals yet. Initialize example definitions or create a goal for an existing subject.' });
    if (goal?.kind === 'goal') {
      body.createEl('p', { text: goal.performanceStandard || goal.description || goal.name });
    }
    new Setting(body).setName('Activities').setDesc('Review the suggested next activity.')
      .addButton(button => button.setButtonText('Refresh plan').setDisabled(this.busy || !this.goalId).onClick(() => this.run('Reading goals and evidence…', async guard => {
        this.closeDetails();
        const plan = await this.port.plan([this.goalId]); guard(); this.plan = plan; this.choice = undefined; this.override = false;
        this.candidateId = plan.recommendedId ?? plan.candidates[0]?.id ?? '';
        this.status = plan.recommendedId ? 'Recommendation ready. Review it before choosing.' : 'No ready recommendation. Review the blockers and evidence.';
      })));
    if (this.plan) this.renderPlan(body, this.plan);
    new Setting(body).addButton(button => button.setButtonText('Close').onClick(() => this.close()));
  }
  private renderPlan(body: HTMLElement, plan: CandidatePlan): void {
    if (!this.port.current(plan)) { body.createEl('p', { text: 'This plan is out of date. Refresh it before choosing.' }); return; }
    if (!plan.candidates.length) {
      const issue = [...plan.graph.goals.flatMap(goal => goal.issues), ...plan.graph.issues][0];
      body.createEl('p', { text: issue ? explain(issue) : plan.goals.every(goal => goal.satisfied) ?
        'The goal is satisfied under current tested conditions.' : 'No activities can be proposed. Open Progress and details for more information.' });
    }
    if (plan.candidates.length) new Setting(body).setName('Candidate').addDropdown(dropdown => {
      for (const candidate of plan.candidates) dropdown.addOption(candidate.id, `${candidate.name} · ${candidate.activity.replaceAll('_', ' ')} · ${candidate.readiness}${candidate.id === plan.recommendedId ? ' · recommended' : ''}`);
      dropdown.setValue(this.candidateId).setDisabled(this.busy).onChange(id => { this.closeDetails(); this.candidateId = id; this.override = false; this.choice = undefined; this.render(); });
    });
    const candidate = plan.candidates.find(item => item.id === this.candidateId);
    if (candidate) {
      body.createEl('h3', { text: candidate.name }); body.createEl('p', { text: activityReasons[candidate.activity] });
      if (candidate.readiness !== 'ready') body.createEl('p', { text: `${candidate.readiness === 'blocked' ? 'Some prerequisites need attention.' : 'Readiness is uncertain.'} Review Progress and details before overriding.` });
      new Setting(body).setName('Choice').setDesc('Choose an activity, then start when ready.')
        .addDropdown(dropdown => dropdown.addOption('', 'Follow recommendation').addOption('override', 'Override recommendation')
          .setValue(this.override ? 'override' : '').setDisabled(this.busy).onChange(value => { this.override = value === 'override'; this.choice = undefined; this.render(); }))
        .addButton(button => button.setButtonText('Choose activity').setDisabled(this.busy).onClick(() => this.run('Verifying current evidence…', async guard => {
          const choice = await this.port.choose(plan, candidate.id, this.override); guard(); this.choice = choice; this.status = 'Activity chosen. Starting a lesson is a separate action.';
        })));
      new Setting(body).setName('Chosen activity').addButton(button => button.setButtonText('Open definition').setDisabled(this.busy).onClick(() => this.run('Opening definition…', () => this.port.open(candidate.competencyId))))
        .addButton(button => button.setButtonText('Start chosen lesson').setDisabled(this.busy || !this.choice || !planningLessonPack(candidate.competencyId)).onClick(() => {
          const choice = this.choice; if (!choice) return;
          this.run('Preparing a new lesson…', async guard => { await this.port.start(plan, choice, guard); if (this.opened) this.close(); });
        }));
      if (!planningLessonPack(candidate.competencyId)) body.createEl('p', { text: 'This competency has no lesson starter yet. You can open its definition to study it.' });
    }
    new Setting(body).setName('Details').addButton(button => button.setButtonText('Progress and details').setDisabled(this.busy).onClick(() => this.openDetails(plan)));
    body.createEl('p', { text: 'New lessons use the provider selected in tutor settings. Only explicit Submit sends an answer.' });
  }
  private closeDetails(): void { const details = this.details; this.details = undefined; details?.close(); }
  private openDetails(plan: CandidatePlan): void {
    if (!this.opened || this.busy || !this.port.current(plan)) return;
    this.closeDetails();
    const details = new PlannerDetailsModal(this.app, body => this.renderDetails(body, plan), () => {
      if (this.details === details) this.details = undefined;
    });
    this.details = details; details.open();
  }
  private renderDetails(body: HTMLElement, plan: CandidatePlan): void {
    const goal = this.port.catalog.resolve(this.goalId, 'goal');
    if (goal?.kind === 'goal') {
      body.createEl('p', { text: `${goal.name} · Priority ${goal.priority} · ${goal.status}` });
      body.createEl('p', { text: `Targets: ${goal.targetCompetencyIds.map(id => {
        const entity = this.port.catalog.resolve(id, 'competency'); return entity?.kind === 'competency' ? entity.name : 'Unavailable competency';
      }).join('; ') || 'None'}.` });
    }
    body.createEl('p', { text: `Coverage: ${plan.graph.coverage.visitedCompetencies} competencies, ${plan.coverage.masteryReads} evidence queries; ${plan.coverage.unqueriedCompetencies} unqueried, ${plan.coverage.unavailableProjections} unavailable; ${plan.coverage.omittedCandidates} additional activities omitted.` });
    if (!plan.graph.complete) body.createEl('p', { text: `Graph incomplete: ${plan.graph.coverage.knownOmittedCompetencies} known competencies and ${plan.graph.coverage.omittedDeclarations} prerequisite declarations omitted. Deeper unvisited relationships are unknown.` });
    for (const reason of [...new Set([...plan.graph.issues, ...plan.graph.goals.flatMap(goal => goal.issues)])]) body.createEl('p', { text: explain(reason) });
    for (const node of plan.graph.nodes.filter(node => node.issues.length)) body.createEl('p', { text: `${node.name}: ${node.issues.map(explain).join(' ')}` });
    const candidate = plan.candidates.find(item => item.id === this.candidateId);
    if (candidate) {
      body.createEl('h3', { text: candidate.name }); body.createEl('p', { text: candidate.explanation });
      for (const reason of candidate.reasons) body.createEl('p', { text: explain(reason) });
      for (const prerequisite of candidate.prerequisites) body.createEl('p', { text: `Prerequisite: ${plan.graph.nodes.find(node => node.id === prerequisite.competencyId)?.name ?? 'Unavailable competency'} · ${prerequisite.satisfied ? 'satisfied' : 'not satisfied'}.` });
      const mastery = plan.progress.find(row => row.competencyId === candidate.competencyId)?.mastery;
      if (mastery) {
        const rules = mastery.requirements;
        body.createEl('p', { text: `${stages[mastery.stage ?? ''] ?? 'Unknown'}: ${mastery.independentSuccesses} of ${rules.minimumSuccesses} independent successes; ${mastery.independentSessions} of ${rules.minimumSessions} sessions; ${mastery.satisfiedConditions} of ${rules.minimumConditions} contexts. Minimum gap: ${rules.minimumSpacingHours} hours.` });
        body.createEl('p', { text: `Evidence coverage: ${mastery.coverage.includedEventIds.length} of ${mastery.coverage.indexedAssessments} indexed assessments; ${mastery.coverage.omittedAssessments} omitted, ${mastery.coverage.withheldEventIds.length} withheld. ${mastery.coverage.complete ? 'Complete within this local index.' : 'Incomplete.'}` });
        if (mastery.coverage.diagnosticCodes.length) body.createEl('p', { text: `Storage: ${mastery.coverage.diagnosticCodes.map(explain).join('; ')}.` });
        for (const item of mastery.evidence.slice(0, 16)) new Setting(body).setName(`Evidence: ${item.disposition.replaceAll('_', ' ')}`)
          .setDesc(item.reasons.map(explain).join('; ') || 'Eligible independent evidence.')
          .addButton(button => button.setButtonText('Open evidence lesson').onClick(() => {
            this.closeDetails(); this.run('Opening evidence lesson…', () => this.port.open(item.sessionId));
          }));
        if (mastery.evidence.length > 16) body.createEl('p', { text: `${mastery.evidence.length - 16} additional evidence entries are not displayed here. Use the assessment results in the lesson for the saved detail.` });
      }
    }
    body.createEl('p', { text: 'Ranking is provisional. Guided work is introduction, not independent mastery. Coverage describes the current local index; it does not prove retention or unseen history.' });
  }
}
