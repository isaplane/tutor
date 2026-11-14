import { hash, textHash } from './canonical';
import type { CatalogIndex } from './catalog';
import { assessmentAttemptSchema } from './assessment-attempt';
import type { AssessmentAttempt } from './assessment-attempt';
import { assessEducationalEligibility } from './assessment-eligibility';
import type { AssessmentAdmission } from './assessment-eligibility';
import { MASTERY_LIMITS, masteryPolicyMatches, normalizeMasteryPolicy } from './mastery-policy';
import type { MasteryEvidenceWindow } from './mastery-evidence';
import type { Assessment } from './schemas';

export const MASTERY_PROJECTION_VERSION = 'explained-mastery.v1';
export type MasteryStage = 'not_introduced' | 'introduced' | 'developing' | 'reliable_under_tested_conditions';
export interface MasteryObservation {
  eventId: string; assessedAt: string; sessionId: string; snapshotId: string | null;
  contextKey: string; exerciseType: string; technicalStatus: string;
  disposition: 'excluded' | 'introduction' | 'duplicate' | 'success' | 'contradiction';
  reasons: string[]; criteria: { criterionId: string; level: string; accepted: boolean }[];
}
const conditionKey = (value: { contextKey: string; exerciseType: string }) => hash([value.contextKey, value.exerciseType]);

/** Deterministic read-only policy over dependency-resolved, committed evidence.
 * Attempts are supplied by the bounded store reader, never by model output.
 * Native-condition unit fixtures do not attest actual learner performance. */
