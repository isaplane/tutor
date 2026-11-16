import { CatalogRepository, entityFromNote, updateOwned } from './catalog';
import { bytes, hash, newId } from './canonical';
import { insertContinuation, lessonBody, readLesson } from './lesson-note';
import type { LessonIdentity } from './lesson-note';
import { hasDialogReply } from './dialog-note';
import { LESSON_LIMITS, lessonStateSchema } from './lesson-state';
import type { LessonState, LoadedLesson } from './lesson-state';
import { eventSchema, snapshotHash, snapshotSchema } from './schemas';
import type { LearningEvent, Session } from './schemas';
import { EvidenceLedger } from '../storage/ledger';
import { LessonStore } from '../storage/lessons';
import type { ModelProvider, TutorRequest } from '../providers/interface';
import { mockQuestion, MockProvider } from '../providers/mock';
import { buildTutorContext } from './tutor-context';
import type { ContextSelection, RecentTurn } from './tutor-context';
import { parseTutorOutput } from './tutor-output';
import { LESSON_STARTERS } from '../domain-packs/lesson-starters';
import { buildSubscriptionContext } from './subscription-context';
import { SubscriptionLessonFailure } from './subscription-lesson';
import type { SubscriptionLessonProvider, SubscriptionLessonRun } from './subscription-lesson';

