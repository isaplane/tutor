import { z } from 'zod';
import { bytes, canonical, hash } from './canonical';
import { createNote } from './catalog';
import { competencySchema, domainSchema, goalSchema, hashSchema, idSchema, studyApprovalRefSchema, studyAreaSchema,
  studyRecordRefSchema, studySourceSchema, timestampSchema } from './schemas';

/** Provisional storage/work budgets. Existing lesson, evidence and wire limits do not change. */
export const STUDY_LIMITS = Object.freeze({ page: 32, revisions: 32, runRevisions: 128, recordBytes: 256 * 1024,
  proposalBytes: 64 * 1024, excerptBytes: 4096, activities: 6, units: 16, goals: 8, skills: 32 });
const short = z.string().min(1).max(200).refine(value => !!value.trim());
const prose = z.string().refine(value => bytes(value) <= 4096);
const key = z.string().regex(/^[a-zA-Z0-9_.-]{1,80}$/);
const unique = (values: readonly string[]) => new Set(values).size === values.length;
const ids = (maximum: number) => z.array(idSchema).min(1).max(maximum).refine(unique);
const immutable = { schemaVersion: z.literal(1), id: idSchema, areaId: idSchema, createdAt: timestampSchema };
const revision = { revision: z.number().int().min(0).max(STUDY_LIMITS.revisions - 1), previous: hashSchema.nullable() };
export const studySourceSnapshotSchema = z.strictObject({ selection: studySourceSchema,
  excerpt: z.string().min(1).refine(value => bytes(value) <= STUDY_LIMITS.excerptBytes),
}).refine(value => hash(value.excerpt) === value.selection.excerptHash &&
  value.excerpt.length === value.selection.end - value.selection.start, 'study_excerpt_mismatch');
export const studyInputSchema = z.strictObject({ area: studyAreaSchema, areaHash: hashSchema, areaTextHash: hashSchema,
  settingsHash: hashSchema, graphHash: hashSchema,
  sources: z.array(studySourceSnapshotSchema).max(2)
    .refine(values => unique(values.map(value => value.selection.id))),
}).refine(value => hash(value.area) === value.areaHash &&
  hash(value.sources.map(source => source.selection)) === hash(value.area.sources), 'study_area_input_hash');
const definitionSchema = z.strictObject({ key, mode: z.enum(['create', 'reuse']),
  entity: z.union([domainSchema, competencySchema, goalSchema]), hash: hashSchema,
}).refine(value => hash(value.entity) === value.hash && value.entity.updatedAt >= value.entity.createdAt,
  'study_definition_hash');
const contextSchema = z.strictObject({ key: idSchema, description: prose.refine(value => !!value.trim()) });
export const studyPolicyDraftSchema = z.strictObject({ competencyId: idSchema,
  template: z.literal('generic.explanation.v1'),
  contexts: z.array(contextSchema).min(1).max(16).refine(values => unique(values.map(value => value.key))),
});
export const outlineSchema = z.strictObject({ primaryDomainId: idSchema,
  definitions: z.array(definitionSchema).min(3).max(41)
    .refine(values => unique(values.map(value => value.key)) && unique(values.map(value => value.entity.id))),
  units: z.array(z.strictObject({ id: idSchema, title: short, objective: prose, goalIds: ids(8) }))
    .min(1).max(STUDY_LIMITS.units).refine(values => unique(values.map(value => value.id))),
  policies: z.array(studyPolicyDraftSchema).max(STUDY_LIMITS.skills)
    .refine(values => unique(values.map(value => value.competencyId))),
  rationale: prose,
}).superRefine((value, ctx) => {
  const domains = value.definitions.filter(value => value.entity.kind === 'domain');
  const goals = value.definitions.filter(value => value.entity.kind === 'goal').map(value => value.entity.id);
  const skills = value.definitions.filter(value => value.entity.kind === 'competency').map(value => value.entity.id);
  if (domains.length !== 1 || domains[0]?.entity.id !== value.primaryDomainId ||
      !goals.length || goals.length > 8 || !skills.length || skills.length > 32 ||
      value.definitions.some(d => 'domainId' in d.entity && d.entity.domainId !== value.primaryDomainId) ||
      value.units.some(unit => unit.goalIds.some(id => !goals.includes(id))) ||
      goals.some(id => !value.units.some(unit => unit.goalIds.includes(id))) ||
      value.policies.some(policy => !skills.includes(policy.competencyId)) ||
      !unique(value.policies.flatMap(policy => policy.contexts.map(context => context.key))))
    ctx.addIssue({ code: 'custom', message: 'study_outline_references' });
});
export const studyActivitySchema = z.strictObject({ id: idSchema,
  kind: z.enum(['study', 'applied_practice', 'understanding_check']), title: short, instructions: prose,
  competencyIds: ids(32), sourceIds: z.array(idSchema).max(2).refine(unique),
  minutes: z.number().int().min(1).max(240).optional(),
}).refine(value => value.kind !== 'understanding_check' || value.competencyIds.length === 1,
  'study_check_one_competency');
