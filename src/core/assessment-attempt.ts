import { z } from 'zod';
import { bytes, canonical, hash, textHash } from './canonical';
import { assessmentTargetSchema, parseAssessmentProposal, ASSESSMENT_LIMITS } from './assessment-proposal';
import { assessmentCaptureSchema } from './assessment-eligibility';
import { ASSESSMENT_EVALUATOR_VERSION, preparedAssessmentRequestSchema, validateAssessmentRequest } from './assessment-request';
import { assessmentSchema, eventSchema, hashSchema, idSchema, LIMITS, snapshotSchema, timestampSchema } from './schemas';
import type { Assessment } from './schemas';
import { subscriptionModelSchema } from './subscription-request';

export const ASSESSMENT_ATTEMPT_LIMITS = Object.freeze({ recordBytes: 128 * 1024, revisions: 32, checkpointBytes: 2048 });
export const assessmentProviderIdentitySchema = z.strictObject({ origin: z.enum(['native', 'generated']),
  modelId: subscriptionModelSchema, binding: hashSchema });
export type AssessmentProviderIdentity = z.infer<typeof assessmentProviderIdentitySchema>;
export const assessmentCompletionReceiptSchema = z.strictObject({ version: z.literal('assessment.completion.v1'),
  operationId: idSchema, requestHash: hashSchema, outputHash: hashSchema, modelId: subscriptionModelSchema,
  responseId: z.string().regex(/^[A-Za-z0-9_-]{1,200}$/), completedAt: timestampSchema });
export type AssessmentCompletionReceipt = z.infer<typeof assessmentCompletionReceiptSchema>;
export const assessmentFailureCodeSchema = z.enum(['assessment_cancelled', 'assessment_provider_failed', 'assessment_completion_refused',
  'assessment_proposal_refused', 'assessment_storage_failed', 'assessment_target_changed', 'assessment_output_bounds']);
export type AssessmentFailureCode = z.infer<typeof assessmentFailureCodeSchema>;

const attemptObject = z.strictObject({ schemaVersion: z.literal(1), kind: z.literal('assessment.attempt'),
  attemptId: idSchema, operationId: idSchema, writerId: idSchema, ownerKey: hashSchema, actionHash: hashSchema,
  transactionId: idSchema, revision: z.number().int().min(0).max(ASSESSMENT_ATTEMPT_LIMITS.revisions - 1), previous: hashSchema.nullable(),
  createdAt: timestampSchema, recordedAt: timestampSchema, status: z.enum(['prepared', 'dispatching', 'cancelled', 'failed', 'validated']),
  target: assessmentTargetSchema, snapshot: snapshotSchema, capture: assessmentCaptureSchema, provider: assessmentProviderIdentitySchema,
  request: preparedAssessmentRequestSchema, submittedEvent: eventSchema, draft: z.string().max(ASSESSMENT_LIMITS.proposalBytes),
  failure: assessmentFailureCodeSchema.optional(), completion: assessmentCompletionReceiptSchema.optional(), event: assessmentSchema.optional(),
});
type AttemptFields = z.infer<typeof attemptObject>;

/** App-assigned envelope. IDs/times and provenance never come from model JSON.
 * One attempt ID is also its event ID, allowing targeted durable evidence lookup. */
