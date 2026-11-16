import { hash } from './canonical';
import type { CatalogIndex } from './catalog';
import { parseLearningPreferences } from './learning-preferences';
import type { MasteryPolicy } from './mastery-policy';
import { configuredMasteryPolicy } from './mastery-policy-v2';
import type { SpacedMasteryPolicy } from './mastery-policy-v2';
import type { SpacedMasteryProjection } from './mastery-v2';
import { buildPlanningGraph, compareGoals, PLANNER_VERSION } from './planning-graph';
import type { PlannerLimits, PlanningGraph, PlanningNode } from './planning-graph';

/** Trusted, read-only application boundary, not model-supplied progress.
 * revision must change on evidence/attempt/source/policy updates, including
 * unresolved notifications. Native wiring must audit sources before returning
 * a projection; MasteryService alone does not audit edited lesson text. */
export interface PlanningMasterySource {
  revision(): string;
  policyFor(competencyId: string): MasteryPolicy | undefined;
  querySpaced(competencyId: string, policy: SpacedMasteryPolicy, limit: number): Promise<SpacedMasteryProjection>;
}
function summarize(projection: SpacedMasteryProjection) {
  return { stage: projection.stage, projectionRevision: projection.revision, policyHash: projection.policyHash,
    evidenceRevision: projection.evidenceRevision, coverage: structuredClone(projection.coverage),
    independentSuccesses: projection.independentSuccesses, independentSessions: projection.independentSessionIds.length,
    satisfiedConditions: projection.satisfiedConditions,
    requirements: { minimumSuccesses: projection.policy.minimumSuccesses, minimumSessions: projection.policy.minimumSessions,
      minimumSpacingHours: projection.policy.minimumSpacingHours, minimumConditions: projection.policy.minimumConditions,
      contradictionRecoverySuccesses: projection.policy.contradictionRecoverySuccesses,
      conditions: structuredClone(projection.policy.conditions) },
    reliabilityBlockers: [...projection.reliabilityBlockers],
    evidence: projection.evidence.map(item => ({ eventId: item.eventId, snapshotId: item.snapshotId, sessionId: item.sessionId,
      disposition: item.disposition, reasons: [...item.reasons] })), limitations: [...projection.limitations] };
}
export interface PlanningProgress {
  competencyId: string; mastery: ReturnType<typeof summarize> | null;
  issues: string[]; evidenceKnown: boolean; satisfied: boolean;
}
export interface CandidateActivity {
  id: string; competencyId: string; name: string; path: string | null; goalIds: string[];
  activity: 'study' | 'practice' | 'inspect_evidence'; readiness: 'ready' | 'blocked' | 'unknown';
  reasons: string[]; explanation: string;
  prerequisites: { competencyId: string; satisfied: boolean; projectionRevision: string | null }[];
  evidenceEventIds: string[];
}
const unique = (values: string[]) => [...new Set(values)].sort();
const unsafeEvidence = new Set(['incomplete_evidence_window', 'unresolved_evidence', 'policy_definitions_changed']);
const sourceFailures = new Set(['planner_source_changed', 'planner_source_unavailable', 'planner_receipt_unavailable',
  'planner_recovery_required', 'planner_audit_bounds']);
const rankReadiness = { ready: 0, blocked: 1, unknown: 2 };
export interface CandidatePlan {
  version: typeof PLANNER_VERSION; revision: string; graph: PlanningGraph;
  freshness: { catalog: string; preferences: string; source: string; generation: number };
  progress: PlanningProgress[]; goals: { goalId: string; satisfied: boolean }[];
  candidates: CandidateActivity[]; recommendedId: string | null;
  coverage: { masteryReads: number; unqueriedCompetencies: number; unavailableProjections: number; omittedCandidates: number };
  limitations: string[];
}

