import { z } from 'zod';
import { bytes, hash, newId, textHash } from './canonical';
import { pinAssessmentTarget, ASSESSMENT_LIMITS } from './assessment-proposal';
import { assessmentAttemptSchema, assessmentEventFor, assessmentFailureCodeSchema, assessmentProviderIdentitySchema,
  ASSESSMENT_ATTEMPT_LIMITS } from './assessment-attempt';
import type { AssessmentAttempt, LoadedAssessmentAttempt } from './assessment-attempt';
import { prepareAssessmentRequest } from './assessment-request';
import { BLOCKED_ASSESSMENT_PROVIDER } from './assessment-provider';
import type { AssessmentProvider, AssessmentRun } from './assessment-provider';
import { assistanceSchema, eventSchema, idSchema, snapshotHash, snapshotSchema, timestampSchema } from './schemas';
import type { CatalogIndex } from './catalog';
import type { EvidenceLedger } from '../storage/ledger';
import type { AssessmentStore } from '../storage/assessments';
import { takeAssessmentCompletion } from '../providers/assessment-response-stream';

/** actionId/turnId/exerciseId are assigned by the explicit UI action, never by
 * the model. Duplicate clicks retain actionId; an intentional new attempt gets a
 * new actionId and fresh snapshot, even if its answer text is identical. */
export const assessmentSubmissionSchema = z.strictObject({ actionId: idSchema, sessionId: idSchema, competencyId: idSchema,
  exerciseType: z.string().regex(/^[a-zA-Z0-9_.-]{1,80}$/), turnId: idSchema, exerciseId: idSchema,
  exerciseText: z.string().min(1).max(65536), responseText: z.string().min(1).max(65536),
  assistance: assistanceSchema, assistanceBasis: z.enum(['learner_declared', 'unverified']), contextKey: z.string().min(1).max(200) });
export type AssessmentSubmission = z.infer<typeof assessmentSubmissionSchema>;
export interface AssessmentAttemptView {
  attempt: LoadedAssessmentAttempt;
  delivery: 'not_started' | 'uncertain' | 'completed';
  evidenceCommitted: boolean;
}

/** One owned operation; all normal load/inspect/recover paths send nothing.
 * A fresh successful exclusive Start write is the sole dispatch capability.
 * Native admission/auth/HTTP wiring is deliberately not supplied by this core. */
