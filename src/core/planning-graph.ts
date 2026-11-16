import { z } from 'zod';
import { hash } from './canonical';
import type { CatalogIndex, CatalogPrerequisite } from './catalog';
import { idSchema } from './schemas';

export const PLANNER_VERSION = 'goal-planner.v1';
/** Provisional work limits, not measured desktop performance promises. */
export const PLANNER_LIMITS = Object.freeze({ goals: 8, competencies: 32, relations: 128,
  masteryReads: 16, assessmentsPerCompetency: 32, candidates: 16 });
const limitsSchema = z.strictObject({ goals: z.number().int().min(1).max(8),
  competencies: z.number().int().min(1).max(32), relations: z.number().int().min(1).max(128),
  masteryReads: z.number().int().min(1).max(32), assessmentsPerCompetency: z.number().int().min(1).max(64),
  candidates: z.number().int().min(1).max(32) });
export type PlannerLimits = z.infer<typeof limitsSchema>;
export function plannerLimits(value: Partial<PlannerLimits> = {}): PlannerLimits {
  const parsed = limitsSchema.safeParse({ ...PLANNER_LIMITS, ...value });
  if (!parsed.success) throw new Error('planner_bounds_refused');
  return parsed.data;
}
export interface PlanningGoal {
  id: string; name: string; path: string | null; priority: number; deadline: string | null;
  targetCompetencyIds: string[]; issues: string[];
}
export interface PlanningNode {
  id: string; name: string; path: string | null; domainId: string | null;
  prerequisiteIds: string[]; declarations: CatalogPrerequisite[]; goalIds: string[]; issues: string[];
}
const unique = (values: string[]) => [...new Set(values)].sort();
export const compareGoals = (a: Pick<PlanningGoal, 'priority' | 'deadline' | 'id'>, b: Pick<PlanningGoal, 'priority' | 'deadline' | 'id'>) =>
  b.priority - a.priority || (a.deadline ?? '\uffff').localeCompare(b.deadline ?? '\uffff') || a.id.localeCompare(b.id);

