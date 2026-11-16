import { assertAuthActive, authFailure } from './subscription-http';
import { randomUUID } from 'node:crypto';
import { SubscriptionAuthFailure } from './subscription-oauth';
import { subscriptionFailureCode } from './subscription-session';
import type { OpenSubscriptionBrowser, SubscriptionRegistration, SubscriptionSessions } from './subscription-session';
import { SubscriptionLessons } from './subscription-lessons';
import { SubscriptionAssessments } from './subscription-assessments';
import { SubscriptionPlanning } from './subscription-planning';
import type { SubscriptionInferencePolicy } from './subscription-responses';
import { BLOCKED_SUBSCRIPTION_INFERENCE } from './subscription-responses';
import { nativeIdentityContextSchema, nativeIdentityReportSchema } from './subscription-identity';
import type { NativeIdentitySnapshot } from './subscription-identity';

export type SubscriptionSessionFactory = (signal: AbortSignal) => Promise<SubscriptionSessions>;
export type SubscriptionControlAction = 'load' | 'sign_in' | 'connect' | 'renew' | 'sign_out';
type Observation = { action: SubscriptionControlAction | 'disconnect' | 'select' | 'model'; outcome: 'passed' | 'cancelled' | 'failed'; code: string | null };

/** Native authentication controls only. Construction/status/load of the plugin
 * performs no credential read or network request. Local registration selection
 * and model selection are memory-only; no account is inferred after reload.
 * The lesson adapter has its own default-blocked inference policy. No bearer
 * credential is exposed, and authentication actions never send a model request. */
