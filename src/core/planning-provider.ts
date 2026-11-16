import type { PlanningIdentity } from './planning-attempt';
import type { PlanningContext } from './planning-context';
import type { PreparedPlanningRequest } from './planning-request';
import type { PlanningCompletion } from '../providers/planning-response-stream';

export interface PlanningRun {
  readonly signal: AbortSignal;
  assertActive(): void;
  respond(request: PreparedPlanningRequest, context: PlanningContext,
    onDelta: (text: string, signal: AbortSignal) => Promise<void>): Promise<PlanningCompletion>;
  close(): void;
}
export interface PlanningProvider {
  identity(areaId: string): PlanningIdentity;
  open(operationId: string, identity: PlanningIdentity, signal: AbortSignal): PlanningRun;
}
export const BLOCKED_PLANNING_PROVIDER: PlanningProvider = Object.freeze({
  identity(): never { throw new Error('planning_provider_unavailable'); },
  open(): never { throw new Error('planning_provider_unavailable'); },
});
