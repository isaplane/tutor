import { z } from 'zod';
import { bytes, hash } from './canonical';
import { idSchema, hashSchema } from './schemas';
import { lessonSchema, outlineSchema } from './study-records';
import type { LessonProposal, OutlineProposal } from './study-records';
import { planningContextSchema } from './planning-context';
import type { PlanningContext } from './planning-context';
import { learningRulesFor } from './learning-preferences';

export const PLANNING_OUTPUT_BYTES = 64 * 1024;
const key = z.string().regex(/^[a-z][a-z0-9_-]{0,39}$/);
const prose = z.string().refine(value => bytes(value) <= 4096 && !/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(value));
const title = z.string().min(1).max(200).refine(value => !!value.trim() && !/[\x00-\x1f]/.test(value));
const unique = (values: string[]) => new Set(values).size === values.length;
const keys = (max: number) => z.array(key).min(1).max(max).refine(unique);
const ids = (max: number) => z.array(idSchema).min(1).max(max).refine(unique);
const contexts = z.array(z.strictObject({ key, description: prose.refine(value => !!value.trim()) })).min(1).max(16)
  .refine(values => unique(values.map(value => value.key)) && unique(values.map(value => value.description.trim().toLowerCase())));
const domain = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('new'), name: title, description: prose }),
  z.strictObject({ kind: z.literal('reuse'), id: idSchema }),
]);
const skill = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('new'), key, name: title, description: prose, criterion: prose.refine(value => !!value.trim()),
    prerequisiteKeys: z.array(key).max(32).refine(unique), contexts }),
  z.strictObject({ kind: z.literal('reuse'), key, id: idSchema, policy: z.enum(['preserve', 'unconfigured']) }),
]);
const goal = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('new'), key, name: title, performanceStandard: prose.refine(value => !!value.trim()), competencyKeys: keys(32) }),
  z.strictObject({ kind: z.literal('reuse'), key, id: idSchema }),
]);
const citations = z.array(idSchema).max(2).refine(unique);
export const outlineOutputSchema = z.strictObject({ version: z.literal('study.outline-output.v1'), inputHash: hashSchema,
  domain, competencies: z.array(skill).min(1).max(32).refine(values => unique(values.map(value => value.key))),
  goals: z.array(goal).min(1).max(8).refine(values => unique(values.map(value => value.key))),
  units: z.array(z.strictObject({ key, title, objective: prose, goalKeys: keys(8), reuseId: idSchema.optional() }))
    .min(1).max(16).refine(values => unique(values.map(value => value.key))), citations, rationale: prose,
});
export const lessonOutputSchema = z.strictObject({ version: z.literal('study.lesson-output.v1'), inputHash: hashSchema,
  unitIds: ids(16), primaryGoalId: idSchema, competencyIds: ids(32), objective: prose.refine(value => !!value.trim()),
  activities: z.array(z.strictObject({ key, kind: z.enum(['study', 'applied_practice', 'understanding_check']), title,
    instructions: prose, competencyIds: ids(32), sourceIds: citations, minutes: z.number().int().min(1).max(240).optional() }))
    .min(1).max(6).refine(values => unique(values.map(value => value.key))), citations, rationale: prose,
});
export type PlanningOutput = z.infer<typeof outlineOutputSchema> | z.infer<typeof lessonOutputSchema>;
type OutputIssue = 'input_hash_mismatch' | 'unapproved_domain_reference' | 'unapproved_competency_reference' |
  'unapproved_goal_reference' | 'unapproved_unit_reference';
class PlanningOutputFailure extends Error {
  constructor(readonly code: OutputIssue) { super('planning_output_refused'); }
}
/** Recheck saved text locally. Fixed codes only, no raw fields/values or authority
 * to change a failed attempt into a completed one. */
