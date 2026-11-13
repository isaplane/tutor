import { z } from 'zod';
import { eventSchema, hashSchema, idSchema, snapshotSchema, timestampSchema } from './schemas';
import { textHash } from './canonical';
import { contextBundleSchema, contextSelectionSchema } from './tutor-context';
import { parseTutorOutput, tutorOutputSchema } from './tutor-output';
import { subscriptionContextSchema, subscriptionLessonProviderSchema } from './subscription-context';

export const LESSON_LIMITS = Object.freeze({ recordBytes: 128 * 1024, requestBytes: 16 * 1024,
  draftBytes: 8 * 1024, revisions: 256, attempts: 8 });
const legacyLessonObject = z.strictObject({
  schemaVersion: z.literal(1), kind: z.literal('mock.lesson'), sessionId: idSchema, domainId: idSchema,
  turnId: idSchema, exerciseId: idSchema, pack: z.enum(['statistics', 'language']),
  revision: z.number().int().min(0).max(LESSON_LIMITS.revisions - 1), previous: hashSchema.nullable(),
  recordedAt: timestampSchema, status: z.enum(['active', 'paused', 'completed']),
  attemptCount: z.number().int().min(0).max(LESSON_LIMITS.attempts),
  dialog: z.strictObject({ turn: z.number().int().min(1).max(LESSON_LIMITS.attempts),
    next: z.strictObject({ turnId: idSchema, exerciseId: idSchema,
      turn: z.number().int().min(2).max(LESSON_LIMITS.attempts), exerciseText: z.string().min(1).max(4096) }).optional(),
  }).optional(),
  invalidations: z.array(eventSchema).max(LESSON_LIMITS.attempts).optional(),
  lifecycleEvent: eventSchema.optional(),
  attempt: z.strictObject({ snapshot: snapshotSchema, submittedEvent: eventSchema,
    inputHash: hashSchema, invalidationEvent: eventSchema.optional(),
    status: z.enum(['pending', 'streaming', 'cancelled', 'error', 'conflict', 'ready', 'inserted']),
    draft: z.string().max(LESSON_LIMITS.draftBytes), error: z.string().max(200).optional(),
  }).optional(),
});
function validateLesson(s: Omit<z.infer<typeof legacyLessonObject>, 'schemaVersion' | 'kind'>, ctx: z.RefinementCtx): void {
  const a = s.attempt;
  if (s.dialog?.next && (s.dialog.next.turn !== s.dialog.turn + 1 || !a || s.dialog.next.turnId === s.turnId || s.dialog.next.exerciseId === s.exerciseId))
    ctx.addIssue({ code: 'custom', message: 'Invalid next dialog turn' });
  if (s.invalidations && (!s.dialog || new Set(s.invalidations.map(e => 'snapshotId' in e ? e.snapshotId : e.id)).size !== s.invalidations.length ||
    s.invalidations.some(e => e.kind !== 'response.invalidated' || e.sessionId !== s.sessionId || e.domainId !== s.domainId)))
    ctx.addIssue({ code: 'custom', message: 'Invalid dialog invalidation' });
  if ((s.revision === 0) !== (s.previous === null) || !!a !== (s.attemptCount > 0))
    ctx.addIssue({ code: 'custom', message: 'Invalid lesson revision or attempt count' });
  if (a && (a.snapshot.sessionId !== s.sessionId || a.snapshot.turnId !== s.turnId || a.snapshot.exerciseId !== s.exerciseId ||
    a.submittedEvent.kind !== 'response.submitted' || a.submittedEvent.snapshotId !== a.snapshot.id || a.submittedEvent.sessionId !== s.sessionId ||
    a.submittedEvent.domainId !== s.domainId)) ctx.addIssue({ code: 'custom', message: 'Submission identity mismatch' });
  if (a && a.inputHash !== textHash(JSON.stringify([a.snapshot.exerciseText, a.snapshot.responseText])))
    ctx.addIssue({ code: 'custom', message: 'Submitted input hash mismatch' });
  if (a && ['ready', 'inserted'].includes(a.status) && !a.draft.trim())
    ctx.addIssue({ code: 'custom', message: 'Completed output must not be empty' });
  if (a?.invalidationEvent && (a.invalidationEvent.kind !== 'response.invalidated' || a.invalidationEvent.snapshotId !== a.snapshot.id ||
    a.invalidationEvent.sessionId !== s.sessionId || a.invalidationEvent.domainId !== s.domainId))
    ctx.addIssue({ code: 'custom', message: 'Invalidation identity mismatch' });
  if (s.lifecycleEvent && (s.lifecycleEvent.kind !== 'session.status_changed' || s.lifecycleEvent.status !== s.status ||
    s.lifecycleEvent.sessionId !== s.sessionId || s.lifecycleEvent.domainId !== s.domainId))
    ctx.addIssue({ code: 'custom', message: 'Lifecycle identity mismatch' });
}
const gptLessonObject = z.strictObject({ ...legacyLessonObject.shape, schemaVersion: z.literal(2), kind: z.literal('tutor.lesson'),
  provider: z.strictObject({ id: z.literal('codex'), modelId: z.string().regex(/^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,100}$/), cliVersion: z.literal('0.162.1') }),
  selection: contextSelectionSchema, request: contextBundleSchema.optional(), output: tutorOutputSchema.optional(),
});
const subscriptionLessonObject = z.strictObject({ ...gptLessonObject.shape, schemaVersion: z.literal(3),
  provider: subscriptionLessonProviderSchema, request: subscriptionContextSchema.optional() });