/** Planning/choosing have no provider, submission, graph-edit or evidence-write capability. */
export class GoalPlanner {
  private generation = 0;
  private issued = new WeakMap<CandidatePlan, string>();
  constructor(private readonly catalog: CatalogIndex, private readonly source: PlanningMasterySource,
    private readonly preferences: () => unknown) {}
  invalidate(): void { this.generation++; }
  private stamp() {
    return { catalog: this.catalog.revision, preferences: hash(parseLearningPreferences(this.preferences())),
      source: this.source.revision(), generation: this.generation };
  }
  isCurrent(plan: CandidatePlan): boolean {
    try { return this.issued.get(plan) === hash(plan) && hash(plan.freshness) === hash(this.stamp()); }
    catch { return false; }
  }
  async plan(goalIds: readonly string[], options: Partial<PlannerLimits> = {}): Promise<CandidatePlan> {
    const freshness = this.stamp(), preferences = parseLearningPreferences(this.preferences());
    const guard = () => { if (hash(freshness) !== hash(this.stamp())) throw new Error('planner_inputs_changed'); };
    const graph = buildPlanningGraph(this.catalog, goalIds, options), progress = new Map<string, PlanningProgress>();
    let reads = 0;
    const order = [...graph.dependencyOrder, ...graph.nodes.map(node => node.id).filter(id => !graph.dependencyOrder.includes(id))];
    const nodes = new Map(graph.nodes.map(node => [node.id, node]));
    for (const id of order) {
      const row: PlanningProgress = { competencyId: id, mastery: null, issues: [], evidenceKnown: false, satisfied: false };
      progress.set(id, row);
      if (graph.issues.length) { row.issues.push('graph_not_validated'); continue; }
      if (reads >= graph.limits.masteryReads) { row.issues.push('mastery_read_limit'); continue; }
      try {
        const base = this.source.policyFor(id);
        if (!base) { row.issues.push('mastery_policy_missing'); continue; }
        const policy = configuredMasteryPolicy(base, preferences);
        if (policy.competencyId !== id) { row.issues.push('mastery_policy_mismatch'); continue; }
        guard(); reads++;
        const projection = await this.source.querySpaced(id, policy, graph.limits.assessmentsPerCompetency);
        guard();
        const { revision, ...content } = projection;
        if (projection.version !== 'explained-mastery.v2' || projection.competencyId !== id ||
            projection.definitionRevision !== graph.catalogRevision || projection.policyHash !== hash(policy) ||
            hash(projection.policy) !== hash(policy) || hash(content) !== revision ||
            projection.evidence.length > 256 || projection.coverage.limit !== graph.limits.assessmentsPerCompetency)
          throw new Error('planner_projection_refused');
        row.mastery = summarize(projection);
        row.evidenceKnown = projection.stage !== null && projection.coverage.complete &&
          projection.coverage.omittedAssessments === 0 && !projection.coverage.withheldEventIds.length &&
          !projection.coverage.diagnosticCodes.length && !projection.reliabilityBlockers.some(reason => unsafeEvidence.has(reason));
        if (!row.evidenceKnown) row.issues.push('mastery_evidence_unknown');
        row.satisfied = row.evidenceKnown && projection.stage === 'reliable_under_tested_conditions' &&
          !projection.reliabilityBlockers.length && nodes.get(id)!.prerequisiteIds.every(dependency => progress.get(dependency)?.satisfied === true);
      } catch (error) {
        guard(); row.issues.push(error instanceof Error && sourceFailures.has(error.message) ? error.message : 'mastery_read_refused');
      }
    }
    guard();
    const candidates: CandidateActivity[] = [];
    const explain = (node: PlanningNode, row: PlanningProgress): CandidateActivity => {
      const prerequisites = node.prerequisiteIds.map(id => ({ competencyId: id,
        satisfied: progress.get(id)?.satisfied === true, projectionRevision: progress.get(id)?.mastery?.projectionRevision ?? null }));
      const reasons = [...row.issues, ...node.issues, ...graph.issues, ...(row.mastery?.reliabilityBlockers ?? [])];
      const activity = !row.evidenceKnown ? 'inspect_evidence' : row.mastery?.stage === 'not_introduced' ? 'study' : 'practice';
      const uncertain = graph.issues.length > 0 || !row.evidenceKnown ||
        node.prerequisiteIds.some(id => !progress.get(id)?.evidenceKnown);
      const readiness = uncertain ? 'unknown' : prerequisites.some(item => !item.satisfied) ? 'blocked' : 'ready';
      if (prerequisites.some(item => !item.satisfied)) reasons.push('prerequisites_not_satisfied');
      reasons.push(activity === 'study' ? 'not_yet_introduced' : activity === 'practice' ? 'independent_practice_needed' : 'inspect_evidence_before_planning');
      reasons.push(node.goalIds.some(id => graph.goals.find(goal => goal.id === id)?.targetCompetencyIds.includes(node.id)) ?
        'explicit_goal_target' : 'prerequisite_for_goal');
      const explanation = activity === 'inspect_evidence' ? 'Inspect the evidence and graph limitations before relying on readiness.' :
        activity === 'study' ? 'Study this competency because no eligible introduction is recorded.' :
          'Practice this competency using the current independent-evidence rules.';
      return { id: hash({ version: PLANNER_VERSION, competencyId: node.id, activity }), competencyId: node.id,
        name: node.name, path: node.path, goalIds: [...node.goalIds], activity, readiness, reasons: unique(reasons),
        explanation: `${explanation} ${readiness === 'ready' ? 'Its prerequisites are satisfied under the current rules.' :
          'Readiness is withheld; inspect the listed prerequisites and blockers.'}`,
        prerequisites, evidenceEventIds: row.mastery?.evidence.map(item => item.eventId) ?? [] };
    };
    for (const node of graph.nodes) {
      const row = progress.get(node.id)!;
      const ownReliable = row.evidenceKnown && row.mastery?.stage === 'reliable_under_tested_conditions' && !row.mastery.reliabilityBlockers.length;
      if (!ownReliable) candidates.push(explain(node, row));
    }
    const goalFor = (candidate: CandidateActivity) => graph.goals.filter(goal => candidate.goalIds.includes(goal.id)).sort(compareGoals)[0];
    candidates.sort((a, b) => {
      const left = goalFor(a), right = goalFor(b);
      return rankReadiness[a.readiness] - rankReadiness[b.readiness] ||
        (left && right ? compareGoals({ ...left, id: '' }, { ...right, id: '' }) : 0) || a.competencyId.localeCompare(b.competencyId);
    });
    const selected = candidates.slice(0, graph.limits.candidates);
    const result: Omit<CandidatePlan, 'revision'> = { version: PLANNER_VERSION, graph, freshness,
      progress: graph.nodes.map(node => progress.get(node.id)!),
      goals: graph.goals.map(goal => ({ goalId: goal.id, satisfied: !graph.issues.length && !goal.issues.length &&
        goal.targetCompetencyIds.length > 0 && goal.targetCompetencyIds.every(id => progress.get(id)?.satisfied === true) })),
      candidates: selected, recommendedId: selected.find(candidate => candidate.readiness === 'ready')?.id ?? null,
      coverage: { masteryReads: reads, unqueriedCompetencies: graph.nodes.length - reads,
        unavailableProjections: [...progress.values()].filter(row => !row.mastery).length,
        omittedCandidates: candidates.length - selected.length },
      limitations: ['provisional_ranking', 'currently_indexed_records_only', 'configured_conditions_only',
        'no_retention_or_future_performance_claim', 'selection_does_not_send', 'native_source_audit_required',
        ...(graph.issues.length ? ['graph_readiness_withheld'] : []),
        ...(candidates.length > selected.length ? ['candidate_list_truncated'] : []),
        ...([...progress.values()].some(row => row.issues.includes('mastery_read_limit')) ? ['mastery_reads_truncated'] : [])] };
    const plan = { ...result, revision: hash(result) };
    this.issued.set(plan, hash(plan)); return plan;
  }
  choose(plan: CandidatePlan, candidateId: string, override = false) {
    if (!this.isCurrent(plan)) throw new Error('planner_selection_stale');
    const candidate = plan.candidates.find(item => item.id === candidateId);
    if (!candidate) throw new Error('planner_candidate_unknown');
    if ((candidate.id !== plan.recommendedId || candidate.readiness !== 'ready') && override !== true)
      throw new Error('planner_override_required');
    return { version: 'activity-choice.v1', planRevision: plan.revision, candidate: structuredClone(candidate),
      override: override === true, recommendedId: plan.recommendedId };
  }
}
