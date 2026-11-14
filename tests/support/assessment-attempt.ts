import { hash, newId } from '../../src/core/canonical';
import { AssessmentService } from '../../src/core/assessments';
import type { AssessmentSubmission } from '../../src/core/assessments';
import type { AssessmentProvider, AssessmentRun } from '../../src/core/assessment-provider';
import type { AssessmentProviderIdentity } from '../../src/core/assessment-attempt';
import type { AssessmentTarget, AssessmentProposal } from '../../src/core/assessment-proposal';
import { validateAssessmentRequest } from '../../src/core/assessment-request';
import type { PreparedAssessmentRequest } from '../../src/core/assessment-request';
import type { Snapshot } from '../../src/core/schemas';
import { AssessmentResponseStream } from '../../src/providers/assessment-response-stream';
import { SubscriptionSseDecoder } from '../../src/providers/subscription-response-stream';
import { EvidenceLedger } from '../../src/storage/ledger';
import { AssessmentStore } from '../../src/storage/assessments';
import type { AssessmentRecordIO } from '../../src/storage/assessments';
import { assessmentFixture } from './assessment';
import { MemoryIO } from './memory';
import { RESPONSE_MODEL, responseEvents, responseSse, streamResponse } from './subscription-responses';

export function proposalFor(snapshot: Snapshot, target: AssessmentTarget): AssessmentProposal {
  return { version: 'assessment.proposal.v1', snapshotId: snapshot.id, snapshotHash: snapshot.contentHash, targetHash: target.targetHash,
    assistance: snapshot.assistance, confidence: 'moderate', results: target.competency.rubric.criteria.map(c => ({
      criterionId: c.id, dimensionId: c.dimensionId, level: c.performanceLevels[0]!,
      evidence: { start: 0, end: snapshot.responseText.length, excerpt: snapshot.responseText }, rationale: 'Generated grading fixture only.' })) };
}

/** Generated identity plus actual shared SSE/proposal parser. No real fetch,
 * credentials, auth session, native adapter or account assertion exists here. */
export class FixtureAssessments implements AssessmentProvider {
  readonly sent: PreparedAssessmentRequest[] = [];
  readonly controllers = new Set<AbortController>();
  identities = 0; opens = 0; closes = 0; ready = true;
  beforeSend: (request: PreparedAssessmentRequest) => Promise<void> = async () => {};
  afterTerminal: () => Promise<void> = async () => {};
  response: (snapshot: Snapshot, target: AssessmentTarget) => Response = (snapshot, target) =>
    streamResponse(responseSse(responseEvents(JSON.stringify(proposalFor(snapshot, target)))), 113);
  identity(sessionId: string): AssessmentProviderIdentity {
    this.identities++;
    if (!this.ready) throw new Error('fixture_selection_changed');
    return { origin: 'generated', modelId: RESPONSE_MODEL, binding: hash(['generated-assessment', sessionId]) };
  }
  disconnect(): void { this.ready = false; for (const controller of this.controllers) controller.abort(); }
  open(operationId: string, identity: AssessmentProviderIdentity, external: AbortSignal): AssessmentRun {
    this.opens++;
    const controller = new AbortController(); this.controllers.add(controller);
    const cancel = () => controller.abort(); external.addEventListener('abort', cancel, { once: true }); if (external.aborted) cancel();
    const active = () => { if (controller.signal.aborted || !this.ready) throw new Error('fixture_cancelled'); };
    let responded = false;
    return { signal: controller.signal, assertActive: active,
      close: () => { this.closes++; controller.abort(); this.controllers.delete(controller); external.removeEventListener('abort', cancel); },
      respond: async (supplied, snapshot, target, onDelta) => {
        active();
        if (responded || supplied.model !== identity.modelId) throw new Error('fixture_duplicate_send');
        responded = true;
        const request = validateAssessmentRequest(supplied, snapshot, target);
        await this.beforeSend(request); active(); this.sent.push(request);
        const stream = new AssessmentResponseStream(operationId, request, snapshot, target), decoder = new SubscriptionSseDecoder();
        const reader = this.response(snapshot, target).body!.getReader();
        try {
          while (!stream.complete) {
            const part = await reader.read(); active();
            for (const event of decoder.push(part.value ?? new Uint8Array(), part.done)) {
              const delta = stream.accept(event);
              if (delta !== undefined) { await onDelta(delta, controller.signal); active(); }
              if (stream.complete) break;
            }
            if (part.done && !stream.complete) throw new Error('fixture_incomplete');
          }
          await this.afterTerminal(); active(); return stream.completion;
        } finally { await reader.cancel(); }
      } };
  }
}

export async function attemptFixture(pack: 'statistics' | 'language' = 'statistics', suppliedIO?: AssessmentRecordIO) {
  const f = assessmentFixture(pack), memory = new MemoryIO(), io = suppliedIO ?? memory;
  const ledger = new EvidenceLedger(io, 'Learning', newId(), hash(newId())); await ledger.initialize();
  const store = new AssessmentStore(io, 'Learning'), provider = new FixtureAssessments();
  const clock = () => '2026-11-14T17:00:00.000Z';
  const service = new AssessmentService(store, ledger, f.catalog, provider, clock);
  const input: AssessmentSubmission = { actionId: newId(), sessionId: f.session.id, competencyId: f.target.competency.id,
    exerciseType: 'explanation', turnId: newId(), exerciseId: newId(), exerciseText: f.snapshot.exerciseText,
    responseText: f.snapshot.responseText, assistance: 'independent', assistanceBasis: 'learner_declared', contextKey: `${pack}.new_assessment` };
  return { ...f, io, memory, ledger, store, provider, service, input, clock };
}

export function deferred() {
  let resolve!: () => void;
  const promise = new Promise<void>(done => { resolve = done; });
  return { promise, resolve };
}
