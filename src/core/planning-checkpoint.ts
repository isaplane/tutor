import { hash } from './canonical';
import type { PlanningIdentity } from './planning-attempt';
import type { PlanningContext, PlanningContextBuilder } from './planning-context';
import { validatePlanningRequest } from './planning-request';
import type { PreparedPlanningRequest } from './planning-request';
import type { PlanningAttemptStore } from '../storage/planning-attempts';

export type PlanningCheckpoint = (operationId: string, identity: PlanningIdentity,
  request: PreparedPlanningRequest, context: PlanningContext) => Promise<void>;
export async function verifyPlanningCheckpoint(store: PlanningAttemptStore, contexts: PlanningContextBuilder,
  writerId: string, ownerKey: string, operationId: string, identity: PlanningIdentity,
  request: PreparedPlanningRequest, context: PlanningContext): Promise<void> {
  validatePlanningRequest(request, context);
  const loaded = await store.load(operationId), state = loaded?.state;
  if (!state || state.status !== 'dispatching' || state.draft || state.operationId !== operationId ||
      state.writerId !== writerId || state.ownerKey !== ownerKey || identity.origin !== 'native' ||
      hash(state.provider) !== hash(identity) || hash(state.request) !== hash(request) || hash(state.context) !== hash(context))
    throw new Error('planning_checkpoint_refused');
  await contexts.assertCurrent(context);
  if ((await store.load(operationId))?.digest !== loaded.digest) throw new Error('planning_checkpoint_refused');
}
