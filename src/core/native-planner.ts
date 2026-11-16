import { hash } from './canonical';
import { entityFromNote } from './catalog';
import type { CatalogRepository } from './catalog';
import { GoalPlanner } from './planner';
import type { CandidatePlan } from './planner';
import { buildPlanningGraph } from './planning-graph';
import type { PlanningGraph } from './planning-graph';
import type { MasteryService } from './mastery-service';
import type { SpacedMasteryPolicy } from './mastery-policy-v2';
import type { MasteryEvidenceWindow } from './mastery-evidence';
import { readLesson } from './lesson-note';
import { verifyNativeAssessmentLink } from './native-assessment';
import type { NativeAssessmentAction } from './native-assessment';
import type { NativeAssessmentStore } from '../storage/native-assessments';
import type { AssessmentStore } from '../storage/assessments';
import type { EvidenceLedger } from '../storage/ledger';
import { exampleMasteryPolicy } from '../domain-packs/mastery-policies';
import { seedId } from '../domain-packs/examples';

export function planningLessonPack(competencyId: string): 'statistics' | 'language' | undefined {
  return (['statistics', 'language'] as const).find(pack => seedId(`${pack}:competency`) === competencyId);
}
export type ActivityChoice = ReturnType<GoalPlanner['choose']>;

/** Read-only native composition. No audit/recover/import/submit method is called. */
export class NativeGoalPlanner {
  readonly core: GoalPlanner;
  private generation = 0;
  private stopped = false;
  constructor(private readonly notes: CatalogRepository, private readonly ledger: EvidenceLedger,
    private readonly attempts: AssessmentStore, private readonly receipts: NativeAssessmentStore,
    private readonly mastery: MasteryService, preferences: () => unknown,
    private readonly ready: () => void = () => {},
    private readonly source: (action: NativeAssessmentAction) => Promise<string | undefined> = async action => {
      const path = notes.index.path(action.source.sessionId); return path ? notes.io.read(path) : undefined;
    }) {
    this.core = new GoalPlanner(notes.index, {
      revision: () => { this.guard(); return String(this.generation); },
      policyFor: id => { const pack = planningLessonPack(id); return pack ? exampleMasteryPolicy(notes.index, pack) : undefined; },
      querySpaced: (id, policy, limit) => this.query(id, policy, limit),
    }, preferences);
  }
  private guard(): void { if (this.stopped) throw new Error('planner_closed'); this.ready(); }
  invalidate(): void { this.generation++; this.core.invalidate(); }
  stop(): void { this.stopped = true; this.invalidate(); }
  isCurrent(plan: CandidatePlan): boolean { return !this.stopped && this.core.isCurrent(plan); }
  /** At most 8 goals + 32 nodes + 128 edge declarations + 40 domain references.
   * Read only known indexed paths; unseen/offline files are not certified. */
  private async definitions(graph: PlanningGraph): Promise<void> {
    const index = this.notes.index, ids = new Set([...graph.goalIds, ...graph.nodes.map(node => node.id),
      ...graph.nodes.flatMap(node => node.declarations.flatMap(item => item.edgeId ? [item.edgeId] : []))]);
    for (const id of [...ids]) {
      const entity = index.resolve(id); if (entity && 'domainId' in entity) ids.add(entity.domainId);
    }
    for (const id of ids) {
      this.guard(); const entity = index.resolve(id), path = index.path(id);
      if (!entity || !path) continue; // Graph diagnostics retain unresolved IDs.
      let text: string;
      try { text = await this.notes.io.read(path); } catch { throw new Error('planner_source_unavailable'); }
      this.guard();
      let current; try { current = entityFromNote(text); } catch { current = undefined; }
      if (hash(current ?? null) !== hash(entity)) {
        index.update(path, text); throw new Error('planner_inputs_changed');
      }
    }
  }
  async plan(goalIds: readonly string[]): Promise<CandidatePlan> {
    this.guard(); const generation = this.generation, graph = buildPlanningGraph(this.notes.index, goalIds);
    await this.definitions(graph);
    if (generation !== this.generation || graph.catalogRevision !== this.notes.index.revision) throw new Error('planner_inputs_changed');
    const plan = await this.core.plan(goalIds);
    await this.definitions(plan.graph);
    if (!this.isCurrent(plan)) throw new Error('planner_inputs_changed');
    return plan;
  }
  async choose(plan: CandidatePlan, id: string, override = false): Promise<ActivityChoice> {
    if (!this.isCurrent(plan)) throw new Error('planner_selection_stale');
    // Repeat bounded reads, not a provider operation. Catch unnotified file edits.
    const current = await this.plan(plan.graph.goalIds);
    if (current.revision !== plan.revision) throw new Error('planner_selection_stale');
    return this.core.choose(plan, id, override);
  }
  private async audit(window: MasteryEvidenceWindow) {
    const inputs: unknown[] = [], texts = new Map<string, string | undefined>();
    const observations = window.projection.observations.filter(row => row.competencyId === window.competencyId);
    if (observations.length > 256) throw new Error('planner_audit_bounds');
    for (const observation of observations) {
      this.guard(); const saved = await this.attempts.load(observation.eventId);
      if (saved?.state.provider.origin !== 'native') { inputs.push([observation.eventId, saved?.digest ?? null]); continue; }
      const action = await this.receipts.action(observation.sessionId, observation.eventId);
      if (!action) throw new Error('planner_receipt_unavailable');
      verifyNativeAssessmentLink(action, saved.state);
      const invalidation = await this.receipts.change(action.id, 'Invalidation'), correction = await this.receipts.change(action.id, 'Correction');
      for (const change of [invalidation, correction]) if (change) {
        if (change.event.sessionId !== action.source.sessionId || change.event.domainId !== action.source.domainId ||
            change.event.kind === 'response.invalidated' && change.event.snapshotId !== saved.state.snapshot.id)
          throw new Error('planner_receipt_unavailable');
        const committed = window.events.find(event => event.id === change.event.id);
        if (!committed || hash(committed) !== hash(change.event)) throw new Error('planner_recovery_required');
      }
      if (observation.status === 'effective') {
        if (!texts.has(observation.sessionId)) texts.set(observation.sessionId, await this.source(action));
        const text = texts.get(observation.sessionId);
        if (text === undefined || hash(entityFromNote(text) ?? null) !== hash(this.notes.index.resolve(observation.sessionId, 'session') ?? null) ||
            readLesson(text, action.source).inputHash !== action.inputHash) throw new Error('planner_source_changed');
      }
      inputs.push([observation.eventId, saved.digest, action, invalidation ?? null, correction ?? null]);
    }
    this.guard(); return hash(inputs);
  }
  private async query(id: string, policy: SpacedMasteryPolicy, limit: number) {
    this.guard(); const generation = this.generation, catalog = this.notes.index;
    const window = await this.ledger.assessmentWindow(id, catalog, limit), before = await this.audit(window);
    const result = await this.mastery.querySpaced(id, policy, limit);
    const confirmed = await this.ledger.assessmentWindow(id, catalog, limit), after = await this.audit(confirmed);
    this.guard();
    if (generation !== this.generation || hash(window) !== hash(confirmed) || before !== after ||
        result.evidenceRevision !== confirmed.projection.revision || hash(result.coverage) !== hash(confirmed.coverage))
      throw new Error('planner_inputs_changed');
    return result;
  }
}
