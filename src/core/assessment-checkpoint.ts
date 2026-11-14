import { hash } from './canonical';
import { pinAssessmentTarget } from './assessment-proposal';
import type { AssessmentTarget } from './assessment-proposal';
import type { AssessmentProviderIdentity } from './assessment-attempt';
import type { PreparedAssessmentRequest } from './assessment-request';
import type { Snapshot } from './schemas';
import type { CatalogIndex } from './catalog';
import type { AssessmentStore } from '../storage/assessments';
import type { EvidenceLedger } from '../storage/ledger';

export type AssessmentCheckpoint = (operationId: string, identity: AssessmentProviderIdentity,
  request: PreparedAssessmentRequest, snapshot: Snapshot, target: AssessmentTarget) => Promise<void>;

/** Read-only final native checkpoint. Does not recreate the service's fresh
 * exclusive-creation send permission, recover records or access credentials. */
export async function verifyAssessmentCheckpoint(store: AssessmentStore, ledger: EvidenceLedger, catalog: CatalogIndex,
  operationId: string, identity: AssessmentProviderIdentity, request: PreparedAssessmentRequest, snapshot: Snapshot, target: AssessmentTarget): Promise<void> {
  const loaded = await store.load(snapshot.submissionId), state = loaded?.state;
  if (!state || state.status !== 'dispatching' || state.draft || state.operationId !== operationId ||
      state.writerId !== ledger.writerId || state.ownerKey !== ledger.ownerKey || identity.origin !== 'native' ||
      hash(state.provider) !== hash(identity) || hash(state.request) !== hash(request) ||
      hash(state.snapshot) !== hash(snapshot) || hash(state.target) !== hash(target) ||
      hash(await ledger.getSnapshot(snapshot.id) ?? null) !== hash(snapshot) ||
      hash(await ledger.getEvent(state.submittedEvent.id) ?? null) !== hash(state.submittedEvent) ||
      await ledger.getEvent(state.attemptId)) throw new Error('assessment_checkpoint_refused');
  if (pinAssessmentTarget(catalog, { sessionId: target.sessionId, competencyId: target.competency.id,
    exerciseType: target.exerciseType }).targetHash !== target.targetHash ||
      (await store.load(state.attemptId))?.digest !== loaded.digest) throw new Error('assessment_checkpoint_refused');
}