export function projectMastery(input: { catalog: CatalogIndex; window: MasteryEvidenceWindow;
  policy: unknown; attempts: ReadonlyMap<string, AssessmentAttempt | null> }) {
  const policy = normalizeMasteryPolicy(input.policy), { window, catalog } = input;
  if (window.competencyId !== policy.competencyId || window.projection.definitionRevision !== catalog.revision ||
      window.projection.observations.length > MASTERY_LIMITS.dependencyRecords) throw new Error('mastery_input_refused');
  const definitionsMatch = masteryPolicyMatches(policy, catalog);
  const events = new Map<string, Assessment>();
  for (const event of [...window.events].sort((a, b) => hash(a).localeCompare(hash(b))))
    if (event.kind === 'assessment.recorded' && !events.has(event.id)) events.set(event.id, event);
  const evidence: MasteryObservation[] = [], usedExercises = new Set<string>(), usedPrompts = new Set<string>(), usedTurns = new Set<string>();
  const attemptRevisions: [string, string][] = [];
  for (const observation of [...window.projection.observations].filter(o => o.competencyId === policy.competencyId)
    .sort((a, b) => a.assessedAt.localeCompare(b.assessedAt) || a.eventId.localeCompare(b.eventId))) {
    const event = events.get(observation.eventId);
    if (!event) throw new Error('mastery_input_refused');
    const supplied = input.attempts.get(event.id), reasons: string[] = [];
    let admission: AssessmentAdmission | undefined, attempt: AssessmentAttempt | undefined;
    attemptRevisions.push([event.id, supplied === undefined ? 'missing' : supplied === null ? 'refused' : hash(supplied)]);
    if (supplied === null) reasons.push('durable_attempt_refused');
    else if (supplied === undefined) reasons.push('missing_durable_attempt');
    else {
      const parsed = assessmentAttemptSchema.safeParse(supplied);
      if (!parsed.success) reasons.push('durable_attempt_refused');
      else {
        const state = parsed.data;
        if (state.status !== 'validated' || hash(state.event) !== hash(event) ||
            !window.snapshots.some(s => hash(s) === hash(state.snapshot)) ||
            !window.events.some(e => hash(e) === hash(state.submittedEvent))) reasons.push('durable_attempt_mismatch');
        else { attempt = state; admission = { capture: state.capture, snapshot: state.snapshot, target: state.target, rawProposal: state.draft }; }
      }
    }
    const eligibility = assessEducationalEligibility({ event, observation, catalog, ...(admission ? { admission } : {}) },
      { version: 'assessment-eligibility.v1', acceptedConfidence: policy.acceptedConfidence });
    reasons.push(...eligibility.reasons);
    if (!definitionsMatch) reasons.push('policy_definitions_changed');
    const configured = policy.conditions.some(c => conditionKey(c) === conditionKey(event));
    if (!configured) reasons.push('condition_not_configured');
    const criteria = policy.criteria.map(rule => { const result = event.result.find(r => r.criterionId === rule.criterionId);
      return { criterionId: rule.criterionId, level: result?.level ?? '', accepted: !!result && rule.acceptedLevels.includes(result.level) }; });
    const item: MasteryObservation = { eventId: event.id, assessedAt: event.assessedAt, sessionId: event.sessionId,
      snapshotId: event.provenance.kind === 'native_text' ? event.provenance.snapshotId : null,
      contextKey: event.contextKey, exerciseType: event.exerciseType, technicalStatus: observation.status,
      disposition: 'excluded', reasons, criteria };
    // Assisted/low-confidence work can show introduction only if all source,
    // native capture, terminal, definition and technical checks otherwise pass.
    const introduced = attempt && reasons.every(reason => ['assisted_performance', 'assistance_unverified', 'confidence_not_accepted'].includes(reason));
    if (introduced && attempt) {
      const prompt = textHash(attempt.snapshot.exerciseText), turn = hash([attempt.snapshot.sessionId, attempt.snapshot.turnId]);
      const duplicate = usedExercises.has(event.exerciseId) || usedPrompts.has(prompt) || usedTurns.has(turn);
      usedExercises.add(event.exerciseId); usedPrompts.add(prompt); usedTurns.add(turn);
      if (reasons.length) item.disposition = 'introduction';
      else if (criteria.some(c => !c.accepted)) item.disposition = 'contradiction';
      else if (duplicate) { item.disposition = 'duplicate'; reasons.push('repeated_exercise_or_prompt'); }
      else item.disposition = 'success';
    }
    item.reasons = [...new Set(reasons)].sort(); evidence.push(item);
  }
  const successes = evidence.filter(e => e.disposition === 'success'), sessions = [...new Set(successes.map(e => e.sessionId))].sort();
  const conditions = policy.conditions.map(condition => {
    const supportingEventIds = successes.filter(e => conditionKey(e) === conditionKey(condition)).map(e => e.eventId);
    return { ...condition, supportingEventIds, satisfied: supportingEventIds.length >= condition.minimumSuccesses };
  });
  // Every failure is retained. Only strictly later distinct whole-rubric successes
  // in that same condition can resolve it; equal timestamps never establish repair.
  const contradictions = evidence.filter(e => e.disposition === 'contradiction').flatMap(failure =>
    failure.criteria.filter(c => !c.accepted).map(criterion => {
      const recovery = successes.filter(e => e.assessedAt > failure.assessedAt && conditionKey(e) === conditionKey(failure));
      return { eventId: failure.eventId, criterionId: criterion.criterionId, contextKey: failure.contextKey,
        exerciseType: failure.exerciseType, resolved: recovery.length >= policy.contradictionRecoverySuccesses,
        laterSuccessEventIds: recovery.map(e => e.eventId) };
    }));
  const blockers: string[] = [];
  if (!definitionsMatch) blockers.push('policy_definitions_changed');
  if (!window.coverage.complete) blockers.push('incomplete_evidence_window');
  if (successes.length < policy.minimumSuccesses) blockers.push('insufficient_independent_successes');
  if (sessions.length < policy.minimumSessions) blockers.push('insufficient_sessions');
  if (conditions.some(c => !c.satisfied)) blockers.push('missing_condition_coverage');
  if (contradictions.some(c => !c.resolved)) blockers.push('unresolved_contradictions');
  if (evidence.some(e => ['conflict', 'unresolved'].includes(e.technicalStatus) ||
      e.reasons.some(r => ['durable_attempt_refused', 'durable_attempt_mismatch'].includes(r)))) blockers.push('unresolved_evidence');
  let stage: MasteryStage | null = null;
  if (definitionsMatch) stage = !blockers.length ? 'reliable_under_tested_conditions' :
    evidence.some(e => ['success', 'contradiction'].includes(e.disposition)) ? 'developing' :
      evidence.some(e => ['introduction', 'duplicate'].includes(e.disposition)) ? 'introduced' : 'not_introduced';
  const result = { version: MASTERY_PROJECTION_VERSION, stage, competencyId: policy.competencyId,
    policy, policyHash: hash(policy), definitionRevision: catalog.revision,
    evidenceRevision: window.projection.revision, coverage: structuredClone(window.coverage),
    inputHash: hash({ policy, evidenceRevision: window.projection.revision, coverage: window.coverage, attempts: attemptRevisions }),
    independentSuccesses: successes.length, independentSessionIds: sessions, conditions, contradictions,
    evidence, reliabilityBlockers: blockers.sort(),
    limitations: ['provisional_policy', 'currently_indexed_records_only', 'learner_declared_assistance',
      'confidence_is_not_probability', 'configured_conditions_only', 'no_retention_or_future_performance_claim'] };
  return { ...result, revision: hash(result) };
}
export type MasteryProjection = ReturnType<typeof projectMastery>;
