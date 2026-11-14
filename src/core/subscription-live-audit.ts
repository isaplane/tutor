import { hash } from './canonical';
import { entityFromNote } from './catalog';
import { hasDialogReply, insertDialogContinuation } from './dialog-note';
import { readLesson } from './lesson-note';
import type { LessonState } from './lesson-state';
import { subscriptionContextSchema } from './subscription-context';
import type { PreparedSubscriptionRequest } from './subscription-request';
import { SubscriptionLessonFailure } from './subscription-lesson';
import type { LessonStore } from '../storage/lessons';
import type { EvidenceLedger } from '../storage/ledger';

/** Recheck the durable send boundary without opening any authentication record. */
export async function verifyLiveCheckpoint(store: LessonStore, ledger: EvidenceLedger, id: string, request: PreparedSubscriptionRequest): Promise<void> {
  await verifySubscriptionCheckpoint(store, ledger, id, request);
  const state = (await store.load(id))?.state;
  if (!state || state.schemaVersion !== 3 || state.selection.definitionIds.length || state.selection.excerpts.length || state.attemptCount > 2)
    throw new SubscriptionLessonFailure('subscription_live_checkpoint_refused');
}

/** Normal bounded lessons keep the same exact durable pre-HTTP verification.
 * The v3 state/context schemas enforce selection, history and attempt budgets. */
export async function verifySubscriptionCheckpoint(store: LessonStore, ledger: EvidenceLedger, id: string, request: PreparedSubscriptionRequest): Promise<void> {
  const state = (await store.load(id))?.state;
  if (!state || state.schemaVersion !== 3 || state.attempt?.status !== 'streaming' || !state.request ||
    hash(state.request.request) !== hash(request) || hash(await ledger.getSnapshot(state.attempt.snapshot.id) ?? null) !== hash(state.attempt.snapshot) ||
    hash(await ledger.getEvent(state.attempt.submittedEvent.id) ?? null) !== hash(state.attempt.submittedEvent))
    throw new SubscriptionLessonFailure('subscription_live_checkpoint_refused');
  subscriptionContextSchema.parse(state.request);
}

/** Read-only checks shared by the native receipt and saved-file collector.
 * Returns comparisons/counts only, never the question, answer, reply or model. */
export async function auditLiveLesson(store: LessonStore, ledger: EvidenceLedger, id: string, source: string, cancellationOnly = false) {
  const attempts = new Map<string, LessonState>();
  const history = await store.history(id), last = history.at(-1)?.state;
  const checks = { attempts: 0, exactRequestsAndSnapshots: false, committedEvidence: false, boundedContext: false,
    firstReplyInserted: false, secondCancelled: false, noCancelledReply: false,
    ...(cancellationOnly ? { firstCancelled: false } : {}) };
  if (!last || last.schemaVersion !== 3 || entityFromNote(source)?.id !== id) return checks;
  for (const { state } of history) if (state.attempt) attempts.set(state.attempt.snapshot.id, state);
  const rows = [...attempts.values()]; checks.attempts = rows.length;
  checks.exactRequestsAndSnapshots = rows.length > 0; checks.committedEvidence = rows.length > 0; checks.boundedContext = rows.length > 0;
  for (const [i, state] of rows.entries()) {
    const a = state.attempt!;
    if (state.schemaVersion !== 3 || !state.request) { checks.exactRequestsAndSnapshots = false; checks.boundedContext = false; continue; }
    subscriptionContextSchema.parse(state.request);
    const input = JSON.parse(JSON.parse(state.request.request.body).input[0].content);
    const current = readLesson(source, state);
    checks.exactRequestsAndSnapshots &&= current.exerciseText === a.snapshot.exerciseText && current.responseText === a.snapshot.responseText &&
      input.question === a.snapshot.exerciseText && input.answer === a.snapshot.responseText && !a.invalidationEvent && !(state.invalidations?.length);
    checks.boundedContext &&= state.selection.definitionIds.length === 0 && state.selection.excerpts.length === 0 &&
      input.definitions.length === 0 && input.excerpts.length === 0 && input.recent.length === i && state.request.manifest.omissions.length === 0;
    checks.committedEvidence &&= hash(await ledger.getSnapshot(a.snapshot.id) ?? null) === hash(a.snapshot) &&
      hash(await ledger.getEvent(a.submittedEvent.id) ?? null) === hash(a.submittedEvent);
  }
  const [first, second] = rows;
  if (first?.schemaVersion === 3 && first.attempt?.status === 'inserted' && first.output && first.dialog?.next && hasDialogReply(source, 1)) {
    checks.firstReplyInserted = insertDialogContinuation(source, first, first.output.replyMarkdown) === source;
  }
  checks.secondCancelled = !!second && second.attempt?.status === 'cancelled' && !!second.attempt.draft && !('output' in second);
  checks.noCancelledReply = !hasDialogReply(source, 2);
  if (cancellationOnly) {
    checks.firstCancelled = rows.length === 1 && first?.attempt?.status === 'cancelled' && !!first.attempt.draft && !('output' in first);
    checks.noCancelledReply &&= !hasDialogReply(source, 1);
  }
  return checks;
}
