import { z } from 'zod';
import { hash } from './canonical';

export const LIMITS = Object.freeze({
  eventBytes: 32 * 1024, snapshotBytes: 128 * 1024, segmentBytes: 1024 * 1024,
  segmentRecords: 256, batchRecords: 128, bundleBytes: 2 * 1024 * 1024,
  noteBytes: 256 * 1024, cacheShardBytes: 2 * 1024 * 1024, queryRecords: 50,
  projectionCacheEntries: 16,
});
export const idSchema = z.string().regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/, 'Expected a lowercase UUID');
export const timestampSchema = z.iso.datetime({ precision: 3 });
export const hashSchema = z.string().regex(/^[0-9a-f]{64}$/);
const label = z.string().min(1).max(200);
const text = z.string().max(8192);
const token = z.string().regex(/^[a-zA-Z0-9_.-]{1,80}$/);
const ids = z.array(idSchema).max(128).refine(v => new Set(v).size === v.length, 'Duplicate references');
const base = { schemaVersion: z.literal(1), id: idSchema, createdAt: timestampSchema, updatedAt: timestampSchema };
export const assistanceSchema = z.enum(['independent', 'hinted', 'guided', 'solution_shown']);
export const confidenceSchema = z.enum(['low', 'moderate', 'high']);
export const sessionModeSchema = z.enum(['guided', 'socratic', 'problem_solving', 'conversation', 'active_recall', 'assessment', 'source_study']);
export const sourceSchema = z.strictObject({
  entityId: idSchema.optional(), notePath: label.optional(), uri: z.url().max(2048).optional(),
  section: label.optional(), excerptHash: hashSchema.optional(),
}).refine(v => !!(v.entityId ?? v.notePath ?? v.uri), 'Source needs a locator');
export const rubricSchema = z.strictObject({
  id: token, version: token, criteria: z.array(z.strictObject({
    id: token, dimensionId: token, description: text,
    performanceLevels: z.array(label).min(2).max(16).refine(v => new Set(v).size === v.length, 'Duplicate levels'),
  })).min(1).max(32),
}).refine(v => new Set(v.criteria.map(c => c.id)).size === v.criteria.length, 'Duplicate criteria');

export const domainSchema = z.strictObject({ ...base, kind: z.literal('domain'), name: label, description: text,
  pack: z.strictObject({ id: token, version: token }),
  dimensions: z.array(z.strictObject({ id: token, label })).min(1).max(16)
    .refine(v => new Set(v.map(d => d.id)).size === v.length, 'Duplicate dimensions'),
  assessmentTypes: z.array(token).min(1).max(32), goalIds: ids,
});
export const conceptSchema = z.strictObject({ ...base, kind: z.literal('concept'), domainId: idSchema,
  name: label, description: text, aliases: z.array(label).max(32), relatedConceptIds: ids,
  competencyIds: ids, sources: z.array(sourceSchema).max(32),
});
export const competencySchema = z.strictObject({ ...base, kind: z.literal('competency'), domainId: idSchema,
  name: label, description: text, definitionVersion: token, conceptIds: ids, prerequisiteIds: ids,
  rubric: rubricSchema,
});
export const goalSchema = z.strictObject({ ...base, kind: z.literal('goal'), domainId: idSchema,
  name: label, description: text, targetCompetencyIds: ids, performanceStandard: text,
  priority: z.number().int().min(0).max(100), deadline: timestampSchema.optional(),
  status: z.enum(['active', 'paused', 'completed', 'archived']),
});
export const sessionSchema = z.strictObject({ ...base, kind: z.literal('session'), domainId: idSchema,
  name: label, goalId: idSchema.optional(), mode: sessionModeSchema, targetCompetencyIds: ids,
  startedAt: timestampSchema, endedAt: timestampSchema.optional(),
  status: z.enum(['active', 'paused', 'completed', 'interrupted']), sources: z.array(sourceSchema).max(32),
});
export const entityRefSchema = z.strictObject({ kind: z.enum(['domain', 'concept', 'competency', 'goal', 'session']), id: idSchema });
export const edgeSchema = z.strictObject({ ...base, kind: z.literal('edge'), from: entityRefSchema, to: entityRefSchema,
  type: z.enum(['prerequisite_of', 'related_to', 'part_of', 'assessed_by', 'supports_goal', 'applied_in']),
}).refine(v => {
  const pair = `${v.from.kind}:${v.to.kind}`;
  const allowed: Record<string, string[]> = {
    prerequisite_of: ['competency:competency'], related_to: ['concept:concept', 'competency:competency'],
    part_of: ['concept:domain', 'competency:domain', 'goal:domain'], assessed_by: ['concept:competency'],
    supports_goal: ['competency:goal'], applied_in: ['concept:session', 'competency:session'],
  };
  return v.from.id !== v.to.id && allowed[v.type]?.includes(pair);
}, 'Invalid graph endpoint kinds');
export const catalogSchema = z.union([domainSchema, conceptSchema, competencySchema, goalSchema, sessionSchema, edgeSchema])
  .refine(v => v.updatedAt >= v.createdAt, 'Update precedes creation')
  .refine(v => v.kind !== 'session' || (!v.endedAt || v.endedAt >= v.startedAt), 'End precedes start');