export const lessonSchema = z.strictObject({ outline: studyApprovalRefSchema, unitIds: ids(16),
  primaryGoalId: idSchema, competencyIds: ids(32), objective: prose.refine(value => !!value.trim()),
  activities: z.array(studyActivitySchema).min(1).max(STUDY_LIMITS.activities)
    .refine(values => unique(values.map(value => value.id))), rationale: prose,
}).refine(value => value.activities.every(activity => activity.competencyIds.every(id => value.competencyIds.includes(id))),
  'study_activity_targets');
const proposalBase = { ...immutable, ...revision, input: studyInputSchema,
  schemaVersion: z.union([z.literal(1), z.literal(2)]),
  parent: studyApprovalRefSchema.nullable(), status: z.enum(['draft', 'declined']),
  provenance: z.enum(['generated_fixture', 'learner_edit', 'model']), citations: z.array(idSchema).max(2).refine(unique),
  modelOrigin: z.strictObject({ attemptId: idSchema, requestHash: hashSchema, completionHash: hashSchema }).optional(),
};
export const studyProposalSchema = z.discriminatedUnion('kind', [
  z.strictObject({ ...proposalBase, kind: z.literal('study.outline-proposal'), outline: outlineSchema }),
  z.strictObject({ ...proposalBase, kind: z.literal('study.lesson-proposal'), lesson: lessonSchema }),
]).refine(value => (value.revision === 0) === (value.previous === null) &&
  value.areaId === value.input.area.id &&
  (value.schemaVersion === 1 ? !value.modelOrigin && value.provenance !== 'model' :
    !!value.modelOrigin && value.provenance !== 'generated_fixture' && (value.revision !== 0 || value.provenance === 'model')) &&
  hash(value.parent) === hash((value.kind === 'study.outline-proposal' ? value.input.area.outline : value.input.area.lesson) ?? null) &&
  bytes(canonical(value)) <= STUDY_LIMITS.proposalBytes &&
  value.citations.every(id => value.input.sources.some(source => source.selection.id === id)), 'study_proposal_bounds_or_refs');
export type StudyProposal = z.infer<typeof studyProposalSchema>;
export type OutlineProposal = Extract<StudyProposal, { kind: 'study.outline-proposal' }>;
export type LessonProposal = Extract<StudyProposal, { kind: 'study.lesson-proposal' }>;
export type StudyInput = z.infer<typeof studyInputSchema>;
export type ApprovalRef = z.infer<typeof studyApprovalRefSchema>;
export const studyRef = (value: { id: string }) => ({ id: value.id, hash: hash(value) });
export const approvalSlot = (proposal: StudyProposal): string => hash({ areaId: proposal.areaId,
  kind: proposal.kind, parent: proposal.parent });

export function studyProposalTransition(next: StudyProposal, previous?: StudyProposal): void {
  if (!previous) {
    if (next.revision !== 0 || next.previous !== null || next.status !== 'draft') throw new Error('study_proposal_transition');
    return;
  }
  if (next.id !== previous.id || next.areaId !== previous.areaId || next.kind !== previous.kind ||
      next.schemaVersion !== previous.schemaVersion || hash(next.modelOrigin ?? null) !== hash(previous.modelOrigin ?? null) ||
      next.revision !== previous.revision + 1 || next.previous !== hash(previous) ||
      next.createdAt < previous.createdAt || previous.status !== 'draft' || next.provenance !== 'learner_edit')
    throw new Error('study_proposal_transition');
}

export const studyPolicySchema = z.strictObject({ ...immutable, kind: z.literal('study.policy'),
  approvalId: idSchema, proposal: studyRecordRefSchema, domainId: idSchema, competencyId: idSchema,
  domainHash: hashSchema, competencyHash: hashSchema, template: z.literal('generic.explanation.v1'),
  acceptedConfidence: z.tuple([z.literal('moderate'), z.literal('high')]),
  criterion: z.strictObject({ id: z.literal('reason'), dimensionId: z.literal('explanation'), acceptedLevel: z.literal('supported') }),
  contexts: studyPolicyDraftSchema.shape.contexts,
});
export type StudyPolicy = z.infer<typeof studyPolicySchema>;

