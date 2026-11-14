import type { AssessmentProviderIdentity } from './assessment-attempt';
import type { PreparedAssessmentRequest } from './assessment-request';
import type { Snapshot } from './schemas';
import type { AssessmentTarget } from './assessment-proposal';
import type { AssessmentCompletion } from '../providers/assessment-response-stream';

/** Adapter responsibility: native selection/credit-off review, protected revision,
 * catalog/lease/HTTP guards and cleanup before returning a completion. Native
 * integration must explicitly compose the provider with its marked-vault checkpoint;
 * the default provider and plugin assessment commands remain disabled. */
export interface AssessmentRun {
  readonly signal: AbortSignal;
  assertActive(): void;
  respond(request: PreparedAssessmentRequest, snapshot: Snapshot, target: AssessmentTarget,
    onDelta: (text: string, signal: AbortSignal) => Promise<void>): Promise<AssessmentCompletion>;
  close(): void;
}
export interface AssessmentProvider {
  identity(sessionId: string): AssessmentProviderIdentity;
  open(operationId: string, identity: AssessmentProviderIdentity, signal: AbortSignal): AssessmentRun;
}
export const BLOCKED_ASSESSMENT_PROVIDER: AssessmentProvider = Object.freeze({
  identity(): never { throw new Error('assessment_provider_unavailable'); },
  open(): never { throw new Error('assessment_provider_unavailable'); },
});
