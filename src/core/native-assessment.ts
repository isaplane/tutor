import { z } from 'zod';
import { hash, newId, textHash } from './canonical';
import { assistanceSchema, eventSchema, hashSchema, idSchema, timestampSchema } from './schemas';
import type { CatalogIndex } from './catalog';
import type { LessonState } from './lesson-state';
import { readLesson } from './lesson-note';
import type { AssessmentAttempt } from './assessment-attempt';
import { assessmentSubmissionSchema } from './assessments';
import type { AssessmentSubmission } from './assessments';
import { exampleMasteryPolicy } from '../domain-packs/mastery-policies';
import { seedId } from '../domain-packs/examples';

export const NATIVE_ASSESSMENT_LIMITS = Object.freeze({ sessionActions: 64, metadataBytes: 16 * 1024 });
export const assessmentSourceSchema = z.strictObject({ sessionId: idSchema, domainId: idSchema, turnId: idSchema, exerciseId: idSchema,
  dialog: z.strictObject({ turn: z.number().int().min(1).max(8) }) });
export type AssessmentSource = z.infer<typeof assessmentSourceSchema>;
export const nativeAssessmentActionSchema = z.strictObject({ version: z.literal('native-assessment-action.v1'),
  id: idSchema, writerId: idSchema, ownerKey: hashSchema, createdAt: timestampSchema, source: assessmentSourceSchema,
  competencyId: idSchema, exerciseType: z.literal('explanation'), contextKey: z.string().min(1).max(200),
  assistance: assistanceSchema, inputHash: hashSchema });
export type NativeAssessmentAction = z.infer<typeof nativeAssessmentActionSchema>;
export const nativeAssessmentChangeSchema = z.strictObject({ version: z.literal('native-assessment-change.v1'),
  actionId: idSchema, event: eventSchema.refine(event => ['response.invalidated', 'assessment.superseded'].includes(event.kind)) });
export type NativeAssessmentChange = z.infer<typeof nativeAssessmentChangeSchema>;
export interface AssessmentDraft { action: NativeAssessmentAction; input: AssessmentSubmission }

export const assessmentInputHash = (input: { exerciseText: string; responseText: string }) =>
  textHash(JSON.stringify([input.exerciseText, input.responseText]));

/** Only the current not-yet-taught answer may open a fresh native capture.
 * Prior teaching snapshots and their assistance labels are never reused. */
export function captureAssessmentSource(state: LessonState, text: string) {
  if (state.schemaVersion !== 3) throw new Error('assessment_subscription_lesson_required');
  if (state.status !== 'active' || !state.dialog) throw new Error('assessment_current_answer_required');
  const next = state.attempt?.status === 'inserted' ? state.dialog.next : undefined;
  if (state.attempt && !next) throw new Error('assessment_current_answer_required');
  const source = assessmentSourceSchema.parse({ sessionId: state.sessionId, domainId: state.domainId,
    turnId: next?.turnId ?? state.turnId, exerciseId: next?.exerciseId ?? state.exerciseId, dialog: { turn: next?.turn ?? state.dialog.turn } });
  const input = readLesson(text, source);
  if (!input.exerciseText.trim() || !input.responseText.trim()) throw new Error('assessment_answer_required');
  return { source, ...input };
}

const conditionNames: Record<string, string> = {
  'statistics.sample_size': 'How sample size affects variability',
  'statistics.repeated_sampling': 'Variability across repeated samples',
  'language.literal_meaning': 'Literal meaning',
  'language.situational_meaning': 'Meaning in a situation',
};
export const assessmentConditionName = (key: string) => conditionNames[key] ?? key;
export function nativeAssessmentChoices(catalog: CatalogIndex, sessionId: string) {
  const session = catalog.resolve(sessionId, 'session');
  if (session?.kind !== 'session' || catalog.problemsFor(sessionId).length) throw new Error('assessment_session_refused');
  return (['statistics', 'language'] as const).flatMap(pack => {
    const id = seedId(`${pack}:competency`);
    if (!session.targetCompetencyIds.includes(id) || session.domainId !== seedId(`${pack}:domain`)) return [];
    try {
      const policy = exampleMasteryPolicy(catalog, pack), competency = catalog.resolve(id, 'competency');
      return competency?.kind === 'competency' ? [{ id, name: competency.name, policy,
        conditions: policy.conditions.map(condition => ({ ...condition, name: assessmentConditionName(condition.contextKey) })) }] : [];
    } catch { return []; }
  });
}

export function prepareNativeAssessment(catalog: CatalogIndex, capture: ReturnType<typeof captureAssessmentSource>,
  selection: { competencyId: string; contextKey: string; assistance: unknown }, writerId: string, ownerKey: string,
  now = new Date().toISOString()): AssessmentDraft {
  const choice = nativeAssessmentChoices(catalog, capture.source.sessionId).find(row => row.id === selection.competencyId);
  if (!choice?.conditions.some(condition => condition.contextKey === selection.contextKey)) throw new Error('assessment_condition_required');
  const action = nativeAssessmentActionSchema.parse({ version: 'native-assessment-action.v1', id: newId(), writerId, ownerKey,
    createdAt: now, source: capture.source, competencyId: choice.id, exerciseType: 'explanation', contextKey: selection.contextKey,
    assistance: assistanceSchema.parse(selection.assistance), inputHash: assessmentInputHash(capture) });
  return { action, input: submissionForAction(action, capture) };
}
export function submissionForAction(action: NativeAssessmentAction, input: { exerciseText: string; responseText: string }): AssessmentSubmission {
  if (action.inputHash !== assessmentInputHash(input)) throw new Error('assessment_capture_changed');
  return assessmentSubmissionSchema.parse({ actionId: action.id, sessionId: action.source.sessionId, competencyId: action.competencyId,
    exerciseType: action.exerciseType, turnId: action.source.turnId, exerciseId: action.source.exerciseId,
    exerciseText: input.exerciseText, responseText: input.responseText, assistance: action.assistance,
    assistanceBasis: 'learner_declared', contextKey: action.contextKey });
}
export function verifyNativeAssessmentLink(action: NativeAssessmentAction, state: AssessmentAttempt): void {
  if (action.id !== state.attemptId || action.writerId !== state.writerId || action.ownerKey !== state.ownerKey ||
      action.source.domainId !== state.target.domain.id || state.provider.origin !== 'native' ||
      state.actionHash !== hash(submissionForAction(action, state.snapshot))) throw new Error('assessment_capture_record_refused');
}
