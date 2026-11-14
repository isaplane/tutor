import { ASSESSMENT_LIMITS, assessmentTargetSchema, parseAssessmentProposal } from '../core/assessment-proposal';
import type { AssessmentProposal, AssessmentTarget } from '../core/assessment-proposal';
import { idSchema, snapshotSchema } from '../core/schemas';
import type { Snapshot } from '../core/schemas';
import { validateAssessmentRequest } from '../core/assessment-request';
import type { PreparedAssessmentRequest } from '../core/assessment-request';
import { SubscriptionTextResponseStream } from './subscription-response-stream';

declare const completionBrand: unique symbol;
export interface AssessmentCompletion { readonly [completionBrand]: true }
interface Completed { operationId: string; requestHash: string; model: string; responseId: string; text: string }
const completions = new WeakMap<AssessmentCompletion, Completed>();

/** No HTTP/auth implementation or native admission is enabled here. Reuses all
 * existing model/item/tool/refusal/metadata/terminal checks with its own output. */
export class AssessmentResponseStream extends SubscriptionTextResponseStream<AssessmentProposal> {
  #request: PreparedAssessmentRequest;
  #snapshot: Snapshot;
  #target: AssessmentTarget;
  #operationId: string;
  #completion: AssessmentCompletion | undefined;
  constructor(operationId: string, request: PreparedAssessmentRequest, snapshot: Snapshot, target: AssessmentTarget) {
    const exact = validateAssessmentRequest(request, snapshot, target);
    super(exact.model, ASSESSMENT_LIMITS.proposalBytes, 'assessment_output');
    this.#operationId = idSchema.parse(operationId); this.#request = exact;
    this.#snapshot = snapshotSchema.parse(snapshot); this.#target = assessmentTargetSchema.parse(target);
  }
  protected validateOutput(text: string): AssessmentProposal { return parseAssessmentProposal(text, this.#snapshot, this.#target); }
  get completion(): AssessmentCompletion {
    if (!this.complete || !this.responseId) throw new Error('assessment_completion_refused');
    if (!this.#completion) {
      this.#completion = Object.freeze({}) as AssessmentCompletion;
      completions.set(this.#completion, { operationId: this.#operationId, requestHash: this.#request.requestHash,
        model: this.#request.model, responseId: this.responseId, text: this.draft });
    }
    return this.#completion;
  }
}

/** JSON, structural casts, copied tokens and another operation cannot attest a
 * completed response. Consumed once; restored records never recreate this token. */
export function takeAssessmentCompletion(token: AssessmentCompletion, operationId: string, request: PreparedAssessmentRequest): Completed {
  const value = completions.get(token);
  if (!value || value.operationId !== operationId || value.requestHash !== request.requestHash || value.model !== request.model)
    throw new Error('assessment_completion_refused');
  completions.delete(token); return { ...value };
}