export class SubscriptionControls {
  #factory: SubscriptionSessionFactory;
  #browser: OpenSubscriptionBrowser;
  #sessions: SubscriptionSessions | undefined;
  #active: { action: SubscriptionControlAction; controller: AbortController; promise: Promise<void> } | undefined;
  #stopping: Promise<void> | undefined;
  #cleanupFailed = false;
  #rows: SubscriptionRegistration[] = [];
  #selected = '';
  #models: { slug: string; displayName: string }[] = [];
  #model = '';
  #connected = false;
  #error: string | null = null;
  #observations: Observation[] = [];
  #dropped = 0;
  #instance = randomUUID();
  #factoryStarts = 0;
  #identityCheck: { preparedAt: string; context: ReturnType<typeof nativeIdentityContextSchema.parse>; selected: string;
    rows: SubscriptionRegistration[]; before: NativeIdentitySnapshot; observationCount: number; dropped: number } | undefined;
  #lessons: { scope: string; provider: SubscriptionLessons } | undefined;
  #assessments: { scope: string; provider: SubscriptionAssessments } | undefined;
  #planning: { scope: string; provider: SubscriptionPlanning } | undefined;
  constructor(factory: SubscriptionSessionFactory, browser: OpenSubscriptionBrowser,
    private inferencePolicy: SubscriptionInferencePolicy = BLOCKED_SUBSCRIPTION_INFERENCE,
    private assessmentPolicy: SubscriptionInferencePolicy = BLOCKED_SUBSCRIPTION_INFERENCE,
    private planningPolicy: SubscriptionInferencePolicy = BLOCKED_SUBSCRIPTION_INFERENCE) { this.#factory = factory; this.#browser = browser; }
  forLessons(vaultScope: string): SubscriptionLessons {
    if (this.#lessons && this.#lessons.scope !== vaultScope) authFailure('oauth_lesson_binding_refused');
    if (!this.#lessons) this.#lessons = { scope: vaultScope, provider: new SubscriptionLessons(() => {
      this.available();
      if (!this.#sessions || !this.#connected || !this.#selected || !this.#model) authFailure('oauth_selected_model_required');
      return { sessions: this.#sessions, registration: this.#selected, model: this.#model };
    }, vaultScope, this.inferencePolicy) };
    return this.#lessons.provider;
  }
  reviewPersonalCreditsOff(): void {
    if (!this.#lessons) authFailure('oauth_lesson_binding_refused');
    this.#lessons.provider.reviewPersonalCreditsOff();
  }
  forAssessments(vaultScope: string): SubscriptionAssessments {
    if (this.#assessments && this.#assessments.scope !== vaultScope) authFailure('oauth_lesson_binding_refused');
    if (!this.#assessments) this.#assessments = { scope: vaultScope, provider: new SubscriptionAssessments(() => {
      this.available();
      if (!this.#sessions || !this.#connected || !this.#selected || !this.#model) authFailure('oauth_selected_model_required');
      return { sessions: this.#sessions, registration: this.#selected, model: this.#model, reviewed: this.#lessons?.provider.reviewed ?? false };
    }, vaultScope, this.assessmentPolicy) };
    return this.#assessments.provider;
  }
  cancelAssessments(): void { this.#assessments?.provider.invalidate(); }
  async assessmentsSettled(): Promise<void> { await this.#assessments?.provider.settled(); }
  forPlanning(vaultScope: string): SubscriptionPlanning {
    if (this.#planning && this.#planning.scope !== vaultScope) authFailure('oauth_planning_binding_refused');
    if (!this.#planning) this.#planning = { scope: vaultScope, provider: new SubscriptionPlanning(() => {
      this.available();
      if (!this.#sessions || !this.#connected || !this.#selected || !this.#model) authFailure('oauth_selected_model_required');
      return { sessions: this.#sessions, registration: this.#selected, model: this.#model, reviewed: this.#lessons?.provider.reviewed ?? false };
    }, vaultScope, this.planningPolicy) };
    return this.#planning.provider;
  }
  cancelPlanning(): void { this.#planning?.provider.invalidate(); }
  async planningSettled(): Promise<void> { await this.#planning?.provider.settled(); }
  status() {
    return { busy: this.#active?.action ?? (this.#stopping ? 'disconnect' as const : null), connected: this.#connected && this.#sessions?.connected === true,
      registrations: this.#rows.map(row => ({ ...row })), selected: this.#selected,
      models: this.#models.map(model => ({ ...model })), model: this.#model, error: this.#error,
      modelReadiness: this.#sessions?.modelReadiness(this.#selected, this.#model) ?? 'selection_required',
      cleanupFailed: this.#cleanupFailed, includedUseReviewed: this.#lessons?.provider.reviewed ?? false, inference: 'blocked' as const };
  }
  diagnostic() {
    const selected = this.#rows.find(row => row.id === this.#selected);
    return { instanceId: this.#instance, connection: this.status().connected ? 'connected' : 'disconnected', busy: this.status().busy,
      registrationCount: this.#rows.length, selectedStatus: selected?.status ?? null,
      accessReady: selected?.accessReady ?? null, refreshDue: selected?.refreshDue ?? null,
      remoteRevocation: selected?.remoteRevocation ?? null, visibleModelCount: this.#models.length,
      modelSelected: !!this.#model, cleanupFailed: this.#cleanupFailed, lastFailure: this.#error,
      observations: this.#observations.map(row => ({ ...row })), droppedObservations: this.#dropped,
      modelRequests: this.#sessions?.modelRequests ?? 0, inference: 'blocked' as const,
      evidence: 'Current plugin instance only. Native inference remains gated; authentication actions send no model requests. Counts/statuses do not attest prior reloads, renewal, account identity or remote cancellation.' };
  }
  /** The unload check reads memory only; the ordinary auth report stays stable. */
  lifecycleSnapshot() {
    return { instanceId: this.#instance, busy: this.status().busy, connected: this.status().connected,
      selected: !!this.#selected, modelSelected: !!this.#model, factoryStarts: this.#factoryStarts,
      cleanupFailed: this.#cleanupFailed, lastFailure: this.#error,
      observations: this.#observations.map(row => ({ ...row })), droppedObservations: this.#dropped,
      modelRequests: this.#sessions?.modelRequests ?? 0,
      ...(this.#sessions?.consentLifecycle() ?? { waitingForCallback: false, listenersOpened: 0, listenersClosed: 0, signInCheckpointWritten: false }) };
  }
  private identitySnapshot(pendingTasks: number): NativeIdentitySnapshot {
    const selected = this.#rows.find(row => row.id === this.#selected), lifecycle = this.lifecycleSnapshot();
    return { instanceId: this.#instance, registrationCount: this.#rows.length, selectedStatus: selected?.status ?? null,
      selectedRevision: selected?.revision ?? null, hasValidatedIdentity: selected?.hasValidatedIdentity ?? false,
      accessReady: selected?.accessReady ?? false, connected: this.status().connected, visibleModelCount: this.#models.length,
      busy: this.status().busy !== null, pendingTasks, cleanupFailed: this.#cleanupFailed, lastFailure: this.#error,
      includedUseReviewed: this.status().includedUseReviewed, modelRequests: lifecycle.modelRequests,
      signInSequence: this.#sessions?.returningSignInEvidence().sequence ?? 0,
      waitingForCallback: lifecycle.waitingForCallback, listenersOpened: lifecycle.listenersOpened, listenersClosed: lifecycle.listenersClosed };
  }
  prepareIdentityCheck(context: unknown, pendingTasks = 0): void {
    this.available();
    const parsed = nativeIdentityContextSchema.safeParse(context);
    if (!parsed.success) authFailure('oauth_identity_check_context_refused');
    if (this.#identityCheck) authFailure('oauth_identity_check_already_prepared');
    const before = this.identitySnapshot(pendingTasks);
    if (!before.hasValidatedIdentity || before.lastFailure || before.modelRequests !== 0 || this.#dropped ||
      pendingTasks !== 0 || before.waitingForCallback || before.listenersOpened !== before.listenersClosed) authFailure('oauth_identity_check_saved_selection_required');
    this.#identityCheck = { context: parsed.data, preparedAt: new Date().toISOString(), selected: this.#selected,
      rows: this.#rows.map(row => ({ ...row })), before, observationCount: this.#observations.length, dropped: this.#dropped };
  }
  identityCheckReport(context: unknown, pendingTasks = 0) {
    const saved = this.#identityCheck;
    if (!saved) authFailure('oauth_identity_check_not_prepared');
    const others = (rows: SubscriptionRegistration[]) => rows.filter(row => row.id !== saved.selected)
      .map(row => ({ id: row.id, revision: row.revision, status: row.status, label: row.label, hasValidatedIdentity: row.hasValidatedIdentity }))
      .sort((a, b) => a.id.localeCompare(b.id));
    const report = nativeIdentityReportSchema.safeParse({ schemaVersion: 1, kind: 'phase3.native-identity-report',
      preparedAt: saved.preparedAt, observedAt: new Date().toISOString(), preparedContext: saved.context, context,
      before: saved.before, after: this.identitySnapshot(pendingTasks), selectedRegistrationUnchanged: saved.selected === this.#selected,
      otherRegistrationsUnchanged: JSON.stringify(others(saved.rows)) === JSON.stringify(others(this.#rows)),
      observationsDropped: saved.dropped !== this.#dropped, observations: this.#observations.slice(saved.observationCount),
      returningSignIn: this.#sessions?.returningSignInEvidence().result ?? null });
    if (!report.success) authFailure('oauth_identity_check_report_refused');
    return report.data;
  }
  private observe(value: Observation): void {
    if (this.#observations.length === 32) { this.#observations.shift(); this.#dropped++; }
    this.#observations.push(value);
  }
  private clear(): void { this.#lessons?.provider.invalidate(); this.cancelAssessments(); this.cancelPlanning(); this.#connected = false; this.#models = []; this.#model = ''; }
  private available(): void {
    if (this.#cleanupFailed) authFailure('oauth_cleanup_failed');
    if (this.#active || this.#stopping) authFailure('oauth_operation_in_progress');
  }
  async select(id: string): Promise<void> {
    this.available();
    if (id && !this.#rows.some(row => row.id === id)) authFailure('oauth_registration_required');
    await this.disconnect(); this.available(); this.#selected = id; this.#error = null;
    this.observe({ action: 'select', outcome: 'passed', code: null });
  }
  selectModel(model: string): void {
    this.available();
    if (!this.#connected || !this.#models.some(row => row.slug === model)) authFailure('oauth_selected_model_required');
    this.#lessons?.provider.invalidate(); this.cancelAssessments(); this.cancelPlanning(); this.#model = model; this.observe({ action: 'model', outcome: 'passed', code: null });
  }
  /** Explicit catalog-only reconnect. Keep the same model only if still offered;
   * retain Connect's cancellation, protected-revision and usage-review lifecycle. */
  async refreshModels(): Promise<void> {
    const model = this.#model;
    await this.act('connect');
    if (model && this.#models.some(row => row.slug === model)) this.selectModel(model);
  }
  async act(action: SubscriptionControlAction): Promise<void> {
    this.available();
    if (['connect', 'renew', 'sign_out'].includes(action) && !this.#selected) authFailure('oauth_registration_required');
    const controller = new AbortController(), selected = this.#selected;
    const promise = Promise.resolve().then(async () => {
      assertAuthActive(controller.signal);
      if (!this.#sessions) this.#factoryStarts++;
      const sessions = this.#sessions ?? await this.#factory(controller.signal);
      this.#sessions = sessions;
      if (controller.signal.aborted) await sessions.disconnect();
      assertAuthActive(controller.signal); this.clear(); this.#error = null;
      if (action === 'sign_in') {
        try {
          const signed = await sessions.signIn(this.#browser, selected || undefined);
          assertAuthActive(controller.signal); this.#selected = signed.id;
        } catch (error) {
          // Only the checkpoint created by this exact sign-in establishes ownership.
          if (!controller.signal.aborted && sessions.lastSignInRegistration) this.#selected = sessions.lastSignInRegistration;
          throw error;
        }
      } else if (action === 'renew') await sessions.refresh(selected);
      else if (action === 'sign_out') await sessions.signOut(selected);
      assertAuthActive(controller.signal);
      const rows = await sessions.registrations(); assertAuthActive(controller.signal);
      this.#rows = rows;
      if (['sign_in', 'connect', 'renew'].includes(action)) {
        const models = await sessions.models(this.#selected); assertAuthActive(controller.signal);
        this.#models = models; this.#connected = true;
      }
      this.observe({ action, outcome: 'passed', code: null });
    }).catch(error => {
      this.clear(); const cause = subscriptionFailureCode(error);
      const code = controller.signal.aborted && !cause.endsWith('cleanup_failed') ? 'oauth_cancelled' : cause; this.#error = code;
      if (code.endsWith('cleanup_failed')) this.#cleanupFailed = true;
      this.observe({ action, outcome: code === 'oauth_cancelled' ? 'cancelled' : 'failed', code });
      throw new SubscriptionAuthFailure(code);
    });
    const active = this.#active = { action, controller, promise };
    try { await promise; }
    finally { if (this.#active === active) this.#active = undefined; }
  }
  async disconnect(): Promise<void> {
    if (this.#stopping) return this.#stopping;
    const active = this.#active; active?.controller.abort(); this.clear();
    const operation = (async () => {
      try {
        await this.#sessions?.disconnect();
        try { await active?.promise; } catch (error) { if (subscriptionFailureCode(error).endsWith('cleanup_failed')) throw error; }
        // A cancelled factory may have arrived after the first disconnect call.
        await this.#sessions?.disconnect(); await this.assessmentsSettled(); await this.planningSettled(); this.clear();
        if (this.#cleanupFailed) authFailure('oauth_cleanup_failed');
        this.observe({ action: 'disconnect', outcome: 'passed', code: null });
      } catch {
        this.#cleanupFailed = true; this.#error = 'oauth_cleanup_failed';
        this.observe({ action: 'disconnect', outcome: 'failed', code: this.#error });
        authFailure('oauth_cleanup_failed');
      }
    })();
    this.#stopping = operation;
    try { await operation; } finally { if (this.#stopping === operation) this.#stopping = undefined; }
  }
}
