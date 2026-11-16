import { z } from 'zod';
import { bytes, canonical, hash, newId } from './canonical';
import { hashSchema, idSchema, LIMITS, studyAreaSchema, studyApprovalRefSchema, studySourceSchema } from './schemas';
import { learningPreferencesSchema, parseLearningPreferences } from './learning-preferences';
import { outlineSchema, studyProposalSchema, studySourceSnapshotSchema } from './study-records';
import type { StudyAreaRepository } from './study-areas';
import type { StudyWorkflow } from './study-workflow';
import type { CandidatePlan } from './planner';

const codes = z.array(z.string().min(1).max(200)).max(128);
export const planningProgressSchema = z.strictObject({ revision: hashSchema,
  graphComplete: z.boolean(), graphIssues: codes,
  skills: z.array(z.strictObject({ id: idSchema, prerequisiteIds: z.array(idSchema).max(32),
    evidenceKnown: z.boolean(), satisfied: z.boolean(), stage: z.string().max(100).nullable(),
    projectionRevision: hashSchema.nullable(), evidenceRevision: hashSchema.nullable(), policyHash: hashSchema.nullable(),
    issues: codes })).max(32),
  candidates: z.array(z.strictObject({ competencyId: idSchema,
    activity: z.enum(['study', 'practice', 'inspect_evidence']), readiness: z.enum(['ready', 'blocked', 'unknown']), reasons: codes })).max(32),
  coverage: z.strictObject({ masteryReads: z.number().int().min(0).max(32), unqueriedCompetencies: z.number().int().min(0).max(32),
    unavailableProjections: z.number().int().min(0).max(32), omittedCandidates: z.number().int().min(0).max(32) }),
  limitations: codes,
});
export type PlanningProgress = z.infer<typeof planningProgressSchema>;
/** Only the already audited deterministic planner can supply native evidence. */
export function planningProgress(plan: CandidatePlan): PlanningProgress {
  const content = { graphComplete: plan.graph.complete, graphIssues: plan.graph.issues,
    skills: plan.progress.map(row => ({ id: row.competencyId,
      prerequisiteIds: plan.graph.nodes.find(node => node.id === row.competencyId)!.prerequisiteIds,
      evidenceKnown: row.evidenceKnown, satisfied: row.satisfied, stage: row.mastery?.stage ?? null,
      projectionRevision: row.mastery?.projectionRevision ?? null, evidenceRevision: row.mastery?.evidenceRevision ?? null,
      policyHash: row.mastery?.policyHash ?? null, issues: [...row.issues, ...(row.mastery?.reliabilityBlockers ?? [])] })),
    candidates: plan.candidates.map(row => ({ competencyId: row.competencyId, activity: row.activity, readiness: row.readiness, reasons: row.reasons })),
    coverage: plan.coverage, limitations: plan.limitations };
  // Persist semantic audited inputs, not the planner's instance-local generation.
  // Closing/reopening the app must not itself invalidate an unchanged saved draft.
  return planningProgressSchema.parse({ ...content, revision: hash(content) });
}
export const planningContextSchema = z.strictObject({ version: z.literal('study.planning-context.v1'),
  purpose: z.enum(['outline', 'lesson']), operation: z.enum(['initial', 'revision', 'follow_up']),
  area: studyAreaSchema, areaTextHash: hashSchema, preferences: learningPreferencesSchema,
  sources: z.array(studySourceSnapshotSchema).max(2), requestText: z.string().refine(value => bytes(value) <= 4096),
  approved: z.strictObject({ ref: studyApprovalRefSchema, outline: outlineSchema }).nullable(),
  previous: studyProposalSchema.nullable(),
  // 5E will bind finished-run feedback to its actual immutable revision. No
  // unattested feedback/assessment result is accepted as a follow-up input now.
  progress: planningProgressSchema,
}).refine(value => hash(value.sources.map(source => source.selection)) === hash(value.area.sources) &&
  (value.approved === null ? !value.area.outline : hash(value.approved.ref) === hash(value.area.outline)) &&
  (value.purpose === 'outline' || !!value.approved) &&
  (value.operation !== 'revision' || !!value.previous && !!value.requestText.trim()) &&
  (value.operation !== 'follow_up' || value.purpose === 'lesson' && !!value.area.currentRun) &&
  (!value.previous || value.previous.areaId === value.area.id && value.previous.kind === `study.${value.purpose}-proposal`) &&
  bytes(canonical(value)) <= 48 * 1024, 'planning_context_refused');