export const studyApprovalSchema = z.strictObject({ ...immutable, kind: z.literal('study.approval'),
  slot: hashSchema, proposal: studyProposalSchema,
  // These are exact application-generated bytes, never model-assigned file paths.
  definitionNotes: z.array(z.strictObject({ id: idSchema, text: z.string(), hash: hashSchema })).max(41),
  policies: z.array(studyPolicySchema).max(32),
}).superRefine((value, ctx) => {
  const p = value.proposal;
  const creates = p.kind === 'study.outline-proposal' ? p.outline.definitions.filter(d => d.mode === 'create') : [];
  const policies = p.kind === 'study.outline-proposal' ? p.outline.policies : [];
  if (p.areaId !== value.areaId || p.status !== 'draft' || value.createdAt < p.createdAt ||
      value.slot !== approvalSlot(p) || bytes(canonical(value)) > STUDY_LIMITS.recordBytes ||
      value.definitionNotes.length !== creates.length || !unique(value.definitionNotes.map(note => note.id)) ||
      value.definitionNotes.some(note => {
        const definition = creates.find(d => d.entity.id === note.id);
        return !definition || note.text !== createNote(definition.entity, `# ${definition.entity.name}\n\n`) || note.hash !== hash(note.text);
      }) || value.policies.length !== policies.length || !unique(value.policies.map(policy => policy.id)) ||
      !unique(value.policies.map(policy => policy.competencyId)) || value.policies.some(policy => {
        if (p.kind !== 'study.outline-proposal') return true;
        const draft = policies.find(d => d.competencyId === policy.competencyId);
        const domain = p.outline.definitions.find(d => d.entity.id === policy.domainId);
        const skill = p.outline.definitions.find(d => d.entity.id === policy.competencyId);
        return !draft || policy.approvalId !== value.id || policy.areaId !== value.areaId ||
          policy.createdAt !== value.createdAt || hash(policy.proposal) !== hash(studyRef(p)) ||
          policy.domainId !== p.outline.primaryDomainId || policy.domainHash !== domain?.hash ||
          policy.competencyHash !== skill?.hash || hash(policy.contexts) !== hash(draft.contexts);
      })) ctx.addIssue({ code: 'custom', message: 'study_approval_binding' });
});
export type StudyApproval = z.infer<typeof studyApprovalSchema>;
export const approvalRef = (value: StudyApproval): ApprovalRef => ({ ...studyRef(value), slot: value.slot });
export const studyCommitSchema = z.strictObject({ ...immutable, kind: z.literal('study.application-commit'),
  approval: studyApprovalRefSchema, writesHash: hashSchema,
});
export type StudyCommit = z.infer<typeof studyCommitSchema>;
export function studyCommit(approval: StudyApproval): StudyCommit {
  return studyCommitSchema.parse({ schemaVersion: 1, kind: 'study.application-commit', id: approval.id,
    areaId: approval.areaId, createdAt: approval.createdAt, approval: approvalRef(approval),
    writesHash: hash({ definitions: approval.definitionNotes, policies: approval.policies }) });
}

const activityStateSchema = z.strictObject({ id: idSchema, status: z.enum(['ready', 'active', 'finished', 'skipped']),
  // No saved teaching body is admitted by this local lifecycle contract. 5D adds
  // a separately versioned activity-attempt family with exact request/draft binding.
  submissions: z.number().int().min(0).max(8),
});
export const studyRunSchema = z.strictObject({ ...immutable, ...revision,
  revision: z.number().int().min(0).max(STUDY_LIMITS.runRevisions - 1), kind: z.literal('study.lesson-run'),
  lesson: studyApprovalRefSchema, sessionId: idSchema,
  status: z.enum(['ready', 'active', 'paused', 'finished']),
  activities: z.array(activityStateSchema).min(1).max(6).refine(values => unique(values.map(value => value.id))),
}).refine(value => (value.revision === 0) === (value.previous === null) &&
  value.activities.filter(activity => activity.status === 'active').length <= 1 &&
  (value.status !== 'ready' || value.activities.every(activity => activity.status === 'ready' && activity.submissions === 0)) &&
  (value.status !== 'finished' || value.activities.every(activity => ['finished', 'skipped'].includes(activity.status))),
  'study_run_state');
export type StudyRun = z.infer<typeof studyRunSchema>;
export function studyRunTransition(next: StudyRun, previous?: StudyRun): void {
  if (!previous) {
    if (next.revision !== 0 || next.previous !== null || next.status !== 'ready') throw new Error('study_run_transition');
    return;
  }
  const allowed: Record<StudyRun['status'], readonly string[]> = {
    ready: ['active'], active: ['active', 'paused', 'finished'], paused: ['active', 'paused', 'finished'], finished: [] };
  if (next.id !== previous.id || next.areaId !== previous.areaId || next.sessionId !== previous.sessionId ||
      hash(next.lesson) !== hash(previous.lesson) || next.revision !== previous.revision + 1 ||
      next.previous !== hash(previous) || next.createdAt < previous.createdAt || !allowed[previous.status].includes(next.status) ||
      next.activities.length !== previous.activities.length || next.activities.some((activity, index) => {
        const before = previous.activities[index]!;
        const states = { ready: ['ready', 'active', 'skipped'], active: ['active', 'finished', 'skipped'], finished: ['finished'], skipped: ['skipped'] };
        return activity.id !== before.id || !states[before.status].includes(activity.status) ||
          activity.submissions < before.submissions || activity.submissions > before.submissions + 1 ||
          (activity.submissions !== before.submissions && (before.status !== 'active' || activity.status !== 'active'));
      })) throw new Error('study_run_transition');
}