export class AssessmentService {
  #active: { id: string; actionHash: string; controller: AbortController; task: Promise<AssessmentAttemptView> } | undefined;
  #stopped = false;
  constructor(readonly store: AssessmentStore, readonly ledger: EvidenceLedger, readonly catalog: CatalogIndex,
    private provider: AssessmentProvider = BLOCKED_ASSESSMENT_PROVIDER, private clock: () => string = () => new Date().toISOString()) {}
  cancel(id: string): void { if (this.#active?.id === id) this.#active.controller.abort(); }
  stop(): void { this.#stopped = true; this.#active?.controller.abort(); }
  async settled(): Promise<void> { await this.#active?.task.catch(() => {}); }
  start(value: AssessmentSubmission): Promise<AssessmentAttemptView> {
    let input: AssessmentSubmission;
    try { input = assessmentSubmissionSchema.parse(value); } catch { return Promise.reject(new Error('assessment_submission_refused')); }
    if (this.#stopped) return Promise.reject(new Error('assessment_service_stopped'));
    const actionHash = hash(input);
    if (this.#active) return this.#active.id === input.actionId && this.#active.actionHash === actionHash ?
      this.#active.task : Promise.reject(new Error('assessment_operation_in_progress'));
    const controller = new AbortController();
    const task = Promise.resolve().then(() => this.execute(input, controller));
    const operation = { id: input.actionId, actionHash, controller, task }; this.#active = operation;
    void task.finally(() => { if (this.#active === operation) this.#active = undefined; }).catch(() => {});
    return task;
  }
  async inspect(id: string): Promise<AssessmentAttemptView | undefined> {
    const history = await this.store.history(id), attempt = history.at(-1);
    if (!attempt) return undefined;
    const event = await this.ledger.getEvent(attempt.state.attemptId);
    if (event && (!attempt.state.event || hash(event) !== hash(attempt.state.event))) throw new Error('assessment_evidence_conflict');
    if (event) {
      const [snapshot, submitted] = await Promise.all([this.ledger.getSnapshot(attempt.state.snapshot.id), this.ledger.getEvent(attempt.state.submittedEvent.id)]);
      if (!snapshot || !submitted || hash(snapshot) !== hash(attempt.state.snapshot) || hash(submitted) !== hash(attempt.state.submittedEvent))
        throw new Error('assessment_evidence_conflict');
    }
    return { attempt, delivery: attempt.state.completion ? 'completed' :
      history.some(record => record.state.status === 'dispatching') ? 'uncertain' : 'not_started', evidenceCommitted: !!event };
  }
  async recover(id: string): Promise<AssessmentAttemptView> {
    if (this.#stopped) throw new Error('assessment_service_stopped');
    const loaded = await this.store.load(id);
    if (!loaded) throw new Error('assessment_attempt_missing');
    if (loaded.state.status === 'validated') await this.commitValidated(loaded.state);
    return (await this.inspect(id))!;
  }
  private now(): string { return timestampSchema.parse(this.clock()); }
  private owner(state: AssessmentAttempt): void {
    if (state.writerId !== this.ledger.writerId || state.ownerKey !== this.ledger.ownerKey) throw new Error('assessment_owner_mismatch');
  }
  private async save(loaded: LoadedAssessmentAttempt, changes: Partial<AssessmentAttempt>, guard?: () => void): Promise<LoadedAssessmentAttempt> {
    return this.store.append(assessmentAttemptSchema.parse({ ...loaded.state, ...changes, recordedAt: this.now(),
      revision: loaded.state.revision + 1, previous: loaded.digest }), loaded, guard);
  }
  private async submissionCommitted(state: AssessmentAttempt): Promise<void> {
    this.owner(state);
    const [snapshot, submitted] = await Promise.all([this.ledger.getSnapshot(state.snapshot.id), this.ledger.getEvent(state.submittedEvent.id)]);
    if ((snapshot && hash(snapshot) !== hash(state.snapshot)) || (submitted && hash(submitted) !== hash(state.submittedEvent)))
      throw new Error('assessment_evidence_conflict');
    if (!snapshot || !submitted) {
      const result = await this.ledger.importFixture({ schemaVersion: 1, kind: 'evidence.fixture', snapshots: [state.snapshot], events: [state.submittedEvent] });
      if (result.conflicts.length) throw new Error('assessment_evidence_conflict');
    }
    const [exactSnapshot, exactEvent] = await Promise.all([this.ledger.getSnapshot(state.snapshot.id), this.ledger.getEvent(state.submittedEvent.id)]);
    if (!exactSnapshot || !exactEvent || hash(exactSnapshot) !== hash(state.snapshot) || hash(exactEvent) !== hash(state.submittedEvent))
      throw new Error('assessment_evidence_conflict');
  }
  private async commitValidated(state: AssessmentAttempt): Promise<void> {
    const checked = assessmentAttemptSchema.parse(state); this.owner(checked);
    if (checked.status !== 'validated' || !checked.event) throw new Error('assessment_completion_refused');
    await this.submissionCommitted(checked);
    const old = await this.ledger.getEvent(checked.event.id);
    if (old && hash(old) !== hash(checked.event)) throw new Error('assessment_evidence_conflict');
    if (!old) {
      const result = await this.ledger.importFixture({ schemaVersion: 1, kind: 'evidence.fixture', snapshots: [], events: [checked.event] });
      if (result.conflicts.length) throw new Error('assessment_evidence_conflict');
    }
    const saved = await this.ledger.getEvent(checked.event.id);
    if (!saved || hash(saved) !== hash(checked.event)) throw new Error('assessment_evidence_conflict');
  }
  private async execute(input: AssessmentSubmission, controller: AbortController): Promise<AssessmentAttemptView> {
    const existing = await this.store.load(input.actionId);
    if (existing) {
      if (existing.state.actionHash !== hash(input)) throw new Error('assessment_action_conflict');
      return this.recover(input.actionId); // No provider identity/open call, even for prepared records.
    }
    let loaded: LoadedAssessmentAttempt | undefined, run: AssessmentRun | undefined, draft = '', checkpoint = Promise.resolve();
    let accepting = true, phase: 'preparation' | 'provider' | 'storage' = 'preparation';
    const active = () => {
      if (controller.signal.aborted || this.#stopped || run?.signal.aborted) throw new Error('assessment_cancelled');
      run?.assertActive();
    };
    let detach = () => {};
    try {
      active();
      const target = pinAssessmentTarget(this.catalog, { sessionId: input.sessionId, competencyId: input.competencyId, exerciseType: input.exerciseType });
      const identity = assessmentProviderIdentitySchema.parse(this.provider.identity(input.sessionId)), createdAt = this.now();
      const content = { schemaVersion: 1, kind: 'snapshot', id: newId(), createdAt, updatedAt: createdAt, submittedAt: createdAt,
        sessionId: input.sessionId, turnId: input.turnId, exerciseId: input.exerciseId, submissionId: input.actionId,
        exerciseText: input.exerciseText, responseText: input.responseText, assistance: input.assistance, contextKey: input.contextKey };
      const snapshot = snapshotSchema.parse({ ...content, contentHash: snapshotHash(content) });
      const request = prepareAssessmentRequest(identity.modelId, snapshot, target), operationId = newId(), transactionId = newId();
      const state = assessmentAttemptSchema.parse({ schemaVersion: 1, kind: 'assessment.attempt', attemptId: input.actionId, operationId,
        writerId: this.ledger.writerId, ownerKey: this.ledger.ownerKey, actionHash: hash(input), transactionId,
        revision: 0, previous: null, createdAt, recordedAt: createdAt, status: 'prepared', target, snapshot, provider: identity, request, draft: '',
        capture: { version: 'assessment.capture.v1', purpose: 'explicit_assessment', origin: identity.origin,
          snapshotId: snapshot.id, snapshotHash: snapshot.contentHash, targetHash: target.targetHash, contextKey: snapshot.contextKey,
          assistance: snapshot.assistance, assistanceBasis: input.assistanceBasis },
        submittedEvent: eventSchema.parse({ schemaVersion: 1, kind: 'response.submitted', id: newId(), writerId: this.ledger.writerId,
          recordedAt: createdAt, domainId: target.domain.id, sessionId: input.sessionId, transactionId, snapshotId: snapshot.id }) });
      run = this.provider.open(operationId, identity, controller.signal); active(); phase = 'storage';
      loaded = await this.store.claim(state, active); active();
      await this.submissionCommitted(loaded.state); active();
      loaded = await this.save(loaded, { status: 'dispatching' }, active); active();
      if ((await this.store.load(input.actionId))?.digest !== loaded.digest) throw new Error('assessment_history_refused');
      if (pinAssessmentTarget(this.catalog, { sessionId: input.sessionId, competencyId: input.competencyId, exerciseType: input.exerciseType }).targetHash !== target.targetHash)
        throw new Error('assessment_target_changed');
      active(); phase = 'provider';
      const stopped = new Promise<never>((_, reject) => {
        const cancel = () => reject(new Error('assessment_cancelled'));
        controller.signal.addEventListener('abort', cancel, { once: true }); run!.signal.addEventListener('abort', cancel, { once: true });
        detach = () => { controller.signal.removeEventListener('abort', cancel); run!.signal.removeEventListener('abort', cancel); };
        if (controller.signal.aborted || run!.signal.aborted) cancel();
      });
      void stopped.catch(() => {});
      let persistedBytes = 0;
      const result = await Promise.race([run.respond(request, snapshot, target, (delta, owned) => {
        checkpoint = checkpoint.then(async () => {
          const guard = () => { active(); if (!accepting || owned.aborted) throw new Error('assessment_cancelled'); };
          guard();
          if (typeof delta !== 'string' || bytes(draft) + bytes(delta) > ASSESSMENT_LIMITS.proposalBytes) throw new Error('assessment_output_bounds');
          draft += delta;
          if (bytes(draft) - persistedBytes >= ASSESSMENT_ATTEMPT_LIMITS.checkpointBytes) {
            loaded = await this.save(loaded!, { draft }, guard); persistedBytes = bytes(draft);
          }
          guard();
        });
        void checkpoint.catch(() => {}); return checkpoint;
      }), stopped]);
      await checkpoint; active(); accepting = false;
      const completed = takeAssessmentCompletion(result, operationId, request);
      if (completed.text !== draft) throw new Error('assessment_completion_refused');
      const completion = { version: 'assessment.completion.v1' as const, operationId, requestHash: request.requestHash,
        outputHash: textHash(draft), modelId: request.model, responseId: completed.responseId, completedAt: this.now() };
      const event = assessmentEventFor({ ...loaded.state, draft, completion });
      active(); phase = 'storage';
      // Commit point: full terminal output has been checked and the owned operation
      // is active. From this durable validated intent onward, storage finishes or
      // recovers idempotently even if cancellation arrives during the save.
      let commitStarted = false;
      loaded = await this.save(loaded, { status: 'validated', draft, completion, event }, () => {
        // append performs asynchronous history checks before its first write.
        // Cancellation through those reads must still win. Once the validated
        // intent write begins, finish the already accepted local commit.
        if (!commitStarted) { active(); commitStarted = true; }
      });
      await this.commitValidated(loaded.state);
      return (await this.inspect(input.actionId))!;
    } catch (error) {
      accepting = false; await checkpoint.catch(() => {});
      if (!loaded) throw new Error(phase === 'preparation' ? 'assessment_preparation_refused' : 'assessment_storage_failed');
      try {
        const current = await this.store.load(input.actionId);
        if (!current || current.state.operationId !== loaded.state.operationId) throw new Error();
        if (current.state.status === 'validated') {
          await this.commitValidated(current.state); return (await this.inspect(input.actionId))!;
        }
        if (!['failed', 'cancelled'].includes(current.state.status)) {
          const cancelled = controller.signal.aborted || this.#stopped || run?.signal.aborted;
          const known = assessmentFailureCodeSchema.safeParse(error instanceof Error ? error.message : undefined).data;
          const failure = cancelled ? 'assessment_cancelled' : known ?? (phase === 'storage' ? 'assessment_storage_failed' : 'assessment_provider_failed');
          await this.save(current, { status: cancelled ? 'cancelled' : 'failed', draft, failure });
        }
        return (await this.inspect(input.actionId))!;
      } catch { throw new Error('assessment_storage_failed'); }
    } finally {
      accepting = false; detach();
      try { run?.close(); } catch { throw new Error('assessment_cleanup_failed'); }
    }
  }
}