/** Uses the catalog's typed adjacency. No note IO, general-link inference or writes. */
export function buildPlanningGraph(catalog: CatalogIndex, selected: readonly string[], options: Partial<PlannerLimits> = {}) {
  const limits = plannerLimits(options);
  const selection = z.array(idSchema).max(limits.goals).refine(ids => new Set(ids).size === ids.length).safeParse(selected);
  if (!selection.success) throw new Error('planner_goal_selection_refused');
  const goalIds = selection.data.sort(), goals: PlanningGoal[] = [], issues: string[] = [];
  if (catalog.invalidNoteCount) issues.push('invalid_catalog_notes');
  for (const id of goalIds) {
    const entity = catalog.resolve(id, 'goal'), problems = catalog.problemCodesFor(id);
    if (entity?.kind !== 'goal') {
      goals.push({ id, name: id, path: catalog.path(id) ?? null, priority: 0, deadline: null,
        targetCompetencyIds: [], issues: unique([...problems, 'goal_unresolved']) });
      continue;
    }
    const domain = catalog.resolve(entity.domainId, 'domain');
    if (!domain) problems.push('domain_unresolved');
    else problems.push(...catalog.problemCodesFor(domain.id));
    if (entity.status !== 'active') problems.push('goal_not_active');
    if (!entity.targetCompetencyIds.length) problems.push('goal_has_no_targets');
    goals.push({ id, name: entity.name, path: catalog.path(id) ?? null, priority: entity.priority,
      deadline: entity.deadline ?? null, targetCompetencyIds: [...entity.targetCompetencyIds].sort(), issues: unique(problems) });
  }
  goals.sort(compareGoals);
  const queue: string[] = [], included = new Set<string>(), omitted = new Set<string>(), nodes: PlanningNode[] = [];
  const enqueue = (id: string) => {
    if (included.has(id)) return;
    if (included.size >= limits.competencies) { omitted.add(id); return; }
    included.add(id); queue.push(id);
  };
  for (const goal of goals) if (!goal.issues.length) for (const id of goal.targetCompetencyIds) enqueue(id);
  let declarationsRead = 0, omittedDeclarations = 0;
  for (let cursor = 0; cursor < queue.length; cursor++) {
    const id = queue[cursor]!, entity = catalog.resolve(id, 'competency'), problems = catalog.problemCodesFor(id);
    const node: PlanningNode = { id, name: entity?.kind === 'competency' ? entity.name : id,
      domainId: entity?.kind === 'competency' ? entity.domainId : null, path: catalog.path(id) ?? null,
      prerequisiteIds: [], declarations: [], goalIds: [], issues: [] };
    if (entity?.kind !== 'competency') problems.push('competency_unresolved');
    else {
      if (!catalog.resolve(entity.domainId, 'domain')) problems.push('domain_unresolved');
      problems.push(...catalog.problemCodesFor(entity.domainId));
      const incoming = catalog.prerequisitesFor(id, limits.relations - declarationsRead);
      node.declarations = incoming.items; declarationsRead += incoming.items.length; omittedDeclarations += incoming.omitted;
      if (incoming.omitted) problems.push('prerequisites_truncated');
      for (const declaration of incoming.items) {
        const dependency = catalog.resolve(declaration.competencyId, 'competency');
        if (declaration.edgeId) {
          problems.push(...catalog.problemCodesFor(declaration.edgeId));
          if (!catalog.resolve(declaration.edgeId, 'edge')) problems.push('prerequisite_edge_unresolved');
        }
        if (dependency?.kind !== 'competency') problems.push('prerequisite_unresolved');
        else if (dependency.domainId !== entity.domainId) problems.push('cross_domain_reference');
        enqueue(declaration.competencyId);
      }
      node.prerequisiteIds = unique(incoming.items.map(item => item.competencyId));
    }
    node.issues = unique(problems); nodes.push(node);
  }
  nodes.sort((a, b) => a.id.localeCompare(b.id));
  const byId = new Map(nodes.map(node => [node.id, node]));
  // Propagate goal attribution without enumerating paths (diamonds stay bounded).
  for (const goal of goals) if (!goal.issues.length) {
    const seen = new Set<string>(), pending = [...goal.targetCompetencyIds];
    while (pending.length) {
      const id = pending.pop()!; if (seen.has(id)) continue;
      seen.add(id); const node = byId.get(id); if (!node) continue;
      node.goalIds.push(goal.id); pending.push(...node.prerequisiteIds);
    }
  }
  // Dependency-first order also detects self/typed/mixed cycles iteratively.
  const ordered: string[] = [], remaining = new Set(nodes.map(node => node.id));
  const priority = (node: PlanningNode) => goals.findIndex(goal => goal.id === node.goalIds[0]);
  while (remaining.size) {
    const ready = nodes.filter(node => remaining.has(node.id) && node.prerequisiteIds.every(id => !remaining.has(id)))
      .sort((a, b) => priority(a) - priority(b) || a.id.localeCompare(b.id));
    if (!ready.length) break;
    const next = ready[0]!; ordered.push(next.id); remaining.delete(next.id);
  }
  for (const id of remaining) byId.get(id)!.issues = unique([...byId.get(id)!.issues, 'cyclic_prerequisite_closure']);
  if (omitted.size || omittedDeclarations) issues.push('graph_truncated');
  if (goals.some(goal => goal.issues.length) || nodes.some(node => node.issues.length)) issues.push('graph_invalid');
  const result = { version: PLANNER_VERSION, catalogRevision: catalog.revision, goalIds, limits, goals, nodes,
    dependencyOrder: ordered, issues: unique(issues), complete: !omitted.size && !omittedDeclarations,
    coverage: { visitedCompetencies: nodes.length, declarationsRead, knownOmittedCompetencies: omitted.size,
      omittedDeclarations, invalidCatalogNotes: catalog.invalidNoteCount } };
  return { ...result, revision: hash(result) };
}
export type PlanningGraph = ReturnType<typeof buildPlanningGraph>;