/** Bounded explicit-submit dialogs; legacy mock lessons remain supported. */
export class LessonService {
  private tails = new Map<string, Promise<unknown>>();
  private controllers = new Map<string, AbortController>();
  private directOperations = new Set<string>();
  private stopped = false;
  private cancelled = new Set<string>();
  private observed = new Map<string, LessonState>();
  private edited = new Map<string, Set<string>>();
  private observedInputs = new Map<string, Map<string, { identity: LessonIdentity; inputHash: string }>>();
  private audits = new Map<string, Promise<void>>();
  private auditTexts = new Map<string, string>();
  constructor(readonly store: LessonStore, readonly ledger: EvidenceLedger, readonly notes: CatalogRepository,
    private provider: ModelProvider = new MockProvider(), private progress: (text: string) => void = () => {},
    private gpt?: ModelProvider, private subscription?: SubscriptionLessonProvider) {
    if (provider.id !== 'mock' || provider.processing !== 'mock') throw new Error('Phase 2 accepts only the local mock');
  }
  private providerFor(s: LessonState): ModelProvider {
    if (s.schemaVersion === 1) return this.provider;
    if (s.schemaVersion === 3) throw new Error('Direct subscription lessons require their bound transport; no fallback');
    if (!this.gpt || this.gpt.id !== 'codex' || this.gpt.processing !== 'cloud') throw new Error('GPT provider unavailable; no fallback');
    this.gpt.assertReady?.(s.provider.modelId);
    return this.gpt;
  }
  private serial<T>(id: string, op: () => Promise<T>): Promise<T> {
    if (this.stopped) return Promise.reject(new Error('Lesson service stopped'));
    const task = (this.tails.get(id) ?? Promise.resolve()).then(op);
    this.tails.set(id, task);
    void task.finally(() => { if (this.tails.get(id) === task) this.tails.delete(id); }).catch(() => {});
    return task;
  }
  async settled(): Promise<void> { await Promise.allSettled([...this.tails.values()]); }
  stop(): void { this.stopped = true; for (const controller of this.controllers.values()) controller.abort(); }
  cancel(id: string): void { if (this.tails.has(id)) this.cancelled.add(id); this.controllers.get(id)?.abort(); }
  cancelSubscription(): void {
    for (const id of this.directOperations) this.cancel(id);
  }
  private event(s: LessonState, content: Record<string, unknown>): LearningEvent {
    return eventSchema.parse({ schemaVersion: 1, id: newId(), transactionId: newId(), writerId: this.ledger.writerId,
      recordedAt: new Date().toISOString(), sessionId: s.sessionId, domainId: s.domainId, ...content });
  }
  private messages(pack: string, exerciseText: string, responseText: string, turn?: number): TutorRequest['messages'] {
    const messages: TutorRequest['messages'] = [{ role: 'system', content: pack },
      { role: 'user', content: JSON.stringify(turn ? [exerciseText, responseText, turn] : [exerciseText, responseText]) }];
    if (bytes(JSON.stringify(messages)) > LESSON_LIMITS.requestBytes) throw new Error('Exercise/answer exceeds the provisional 16 KiB request budget; no truncation');
    return messages;
  }
  private async save(loaded: LoadedLesson, changes: Partial<LessonState>, beforeWrite?: () => void): Promise<LoadedLesson> {
    if (loaded.state.revision >= LESSON_LIMITS.revisions - 2 && changes.status !== 'completed')
      throw new Error('Lesson revision limit reached; complete this lesson and start another');
    const merged = { ...loaded.state, ...changes, revision: loaded.state.revision + 1,
      previous: loaded.digest, recordedAt: new Date().toISOString() };
    if ('output' in merged && changes.attemptCount !== undefined && changes.attemptCount !== loaded.state.attemptCount) delete merged.output;
    const next = await this.store.append(lessonStateSchema.parse(merged), loaded, beforeWrite);
    this.remember(next.state); return next;
  }
  private remember(state: LessonState): void {
    this.observed.delete(state.sessionId); this.observed.set(state.sessionId, state);
    if (state.attempt) {
      const inputs = this.observedInputs.get(state.sessionId) ?? new Map();
      inputs.set(state.attempt.snapshot.id, { identity: { sessionId: state.sessionId, domainId: state.domainId,
        turnId: state.turnId, exerciseId: state.exerciseId, ...(state.dialog ? { dialog: { turn: state.dialog.turn } } : {}) }, inputHash: state.attempt.inputHash });
      this.observedInputs.set(state.sessionId, inputs);
    }
    while (this.observed.size > 16) {
      const evicted = this.observed.keys().next().value!; this.observed.delete(evicted); this.observedInputs.delete(evicted);
    }
  }
  private async required(id: string): Promise<LoadedLesson> {
    const loaded = await this.store.load(id);
    if (!loaded) throw new Error('This session is not a managed lesson; start a lesson first');
    this.remember(loaded.state);
    return loaded;
  }
  async start(session: Session, pack: 'statistics' | 'language', format: 'dialog' | 'legacy' = 'dialog',
    gpt?: { modelId: string; selection: ContextSelection } | { provider: 'subscription'; selection: ContextSelection },
    beforeWrite: () => void = () => {}): Promise<string> {
    return this.serial(session.id, async () => {
      if (await this.store.load(session.id)) throw new Error('Lesson already exists');
      const direct = gpt && 'provider' in gpt ? this.subscription?.identity(session.id) : undefined;
      if (gpt && 'provider' in gpt && !direct) throw new Error('ChatGPT tutoring is blocked; no fallback');
      const state: LessonState = { ...(direct ? { schemaVersion: 3 as const, kind: 'tutor.lesson' as const,
        provider: direct, selection: gpt!.selection } : gpt && 'modelId' in gpt ? { schemaVersion: 2 as const, kind: 'tutor.lesson' as const,
        provider: { id: 'codex' as const, modelId: gpt.modelId, cliVersion: '0.162.1' as const }, selection: gpt.selection } : { schemaVersion: 1 as const, kind: 'mock.lesson' as const }),
        sessionId: session.id, domainId: session.domainId,
        turnId: newId(), exerciseId: newId(), pack, recordedAt: new Date().toISOString(),
        revision: 0, previous: null, status: 'active', attemptCount: 0, ...(format === 'dialog' ? { dialog: { turn: 1 } } : {}) };
      if (state.schemaVersion !== 3) this.providerFor(state);
      // An interrupted note creation fails closed; its lesson record is retained.
      const run = state.schemaVersion === 3 ? this.subscription!.open(session.id, state.provider, new AbortController().signal) : undefined;
      try {
        await this.store.append(state, undefined, () => { if (this.stopped) throw new Error('Lesson service stopped'); beforeWrite(); run?.assertActive(); });
        run?.assertActive();
        const body = lessonBody(state, LESSON_STARTERS[pack]);
        return await this.notes.create(session, gpt ? body.replace('# Mock lesson', '# Lesson')
          .replace('Local scripted practice; no grading or mastery.', 'GPT subscription tutoring; no grading or mastery.')
          .replace('Submit mock lesson answer', 'Submit lesson answer') : body);
      } finally { run?.close(); }
    });
  }
  private path(s: LessonState): string {
    const path = this.notes.index.path(s.sessionId);
    if (!path) throw new Error('Lesson note missing or copied ID; draft retained');
    return path;
  }
  async reopen(id: string): Promise<string> {
    return this.serial(id, async () => {
      const loaded = await this.required(id);
      const path = this.path(loaded.state);
      await this.synchronize(loaded.state);
      return path;
    });
  }
  private async commit(s: LessonState): Promise<void> {
    // Recover pending evidence before an idempotent retry; avoid generating duplicate commits.
    await this.ledger.recover();
    const a = s.attempt;
    const savedSnapshot = a ? await this.ledger.getSnapshot(a.snapshot.id) : undefined;
    if (a && savedSnapshot && hash(savedSnapshot) !== hash(a.snapshot)) throw new Error('Snapshot changed; read-only');
    const savedSubmission = a ? await this.ledger.getEvent(a.submittedEvent.id) : undefined;
    if (a && savedSubmission && hash(savedSubmission) !== hash(a.submittedEvent)) throw new Error('Submission changed; read-only');
    if (a && (!savedSnapshot || !savedSubmission)) {
      const result = await this.ledger.importFixture({ schemaVersion: 1, kind: 'evidence.fixture',
        snapshots: [a.snapshot], events: [a.submittedEvent] });
      if (result.conflicts.length || !await this.ledger.getSnapshot(a.snapshot.id)) throw new Error('Submission evidence conflict; draft retained');
    }
    // Stable event IDs/content make recovery idempotent (the ledger handles transaction journals).
    const events: LearningEvent[] = [];
    for (const event of [a?.invalidationEvent, s.lifecycleEvent, ...(s.invalidations ?? [])]) if (event) {
      const saved = await this.ledger.getEvent(event.id);
      if (saved && hash(saved) !== hash(event)) throw new Error('Lesson event conflict');
      if (!saved) events.push(event);
    }
    if (events.length) {
      const result = await this.ledger.importFixture({ schemaVersion: 1, kind: 'evidence.fixture', snapshots: [], events });
      if (result.conflicts.length) throw new Error('Lesson lifecycle/invalidation conflict');
    }
  }
  private async synchronize(s: LessonState): Promise<void> {
    await this.commit(s);
    const path = this.path(s);
    let result = '';
    await this.notes.io.process(path, text => {
      const entity = entityFromNote(text);
      if (entity?.kind !== 'session' || entity.id !== s.sessionId || entity.domainId !== s.domainId) throw new Error('Session identity changed');
      const { endedAt: _oldEnd, ...base } = entity; void _oldEnd;
      result = updateOwned(text, { ...base, status: s.status, updatedAt: s.recordedAt,
        ...(s.status === 'completed' ? { endedAt: s.recordedAt } : {}) });
      return result;
    });
    this.notes.index.update(path, result);
  }
  /** Caller supplies an immediate editor capture when invoked from Obsidian. */
  async submit(id: string, source?: string, newAttempt = false): Promise<void> {
    this.cancelled.delete(id);
    return this.serial(id, async () => {
      let loaded = await this.required(id), s = loaded.state;
      if (s.status !== 'active') throw new Error('Resume this lesson before submitting');
      const text = source ?? await this.notes.io.read(this.path(s));
      let input = readLesson(text, s), advancing = false;
      await this.commit(s);
      loaded = await this.invalidate(loaded, input.inputHash); s = loaded.state;
      loaded = await this.auditDialog(loaded, text); s = loaded.state;
      if (s.dialog && s.attempt?.status === 'inserted') {
        const next = s.dialog.next;
        if (!next) { this.progress('This answer was already submitted. Complete this lesson or start another.'); return; }
        const nextState = { ...s, turnId: next.turnId, exerciseId: next.exerciseId, dialog: { turn: next.turn } };
        let nextInput;
        try { nextInput = readLesson(text, nextState); }
        catch {
          this.progress(`This answer was already submitted. Open the latest lesson note to continue under You ${next.turn}.`); return;
        }
        if (!nextInput.responseText.trim()) { this.progress(`This answer was already submitted. Write your next response under You ${next.turn}.`); return; }
        s = nextState; input = nextInput; advancing = true;
      }
      if (s.schemaVersion === 1) this.messages(s.pack, input.exerciseText, input.responseText, s.dialog?.turn);
      if (!input.responseText.trim()) throw new Error(s.dialog ? `Write your response below You ${s.dialog.turn} before submitting` : 'Write an answer between the markers before submitting');
      if (s.attempt && !newAttempt && !advancing) {
        if (s.attempt.inputHash !== input.inputHash || s.attempt.invalidationEvent)
          throw new Error(`Answer changed. Use Submit as new ${s.schemaVersion !== 1 ? '' : 'mock '}attempt to preserve the earlier submission`);
        if (s.schemaVersion !== 1 && !['ready', 'conflict', 'inserted'].includes(s.attempt.status))
          throw new Error('GPT delivery may be uncertain. Inspect the saved draft; Submit as new attempt explicitly to send again.');
        await this.continue(loaded); return;
      }
      if (s.dialog && newAttempt && hasDialogReply(text, s.dialog.turn))
        throw new Error('A tutor reply is already saved for this response. Resume its recovery before starting another response.');
      // A validated reply may conflict with an edited target before insertion.
      // Its unused follow-up belongs to that old attempt, not a new request.
      if (s.schemaVersion === 3 && s.dialog && newAttempt && !advancing) s = { ...s, dialog: { turn: s.dialog.turn } };
      if (s.attemptCount >= LESSON_LIMITS.attempts) throw new Error('Eight-attempt limit reached; complete this lesson and start another');
      if (s.revision > LESSON_LIMITS.revisions - 25) throw new Error('Lesson revision budget nearly full; complete and start another');
      const now = new Date().toISOString();
      const content = { schemaVersion: 1, kind: 'snapshot', id: newId(), createdAt: now, updatedAt: now,
        sessionId: id, turnId: s.turnId, exerciseId: s.exerciseId, submissionId: newId(), submittedAt: now,
        exerciseText: input.exerciseText, responseText: input.responseText, assistance: 'independent', contextKey: `${s.schemaVersion === 3 ? 'subscription' : s.schemaVersion === 2 ? 'gpt' : 'mock'}.${s.pack}.v1`,
        ...(s.attempt && !advancing ? { previousSnapshotId: s.attempt.snapshot.id } : {}) };
      const snapshot = snapshotSchema.parse({ ...content, contentHash: snapshotHash(content) });
      const controller = new AbortController();
      let run: SubscriptionLessonRun | undefined;
      const guard = () => {
        if (this.stopped || this.cancelled.has(id) || controller.signal.aborted) throw new SubscriptionLessonFailure('subscription_cancelled');
        run?.assertActive();
      };
      try {
        if (s.schemaVersion === 3) {
          if (!this.subscription) throw new Error('ChatGPT tutoring is blocked; no fallback');
          this.directOperations.add(id); this.controllers.set(id, controller); guard(); run = this.subscription.open(id, s.provider, controller.signal);
        } else this.providerFor(s);
        const request = s.schemaVersion === 3 ? await buildSubscriptionContext(snapshot, s.domainId, s.selection, s.provider, this.notes, await this.recent(s)) :
          s.schemaVersion === 2 ? await buildTutorContext(snapshot, s.domainId, s.selection, this.notes, await this.recent(s)) : undefined;
        const submittedEvent = this.event(s, { kind: 'response.submitted', snapshotId: snapshot.id });
        loaded = await this.save(loaded, { turnId: s.turnId, exerciseId: s.exerciseId, ...(s.dialog ? { dialog: s.dialog } : {}),
          ...(request ? { request } : {}),
          attemptCount: s.attemptCount + 1, attempt: { snapshot, submittedEvent,
          inputHash: input.inputHash, status: 'pending', draft: '' } }, s.schemaVersion === 3 ? guard : undefined);
        await this.continue(loaded, run ? { controller, run } : undefined);
      } finally {
        run?.close(); if (this.controllers.get(id) === controller) this.controllers.delete(id); this.directOperations.delete(id);
      }
    });
  }
  private async recent(s: LessonState): Promise<RecentTurn[]> {
    const turns = new Map<string, RecentTurn>();
    for (const { state } of await this.store.history(s.sessionId)) {
      const a = state.attempt;
      if (a?.status === 'inserted' && !a.invalidationEvent && !(s.invalidations ?? []).some(e => e.kind === 'response.invalidated' && e.snapshotId === a.snapshot.id))
        turns.set(a.snapshot.id, { id: a.snapshot.id, question: a.snapshot.exerciseText, answer: a.snapshot.responseText, reply: a.draft });
      else if (a?.invalidationEvent) turns.delete(a.snapshot.id);
    }
    return [...turns.values()].slice(-2);
  }
  private async invalidate(loaded: LoadedLesson, inputHash: string): Promise<LoadedLesson> {
    const a = loaded.state.attempt;
    if (a && a.inputHash !== inputHash && !a.invalidationEvent) {
      loaded = await this.save(loaded, { attempt: { ...a, invalidationEvent: this.event(loaded.state,
        { kind: 'response.invalidated', snapshotId: a.snapshot.id, reason: 'edited_after_submission' }) } });
      await this.commit(loaded.state);
    }
    return loaded;
  }
  private async auditDialog(loaded: LoadedLesson, text: string): Promise<LoadedLesson> {
    if (!loaded.state.dialog) return loaded;
    const attempts = new Map<string, LessonState>();
    for (const revision of await this.store.history(loaded.state.sessionId)) if (revision.state.attempt) {
      attempts.set(revision.state.attempt.snapshot.id, revision.state); this.remember(revision.state);
    }
    const invalidations = [...(loaded.state.invalidations ?? [])];
    for (const previous of attempts.values()) {
      const a = previous.attempt!;
      if (a.snapshot.id === loaded.state.attempt?.snapshot.id || a.invalidationEvent ||
        invalidations.some(e => e.kind === 'response.invalidated' && e.snapshotId === a.snapshot.id)) continue;
      let changed = true;
      try { changed = !!this.edited.get(loaded.state.sessionId)?.has(a.snapshot.id) || readLesson(text, previous).inputHash !== a.inputHash; }
      catch { /* A removed submitted region is no longer applicable. */ }
      if (changed) invalidations.push(this.event(loaded.state, { kind: 'response.invalidated', snapshotId: a.snapshot.id, reason: 'edited_after_submission' }));
    }
    if (invalidations.length !== (loaded.state.invalidations?.length ?? 0)) {
      loaded = await this.save(loaded, { invalidations }); await this.commit(loaded.state);
    }
    return loaded;
  }
  async audit(id: string, text?: string): Promise<void> {
    if (text !== undefined) for (const [snapshotId, input] of this.observedInputs.get(id) ?? []) {
      try {
        if (readLesson(text, input.identity).inputHash !== input.inputHash) {
          const edited = this.edited.get(id) ?? new Set(); edited.add(snapshotId); this.edited.set(id, edited);
        }
      } catch { /* Malformed regions are preserved and reported on explicit operations. */ }
    }
    if (text !== undefined && bytes(text) <= 256 * 1024) this.auditTexts.set(id, text);
    const pending = this.audits.get(id); if (pending) return pending;
    const task = this.serial(id, async () => {
      do {
        const latest = this.auditTexts.get(id); this.auditTexts.delete(id);
        const loaded = await this.store.load(id);
        if (loaded?.state.attempt) {
          const text = latest ?? await this.notes.io.read(this.path(loaded.state));
          const input = readLesson(text, loaded.state);
          let updated = await this.invalidate(loaded, this.edited.get(id)?.has(loaded.state.attempt.snapshot.id) ? '0'.repeat(64) : input.inputHash);
          updated = await this.auditDialog(updated, text);
          if (updated.state.attempt?.invalidationEvent) await this.commit(updated.state);
          this.edited.delete(id);
        }
      } while (this.auditTexts.has(id));
    });
    this.audits.set(id, task);
    try { await task; } finally { this.audits.delete(id); this.auditTexts.delete(id); }
  }
  private async continue(initial: LoadedLesson, direct?: { controller: AbortController; run: SubscriptionLessonRun }): Promise<void> {
    let loaded = initial;
    let a = loaded.state.attempt;
    if (!a || a.status === 'inserted') {
      await this.commit(loaded.state);
      this.progress(a ? `This answer was already submitted.${loaded.state.dialog?.next ? ` Write your next response under You ${loaded.state.dialog.next.turn}.` : ''}` : 'Ready for your answer.');
      return;
    }
    if (a.invalidationEvent) throw new Error('Submitted answer was edited; use a new attempt. Draft retained');
    if (loaded.state.revision > LESSON_LIMITS.revisions - 24) throw new Error('Lesson revision budget nearly full; complete or start another lesson');
    const controller = direct?.controller ?? new AbortController(); this.controllers.set(loaded.state.sessionId, controller);
    if (loaded.state.schemaVersion === 3) this.directOperations.add(loaded.state.sessionId);
    const active = () => {
      if (this.stopped || controller.signal.aborted || this.cancelled.has(loaded.state.sessionId)) throw new SubscriptionLessonFailure('subscription_cancelled');
      direct?.run.assertActive();
    };
    const writeGuard = loaded.state.schemaVersion === 3 ? active : undefined;
    try {
      this.progress('Tutor is thinking…');
      if (this.stopped || this.cancelled.has(loaded.state.sessionId)) controller.abort();
      await this.commit(loaded.state);
      if (!['ready', 'conflict'].includes(a.status) || !a.draft) {
        if (loaded.state.schemaVersion === 3 && !direct) throw new SubscriptionLessonFailure('subscription_explicit_attempt_required');
        const provider = loaded.state.schemaVersion === 3 ? undefined : this.providerFor(loaded.state);
        a = { ...a, status: 'streaming', draft: '' }; delete a.error;
        loaded = await this.save(loaded, { attempt: a }, writeGuard);
        let complete = false, persistedBytes = 0;
        if (loaded.state.schemaVersion === 3) {
          active();
          const request = loaded.state.request!.request;
          // A transport timeout may reject while a filesystem write is pending.
          // Drain that writer before reloading/recovering its durable intent.
          let checkpoint = Promise.resolve();
          try {
            const result = await direct!.run.respond(request, (delta, owned) => {
              checkpoint = (async () => {
                const guard = () => { active(); if (owned.aborted) throw new SubscriptionLessonFailure('subscription_cancelled'); };
                guard();
                const draft = a!.draft + delta;
                if (bytes(draft) > LESSON_LIMITS.draftBytes) throw new SubscriptionLessonFailure('subscription_draft_bounds');
                a = { ...a!, draft };
                if (bytes(draft) - persistedBytes >= 1024) { loaded = await this.save(loaded, { attempt: a }, guard); persistedBytes = bytes(draft); }
                guard(); this.progress('Tutor is replying…');
              })();
              return checkpoint;
            });
            active();
            if (result.requestHash !== request.requestHash || result.text !== a.draft) throw new SubscriptionLessonFailure('subscription_response_binding_refused');
            complete = true;
          } catch (error) {
            if (error instanceof SubscriptionLessonFailure && bytes(error.draft) >= bytes(a.draft) && bytes(error.draft) <= LESSON_LIMITS.draftBytes)
              a = { ...a, draft: error.draft };
            throw error;
          } finally { await checkpoint.catch(() => {}); }
        } else {
          const gpt = loaded.state.schemaVersion === 2 ? loaded.state : undefined;
          const messages = gpt ? gpt.request!.messages : this.messages(loaded.state.pack, a.snapshot.exerciseText, a.snapshot.responseText, loaded.state.dialog?.turn);
          const request: TutorRequest = { requestId: a.snapshot.submissionId, modelId: gpt ? gpt.provider.modelId : 'scripted.v1', messages,
            context: { inputHash: hash(messages), sourceIds: gpt ? gpt.request!.manifest.sources.map(s => s.id) : [], characterBudget: LESSON_LIMITS.requestBytes } };
          for await (const event of provider!.stream(request, controller.signal)) {
            if (controller.signal.aborted || this.stopped) break;
            if (event.type === 'error') throw new Error(`Provider error: ${event.code}`);
            if (event.type === 'complete') { if (event.reason !== 'stop') throw new Error('Incomplete provider output'); complete = true; break; }
            const draft: string = a.draft + event.text;
            if (bytes(draft) > LESSON_LIMITS.draftBytes) throw new Error('Draft exceeds 8 KiB; last bounded partial retained');
            a = { ...a, draft };
            if (!gpt || bytes(draft) - persistedBytes >= 1024) { loaded = await this.save(loaded, { attempt: a }); persistedBytes = bytes(draft); }
            this.progress('Tutor is replying…');
          }
        }
        if (controller.signal.aborted || this.stopped) {
          loaded = await this.save(loaded, { attempt: { ...a, status: 'cancelled', error: 'Cancelled; partial output is incomplete' } });
          this.progress(loaded.state.schemaVersion !== 1 ? 'GPT cancelled. Incomplete draft retained; inspect it and explicitly Submit as new attempt to send again.' :
            'Mock cancelled. Incomplete draft retained; Resume explicitly to retry.'); return;
        }
        if (!complete || !a.draft) throw new Error('Provider stream ended without a complete response');
        if (loaded.state.schemaVersion !== 1 && loaded.state.attempt?.draft !== a.draft) loaded = await this.save(loaded, { attempt: a }, writeGuard);
        const output = loaded.state.schemaVersion !== 1 ? parseTutorOutput(a.draft) : undefined;
        a = { ...a, status: 'ready', ...(output ? { draft: output.replyMarkdown } : {}) };
        const s = loaded.state;
        const nextQuestion = output ? output.nextQuestion : s.dialog ? mockQuestion(s.pack, Math.min(LESSON_LIMITS.attempts, s.dialog.turn + 1)) : null;
        const dialog = s.dialog && !s.dialog.next && nextQuestion && s.attemptCount < LESSON_LIMITS.attempts && s.dialog.turn < LESSON_LIMITS.attempts ?
          { ...s.dialog, next: { turnId: newId(), exerciseId: newId(), turn: s.dialog.turn + 1, exerciseText: nextQuestion } } : s.dialog;
        loaded = await this.save(loaded, { attempt: a, ...(dialog ? { dialog } : {}), ...(output ? { output } : {}) }, writeGuard);
      }
      // The callback re-reads the live buffer (or uses Vault.process for a closed note).
      const path = this.path(loaded.state);
      let result = '';
      await this.notes.io.process(path, text => {
        active();
        result = insertContinuation(text, loaded.state, a!.inputHash, a!.snapshot.submissionId, a!.draft); return result;
      });
      this.notes.index.update(path, result);
      await this.save(loaded, { attempt: { ...a, status: 'inserted' } }, writeGuard);
      this.progress(loaded.state.dialog?.next ? `Tutor reply saved. Write your next response under You ${loaded.state.dialog.next.turn}.` : 'Tutor reply saved. Pause or complete the lesson explicitly.');
    } catch (error) {
      this.progress(loaded.state.schemaVersion !== 1 ? 'Tutor reply interrupted. Inspect the retained draft before explicitly submitting a new attempt. Resume only recovers validated insertion.' :
        'Tutor reply interrupted. Any saved draft remains incomplete. Resume explicitly to retry.');
      // Reload after a write failure: a durable intent may already contain the next revision.
      const partial = a;
      loaded = await this.required(loaded.state.sessionId); a = loaded.state.attempt!;
      if (partial?.status === 'streaming' && partial.snapshot.id === a.snapshot.id && bytes(partial.draft) > bytes(a.draft) && bytes(partial.draft) <= LESSON_LIMITS.draftBytes)
        a = { ...a, draft: partial.draft };
      if (a.status === 'ready' || a.status === 'conflict') {
        try {
          const input = readLesson(await this.notes.io.read(this.path(loaded.state)), loaded.state);
          loaded = await this.invalidate(loaded, input.inputHash); a = loaded.state.attempt!;
        } catch { /* Missing/malformed targets remain recoverable conflicts. */ }
      }
      const cancelled = loaded.state.schemaVersion === 3 && (this.stopped || controller.signal.aborted || direct?.run.signal.aborted);
      const status = ['ready', 'conflict', 'inserted'].includes(a.status) ? 'conflict' : cancelled ? 'cancelled' : 'error';
      const failure = loaded.state.schemaVersion === 3 ? error instanceof SubscriptionLessonFailure ? error.code : 'subscription_lesson_failed' :
        error instanceof Error ? error.message.slice(0, 200) : 'Mock failure';
      // Recovery writes may finish after cancellation, but never promote output
      // or insert it. They preserve only this attempt's bounded draft/intent.
      await this.save(loaded, { attempt: { ...a, status, error: failure } });
      if (cancelled) return;
      if (loaded.state.schemaVersion === 3) throw new SubscriptionLessonFailure(failure);
      throw error;
    } finally { this.controllers.delete(loaded.state.sessionId); this.cancelled.delete(loaded.state.sessionId); this.directOperations.delete(loaded.state.sessionId); }
  }
  async resume(id: string): Promise<void> {
    this.cancelled.delete(id);
    return this.serial(id, async () => {
      let loaded = await this.required(id);
      if (loaded.state.status === 'completed') throw new Error('Lesson is completed; start another lesson');
      await this.commit(loaded.state);
      if (loaded.state.status !== 'active') loaded = await this.save(loaded, { status: 'active',
        lifecycleEvent: this.event(loaded.state, { kind: 'session.status_changed', status: 'active' }) });
      await this.synchronize(loaded.state);
      const text = await this.notes.io.read(this.path(loaded.state));
      const input = readLesson(text, loaded.state);
      loaded = await this.invalidate(loaded, input.inputHash);
      loaded = await this.auditDialog(loaded, text);
      if (loaded.state.schemaVersion !== 1 && loaded.state.attempt && !['ready', 'conflict', 'inserted'].includes(loaded.state.attempt.status))
        throw new Error('GPT delivery may be uncertain. Inspect the saved draft; Submit as new attempt explicitly to send again.');
      await this.continue(loaded);
    });
  }
  async lifecycle(id: string, status: 'paused' | 'completed'): Promise<void> {
    this.cancel(id);
    return this.serial(id, async () => {
      let loaded = await this.required(id);
      if (loaded.state.status === 'completed' && status !== 'completed') throw new Error('Completed lesson cannot be reopened');
      await this.commit(loaded.state);
      if (loaded.state.status !== status) loaded = await this.save(loaded, { status,
        lifecycleEvent: this.event(loaded.state, { kind: 'session.status_changed', status }) });
      await this.synchronize(loaded.state);
      this.progress(status === 'completed' ? 'Lesson completed. This is a lifecycle action, not assessment.' : 'Lesson paused. Resume explicitly when ready.');
    });
  }
}