export function assessmentEventFor(state: Pick<AttemptFields, 'attemptId' | 'writerId' | 'transactionId' | 'target' | 'snapshot' | 'draft' | 'completion'>): Assessment {
  if (!state.completion) throw new Error('assessment_completion_refused');
  const proposal = parseAssessmentProposal(state.draft, state.snapshot, state.target), time = state.completion.completedAt;
  const event = assessmentSchema.parse({ schemaVersion: 1, kind: 'assessment.recorded', id: state.attemptId,
    writerId: state.writerId, transactionId: state.transactionId, recordedAt: time, assessedAt: time,
    domainId: state.target.domain.id, sessionId: state.target.sessionId, competencyId: state.target.competency.id,
    exerciseId: state.snapshot.exerciseId, exerciseType: state.target.exerciseType, contextKey: state.snapshot.contextKey,
    provenance: { kind: 'native_text', snapshotId: state.snapshot.id }, rubricSnapshot: state.target.competency.rubric,
    result: proposal.results.map(r => ({ criterionId: r.criterionId, dimensionId: r.dimensionId, level: r.level,
      evidenceExcerpt: r.evidence.excerpt, rationale: r.rationale })), assistance: proposal.assistance,
    confidence: proposal.confidence, evaluatorVersion: ASSESSMENT_EVALUATOR_VERSION });
  if (bytes(canonical(event)) > LIMITS.eventBytes) throw new Error('assessment_output_bounds');
  return event;
}

export const assessmentAttemptSchema = attemptObject.superRefine((state, context) => {
  try {
    const { snapshot: s, target: t, capture: c, completion, submittedEvent: submitted } = state;
    validateAssessmentRequest(state.request, s, t);
    if ((state.revision === 0) !== (state.previous === null) || state.recordedAt < state.createdAt || state.createdAt !== s.submittedAt ||
        s.submissionId !== state.attemptId || s.previousSnapshotId !== undefined || s.sessionId !== t.sessionId ||
        c.snapshotId !== s.id || c.snapshotHash !== s.contentHash || c.targetHash !== t.targetHash ||
        c.contextKey !== s.contextKey || c.assistance !== s.assistance || c.origin !== state.provider.origin ||
        state.request.model !== state.provider.modelId || bytes(state.draft) > ASSESSMENT_LIMITS.proposalBytes ||
        submitted.kind !== 'response.submitted' || submitted.snapshotId !== s.id || submitted.sessionId !== s.sessionId ||
        submitted.domainId !== t.domain.id || submitted.writerId !== state.writerId || submitted.recordedAt !== state.createdAt ||
        submitted.id === state.attemptId || submitted.transactionId !== state.transactionId) throw new Error();
    const validated = state.status === 'validated', failed = ['failed', 'cancelled'].includes(state.status);
    if (!!completion !== validated || !!state.event !== validated || !!state.failure !== failed ||
        (state.status === 'prepared' && (state.draft || state.revision !== 0))) throw new Error();
    if (completion && (completion.operationId !== state.operationId || completion.requestHash !== state.request.requestHash ||
        completion.modelId !== state.provider.modelId || completion.outputHash !== textHash(state.draft) ||
        completion.completedAt < state.createdAt || completion.completedAt > state.recordedAt ||
        hash(state.event) !== hash(assessmentEventFor(state)))) throw new Error();
    if (bytes(canonical(state)) > ASSESSMENT_ATTEMPT_LIMITS.recordBytes) throw new Error();
  } catch { context.addIssue({ code: 'custom', message: 'assessment_attempt_refused' }); }
});
export type AssessmentAttempt = z.infer<typeof assessmentAttemptSchema>;
export interface LoadedAssessmentAttempt { state: AssessmentAttempt; digest: string }

export function assessmentAttemptTransition(next: AssessmentAttempt, old?: AssessmentAttempt): void {
  if (!old) {
    if (next.revision !== 0 || next.status !== 'prepared' || next.previous !== null) throw new Error('assessment_transition_refused');
    return;
  }
  const identity = (s: AssessmentAttempt) => {
    const { revision, previous, recordedAt, status, draft, failure, completion, event, ...fixed } = s;
    void revision; void previous; void recordedAt; void status; void draft; void failure; void completion; void event;
    return fixed;
  };
  const allowed = old.status === 'prepared' ? ['dispatching', 'failed', 'cancelled'] :
    old.status === 'dispatching' ? ['dispatching', 'failed', 'cancelled', 'validated'] : [];
  if (hash(identity(old)) !== hash(identity(next)) || next.recordedAt < old.recordedAt ||
      !allowed.includes(next.status) || !next.draft.startsWith(old.draft)) throw new Error('assessment_transition_refused');
}
