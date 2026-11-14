import { assessmentProviderIdentitySchema } from '../core/assessment-attempt';
import type { AssessmentProviderIdentity } from '../core/assessment-attempt';
import type { AssessmentProvider, AssessmentRun } from '../core/assessment-provider';
import { validateAssessmentRequest } from '../core/assessment-request';
import { idSchema } from '../core/schemas';
import { BLOCKED_SUBSCRIPTION_INFERENCE } from './subscription-responses';
import type { SubscriptionInferencePolicy } from './subscription-responses';
import type { SelectedSubscription } from './subscription-lessons';

export interface SelectedAssessmentSubscription extends SelectedSubscription { reviewed: boolean }
const refuse = (): never => { throw new Error('assessment_subscription_selection_refused'); };

/** Caller supplies the explicit memory-only personal credit-off review. This
 * provider never authenticates/renews, changes selection or enables native UI. */
export class SubscriptionAssessments implements AssessmentProvider {
  #generation = 0;
  #runs = new Set<AbortController>();
  #tasks = new Set<Promise<unknown>>();
  constructor(private selected: () => SelectedAssessmentSubscription, private vaultScope: string,
    private policy: SubscriptionInferencePolicy = BLOCKED_SUBSCRIPTION_INFERENCE) {}
  invalidate(): void { this.#generation++; for (const run of this.#runs) run.abort(); }
  async settled(): Promise<void> { await Promise.allSettled([...this.#tasks]); }
  private track<T>(operation: () => Promise<T>): Promise<T> {
    const task = Promise.resolve().then(operation); this.#tasks.add(task);
    void task.finally(() => this.#tasks.delete(task)).catch(() => {}); return task;
  }
  private checked(): SelectedAssessmentSubscription {
    this.policy.assertReady(); const selected = this.selected();
    if (!selected.reviewed) refuse(); return selected;
  }
  identity(sessionId: string): AssessmentProviderIdentity {
    const selected = this.checked();
    return assessmentProviderIdentitySchema.parse({ origin: 'native', modelId: selected.model,
      binding: selected.sessions.assessmentBinding(selected.registration, this.vaultScope, sessionId, selected.model) });
  }
  open(operationId: string, supplied: AssessmentProviderIdentity, signal: AbortSignal): AssessmentRun {
    idSchema.parse(operationId);
    const expected = assessmentProviderIdentitySchema.parse(supplied), selected = { ...this.checked() }, generation = this.#generation;
    if (expected.origin !== 'native' || expected.modelId !== selected.model) refuse();
    const controller = new AbortController(), abort = () => controller.abort();
    signal.addEventListener('abort', abort, { once: true }); if (signal.aborted) abort();
    this.#runs.add(controller);
    let sessionId: string | undefined, sent = false;
    const close = () => { controller.abort(); signal.removeEventListener('abort', abort); this.#runs.delete(controller); };
    const assertActive = () => {
      if (controller.signal.aborted || generation !== this.#generation) throw new Error('assessment_cancelled');
      const current = this.checked();
      if (current.sessions !== selected.sessions || current.registration !== selected.registration || current.model !== selected.model ||
          (sessionId && this.identity(sessionId).binding !== expected.binding)) refuse();
    };
    try { assertActive(); } catch (error) { close(); throw error; }
    return { signal: controller.signal, close, assertActive, respond: (supplied, snapshot, target, onDelta) => this.track(async () => {
      assertActive(); if (sent) refuse(); sent = true;
      const request = validateAssessmentRequest(supplied, snapshot, target);
      sessionId = snapshot.sessionId; assertActive();
      if (request.model !== expected.modelId) refuse();
      const result = await selected.sessions.assess(selected.registration, operationId, request, snapshot, target, controller.signal, onDelta);
      // Protected lease cleanup and owned HTTP cleanup have both finished.
      assertActive(); return result.completion;
    }) };
  }
}
