import { z } from 'zod';
import { eventSchema, hashSchema, idSchema, snapshotSchema, timestampSchema } from './schemas';
import { textHash } from './canonical';

export const LESSON_LIMITS = Object.freeze({ recordBytes: 128 * 1024, requestBytes: 16 * 1024,
  draftBytes: 8 * 1024, revisions: 256, attempts: 8 });
export const lessonStateSchema = z.strictObject({
  schemaVersion: z.literal(1), kind: z.literal('mock.lesson'), sessionId: idSchema, domainId: idSchema,
  turnId: idSchema, exerciseId: idSchema, pack: z.enum(['statistics', 'language']),
  revision: z.number().int().min(0).max(LESSON_LIMITS.revisions - 1), previous: hashSchema.nullable(),
  recordedAt: timestampSchema, status: z.enum(['active', 'paused', 'completed']),
  attemptCount: z.number().int().min(0).max(LESSON_LIMITS.attempts),
  lifecycleEvent: eventSchema.optional(),
  attempt: z.strictObject({ snapshot: snapshotSchema, submittedEvent: eventSchema,
    inputHash: hashSchema, invalidationEvent: eventSchema.optional(),
    status: z.enum(['pending', 'streaming', 'cancelled', 'error', 'conflict', 'ready', 'inserted']),
    draft: z.string().max(LESSON_LIMITS.draftBytes), error: z.string().max(200).optional(),
  }).optional(),
}).superRefine((s, ctx) => {
  const a = s.attempt;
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
});
export type LessonState = z.infer<typeof lessonStateSchema>;
export interface LoadedLesson { state: LessonState; digest: string }
