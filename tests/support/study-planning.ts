import { hash, newId } from '../../src/core/canonical';
import { PlanningContextBuilder } from '../../src/core/planning-context';
import type { PlanningContext, PlanningProgress } from '../../src/core/planning-context';
import type { PlanningProvider, PlanningRun } from '../../src/core/planning-provider';
import type { PlanningIdentity } from '../../src/core/planning-attempt';
import { outlineOutputSchema } from '../../src/core/planning-output';
import { StudyWorkflow } from '../../src/core/study-workflow';
import { StudyPlanningService, verifyPlanningProposal } from '../../src/core/study-planning';
import { PlanningAttemptStore } from '../../src/storage/planning-attempts';
import { PlanningResponseStream } from '../../src/providers/planning-response-stream';
import { studyFixture, studyTime } from './study';
import { responseEvents } from './subscription-responses';

export function outlineOutput(context: PlanningContext) {
  return outlineOutputSchema.parse({ version: 'study.outline-output.v1', inputHash: hash(context),
    domain: { kind: 'new', name: 'Urban trees', description: 'Practical choices for streets' },
    competencies: [{ kind: 'new', key: 'site', name: 'Explain site constraints', description: 'Relate soil and space to tree choice',
      criterion: 'Explain how site constraints affect a choice', prerequisiteKeys: [], contexts: [
        { key: 'dry', description: 'A dry narrow street' }, { key: 'wet', description: 'A wet open site' }] }],
    goals: [{ kind: 'new', key: 'choice', name: 'Choose suitable trees', performanceStandard: 'Justify a practical choice', competencyKeys: ['site'] }],
    units: [{ key: 'first', title: 'Reading a site', objective: 'Understand soil and root space', goalKeys: ['choice'] }],
    citations: context.sources.map(s => s.selection.id), rationale: 'Start with the practical constraints.' });
}
export class GeneratedPlanning implements PlanningProvider {
  calls = 0; opens = 0; closed = 0;
  output = (context: PlanningContext): unknown => outlineOutput(context);
  before: (operationId: string) => Promise<void> = async () => {};
  after: () => Promise<void> = async () => {};
  events = (text: string) => responseEvents(text);
  identity(): PlanningIdentity { return { origin: 'generated', modelId: 'fixture-model', binding: hash('generated-planning') }; }
  open(operationId: string, _identity: PlanningIdentity, signal: AbortSignal): PlanningRun {
    this.opens++;
    return { signal, assertActive() { if (signal.aborted) throw new Error('cancelled'); }, close: () => { this.closed++; },
      respond: async (request, context, onDelta) => {
        this.calls++; await this.before(operationId);
        const stream = new PlanningResponseStream(operationId, request, context);
        for (const event of this.events(JSON.stringify(this.output(context)))) {
          const delta = stream.accept(event); if (delta) await onDelta(delta, signal);
        }
        await this.after(); return stream.completion;
      } };
  }
}
export async function studyPlanningFixture(withSource = false) {
  const f = await studyFixture(withSource), attempts = new PlanningAttemptStore(f.io, 'Learning');
  const writer = newId(), owner = hash('study-planning-owner'), provider = new GeneratedPlanning();
  const workflow: StudyWorkflow = new StudyWorkflow(f.areas, f.store, () => f.preferences, () => studyTime,
    (proposal, current) => verifyPlanningProposal(attempts, f.store, proposal, current ? context => contexts.assertCurrent(context) : undefined));
  const progress: PlanningProgress = { revision: hash('initial-progress'), graphComplete: true, graphIssues: [], skills: [], candidates: [],
    coverage: { masteryReads: 0, unqueriedCompetencies: 0, unavailableProjections: 0, omittedCandidates: 0 }, limitations: [] };
  const contexts = new PlanningContextBuilder(f.areas, workflow, f.io, () => f.preferences, async () => progress);
  const create = (selected: PlanningProvider = provider) => new StudyPlanningService(attempts, workflow, contexts, writer, owner, selected, () => studyTime);
  const service = create(), context = await contexts.capture(f.areaId, 'outline', 'initial');
  return { ...f, attempts, writer, owner, provider, contexts, progress, workflow, service, create, context };
}
