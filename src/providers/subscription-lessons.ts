import { subscriptionLessonProviderSchema } from '../core/subscription-context';
import type { SubscriptionLessonIdentity } from '../core/subscription-context';
import { SubscriptionLessonFailure } from '../core/subscription-lesson';
import type { SubscriptionLessonProvider, SubscriptionLessonRun } from '../core/subscription-lesson';
import { SUBSCRIPTION_REQUEST_VERSION } from '../core/subscription-request';
import { BLOCKED_SUBSCRIPTION_INFERENCE, SubscriptionResponseFailure } from './subscription-responses';
import type { SubscriptionInferencePolicy } from './subscription-responses';
import { subscriptionFailureCode } from './subscription-session';
import type { SubscriptionSessions } from './subscription-session';

export interface SelectedSubscription { sessions: SubscriptionSessions; registration: string; model: string }

/** No authentication is started here. Selection and the owner-reported personal
 * credit-use-OFF review are explicit, memory-only and invalidated on auth changes.
 * Settings never bypass the independently blocked production inference policy. */
export class SubscriptionLessons implements SubscriptionLessonProvider {
  #reviewed: { sessions: SubscriptionSessions; registration: string } | undefined;
  #runs = new Set<AbortController>();
  constructor(private selected: () => SelectedSubscription, private vaultScope: string,
    private policy: SubscriptionInferencePolicy = BLOCKED_SUBSCRIPTION_INFERENCE) {}
  reviewPersonalCreditsOff(): void {
    const { sessions, registration } = this.selected();
    this.#reviewed = { sessions, registration };
  }
  invalidate(): void { this.#reviewed = undefined; for (const controller of this.#runs) controller.abort(); }
  get reviewed(): boolean { return !!this.#reviewed; }
  private checked(): SelectedSubscription {
    try {
      this.policy.assertReady();
    } catch { throw new SubscriptionLessonFailure('subscription_inference_blocked'); }
    const selected = this.selected();
    if (!this.#reviewed || selected.sessions !== this.#reviewed.sessions || selected.registration !== this.#reviewed.registration)
      throw new SubscriptionLessonFailure('subscription_included_use_review_required');
    return selected;
  }
  identity(sessionId: string): SubscriptionLessonIdentity {
    try {
      const selected = this.checked();
      return subscriptionLessonProviderSchema.parse({ id: 'subscription', modelId: selected.model, transport: SUBSCRIPTION_REQUEST_VERSION,
        binding: selected.sessions.lessonBinding(selected.registration, this.vaultScope, sessionId, selected.model) });
    } catch (error) { throw this.failure(error); }
  }
  open(sessionId: string, identity: SubscriptionLessonIdentity, signal: AbortSignal): SubscriptionLessonRun {
    const expected = subscriptionLessonProviderSchema.parse(identity), controller = new AbortController();
    const cancel = () => controller.abort();
    signal.addEventListener('abort', cancel, { once: true }); if (signal.aborted) cancel();
    this.#runs.add(controller);
    const close = () => { controller.abort(); this.#runs.delete(controller); signal.removeEventListener('abort', cancel); };
    const assertActive = () => {
      if (controller.signal.aborted) throw new SubscriptionLessonFailure('subscription_cancelled');
      const current = this.identity(sessionId);
      if (current.binding !== expected.binding || current.modelId !== expected.modelId)
        throw new SubscriptionLessonFailure('subscription_lesson_binding_refused');
    };
    try { assertActive(); } catch (error) { close(); throw error; }
    let sent = false;
    return { signal: controller.signal, assertActive, close, respond: async (request, onDelta) => {
      try {
        assertActive();
        if (sent || request.model !== expected.modelId) throw new SubscriptionLessonFailure('subscription_lesson_binding_refused');
        sent = true;
        const selected = this.checked();
        const result = await selected.sessions.respond(selected.registration, request, controller.signal, onDelta);
        assertActive(); return { requestHash: result.requestHash, text: result.text };
      } catch (error) { throw this.failure(error); }
    } };
  }
  private failure(error: unknown): SubscriptionLessonFailure {
    if (error instanceof SubscriptionLessonFailure) return error;
    return new SubscriptionLessonFailure(subscriptionFailureCode(error), error instanceof SubscriptionResponseFailure ? error.draft : '');
  }
}