export type PlanningContext = z.infer<typeof planningContextSchema>;

export interface SelectedSourceIO {
  stat(path: string): Promise<{ size: number } | undefined>;
  read(path: string): Promise<string>;
}
function boundary(text: string, index: number): boolean {
  return !(index > 0 && index < text.length && /[\uD800-\uDBFF]/.test(text[index - 1]!) && /[\uDC00-\uDFFF]/.test(text[index]!));
}
export async function readSelectedSource(io: SelectedSourceIO, path: string): Promise<string> {
  const stat = await io.stat(path);
  if (!stat || stat.size > LIMITS.noteBytes) throw new Error('planning_source_bounds_or_missing');
  const text = await io.read(path);
  if (bytes(text) > LIMITS.noteBytes) throw new Error('planning_source_bounds_or_missing');
  return text;
}
export async function selectStudySource(io: SelectedSourceIO, path: string, start: number, end: number) {
  studySourceSchema.parse({ id: newId(), path, start, end, noteHash: hash(''), excerptHash: hash('') });
  const text = await readSelectedSource(io, path), excerpt = text.slice(start, end);
  if (end > text.length || !boundary(text, start) || !boundary(text, end)) throw new Error('planning_source_range');
  return studySourceSnapshotSchema.parse({ selection: { id: newId(), path, start, end, noteHash: hash(text), excerptHash: hash(excerpt) }, excerpt });
}
/** Explicitly selected Markdown only. No crawl, source writes or authentication. */
export class PlanningContextBuilder {
  constructor(private areas: StudyAreaRepository, private workflow: StudyWorkflow, private sources: SelectedSourceIO,
    private preferences: () => unknown, private progress: (goals: string[]) => Promise<PlanningProgress>,
    private ready: () => void = () => {}) {}
  async capture(areaId: string, purpose: PlanningContext['purpose'], operation: PlanningContext['operation'], requestText = '', previous: PlanningContext['previous'] = null): Promise<PlanningContext> {
    this.ready(); const read = await this.areas.read(areaId), preferences = parseLearningPreferences(this.preferences());
    if (read.area.status !== 'active') throw new Error('study_area_inactive');
    let approved: PlanningContext['approved'] = null;
    if (read.area.outline) {
      const selected = await this.workflow.selectedOutline(areaId);
      if (selected.proposal.kind !== 'study.outline-proposal') throw new Error('planning_context_refused');
      approved = { ref: read.area.outline, outline: selected.proposal.outline };
    }
    const sources: PlanningContext['sources'] = [];
    for (const selection of read.area.sources) {
      const text = await readSelectedSource(this.sources, selection.path);
      if (hash(text) !== selection.noteHash || selection.end > text.length || !boundary(text, selection.start) || !boundary(text, selection.end))
        throw new Error('study_source_stale');
      sources.push(studySourceSnapshotSchema.parse({ selection, excerpt: text.slice(selection.start, selection.end) }));
    }
    const goals = approved?.outline.definitions.filter(d => d.entity.kind === 'goal').map(d => d.entity.id) ?? [];
    const progress = await this.progress(goals);
    this.ready();
    if ((await this.areas.read(areaId)).textHash !== read.textHash || hash(parseLearningPreferences(this.preferences())) !== hash(preferences))
      throw new Error('planning_context_stale');
    return planningContextSchema.parse({ version: 'study.planning-context.v1', purpose, operation, area: read.area,
      areaTextHash: read.textHash, preferences, sources, requestText, approved, previous, progress });
  }
  async assertCurrent(context: PlanningContext): Promise<void> {
    const next = await this.capture(context.area.id, context.purpose, context.operation, context.requestText, context.previous);
    if (hash(next) !== hash(context)) throw new Error('planning_context_stale');
  }
}
