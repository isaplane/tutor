import { hash, textHash } from './canonical';
import type { CatalogIndex } from './catalog';
import { assessmentAttemptSchema } from './assessment-attempt';
import type { AssessmentAttempt } from './assessment-attempt';
import { assessEducationalEligibility } from './assessment-eligibility';
import type { AssessmentAdmission } from './assessment-eligibility';
import { MASTERY_LIMITS } from './mastery-policy';
import { normalizeSpacedMasteryPolicy, spacedMasteryPolicyMatches } from './mastery-policy-v2';
import type { MasteryEvidenceWindow } from './mastery-evidence';
import type { MasteryStage } from './mastery';
import type { Assessment } from './schemas';

export const SPACED_MASTERY_PROJECTION_VERSION = 'explained-mastery.v2';
export interface SpacedMasteryObservation {
  eventId: string; assessedAt: string; submittedAt: string | null; sessionId: string; snapshotId: string | null;
  contextKey: string; exerciseType: string; technicalStatus: string;
  disposition: 'excluded' | 'introduction' | 'duplicate' | 'success' | 'contradiction' | 'too_close';
  reasons: string[]; criteria: { criterionId: string; level: string; accepted: boolean }[];
  spacing: { previousSuccessEventId: string; elapsedHours: number; requiredHours: number } | null;
}
const conditionKey = (value: { contextKey: string; exerciseType: string }) => hash([value.contextKey, value.exerciseType]);
const elapsed = (later: SpacedMasteryObservation, earlier: SpacedMasteryObservation) =>
  (Date.parse(later.submittedAt!) - Date.parse(earlier.submittedAt!)) / 3600000;

/** v2 uses immutable submission times, never provider latency or the current
 * clock. Keep the v1 projector intact for historical interpretation/hashes. */
