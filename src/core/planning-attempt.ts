import { z } from 'zod';
import { bytes, canonical, hash, textHash } from './canonical';
import { hashSchema, idSchema, timestampSchema } from './schemas';
import { planningContextSchema } from './planning-context';
import { preparedPlanningRequestSchema, validatePlanningRequest } from './planning-request';
import { normalizePlanningOutput, parsePlanningOutput, PLANNING_OUTPUT_BYTES } from './planning-output';
import { studyProposalSchema } from './study-records';
import type { StudyProposal } from './study-records';
import { subscriptionModelSchema } from './subscription-request';
import { planningDiagnosticSchema } from './planning-diagnostic';

export const PLANNING_ATTEMPT_LIMITS = Object.freeze({ revisions: 32, recordBytes: 256 * 1024,
  initialBytes: 96 * 1024, serializedDraftBytes: 128 * 1024, checkpointBytes: 4096 });
export const planningIdentitySchema = z.strictObject({ origin: z.enum(['native', 'generated']), modelId: subscriptionModelSchema, binding: hashSchema });
export type PlanningIdentity = z.infer<typeof planningIdentitySchema>;
export const planningCompletionSchema = z.strictObject({ version: z.literal('study.planning-completion.v1'),
  operationId: idSchema, requestHash: hashSchema, outputHash: hashSchema, responseId: z.string().regex(/^[A-Za-z0-9_-]{1,200}$/),
  modelId: subscriptionModelSchema, completedAt: timestampSchema });
export type PlanningCompletionReceipt = z.infer<typeof planningCompletionSchema>;
const attemptObject = z.strictObject({ schemaVersion: z.literal(1), kind: z.literal('study.planning-attempt'),
  id: idSchema, operationId: idSchema, proposalId: idSchema, writerId: idSchema, ownerKey: hashSchema,
  actionHash: hashSchema, createdAt: timestampSchema, recordedAt: timestampSchema,
  revision: z.number().int().min(0).max(31), previous: hashSchema.nullable(),
  status: z.enum(['prepared', 'dispatching', 'cancelled', 'failed', 'validated']),
  context: planningContextSchema, request: preparedPlanningRequestSchema, provider: planningIdentitySchema,
  draft: z.string().max(PLANNING_OUTPUT_BYTES),
  failure: z.enum(['planning_cancelled', 'planning_provider_failed', 'planning_output_refused', 'planning_storage_failed',
    'planning_context_stale', 'planning_completion_refused', 'planning_output_bounds']).optional(),
  diagnostic: planningDiagnosticSchema.optional(),
  completion: planningCompletionSchema.optional(), allocation: z.array(idSchema).max(576).optional(), graphHash: hashSchema.optional(),
});
type Fields = z.infer<typeof attemptObject>;

export function proposalFromPlanningAttempt(state: Fields): StudyProposal {
  const { completion, allocation, graphHash, context } = state;
  if (!completion || !allocation || !graphHash) throw new Error('planning_completion_refused');
  let cursor = 0;
  const output = parsePlanningOutput(state.draft, context);
  const normalized = normalizePlanningOutput(output, context, completion.completedAt, () => {
    const id = allocation[cursor++]; if (!id) throw new Error('planning_allocation_refused'); return id;
  });
  const known = new Set([state.id, state.operationId, state.proposalId, context.area.id,
    ...(context.approved?.outline.definitions.map(d => d.entity.id) ?? []),
    ...(context.approved?.outline.units.map(unit => unit.id) ?? []),
    ...(context.approved?.outline.policies.flatMap(policy => policy.contexts.map(context => context.key)) ?? [])]);
  if (cursor !== allocation.length || new Set(allocation).size !== allocation.length || allocation.some(id => known.has(id)))
    throw new Error('planning_allocation_refused');
  return studyProposalSchema.parse({ schemaVersion: 2, kind: `study.${normalized.kind}-proposal`, id: state.proposalId,
    areaId: context.area.id, createdAt: completion.completedAt, revision: 0, previous: null, status: 'draft', provenance: 'model',
    modelOrigin: { attemptId: state.id, requestHash: state.request.requestHash, completionHash: hash(completion) },
    parent: (normalized.kind === 'outline' ? context.area.outline : context.area.lesson) ?? null, citations: output.citations,
    input: { area: context.area, areaHash: hash(context.area), areaTextHash: context.areaTextHash,
      settingsHash: hash(context.preferences), graphHash, sources: context.sources },
    ...(normalized.kind === 'outline' ? { outline: normalized.content } : { lesson: normalized.content }) });
}
export const planningAttemptSchema = attemptObject.superRefine((state, ctx) => {
  try {
    validatePlanningRequest(state.request, state.context);
    const validated = state.status === 'validated', failed = state.status === 'failed' || state.status === 'cancelled';
    if ((state.revision === 0) !== (state.previous === null) || state.recordedAt < state.createdAt ||
        state.provider.modelId !== state.request.model || state.id !== state.operationId || state.proposalId === state.id ||
        state.proposalId === state.operationId || bytes(state.draft) > PLANNING_OUTPUT_BYTES ||
        bytes(canonical(state.draft)) > PLANNING_ATTEMPT_LIMITS.serializedDraftBytes ||
        !!state.failure !== failed || (state.diagnostic !== undefined && !failed) ||
        !!state.completion !== validated || !!state.allocation !== validated || !!state.graphHash !== validated ||
        (state.status === 'prepared' && (state.revision !== 0 || state.draft || bytes(canonical(state)) > PLANNING_ATTEMPT_LIMITS.initialBytes)) ||
        bytes(canonical(state)) > PLANNING_ATTEMPT_LIMITS.recordBytes) throw new Error();
    if (state.completion) {
      const c = state.completion;
      if (c.operationId !== state.operationId || c.requestHash !== state.request.requestHash || c.outputHash !== textHash(state.draft) ||
          c.modelId !== state.provider.modelId || c.completedAt < state.createdAt || c.completedAt > state.recordedAt) throw new Error();
      proposalFromPlanningAttempt(state);
    }
  } catch { ctx.addIssue({ code: 'custom', message: 'planning_attempt_refused' }); }
});
export type PlanningAttempt = z.infer<typeof planningAttemptSchema>;
export interface LoadedPlanningAttempt { state: PlanningAttempt; digest: string }
export function planningAttemptTransition(next: PlanningAttempt, previous?: PlanningAttempt): void {
  if (!previous) {
    if (next.revision !== 0 || next.previous !== null || next.status !== 'prepared') throw new Error('planning_transition_refused');
    return;
  }
  const fixed = (state: PlanningAttempt) => {
    const { revision, previous, status, recordedAt, draft, failure, diagnostic, completion, allocation, graphHash, ...identity } = state;
    void revision; void previous; void status; void recordedAt; void draft; void failure; void diagnostic; void completion; void allocation; void graphHash;
    return identity;
  };
  const allowed = previous.status === 'prepared' ? ['dispatching', 'failed', 'cancelled'] :
    previous.status === 'dispatching' ? ['dispatching', 'failed', 'cancelled', 'validated'] : [];
  if (next.revision !== previous.revision + 1 || next.previous !== hash(previous) || hash(fixed(next)) !== hash(fixed(previous)) ||
      next.recordedAt < previous.recordedAt || !allowed.includes(next.status) || !next.draft.startsWith(previous.draft))
    throw new Error('planning_transition_refused');
}
