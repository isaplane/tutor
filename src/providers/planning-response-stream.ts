import { idSchema } from '../core/schemas';
import { planningContextSchema } from '../core/planning-context';
import type { PlanningContext } from '../core/planning-context';
import { parsePlanningOutput, PLANNING_OUTPUT_BYTES } from '../core/planning-output';
import type { PlanningOutput } from '../core/planning-output';
import { validatePlanningRequest } from '../core/planning-request';
import type { PreparedPlanningRequest } from '../core/planning-request';
import { SubscriptionTextResponseStream } from './subscription-response-stream';

declare const completionBrand: unique symbol;
export interface PlanningCompletion { readonly [completionBrand]: true }
interface Completed { operationId: string; requestHash: string; model: string; responseId: string; text: string }
const completions = new WeakMap<PlanningCompletion, Completed>();
export class PlanningResponseStream extends SubscriptionTextResponseStream<PlanningOutput> {
  private readonly operationId: string;
  private readonly request: PreparedPlanningRequest;
  private readonly context: PlanningContext;
  private token: PlanningCompletion | undefined;
  constructor(operationId: string, request: PreparedPlanningRequest, context: PlanningContext) {
    const exact = validatePlanningRequest(request, context);
    super(exact.model, PLANNING_OUTPUT_BYTES, 'planning_output');
    this.operationId = idSchema.parse(operationId); this.request = exact; this.context = planningContextSchema.parse(context);
  }
  protected validateOutput(text: string): PlanningOutput { return parsePlanningOutput(text, this.context); }
  get completion(): PlanningCompletion {
    if (!this.complete || !this.responseId) throw new Error('planning_completion_refused');
    if (!this.token) {
      this.token = Object.freeze({}) as PlanningCompletion;
      completions.set(this.token, { operationId: this.operationId, requestHash: this.request.requestHash,
        model: this.request.model, responseId: this.responseId, text: this.draft });
    }
    return this.token;
  }
}
export function takePlanningCompletion(token: PlanningCompletion, operationId: string, request: PreparedPlanningRequest): Completed {
  const value = completions.get(token);
  if (!value || value.operationId !== operationId || value.requestHash !== request.requestHash || value.model !== request.model)
    throw new Error('planning_completion_refused');
  completions.delete(token); return { ...value };
}
