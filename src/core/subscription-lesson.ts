import type { SubscriptionLessonIdentity } from './subscription-context';
import type { PreparedSubscriptionRequest } from './subscription-request';

/** An owned operation spans preparation, HTTP, durable checkpoints and insertion.
 * Disconnect must invalidate it even after the HTTP response has finished. */
export interface SubscriptionLessonRun {
  readonly signal: AbortSignal;
  assertActive(): void;
  respond(request: PreparedSubscriptionRequest, onDelta: (text: string, signal: AbortSignal) => Promise<void>):
    Promise<{ requestHash: string; text: string }>;
  close(): void;
}
export interface SubscriptionLessonProvider {
  identity(sessionId: string): SubscriptionLessonIdentity;
  open(sessionId: string, identity: SubscriptionLessonIdentity, signal: AbortSignal): SubscriptionLessonRun;
}
export class SubscriptionLessonFailure extends Error {
  #draft: string;
  constructor(readonly code: string, draft = '') { super(code); this.#draft = draft; }
  get draft(): string { return this.#draft; }
}
