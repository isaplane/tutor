import { assertAuthActive, authFailure } from './subscription-http';
import { randomUUID } from 'node:crypto';
import { SubscriptionAuthFailure } from './subscription-oauth';
import { subscriptionFailureCode } from './subscription-session';
import type { OpenSubscriptionBrowser, SubscriptionRegistration, SubscriptionSessions } from './subscription-session';
import { SubscriptionLessons } from './subscription-lessons';
import type { SubscriptionInferencePolicy } from './subscription-responses';
import { BLOCKED_SUBSCRIPTION_INFERENCE } from './subscription-responses';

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
  #lessons: { scope: string; provider: SubscriptionLessons } | undefined;
  constructor(factory: SubscriptionSessionFactory, browser: OpenSubscriptionBrowser,
    private inferencePolicy: SubscriptionInferencePolicy = BLOCKED_SUBSCRIPTION_INFERENCE) { this.#factory = factory; this.#browser = browser; }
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
  status() {
    return { busy: this.#active?.action ?? (this.#stopping ? 'disconnect' as const : null), connected: this.#connected,
      registrations: this.#rows.map(row => ({ ...row })), selected: this.#selected,
      models: this.#models.map(model => ({ ...model })), model: this.#model, error: this.#error,
      cleanupFailed: this.#cleanupFailed, includedUseReviewed: this.#lessons?.provider.reviewed ?? false, inference: 'blocked' as const };
  }
  diagnostic() {
    const selected = this.#rows.find(row => row.id === this.#selected);
    return { instanceId: this.#instance, connection: this.#connected ? 'connected' : 'disconnected', busy: this.status().busy,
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
    return { instanceId: this.#instance, busy: this.status().busy, connected: this.#connected,
      selected: !!this.#selected, modelSelected: !!this.#model, factoryStarts: this.#factoryStarts,
      cleanupFailed: this.#cleanupFailed, lastFailure: this.#error,
      observations: this.#observations.map(row => ({ ...row })), droppedObservations: this.#dropped,
      modelRequests: this.#sessions?.modelRequests ?? 0,
      ...(this.#sessions?.consentLifecycle() ?? { waitingForCallback: false, listenersOpened: 0, listenersClosed: 0, signInCheckpointWritten: false }) };
  }
  private observe(value: Observation): void {
    if (this.#observations.length === 32) { this.#observations.shift(); this.#dropped++; }
    this.#observations.push(value);
  }
  private clear(): void { this.#lessons?.provider.invalidate(); this.#connected = false; this.#models = []; this.#model = ''; }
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
    this.#lessons?.provider.invalidate(); this.#model = model; this.observe({ action: 'model', outcome: 'passed', code: null });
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
        await this.#sessions?.disconnect(); this.clear();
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