export function inspectPlanningOutput(text: string, context: PlanningContext) {
  let code: OutputIssue | 'output_invalid' | 'no_failure_reproduced';
  try { parsePlanningOutput(text, context); code = 'no_failure_reproduced'; }
  catch (error) { code = error instanceof PlanningOutputFailure ? error.code : 'output_invalid'; }
  return { version: 'study.planning-output-diagnostic.v1' as const, code };
}
export function parsePlanningOutput(text: string, supplied: PlanningContext): PlanningOutput {
  try {
    const context = planningContextSchema.parse(supplied);
    if (bytes(text) > PLANNING_OUTPUT_BYTES) throw new Error();
    const value = context.purpose === 'outline' ? outlineOutputSchema.parse(JSON.parse(text)) : lessonOutputSchema.parse(JSON.parse(text));
    if (value.inputHash !== hash(context)) throw new PlanningOutputFailure('input_hash_mismatch');
    if (value.citations.some(id => !context.sources.some(source => source.selection.id === id))) throw new Error();
    const known = context.approved?.outline.definitions ?? [];
    const reused = (id: string, kind: 'domain' | 'goal' | 'competency') => known.some(d => d.entity.id === id && d.entity.kind === kind);
    if (value.version === 'study.outline-output.v1') {
      if (value.domain.kind === 'reuse' && !reused(value.domain.id, 'domain')) throw new PlanningOutputFailure('unapproved_domain_reference');
      const skills = new Set(value.competencies.map(skill => skill.key)), goals = new Set(value.goals.map(goal => goal.key));
      for (const skill of value.competencies) {
        if (skill.kind === 'reuse') {
          if (!reused(skill.id, 'competency')) throw new PlanningOutputFailure('unapproved_competency_reference');
        } else if (skill.prerequisiteKeys.some(key => !skills.has(key) || key === skill.key)) throw new Error();
      }
      for (const goal of value.goals) {
        if (goal.kind === 'reuse') {
          if (!reused(goal.id, 'goal')) throw new PlanningOutputFailure('unapproved_goal_reference');
        } else if (goal.competencyKeys.some(key => !skills.has(key))) throw new Error();
      }
      for (const unit of value.units) {
        if (unit.goalKeys.some(key => !goals.has(key))) throw new Error();
        if (unit.reuseId && !context.approved?.outline.units.some(old => old.id === unit.reuseId))
          throw new PlanningOutputFailure('unapproved_unit_reference');
      }
      if (value.goals.some(goal => !value.units.some(unit => unit.goalKeys.includes(goal.key)))) throw new Error();
      const pending = new Map(value.competencies.filter(skill => skill.kind === 'new').map(skill => [skill.key, skill.prerequisiteKeys]));
      while (pending.size) {
        const ready = [...pending].find(([, prerequisites]) => prerequisites.every(key => !pending.has(key)));
        if (!ready) throw new Error(); pending.delete(ready[0]);
      }
    } else {
      const outline = context.approved?.outline;
      if (!outline || value.unitIds.some(id => !outline.units.some(unit => unit.id === id)) || !reused(value.primaryGoalId, 'goal') ||
          value.competencyIds.some(id => !reused(id, 'competency')) || value.activities.some(activity =>
            activity.competencyIds.some(id => !value.competencyIds.includes(id)) ||
            (activity.kind === 'understanding_check' && activity.competencyIds.length !== 1) ||
            activity.sourceIds.some(id => !context.sources.some(source => source.selection.id === id)))) throw new Error();
    }
    return value;
  } catch (error) {
    if (error instanceof PlanningOutputFailure) throw error;
    throw new Error('planning_output_refused');
  }
}

/** Canonical identities are minted by the app, never parsed from new model
 * definitions. A saved allocation replays normalization locally, without inference. */
