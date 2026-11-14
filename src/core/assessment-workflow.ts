import { hash, newId } from './canonical';
import type { CatalogIndex } from './catalog';
import { eventSchema } from './schemas';
import type { Snapshot } from './schemas';
import { readLesson } from './lesson-note';
import type { AssessmentService, AssessmentAttemptView } from './assessments';
import type { MasteryService } from './mastery-service';
import { configuredMasteryPolicy } from './mastery-policy-v2';
import { assessmentInputHash, nativeAssessmentActionSchema, nativeAssessmentChoices, submissionForAction, verifyNativeAssessmentLink } from './native-assessment';
import type { AssessmentDraft, NativeAssessmentAction, NativeAssessmentChange } from './native-assessment';
import type { NativeAssessmentStore } from '../storage/native-assessments';

/** Native application composition. Capture receipts locate exact durable attempts;
 * correction/invalidation intents recover locally and never invoke a provider.
 * Only submit may call AssessmentService.start, after a fresh receipt claim. */
export class AssessmentWorkflow {
  private active: { draft: AssessmentDraft; cancelled: boolean; task: Promise<AssessmentAttemptView | undefined> } | undefined;
  private stopped = false;
  private sourceRevision = 0;
  private local: Promise<unknown> = Promise.resolve();
  constructor(readonly store: NativeAssessmentStore, readonly assessments: AssessmentService,
    private readonly mastery: MasteryService, readonly catalog: CatalogIndex,
    private readonly preferences: () => unknown,
    private readonly source: (action: NativeAssessmentAction) => Promise<string | undefined>,
    private readonly writable: () => Promise<void>, private readonly drainProvider: () => Promise<void> = async () => {}) {}
  get activeSessionId(): string | undefined { return this.active?.draft.action.source.sessionId; }
  get busy(): boolean { return !!this.active; }
  private guard(): void { if (this.stopped) throw new Error('assessment_workflow_stopped'); }
  cancel(): void {
    if (this.active) { this.active.cancelled = true; this.assessments.cancel(this.active.draft.action.id); }
  }
  stop(): void { this.stopped = true; this.cancel(); this.assessments.stop(); }
  async settled(): Promise<void> {
    await this.active?.task.catch(() => {}); await this.assessments.settled(); await this.drainProvider(); await this.local.catch(() => {});
  }
  /** Synchronous editor notification closes admission even while a write/marker
   * check is pending. The bounded asynchronous audit records invalidation later. */
  sourceChanged(sessionId: string, text: string | undefined): void {
    this.sourceRevision++;
    const active = this.active;
    if (!active || active.draft.action.source.sessionId !== sessionId) return;
    try { if (text === undefined || readLesson(text, active.draft.action.source).inputHash !== active.draft.action.inputHash) this.cancel(); }
    catch { this.cancel(); }
  }
  private serialize<T>(operation: () => Promise<T>): Promise<T> {
    const task = this.local.then(operation); this.local = task.catch(() => {}); return task;
  }
  private async sourceStatus(action: NativeAssessmentAction): Promise<'current' | 'edited_after_submission' | 'incorrect_source'> {
    const text = await this.source(action);
    if (text === undefined) return 'incorrect_source';
    try { return readLesson(text, action.source).inputHash === action.inputHash ? 'current' : 'edited_after_submission'; }
    catch { return 'incorrect_source'; }
  }
  async checkpoint(snapshot: Snapshot): Promise<void> {
    this.guard();
    const action = await this.store.action(snapshot.sessionId, snapshot.submissionId);
    if (!action || !this.active || this.active.cancelled || hash(action) !== hash(this.active.draft.action) ||
        action.inputHash !== assessmentInputHash(snapshot) || await this.sourceStatus(action) !== 'current') throw new Error('assessment_capture_changed');
    this.guard(); if (this.active.cancelled) throw new Error('assessment_cancelled');
  }
  submit(draft: AssessmentDraft): Promise<AssessmentAttemptView | undefined> {
    if (this.active) return hash(draft) === hash(this.active.draft) ? this.active.task : Promise.reject(new Error('assessment_operation_in_progress'));
    const stable = structuredClone(draft);
    const operation = { draft: stable, cancelled: false, task: Promise.resolve(undefined as AssessmentAttemptView | undefined) };
    this.active = operation;
    const guard = () => { this.guard(); if (operation.cancelled) throw new Error('assessment_cancelled'); };
    operation.task = Promise.resolve().then(async () => {
      guard(); await this.writable(); guard();
      const action = nativeAssessmentActionSchema.parse(stable.action), input = submissionForAction(action, stable.input);
      if (hash(input) !== hash(stable.input) || action.writerId !== this.assessments.ledger.writerId || action.ownerKey !== this.assessments.ledger.ownerKey)
        throw new Error('assessment_capture_record_refused');
      const existing = await this.store.action(action.source.sessionId, action.id); guard();
      if (existing) {
        if (hash(existing) !== hash(action)) throw new Error('assessment_capture_record_refused');
        return this.inspectAttempt(action); // No claim or send from a reopened receipt.
      }
      const choice = nativeAssessmentChoices(this.catalog, action.source.sessionId).find(choice => choice.id === action.competencyId);
      if (!choice?.conditions.some(condition => condition.contextKey === action.contextKey && condition.exerciseType === action.exerciseType))
        throw new Error('assessment_condition_required');
      if (await this.sourceStatus(action) !== 'current') throw new Error('assessment_capture_changed');
      guard(); await this.store.claim(action, guard); guard();
      const result = await this.assessments.start(input);
      await this.drainProvider();
      if (!this.stopped) await this.audit(action);
      return result;
    }).finally(async () => {
      try { await this.drainProvider(); } finally { if (this.active === operation) this.active = undefined; }
    });
    return operation.task;
  }
  private async inspectAttempt(action: NativeAssessmentAction): Promise<AssessmentAttemptView | undefined> {
    const view = await this.assessments.inspect(action.id);
    if (view) verifyNativeAssessmentLink(action, view.attempt.state); return view;
  }
  private async commit(change: NativeAssessmentChange): Promise<void> {
    const ledger = this.assessments.ledger, event = change.event;
    const existing = await ledger.getEvent(event.id);
    if (existing && hash(existing) !== hash(event)) throw new Error('assessment_evidence_conflict');
    if (!existing) {
      const result = await ledger.importFixture({ schemaVersion: 1, kind: 'evidence.fixture', snapshots: [], events: [event] });
      if (result.conflicts.length) throw new Error('assessment_evidence_conflict');
    }
    if (hash(await ledger.getEvent(event.id) ?? null) !== hash(event)) throw new Error('assessment_evidence_conflict');
  }
  private envelope(action: NativeAssessmentAction) {
    return { schemaVersion: 1, id: newId(), transactionId: newId(), writerId: this.assessments.ledger.writerId,
      recordedAt: new Date().toISOString(), domainId: action.source.domainId, sessionId: action.source.sessionId };
  }
  private async invalidation(action: NativeAssessmentAction, reason: 'edited_after_submission' | 'incorrect_source' | 'manual_correction'): Promise<void> {
    const view = await this.inspectAttempt(action); if (!view) return;
    const event = eventSchema.parse({ ...this.envelope(action), kind: 'response.invalidated', snapshotId: view.attempt.state.snapshot.id, reason });
    await this.writable(); this.guard();
    const saved = await this.store.claimChange({ version: 'native-assessment-change.v1', actionId: action.id, event }, () => this.guard());
    if (saved.event.kind !== 'response.invalidated' || saved.event.snapshotId !== view.attempt.state.snapshot.id ||
        saved.event.domainId !== action.source.domainId || saved.event.sessionId !== action.source.sessionId) throw new Error('assessment_change_refused');
    await this.commit(saved);
  }
  async audit(action: NativeAssessmentAction): Promise<void> {
    this.guard();
    return this.serialize(async () => {
      this.guard();
      const existing = await this.store.change(action.id, 'Invalidation');
      const status = await this.sourceStatus(action);
      if (existing || status !== 'current') await this.invalidation(action, status === 'current' ? 'manual_correction' : status);
    });
  }
  async auditSession(sessionId: string): Promise<void> {
    this.guard();
    for (const action of await this.store.list(sessionId)) await this.audit(action);
  }
  async exclude(action: NativeAssessmentAction): Promise<void> {
    this.guard(); return this.serialize(() => this.invalidation(action, 'manual_correction'));
  }
  /** Finish only saved local evidence. Even a prepared or uncertain request
   * stays unsent. Original owner checks remain in AssessmentService.recover. */
  async recover(action: NativeAssessmentAction): Promise<AssessmentAttemptView> {
    this.guard(); await this.writable(); this.guard();
    const before = await this.inspectAttempt(action); if (!before) throw new Error('assessment_attempt_missing');
    const result = await this.assessments.recover(action.id); await this.audit(action);
    const correction = await this.store.change(action.id, 'Correction');
    if (correction) await this.finishCorrection(action, correction);
    return result;
  }
  private async correctionPair(original: NativeAssessmentAction, replacement: NativeAssessmentAction) {
    if (original.id === replacement.id || original.source.sessionId !== replacement.source.sessionId ||
        original.source.turnId !== replacement.source.turnId || original.source.exerciseId !== replacement.source.exerciseId ||
        original.competencyId !== replacement.competencyId ||
        original.exerciseType !== replacement.exerciseType) throw new Error('assessment_correction_target_refused');
    const a = await this.inspectAttempt(original), b = await this.inspectAttempt(replacement);
    if (!a?.evidenceCommitted || !b?.evidenceCommitted || a.attempt.state.status !== 'validated' || b.attempt.state.status !== 'validated')
      throw new Error('assessment_completed_correction_required');
    if (b.attempt.state.snapshot.submittedAt < a.attempt.state.snapshot.submittedAt) throw new Error('assessment_correction_target_refused');
    return { original: a, replacement: b };
  }
  private async finishCorrection(original: NativeAssessmentAction, saved: NativeAssessmentChange): Promise<void> {
    if (saved.event.kind !== 'assessment.superseded' || saved.event.originalEventId !== original.id ||
        saved.event.domainId !== original.source.domainId || saved.event.sessionId !== original.source.sessionId) throw new Error('assessment_change_refused');
    const replacement = await this.store.action(original.source.sessionId, saved.event.replacementEventId);
    if (!replacement) throw new Error('assessment_change_refused');
    await this.correctionPair(original, replacement);
    // A correction is immutable once claimed. Recovery commits its exact event,
    // even if a later edit has separately invalidated the replacement snapshot.
    await this.writable(); this.guard(); await this.commit(saved);
  }
  async correct(original: NativeAssessmentAction, replacement: NativeAssessmentAction, reason: string): Promise<void> {
    this.guard();
    await this.audit(original); await this.audit(replacement);
    return this.serialize(async () => {
      const pair = await this.correctionPair(original, replacement);
      const existing = await this.store.change(original.id, 'Correction');
      if (existing) {
        if (existing.event.kind !== 'assessment.superseded' || existing.event.replacementEventId !== replacement.id) throw new Error('assessment_correction_already_claimed');
        await this.finishCorrection(original, existing); return;
      }
      const window = await this.assessments.ledger.assessmentWindow(original.competencyId, this.catalog, 64);
      const a = window.projection.observations.find(event => event.eventId === original.id);
      const b = window.projection.observations.find(event => event.eventId === replacement.id);
      if (!a || !b || !['effective', 'invalidated'].includes(a.status) || b.status !== 'effective' ||
          window.events.some(event => event.kind === 'assessment.superseded' &&
            (event.originalEventId === original.id || event.replacementEventId === replacement.id)) ||
          await this.sourceStatus(replacement) !== 'current') throw new Error('assessment_correction_target_refused');
      const event = eventSchema.parse({ ...this.envelope(original), kind: 'assessment.superseded',
        originalEventId: pair.original.attempt.state.attemptId, replacementEventId: pair.replacement.attempt.state.attemptId, reason: reason.trim() });
      await this.writable(); this.guard();
      const saved = await this.store.claimChange({ version: 'native-assessment-change.v1', actionId: original.id, event }, () => this.guard());
      if (saved.event.kind !== 'assessment.superseded' || saved.event.replacementEventId !== replacement.id) throw new Error('assessment_correction_already_claimed');
      await this.finishCorrection(original, saved);
    });
  }
  async progress(action: NativeAssessmentAction) {
    this.guard(); const preferences = structuredClone(this.preferences()), revision = hash(preferences), sourceRevision = this.sourceRevision;
    const window = await this.assessments.ledger.assessmentWindow(action.competencyId, this.catalog);
    // Audit only the bounded dependency closure, across its sessions. No whole-
    // vault scan. Missing native receipts cannot supply a source-verified view.
    for (const observation of window.projection.observations.filter(row => row.competencyId === action.competencyId)) {
      const attempt = await this.assessments.store.load(observation.eventId);
      if (attempt?.state.provider.origin !== 'native') continue;
      const receipt = await this.store.action(observation.sessionId, observation.eventId);
      if (!receipt) throw new Error('assessment_capture_record_refused');
      verifyNativeAssessmentLink(receipt, attempt.state); await this.audit(receipt);
      const correction = await this.store.change(receipt.id, 'Correction');
      if (correction && !await this.assessments.ledger.getEvent(correction.event.id)) throw new Error('assessment_correction_recovery_required');
    }
    const choice = nativeAssessmentChoices(this.catalog, action.source.sessionId).find(row => row.id === action.competencyId);
    if (!choice) throw new Error('assessment_policy_target_refused');
    const audited = await this.assessments.ledger.assessmentWindow(action.competencyId, this.catalog);
    if (hash(audited.coverage.includedEventIds) !== hash(window.coverage.includedEventIds)) throw new Error('mastery_evidence_changed_during_read');
    const result = await this.mastery.querySpaced(action.competencyId, configuredMasteryPolicy(choice.policy, preferences));
    this.guard(); if (hash(this.preferences()) !== revision) throw new Error('assessment_rules_changed');
    if (this.sourceRevision !== sourceRevision || result.evidenceRevision !== audited.projection.revision ||
        hash(result.coverage) !== hash(audited.coverage)) throw new Error('mastery_evidence_changed_during_read');
    return result;
  }
  async inspect(action: NativeAssessmentAction) {
    this.guard(); await this.audit(action);
    const view = await this.inspectAttempt(action);
    const correction = await this.store.change(action.id, 'Correction');
    const committed = correction && await this.assessments.ledger.getEvent(correction.event.id);
    return { action, view, excluded: !!await this.store.change(action.id, 'Invalidation'),
      supersededBy: committed?.kind === 'assessment.superseded' ? committed.replacementEventId : null,
      correctionPending: !!correction && !committed };
  }
}
