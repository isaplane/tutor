import { planningIdentitySchema } from '../core/planning-attempt';
import type { PlanningIdentity } from '../core/planning-attempt';
import type { PlanningProvider, PlanningRun } from '../core/planning-provider';
import { validatePlanningRequest } from '../core/planning-request';
import { idSchema } from '../core/schemas';
import { BLOCKED_SUBSCRIPTION_INFERENCE } from './subscription-responses';
import type { SubscriptionInferencePolicy } from './subscription-responses';
import type { SelectedAssessmentSubscription } from './subscription-assessments';

/** Separate selected planning purpose; cannot authenticate, renew, fall back or
 * change the learner's registration/model. Native activation is supplied in 5C. */
export class SubscriptionPlanning implements PlanningProvider {
  private generation = 0;
  private runs = new Set<AbortController>();
  private tasks = new Set<Promise<unknown>>();
  constructor(private selected: () => SelectedAssessmentSubscription, private vaultScope: string,
    private policy: SubscriptionInferencePolicy = BLOCKED_SUBSCRIPTION_INFERENCE) {}
  invalidate(): void { this.generation++; for (const controller of this.runs) controller.abort(); }
  async settled(): Promise<void> { await Promise.allSettled([...this.tasks]); }
  private checked() {
    this.policy.assertReady(); const selected = this.selected();
    if (!selected.reviewed) throw new Error('planning_subscription_selection_refused'); return selected;
  }
  identity(areaId: string): PlanningIdentity {
    const selected = this.checked();
    return planningIdentitySchema.parse({ origin: 'native', modelId: selected.model,
      binding: selected.sessions.planningBinding(selected.registration, this.vaultScope, areaId, selected.model) });
  }
  open(operationId: string, supplied: PlanningIdentity, signal: AbortSignal): PlanningRun {
    idSchema.parse(operationId); const expected = planningIdentitySchema.parse(supplied), selected = { ...this.checked() }, generation = this.generation;
    if (expected.origin !== 'native' || expected.modelId !== selected.model) throw new Error('planning_subscription_selection_refused');
    const controller = new AbortController(), abort = () => controller.abort();
    signal.addEventListener('abort', abort, { once: true }); if (signal.aborted) abort(); this.runs.add(controller);
    let areaId: string | undefined, sent = false;
    const close = () => { controller.abort(); signal.removeEventListener('abort', abort); this.runs.delete(controller); };
    const assertActive = () => {
      if (controller.signal.aborted || generation !== this.generation) throw new Error('planning_cancelled');
      const current = this.checked();
      if (current.sessions !== selected.sessions || current.registration !== selected.registration || current.model !== selected.model ||
          areaId && this.identity(areaId).binding !== expected.binding) throw new Error('planning_subscription_selection_refused');
    };
    try { assertActive(); } catch (error) { close(); throw error; }
    return { signal: controller.signal, close, assertActive, respond: (supplied, context, onDelta) => {
      const task = Promise.resolve().then(async () => {
        assertActive(); if (sent) throw new Error('planning_duplicate_dispatch'); sent = true;
        const request = validatePlanningRequest(supplied, context); areaId = context.area.id; assertActive();
        if (request.model !== expected.modelId) throw new Error('planning_subscription_selection_refused');
        const result = await selected.sessions.plan(selected.registration, operationId, request, context, controller.signal, onDelta);
        assertActive(); return result.completion;
      });
      this.tasks.add(task); void task.finally(() => this.tasks.delete(task)).catch(() => {}); return task;
    } };
  }
}