export type CatalogEntity = z.infer<typeof catalogSchema>;
export type Competency = z.infer<typeof competencySchema>;
export type Session = z.infer<typeof sessionSchema>;

export const snapshotSchema = z.strictObject({ ...base, kind: z.literal('snapshot'),
  sessionId: idSchema, turnId: idSchema, exerciseId: idSchema, submissionId: idSchema,
  submittedAt: timestampSchema, exerciseText: z.string().min(1).max(65536), responseText: z.string().max(65536),
  assistance: assistanceSchema, contextKey: label, contentHash: hashSchema,
  previousSnapshotId: idSchema.optional(),
}).refine(v => v.updatedAt === v.createdAt && v.submittedAt === v.createdAt, 'Snapshot must be immutable')
  .refine(v => v.previousSnapshotId !== v.id, 'Snapshot cannot refer to itself')
  .refine(v => v.contentHash === snapshotHash(v), 'Snapshot content hash mismatch');
export type Snapshot = z.infer<typeof snapshotSchema>;
export function snapshotHash(value: Record<string, unknown>): string {
  const { contentHash: _ignored, ...content } = value;
  void _ignored;
  return hash(content);
}

const envelope = { schemaVersion: z.literal(1), id: idSchema, writerId: idSchema, recordedAt: timestampSchema,
  domainId: idSchema, sessionId: idSchema, transactionId: idSchema };
const criterionResult = z.strictObject({ criterionId: token, dimensionId: token, level: label,
  evidenceExcerpt: text, rationale: text });
const provenance = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('native_text'), snapshotId: idSchema }),
  z.strictObject({ kind: z.literal('manual'), reason: label, sourceHash: hashSchema }),
]);
export const assessmentSchema = z.strictObject({ ...envelope, kind: z.literal('assessment.recorded'),
  assessedAt: timestampSchema, competencyId: idSchema, exerciseId: idSchema, exerciseType: token,
  contextKey: label, provenance, rubricSnapshot: rubricSchema,
  result: z.array(criterionResult).min(1).max(32), assistance: assistanceSchema,
  confidence: confidenceSchema, evaluatorVersion: token,
}).superRefine((v, ctx) => {
  const criteria = new Map(v.rubricSnapshot.criteria.map(c => [c.id, c]));
  if (new Set(v.result.map(c => c.criterionId)).size !== v.result.length || v.result.length !== criteria.size)
    ctx.addIssue({ code: 'custom', message: 'Each criterion needs exactly one result' });
  for (const result of v.result) {
    const c = criteria.get(result.criterionId);
    if (!c || c.dimensionId !== result.dimensionId || !c.performanceLevels.includes(result.level))
      ctx.addIssue({ code: 'custom', message: `Unknown rubric criterion/dimension/level: ${result.criterionId}` });
  }
});
const supersessionSchema = z.strictObject({ ...envelope, kind: z.literal('assessment.superseded'),
  originalEventId: idSchema, replacementEventId: idSchema, reason: label,
}).refine(v => v.originalEventId !== v.replacementEventId, 'Self supersession');
const invalidationSchema = z.strictObject({ ...envelope, kind: z.literal('response.invalidated'), snapshotId: idSchema,
  reason: z.enum(['edited_after_submission', 'incorrect_source', 'manual_correction']) });
const submittedSchema = z.strictObject({ ...envelope, kind: z.literal('response.submitted'), snapshotId: idSchema });
const statusSchema = z.strictObject({ ...envelope, kind: z.literal('session.status_changed'), status: sessionSchema.shape.status });
export const eventSchema = z.union([assessmentSchema, supersessionSchema, invalidationSchema, submittedSchema, statusSchema]);
export type LearningEvent = z.infer<typeof eventSchema>;
export type Assessment = z.infer<typeof assessmentSchema>;
export const fixtureSchema = z.strictObject({ schemaVersion: z.literal(1), kind: z.literal('evidence.fixture'),
  snapshots: z.array(snapshotSchema).max(16), events: z.array(eventSchema).max(LIMITS.batchRecords) });
export type EvidenceFixture = z.infer<typeof fixtureSchema>;

export interface Diagnostic { code: string; path?: string; id?: string; detail: string }
export function diagnose(error: unknown, path?: string): Diagnostic {
  const message = error instanceof Error ? error.message : String(error);
  const unknownVersion = error instanceof z.ZodError && error.issues.some(i => i.path.includes('schemaVersion'));
  return { code: unknownVersion ? 'unknown_schema_version' : 'invalid_record', ...(path ? { path } : {}), detail: message.slice(0, 600) };
}
