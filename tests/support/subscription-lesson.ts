import { hash } from '../../src/core/canonical';
import type { SubscriptionLessonIdentity } from '../../src/core/subscription-context';
import { SubscriptionLessonFailure } from '../../src/core/subscription-lesson';
import type { SubscriptionLessonProvider, SubscriptionLessonRun } from '../../src/core/subscription-lesson';
import { SUBSCRIPTION_REQUEST_VERSION } from '../../src/core/subscription-request';
import { SubscriptionResponseClient, SubscriptionResponseFailure } from '../../src/providers/subscription-responses';
import { FIXTURE_SUBSCRIPTION_POLICY, RESPONSE_MODEL, streamResponse } from './subscription-responses';

/** Synthetic wire/stream fixture only. Never constructs an auth session, reads a
 * credential, calls fetch or attests actual account controls/provider behavior. */
export class FixtureSubscriptionLessons implements SubscriptionLessonProvider {
  readonly sent: string[] = [];
  response: () => Response = () => streamResponse();
  beforeSend: () => Promise<void> = async () => {};
  afterResponse: () => Promise<void> = async () => {};
  #runs = new Set<AbortController>();
  #client = new SubscriptionResponseClient(async (_url, init) => {
    await this.beforeSend(); this.sent.push(String(init?.body)); return this.response();
  }, FIXTURE_SUBSCRIPTION_POLICY);
  constructor(private scope: string) {}
  identity(sessionId: string): SubscriptionLessonIdentity {
    return { id: 'subscription', modelId: RESPONSE_MODEL, transport: SUBSCRIPTION_REQUEST_VERSION,
      binding: hash(['fixture-only-never-a-real-sign-in', this.scope, sessionId]) };
  }
  disconnect(): void { for (const controller of this.#runs) controller.abort(); }
  open(sessionId: string, expected: SubscriptionLessonIdentity, external: AbortSignal): SubscriptionLessonRun {
    if (hash(expected) !== hash(this.identity(sessionId))) throw new SubscriptionLessonFailure('subscription_lesson_binding_refused');
    const controller = new AbortController(); this.#runs.add(controller);
    const cancel = () => controller.abort(); external.addEventListener('abort', cancel, { once: true }); if (external.aborted) cancel();
    return { signal: controller.signal,
      assertActive: () => { if (controller.signal.aborted) throw new SubscriptionLessonFailure('subscription_cancelled'); },
      close: () => { controller.abort(); this.#runs.delete(controller); external.removeEventListener('abort', cancel); },
      respond: async (request, onDelta) => {
        try { const result = await this.#client.respond(request, 'generated-only-bearer', controller.signal, onDelta); await this.afterResponse(); return result; }
        catch (error) { if (error instanceof SubscriptionResponseFailure) throw new SubscriptionLessonFailure(error.code, error.draft); throw error; }
      } };
  }
}
