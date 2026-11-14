import { Setting } from 'obsidian';
import { DEFAULT_LEARNING_RULES, parseLearningPreferences } from '../core/learning-preferences';
import type { LearningPreferences, LearningRuleKey } from '../core/learning-preferences';

const fields: { key: LearningRuleKey; name: string; description: string }[] = [
  { key: 'minimumSuccesses', name: 'Successful answers', description: '2–16 distinct independent answers meeting every rubric criterion.' },
  { key: 'minimumSpacingHours', name: 'Minimum gap (hours)', description: '0–8760 whole hours between counted successes for a competency, across all contexts. 24 = one day; 168 = one week. 0 disables the time gap.' },
  { key: 'minimumSessions', name: 'Sessions', description: '2–16 sessions with counted successes; cannot exceed Successful answers. A new session alone does not establish a time gap.' },
  { key: 'minimumConditions', name: 'Contexts', description: '1–16 different configured contexts meeting Answers per context. A competency must have at least this many configured contexts.' },
  { key: 'successesPerCondition', name: 'Answers per context', description: '1–16 counted successes in each required context. Contexts × Answers per context cannot exceed 64.' },
  { key: 'contradictionRecoverySuccesses', name: 'Successes after a contradiction', description: '2–16 later counted successes in the same context after a wrong answer, starting at least the minimum gap after it.' },
];
type Draft = Record<LearningRuleKey, string>;

/** Local drafts survive busy re-renders, subject switches and failed saves.
 * This pane neither opens a provider nor reads/writes assessment records. */
export class LearningSettingsEditor {
  private scope = '';
  private drafts = new Map<string, Draft>();
  private error = '';
  constructor(private readonly current: () => LearningPreferences,
    private readonly domains: () => { id: string; name: string }[],
    private readonly save: (value: LearningPreferences, saved: () => void) => void,
    private readonly refresh: () => void) {}
  render(container: HTMLElement, busy: boolean): void {
    const preferences = this.current(), scope = this.scope;
    const rules = scope ? preferences.domainOverrides.find(row => row.domainId === scope)?.rules ?? {} : preferences.defaults;
    const draft = this.drafts.get(scope) ?? Object.fromEntries(fields.map(({ key }) => [key, rules[key]?.toString() ?? ''])) as Draft;
    this.drafts.set(scope, draft);
    container.createEl('h3', { text: 'Learning rules' });
    container.createEl('p', { text: 'These provisional rules apply to explicit assessments. Changes recalculate progress from saved evidence without grading again or deleting answers. Ordinary tutor replies do not establish mastery.' });
    new Setting(container).setName('Apply learning rules to').setDesc('Choose general defaults or a subject. Unsaved edits stay here when you switch subjects.')
      .addDropdown(dropdown => {
        dropdown.addOption('', 'General defaults');
        const domains = this.domains().sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
        for (const domain of domains) dropdown.addOption(domain.id, domain.name);
        for (const override of preferences.domainOverrides)
          if (!domains.some(domain => domain.id === override.domainId)) dropdown.addOption(override.domainId, `Unavailable subject (${override.domainId})`);
        dropdown.setValue(scope).setDisabled(busy).onChange(value => { this.scope = value; this.error = ''; this.refresh(); });
      });
    if (scope) container.createEl('p', { text: 'Leave a field blank to inherit its current general default. Filled fields override only this subject. Inherited fields follow later default changes.' });
    for (const field of fields) new Setting(container).setName(field.name)
      .setDesc(`${field.description}${scope ? ` General default: ${preferences.defaults[field.key]}. Blank inherits.` : ''}`)
      .addText(text => text.setValue(draft[field.key]).setDisabled(busy).onChange(value => { draft[field.key] = value; this.error = ''; }));
    if (this.error) container.createEl('p', { text: this.error, attr: { role: 'alert' } });
    new Setting(container).setName('Save learning rules').setDesc('The next progress calculation uses the saved rules. A minimum gap does not schedule reviews or reminders.')
      .addButton(button => button.setButtonText('Save rules').setDisabled(busy).onClick(() => this.submit(scope, draft)))
      .addButton(button => button.setButtonText(scope ? 'Use general defaults' : 'Restore initial values').setDisabled(busy).onClick(() => {
        for (const field of fields) draft[field.key] = scope ? '' : String(DEFAULT_LEARNING_RULES[field.key]);
        this.error = 'Values reset in this form. Choose Save rules to apply them.'; this.refresh();
      }));
  }
  private submit(scope: string, draft: Draft): void {
    try {
      const values: Partial<Record<LearningRuleKey, number>> = {};
      for (const field of fields) {
        const raw = draft[field.key].trim();
        if (scope && raw === '') continue;
        if (!/^\d{1,5}$/.test(raw)) throw new Error('learning_preferences_refused');
        values[field.key] = Number(raw);
      }
      const current = this.current();
      const value = parseLearningPreferences(scope ? { ...current,
        domainOverrides: [...current.domainOverrides.filter(row => row.domainId !== scope),
          ...(Object.keys(values).length ? [{ domainId: scope, rules: values }] : [])] } : { ...current, defaults: values });
      this.error = '';
      this.save(value, () => { this.drafts.delete(scope); });
    } catch {
      this.error = 'Check the displayed ranges in defaults and subject overrides. Use whole numbers; sessions cannot exceed successful answers, and context coverage cannot require more than 64 answers.';
      this.refresh();
    }
  }
}