export function normalizePlanningOutput(value: PlanningOutput, context: PlanningContext, time: string, allocate: () => string):
  { kind: 'outline'; content: OutlineProposal['outline'] } | { kind: 'lesson'; content: LessonProposal['lesson'] } {
  if (value.version === 'study.lesson-output.v1') {
    return { kind: 'lesson', content: lessonSchema.parse({ outline: context.approved!.ref,
      unitIds: value.unitIds, primaryGoalId: value.primaryGoalId, competencyIds: value.competencyIds, objective: value.objective,
      activities: value.activities.map(({ key: _key, ...activity }) => { void _key; return { ...activity, id: allocate() }; }), rationale: value.rationale }) };
  }
  const known = context.approved?.outline.definitions ?? [], base = { schemaVersion: 1, createdAt: time, updatedAt: time };
  const domainId = value.domain.kind === 'new' ? allocate() : value.domain.id;
  const skillIds = new Map(value.competencies.map(skill => [skill.key, skill.kind === 'new' ? allocate() : skill.id]));
  const goalIds = new Map(value.goals.map(goal => [goal.key, goal.kind === 'new' ? allocate() : goal.id]));
  const definitions: OutlineProposal['outline']['definitions'] = [], policies: OutlineProposal['outline']['policies'] = [];
  const add = (key: string, entity: OutlineProposal['outline']['definitions'][number]['entity'], mode: 'create' | 'reuse') =>
    definitions.push({ key, entity: structuredClone(entity), hash: hash(entity), mode });
  const reuse = (key: string, id: string) => { const entity = known.find(d => d.entity.id === id)!.entity; add(key, entity, 'reuse'); };
  if (value.domain.kind === 'reuse') reuse('domain', domainId);
  else add('domain', { ...base, kind: 'domain', id: domainId, name: value.domain.name, description: value.domain.description,
    pack: { id: 'generic', version: '1' }, dimensions: [{ id: 'explanation', label: 'Explanation' }], assessmentTypes: ['explanation'],
    goalIds: [...goalIds.values()] } as OutlineProposal['outline']['definitions'][number]['entity'], 'create');
  for (const skill of value.competencies) {
    const id = skillIds.get(skill.key)!;
    if (skill.kind === 'reuse') {
      reuse(`skill.${skill.key}`, id);
      const policy = context.approved?.outline.policies.find(policy => policy.competencyId === id);
      if (skill.policy === 'preserve' && policy) policies.push(structuredClone(policy));
    } else {
      if (skill.contexts.length < learningRulesFor(context.preferences, domainId).minimumConditions) throw new Error('planning_context_count');
      add(`skill.${skill.key}`, { ...base, kind: 'competency', id, domainId, name: skill.name, description: skill.description,
        definitionVersion: '1', conceptIds: [], prerequisiteIds: skill.prerequisiteKeys.map(key => skillIds.get(key)!),
        rubric: { id: `study.${id}`, version: '1', criteria: [{ id: 'reason', dimensionId: 'explanation', description: skill.criterion,
          performanceLevels: ['unsupported', 'supported'] }] } } as OutlineProposal['outline']['definitions'][number]['entity'], 'create');
      policies.push({ competencyId: id, template: 'generic.explanation.v1',
        contexts: skill.contexts.map(context => ({ key: allocate(), description: context.description })) });
    }
  }
  for (const goal of value.goals) {
    if (goal.kind === 'reuse') reuse(`goal.${goal.key}`, goal.id);
    else add(`goal.${goal.key}`, { ...base, kind: 'goal', id: goalIds.get(goal.key)!, domainId, name: goal.name, description: '',
      targetCompetencyIds: goal.competencyKeys.map(key => skillIds.get(key)!), performanceStandard: goal.performanceStandard,
      priority: 50, status: 'active' } as OutlineProposal['outline']['definitions'][number]['entity'], 'create');
  }
  const units = value.units.map(unit => {
    const content = { title: unit.title, objective: unit.objective, goalIds: unit.goalKeys.map(key => goalIds.get(key)!) };
    if (unit.reuseId) {
      const old = context.approved!.outline.units.find(old => old.id === unit.reuseId)!;
      if (hash(old) !== hash({ ...content, id: unit.reuseId })) throw new Error('planning_unit_identity_changed');
    }
    return { ...content, id: unit.reuseId ?? allocate() };
  });
  return { kind: 'outline', content: outlineSchema.parse({ primaryDomainId: domainId, definitions, policies, units, rationale: value.rationale }) };
}
