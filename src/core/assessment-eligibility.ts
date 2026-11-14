import { z } from 'zod';
import { hash } from './canonical';
import type { CatalogIndex } from './catalog';
import type { Observation } from './replay';
import { assessmentSchema, assistanceSchema, confidenceSchema, hashSchema, idSchema } from './schemas';
import type { Snapshot } from './schemas';
import { parseAssessmentProposal, pinAssessmentTarget } from './assessment-proposal';
import type { AssessmentTarget } from './assessment-proposal';

/** Application-owned capture facts, NEVER accepted from a model proposal.
 * No existing teaching snapshot or imported fixture implies this capture.
 * Persistence, terminal-response authority and native capture are milestone 2+. */
export const assessmentCaptureSchema = z.strictObject({ version: z.literal('assessment.capture.v1'),
  purpose: z.literal('explicit_assessment'), origin: z.enum(['native', 'generated']),
  snapshotId: idSchema, snapshotHash: hashSchema, targetHash: hashSchema,
  contextKey: z.string().min(1).max(200), assistance: assistanceSchema,
  assistanceBasis: z.enum(['learner_declared', 'unverified']),
});
export type AssessmentCapture = z.infer<typeof assessmentCaptureSchema>;
export interface AssessmentAdmission {
  capture: AssessmentCapture;
  snapshot: Snapshot;
  target: AssessmentTarget;
  rawProposal: string;
}

export const ASSESSMENT_ELIGIBILITY_VERSION = 'assessment-eligibility.v1';
export const assessmentEligibilityPolicySchema = z.strictObject({ version: z.literal(ASSESSMENT_ELIGIBILITY_VERSION),
  acceptedConfidence: z.array(confidenceSchema).min(1).max(3).refine(values => new Set(values).size === values.length),
});
export type AssessmentEligibilityPolicy = Readonly<{
  version: typeof ASSESSMENT_ELIGIBILITY_VERSION; acceptedConfidence: readonly z.infer<typeof confidenceSchema>[];
}>;
/** Provisional, configurable confidence categories; never probabilities. */
export const DEFAULT_ASSESSMENT_ELIGIBILITY_POLICY: AssessmentEligibilityPolicy = Object.freeze({
  version: ASSESSMENT_ELIGIBILITY_VERSION, acceptedConfidence: Object.freeze(['moderate', 'high'] as const),
});
export type AssessmentExclusion = 'invalid_assessment' | 'technical_evidence_not_effective' | 'observation_mismatch' |
  'manual_provenance' | 'missing_explicit_capture' | 'invalid_capture_or_proposal' | 'capture_binding_mismatch' |
  'generated_evidence' | 'assistance_unverified' | 'assisted_performance' | 'confidence_not_accepted' |
  'assessment_proposal_mismatch' | 'target_unavailable_or_changed';
export interface AssessmentEligibility {
  policyVersion: typeof ASSESSMENT_ELIGIBILITY_VERSION;
  policyHash: string;
  scope: 'single_observation_only';
  eligibleForIndependentMastery: boolean;
  reasons: AssessmentExclusion[];
}

/** Layer over dependency-resolved technical replay, not a replacement for it.
 * "Eligible" includes unsuccessful independent performances: this does not grade,
 * aggregate a history/window, assert mastery, or admit a provider response. */
export function assessEducationalEligibility(input: {
  event: unknown; observation: Observation | undefined; catalog: CatalogIndex; admission?: AssessmentAdmission;
}, policyValue: AssessmentEligibilityPolicy = DEFAULT_ASSESSMENT_ELIGIBILITY_POLICY): AssessmentEligibility {
  let policy: z.infer<typeof assessmentEligibilityPolicySchema>;
  try { policy = assessmentEligibilityPolicySchema.parse(policyValue); }
  catch { throw new Error('assessment_eligibility_policy_refused'); }
  policy.acceptedConfidence.sort();
  const reasons = new Set<AssessmentExclusion>();
  const finish = (): AssessmentEligibility => ({ policyVersion: ASSESSMENT_ELIGIBILITY_VERSION, policyHash: hash(policy),
    scope: 'single_observation_only', eligibleForIndependentMastery: reasons.size === 0, reasons: [...reasons].sort() });
  const parsed = assessmentSchema.safeParse(input.event);
  if (!parsed.success) { reasons.add('invalid_assessment'); return finish(); }
  const event = parsed.data, observation = input.observation;
  if (!observation || observation.status !== 'effective') reasons.add('technical_evidence_not_effective');
  if (observation && (observation.eventId !== event.id || observation.competencyId !== event.competencyId ||
      observation.sessionId !== event.sessionId || observation.assessedAt !== event.assessedAt ||
      observation.assistance !== event.assistance || observation.confidence !== event.confidence ||
      observation.rubricVersion !== event.rubricSnapshot.version || hash(observation.source) !== hash(event.provenance)))
    reasons.add('observation_mismatch');
  if (event.provenance.kind === 'manual') reasons.add('manual_provenance');
  if (event.assistance !== 'independent') reasons.add('assisted_performance');
  if (!policy.acceptedConfidence.includes(event.confidence)) reasons.add('confidence_not_accepted');
  if (!input.admission) { reasons.add('missing_explicit_capture'); return finish(); }
  const { target, snapshot, rawProposal } = input.admission;
  try {
    const capture = assessmentCaptureSchema.parse(input.admission.capture);
    const proposal = parseAssessmentProposal(rawProposal, snapshot, target);
    if (capture.snapshotId !== snapshot.id || capture.snapshotHash !== snapshot.contentHash || capture.targetHash !== target.targetHash ||
        capture.contextKey !== snapshot.contextKey || capture.assistance !== snapshot.assistance) reasons.add('capture_binding_mismatch');
    if (capture.origin !== 'native') reasons.add('generated_evidence');
    if (capture.assistanceBasis !== 'learner_declared') reasons.add('assistance_unverified');
    const results = proposal.results.map(result => ({ criterionId: result.criterionId, dimensionId: result.dimensionId,
      level: result.level, evidenceExcerpt: result.evidence.excerpt, rationale: result.rationale }));
    const orderedResults = [...event.result].sort((a, b) =>
      results.findIndex(r => r.criterionId === a.criterionId) - results.findIndex(r => r.criterionId === b.criterionId));
    if (event.domainId !== target.domain.id || event.sessionId !== target.sessionId || event.competencyId !== target.competency.id ||
        event.exerciseId !== snapshot.exerciseId || event.exerciseType !== target.exerciseType || event.contextKey !== snapshot.contextKey ||
        event.assessedAt < snapshot.submittedAt || event.recordedAt < event.assessedAt ||
        event.assistance !== proposal.assistance || event.confidence !== proposal.confidence || event.provenance.kind !== 'native_text' ||
        event.provenance.snapshotId !== snapshot.id || hash(event.rubricSnapshot) !== hash(target.competency.rubric) ||
        hash(orderedResults) !== hash(results)) reasons.add('assessment_proposal_mismatch');
    try {
      const current = pinAssessmentTarget(input.catalog, { sessionId: target.sessionId, competencyId: target.competency.id, exerciseType: target.exerciseType });
      if (current.targetHash !== target.targetHash) reasons.add('target_unavailable_or_changed');
    } catch { reasons.add('target_unavailable_or_changed'); }
  } catch { reasons.add('invalid_capture_or_proposal'); }
  return finish();
}