export const lessonStateSchema = z.union([legacyLessonObject.superRefine(validateLesson), gptLessonObject.superRefine((s, ctx) => {
  validateLesson(s, ctx);
  if (s.output) {
    try { parseTutorOutput(JSON.stringify(s.output)); } catch { ctx.addIssue({ code: 'custom', message: 'Unsafe tutor Markdown' }); }
    if (s.dialog?.next && s.dialog.next.exerciseText !== s.output.nextQuestion) ctx.addIssue({ code: 'custom', message: 'Next question differs from validated output' });
  }
  const completedOutput = !!s.attempt && ['ready', 'conflict', 'inserted'].includes(s.attempt.status);
  if (!s.dialog || !!s.request !== !!s.attempt || !!s.output !== completedOutput ||
    (s.output?.nextQuestion && s.attemptCount < LESSON_LIMITS.attempts && s.dialog.turn < LESSON_LIMITS.attempts && !s.dialog.next))
    ctx.addIssue({ code: 'custom', message: 'Invalid GPT lesson request/output' });
  if (s.attempt && s.request) {
    const a = s.attempt, m = s.request.manifest;
    let input: { question?: unknown; answer?: unknown } = {};
    try { input = JSON.parse(s.request.messages[1]!.content) as typeof input; } catch { /* Rejected below. */ }
    if (m.snapshotId !== a.snapshot.id || m.inputHash !== a.inputHash || input.question !== a.snapshot.exerciseText || input.answer !== a.snapshot.responseText ||
      (s.output && a.draft !== s.output.replyMarkdown)) ctx.addIssue({ code: 'custom', message: 'GPT request/output identity mismatch' });
  }
}), subscriptionLessonObject.superRefine((s, ctx) => {
  validateLesson(s, ctx);
  try {
    const a = s.attempt, request = s.request, output = s.output;
    const completed = !!a && ['ready', 'conflict', 'inserted'].includes(a.status);
    if (!s.dialog || !!request !== !!a || !!output !== completed || (!output && s.dialog.next)) throw new Error();
    if (output) {
      parseTutorOutput(JSON.stringify(output));
      if (a!.draft !== output.replyMarkdown ||
        (s.dialog.next && s.dialog.next.exerciseText !== output.nextQuestion) ||
        (output.nextQuestion && s.attemptCount < LESSON_LIMITS.attempts && s.dialog.turn < LESSON_LIMITS.attempts && !s.dialog.next)) throw new Error();
    }
    if (a && request) {
      const m = request.manifest, exact = m.sources[0]!;
      const input = JSON.parse(JSON.parse(request.request.body).input[0].content) as { question: string; answer: string };
      if (m.snapshotId !== a.snapshot.id || m.inputHash !== a.inputHash || m.domainId !== s.domainId ||
        m.binding !== s.provider.binding || m.modelId !== s.provider.modelId || exact.hash !== a.snapshot.contentHash ||
        exact.revision !== a.snapshot.updatedAt || input.question !== a.snapshot.exerciseText || input.answer !== a.snapshot.responseText) throw new Error();
      for (const source of m.sources) {
        if (source.reason === 'explicit_definition' && !s.selection.definitionIds.includes(source.id)) throw new Error();
        if (source.reason === 'explicit_excerpt' && !s.selection.excerpts.some(e =>
          e.id === source.id && e.start === source.start && e.end === source.end && e.hash === source.hash)) throw new Error();
      }
    }
  } catch { ctx.addIssue({ code: 'custom', message: 'Invalid direct subscription lesson binding/output' }); }
})]);
export type LessonState = z.infer<typeof lessonStateSchema>;
export interface LoadedLesson { state: LessonState; digest: string }