export function projectSpacedMastery(input: { catalog: CatalogIndex; window: MasteryEvidenceWindow;
  policy: unknown; attempts: ReadonlyMap<string, AssessmentAttempt | null> }) {
  const policy = normalizeSpacedMasteryPolicy(input.policy), { window, catalog } = input;
  if (window.competencyId !== policy.competencyId || window.projection.definitionRevision !== catalog.revision ||
      window.projection.observations.length > MASTERY_LIMITS.dependencyRecords) throw new Error('mastery_input_refused');
  const definitionsMatch = spacedMasteryPolicyMatches(policy, catalog);
  const events = new Map<string, Assessment>();
  for (const event of [...window.events].sort((a, b) => hash(a).localeCompare(hash(b))))
    if (event.kind === 'assessment.recorded' && !events.has(event.id)) events.set(event.id, event);
  const evidence: SpacedMasteryObservation[] = [], admitted = new Map<string, AssessmentAttempt>();
  const attemptRevisions: [string, string][] = [];
  for (const observation of window.projection.observations.filter(o => o.competencyId === policy.competencyId)) {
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
    if (!policy.conditions.some(c => conditionKey(c) === conditionKey(event))) reasons.push('condition_not_configured');
    const criteria = policy.criteria.map(rule => { const result = event.result.find(r => r.criterionId === rule.criterionId);
      return { criterionId: rule.criterionId, level: result?.level ?? '', accepted: !!result && rule.acceptedLevels.includes(result.level) }; });
    const item: SpacedMasteryObservation = { eventId: event.id, assessedAt: event.assessedAt,
      submittedAt: attempt?.snapshot.submittedAt ?? null, sessionId: event.sessionId,
      snapshotId: event.provenance.kind === 'native_text' ? event.provenance.snapshotId : null,
      contextKey: event.contextKey, exerciseType: event.exerciseType, technicalStatus: observation.status,
      disposition: 'excluded', reasons, criteria, spacing: null };
    if (attempt && reasons.every(reason => ['assisted_performance', 'assistance_unverified', 'confidence_not_accepted'].includes(reason)))
      admitted.set(event.id, attempt);
    evidence.push(item);
  }
  // Earliest eligible capture wins, with stable event-ID ties. A too-close
  // success reserves its identity but does not move the counted-success clock.
  evidence.sort((a, b) => (a.submittedAt ?? '\uffff').localeCompare(b.submittedAt ?? '\uffff') || a.eventId.localeCompare(b.eventId));
  attemptRevisions.sort(([a], [b]) => a.localeCompare(b));
  const usedExercises = new Set<string>(), usedPrompts = new Set<string>(), usedTurns = new Set<string>();
  let previous: SpacedMasteryObservation | undefined;
  for (const item of evidence) {
    const attempt = admitted.get(item.eventId);
    if (attempt) {
      const prompt = textHash(attempt.snapshot.exerciseText), turn = hash([attempt.snapshot.sessionId, attempt.snapshot.turnId]);
      const duplicate = usedExercises.has(attempt.snapshot.exerciseId) || usedPrompts.has(prompt) || usedTurns.has(turn);
      usedExercises.add(attempt.snapshot.exerciseId); usedPrompts.add(prompt); usedTurns.add(turn);
      if (item.reasons.length) item.disposition = 'introduction';
      else if (item.criteria.some(c => !c.accepted)) item.disposition = 'contradiction';
      else if (duplicate) { item.disposition = 'duplicate'; item.reasons.push('repeated_exercise_or_prompt'); }
      else {
        if (previous) item.spacing = { previousSuccessEventId: previous.eventId, elapsedHours: elapsed(item, previous), requiredHours: policy.minimumSpacingHours };
        if (item.spacing && item.spacing.elapsedHours < policy.minimumSpacingHours) {
          item.disposition = 'too_close'; item.reasons.push('insufficient_elapsed_spacing');
        } else { item.disposition = 'success'; previous = item; }
      }
    }
    item.reasons = [...new Set(item.reasons)].sort();
  }
  const successes = evidence.filter(e => e.disposition === 'success'), sessions = [...new Set(successes.map(e => e.sessionId))].sort();
  const conditions = policy.conditions.map(condition => {
    const supportingEventIds = successes.filter(e => conditionKey(e) === conditionKey(condition)).map(e => e.eventId);
    return { ...condition, supportingEventIds, satisfied: supportingEventIds.length >= condition.minimumSuccesses };
  });
  // Failures are never hidden by spacing or duplicate rules. Repair requires
  // counted, same-condition successes strictly after AND sufficiently far from
  // the failed capture. All failed criteria and rejected repair candidates stay visible.
  const contradictions = evidence.filter(e => e.disposition === 'contradiction').flatMap(failure =>
    failure.criteria.filter(c => !c.accepted).map(criterion => {
      const later = successes.filter(e => elapsed(e, failure) > 0 && conditionKey(e) === conditionKey(failure));
      const recovery = later.filter(e => elapsed(e, failure) >= policy.minimumSpacingHours);
      return { eventId: failure.eventId, criterionId: criterion.criterionId, contextKey: failure.contextKey,
        exerciseType: failure.exerciseType, resolved: recovery.length >= policy.contradictionRecoverySuccesses,
        laterSuccessEventIds: recovery.map(e => e.eventId),
        tooSoonAfterFailureEventIds: later.filter(e => elapsed(e, failure) < policy.minimumSpacingHours).map(e => e.eventId) };
    }));
  const satisfiedConditions = conditions.filter(c => c.satisfied).length, blockers: string[] = [];
  if (!definitionsMatch) blockers.push('policy_definitions_changed');
  if (!window.coverage.complete) blockers.push('incomplete_evidence_window');
  if (successes.length < policy.minimumSuccesses) blockers.push('insufficient_independent_successes');
  if (sessions.length < policy.minimumSessions) blockers.push('insufficient_sessions');
  if (satisfiedConditions < policy.minimumConditions) blockers.push('missing_condition_coverage');
  if (contradictions.some(c => !c.resolved)) blockers.push('unresolved_contradictions');
  if (evidence.some(e => ['conflict', 'unresolved'].includes(e.technicalStatus) ||
      e.reasons.some(r => ['durable_attempt_refused', 'durable_attempt_mismatch'].includes(r)))) blockers.push('unresolved_evidence');
  let stage: MasteryStage | null = null;
  if (definitionsMatch) stage = !blockers.length ? 'reliable_under_tested_conditions' :
    evidence.some(e => ['success', 'contradiction', 'too_close'].includes(e.disposition)) ? 'developing' :
      evidence.some(e => ['introduction', 'duplicate'].includes(e.disposition)) ? 'introduced' : 'not_introduced';
  const result = { version: SPACED_MASTERY_PROJECTION_VERSION, stage, competencyId: policy.competencyId,
    policy, policyHash: hash(policy), definitionRevision: catalog.revision,
    evidenceRevision: window.projection.revision, coverage: structuredClone(window.coverage),
    inputHash: hash({ policy, evidenceRevision: window.projection.revision, coverage: window.coverage, attempts: attemptRevisions }),
    independentSuccesses: successes.length, independentSessionIds: sessions, satisfiedConditions, conditions, contradictions,
    evidence, reliabilityBlockers: blockers.sort(),
    limitations: ['provisional_policy', 'currently_indexed_records_only', 'learner_declared_assistance',
      'confidence_is_not_probability', 'configured_conditions_only', 'no_retention_or_future_performance_claim',
      'submission_clock_not_independently_verified', 'earliest_eligible_capture_spacing'] };
  return { ...result, revision: hash(result) };
}
export type SpacedMasteryProjection = ReturnType<typeof projectSpacedMastery>;
