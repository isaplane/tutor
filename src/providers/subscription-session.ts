import { createHash, createHmac } from 'node:crypto';
import { z } from 'zod';
import { CredentialStoreFailure, LocalCredentialStore } from './credential-store';
import type { CredentialTransaction } from './credential-store';
import { LocalProtectionFailure } from './local-protection';
import { SubscriptionOAuthAttempt, SubscriptionAuthFailure, OAUTH_LIMITS,
  subscriptionRefreshForm, subscriptionRevocationForm } from './subscription-oauth';
import { assertAuthActive, authFailure, authTime, sameSubscriptionIdentity, subscriptionIdentitySchema, subscriptionProfileSchema,
  subscriptionTokensSchema, SubscriptionHttpClient, TERMINAL_REFRESH_CODES } from './subscription-http';
import type { SubscriptionCatalogHttp } from './subscription-http';
import { bindSubscriptionLoopback } from './subscription-loopback';
import type { OAuthLoopback } from './subscription-loopback';
import { validateSubscriptionRequest } from '../core/subscription-request';
import type { PreparedSubscriptionRequest } from '../core/subscription-request';
import { validateAssessmentRequest } from '../core/assessment-request';
import type { PreparedAssessmentRequest } from '../core/assessment-request';
import { validatePlanningRequest } from '../core/planning-request';
import type { PreparedPlanningRequest } from '../core/planning-request';
import type { PlanningContext } from '../core/planning-context';
import type { AssessmentTarget } from '../core/assessment-proposal';
import type { Snapshot } from '../core/schemas';
import type { SubscriptionResponseDiagnostic } from './subscription-responses';
import type { StreamDiagnostic } from './subscription-stream-diagnostic';
import { SubscriptionResponseClient, SubscriptionResponseFailure } from './subscription-responses';
import { hashSchema, idSchema } from '../core/schemas';

const statusSchema = z.enum(['exchange_pending', 'ready', 'refresh_pending', 'revocation_pending', 'signed_out', 'reauthorization_required']);
const recordSchema = z.strictObject({ version: z.literal(1), kind: z.literal('tutor.subscription-session'),
  hostId: z.string().uuid(), clientId: subscriptionIdentitySchema.shape.clientId,
  identity: subscriptionIdentitySchema.optional(), tokens: subscriptionTokensSchema.optional(), status: statusSchema,
  profile: subscriptionProfileSchema.optional(),
  remoteRevocation: z.enum(['not_attempted', 'confirmed', 'unconfirmed']),
}).superRefine((record, context) => {
  if ((record.profile && !record.identity) || (record.identity && record.identity.clientId !== record.clientId) ||
    (record.tokens && (!record.identity || !sameSubscriptionIdentity(record.tokens.identity, record.identity))) ||
    (record.status === 'ready' && !record.tokens) ||
    (['signed_out', 'reauthorization_required'].includes(record.status) && record.tokens) ||
    (record.tokens && record.tokens.expiresAt <= record.tokens.receivedAt)) context.addIssue({ code: 'custom', message: 'Invalid session binding' });
});
type SessionRecord = z.infer<typeof recordSchema>;
export interface SubscriptionRegistration {
  id: string; revision: number; status: z.infer<typeof statusSchema>;
  remoteRevocation: SessionRecord['remoteRevocation'];
  accessReady: boolean; refreshDue: boolean;
  hasValidatedIdentity: boolean;
  // Local settings only. Omitted from all copied diagnostics and learning data.
  label: string;
  // Derived timing for the local settings UI, never a credential or identity.
  renewAt: number | null;
}
export type OpenSubscriptionBrowser = (url: string, signal: AbortSignal) => Promise<void>;
export type BindSubscriptionLoopback = (signal: AbortSignal) => Promise<OAuthLoopback>;
function recordId(clientId: string): string {
  const bytes = createHash('sha256').update(`tutor.subscription-registration.v1\0${clientId}`).digest().subarray(0, 16);
  bytes[6] = (bytes[6]! & 15) | 64; bytes[8] = (bytes[8]! & 63) | 128;
  const hex = bytes.toString('hex'); return `${hex.slice(0,8)}-${hex.slice(8,12)}-${hex.slice(12,16)}-${hex.slice(16,20)}-${hex.slice(20)}`;
}
function encode(record: SessionRecord): Buffer {
  if (!recordSchema.safeParse(record).success) authFailure('oauth_session_refused');
  return Buffer.from(JSON.stringify(record));
}
export function subscriptionFailureCode(error: unknown): string {
  return error instanceof SubscriptionAuthFailure || error instanceof CredentialStoreFailure || error instanceof LocalProtectionFailure || error instanceof SubscriptionResponseFailure
    ? error.code : 'oauth_operation_failed';
}

/** App-owned protected registrations only. Restoring/listing performs no network
 * or token refresh. Explicit operations never retry an exchange or rotating token.
 * No token, ID-token identity or authorization URL is exposed by status methods. */
export class SubscriptionSessions {
  #store: LocalCredentialStore;
  #http: SubscriptionHttpClient;
  #clock: () => number;
  #bind: BindSubscriptionLoopback;
  #running: { controller: AbortController; promise: Promise<unknown> } | undefined;
  #active: string | undefined;
  #lastSignInRegistration: string | undefined;
  #catalogHttp: SubscriptionCatalogHttp | undefined;
  #catalog: { id: string; revision: number; at: number; models: string[] } | undefined;
  #responses: SubscriptionResponseClient;
  #cleanupFailed = false;
  #waitingForCallback = false;
  #listenersOpened = 0;
  #listenersClosed = 0;
  #signInSequence = 0;
  #returningSignIn: { sequence: number; identityMatched: boolean; registrationReused: boolean; protectedReadBack: boolean } | null = null;
  constructor(store: LocalCredentialStore, http = new SubscriptionHttpClient(), clock: () => number = Date.now,
    bind: BindSubscriptionLoopback = bindSubscriptionLoopback, responses = new SubscriptionResponseClient()) {
    this.#store = store; this.#http = http; this.#clock = clock; this.#bind = bind; this.#responses = responses;
  }
  get connected(): boolean { return this.#active !== undefined; }
  get modelRequests(): number { return this.#responses.requestCount; }
  /** Memory-only readiness for settings. Checking it never refreshes credentials,
   * fetches models or sends an answer. The request boundary checks again. */
  modelReadiness(id: string, model: string): 'ready' | 'refresh_required' | 'selection_required' | 'unavailable' {
    try { this.selectedCatalog(id, model); return 'ready'; }
    catch (error) {
      const code = subscriptionFailureCode(error);
      if (code === 'oauth_model_catalog_expired') return 'refresh_required';
      return code === 'oauth_selected_model_required' ? 'selection_required' : 'unavailable';
    }
  }
  /** Redacted in-memory lifecycle counters. Never opens a record or returns a
   * callback URL, account identity, credential or network payload. */
  consentLifecycle() {
    return { waitingForCallback: this.#waitingForCallback, listenersOpened: this.#listenersOpened,
      listenersClosed: this.#listenersClosed, signInCheckpointWritten: this.#lastSignInRegistration !== undefined };
  }
  returningSignInEvidence() {
    return { sequence: this.#signInSequence, result: this.#returningSignIn && { ...this.#returningSignIn } };
  }
  /** A per-lesson digest, never a credential/account/registration identifier.
   * Stable only for this protected machine, vault, registration and model. */
  lessonBinding(id: string, vaultScope: string, lessonId: string, model: string): string {
    this.#responses.assertReady();
    if (!idSchema.safeParse(id).success || !idSchema.safeParse(lessonId).success || !hashSchema.safeParse(vaultScope).success)
      authFailure('oauth_lesson_binding_refused');
    this.selectedCatalog(id, model);
    return createHmac('sha256', this.#store.hostIdentifier).update(JSON.stringify([
      'tutor.subscription-lesson.v1', vaultScope, lessonId, id, model,
    ])).digest('hex');
  }
  /** Separate purpose digest; never exposes protected registration identifiers. */
  assessmentBinding(id: string, vaultScope: string, sessionId: string, model: string): string {
    this.#responses.assertAssessmentReady();
    if (!idSchema.safeParse(id).success || !idSchema.safeParse(sessionId).success || !hashSchema.safeParse(vaultScope).success)
      authFailure('oauth_assessment_binding_refused');
    this.selectedCatalog(id, model);
    return createHmac('sha256', this.#store.hostIdentifier).update(JSON.stringify([
      'tutor.subscription-assessment.v1', vaultScope, sessionId, id, model,
    ])).digest('hex');
  }
  planningBinding(id: string, vaultScope: string, areaId: string, model: string): string {
    this.#responses.assertPlanningReady();
    if (!idSchema.safeParse(id).success || !idSchema.safeParse(areaId).success || !hashSchema.safeParse(vaultScope).success)
      authFailure('oauth_planning_binding_refused');
    this.selectedCatalog(id, model);
    return createHmac('sha256', this.#store.hostIdentifier).update(JSON.stringify([
      'tutor.subscription-planning.v1', vaultScope, areaId, id, model,
    ])).digest('hex');
  }
  // Only set after this attempt successfully writes its owned checkpoint. Never
  // infer ownership from a directory diff or a colliding client ID.
  get lastSignInRegistration(): string | undefined { return this.#lastSignInRegistration; }
  get lastCatalogHttp(): SubscriptionCatalogHttp | undefined { return this.#catalogHttp && { ...this.#catalogHttp }; }
  private decode(value: Buffer | null, id: string): SessionRecord {
    try {
      if (!value) authFailure('oauth_session_missing');
      const record = recordSchema.parse(JSON.parse(value.toString('utf8')));
      if (`urn:uuid:${record.hostId}` !== this.#store.hostIdentifier || recordId(record.clientId) !== id) authFailure('oauth_session_binding_refused');
      return record;
    } catch (error) { if (error instanceof SubscriptionAuthFailure) throw error; authFailure('oauth_session_refused'); }
  }
  private summary(id: string, revision: number, record: SessionRecord): SubscriptionRegistration {
    const now = authTime(this.#clock), tokens = record.status === 'ready' ? record.tokens : undefined;
    return { id, revision, status: record.status, remoteRevocation: record.remoteRevocation,
      hasValidatedIdentity: !!record.identity,
      label: `${record.profile?.email ?? record.profile?.name ?? 'Saved sign-in'} · ${Buffer.from(id.replace(/-/g, ''), 'hex').toString('base64url')}`,
      accessReady: !!tokens && now >= tokens.receivedAt && now < tokens.expiresAt - 5000,
      refreshDue: !!tokens && now >= tokens.receivedAt && now >= tokens.refreshAfter && now >= tokens.expiresAt - 60_000,
      renewAt: tokens ? Math.max(tokens.receivedAt, tokens.refreshAfter, tokens.expiresAt - 60_000) : null };
  }
  private async read(id: string): Promise<{ record: SessionRecord; revision: number }> {
    const saved = await this.#store.read(id);
    try { return { record: this.decode(saved.value, id), revision: saved.revision }; }
    finally { saved.value.fill(0); }
  }
  private async replace(tx: CredentialTransaction, record: SessionRecord, guard?: () => void): Promise<void> {
    const bytes = encode(record);
    try {
      await tx.replace(bytes, () => {
        try { guard?.(); }
        catch (error) {
          if (error instanceof SubscriptionAuthFailure) throw new CredentialStoreFailure(error.code);
          throw error;
        }
      });
    } finally { bytes.fill(0); }
  }
  private transaction<T>(id: string, revision: number, operation: (tx: CredentialTransaction) => Promise<T>): Promise<T> {
    return this.#store.transaction(id, revision, async tx => {
      try { return await operation(tx); }
      catch (error) {
        if (error instanceof SubscriptionAuthFailure) throw new CredentialStoreFailure(error.code);
        throw error;
      }
    });
  }
  private async run<T>(operation: (signal: AbortSignal) => Promise<T>, external?: AbortSignal): Promise<T> {
    if (this.#cleanupFailed) authFailure('oauth_cleanup_failed');
    if (this.#running) authFailure('oauth_operation_in_progress');
    const controller = new AbortController(), timer = setTimeout(() => controller.abort(), OAUTH_LIMITS.attemptMs);
    const cancel = () => controller.abort();
    external?.addEventListener('abort', cancel, { once: true }); if (external?.aborted) cancel();
    const promise = Promise.resolve().then(() => { assertAuthActive(controller.signal); return operation(controller.signal); });
    const running = this.#running = { controller, promise };
    try { return await promise; }
    catch (error) {
      this.#active = undefined; this.#catalog = undefined;
      const code = subscriptionFailureCode(error);
      if (code.endsWith('cleanup_failed')) this.#cleanupFailed = true;
      if (error instanceof SubscriptionResponseFailure) throw error;
      throw new SubscriptionAuthFailure(code);
    } finally { clearTimeout(timer); external?.removeEventListener('abort', cancel); if (this.#running === running) this.#running = undefined; }
  }
  async registrations(): Promise<SubscriptionRegistration[]> {
    return this.run(async signal => {
      const result: SubscriptionRegistration[] = [];
      for (const id of await this.#store.listIds()) {
        assertAuthActive(signal);
        const { record, revision } = await this.read(id); result.push(this.summary(id, revision, record));
      }
      assertAuthActive(signal); return result;
    });
  }
  async signIn(openBrowser: OpenSubscriptionBrowser, selectedId?: string): Promise<SubscriptionRegistration> {
    return this.run(async signal => {
      this.#catalog = undefined; this.#active = undefined;
      this.#lastSignInRegistration = undefined;
      this.#signInSequence++; this.#returningSignIn = null;
      const selected = selectedId ? await this.read(selectedId) : undefined;
      // Discovery/protected-store access and the bound listener precede browser launch.
      await this.#http.discover(signal); assertAuthActive(signal);
      const listener = await this.#bind(signal);
      this.#listenersOpened++;
      let listenerClosed = false;
      const closeListener = async () => {
        this.#waitingForCallback = false;
        await listener.close();
        if (!listenerClosed) { listenerClosed = true; this.#listenersClosed++; }
      };
      let attempt: SubscriptionOAuthAttempt | undefined;
      const cancelAttempt = () => attempt?.cancel();
      signal.addEventListener('abort', cancelAttempt, { once: true });
      try {
        assertAuthActive(signal);
        const record = selected?.record;
        attempt = new SubscriptionOAuthAttempt({ hostId: this.#store.hostIdentifier, redirectUri: listener.redirectUri,
          // Hints are optional. Omit ID-token hints so the system browser's own
          // command-line/history behavior cannot expose a retained credential.
          ...(record?.identity ? { registration: { ...record.identity } }
            : record ? { pendingClientId: record.clientId } : {}) }, this.#clock);
        await openBrowser(attempt.authorizationUrl(), signal); assertAuthActive(signal);
        this.#waitingForCallback = true;
        const exchange = attempt.consumeCallback(await listener.callback);
        await closeListener();
        const guard = () => { assertAuthActive(signal); attempt!.assertExchangeActive(); };
        guard();
        const id = selectedId ?? recordId(exchange.clientId);
        const saved = await this.transaction(id, selected?.revision ?? 0, async tx => {
          guard();
          const prior = selected ? this.decode(tx.value, id) : undefined;
          if (prior && prior.clientId !== exchange.clientId) authFailure('oauth_registration_mismatch');
          const pending: SessionRecord = { version: 1, kind: 'tutor.subscription-session',
            hostId: this.#store.hostIdentifier.slice(9), clientId: exchange.clientId,
            ...(prior?.identity ? { identity: prior.identity } : {}),
            ...(prior?.profile ? { profile: prior.profile } : {}),
            ...(prior?.tokens ? { tokens: prior.tokens } : {}), status: 'exchange_pending', remoteRevocation: 'not_attempted' };
          await this.replace(tx, pending, guard); this.#lastSignInRegistration = id; guard();
          const tokens = await this.#http.exchange(exchange.body, { clientId: exchange.clientId, nonce: exchange.expectedNonce,
            ...(exchange.expectedIdentity ? { identity: exchange.expectedIdentity } : {}) }, signal);
          guard();
          const ready: SessionRecord = { ...pending, identity: tokens.identity, profile: tokens.profile ?? {}, tokens, status: 'ready' };
          await this.replace(tx, ready, guard); guard();
          return this.summary(id, tx.revision, ready);
        });
        guard();
        if (selected?.record.identity) {
          // Confirm the committed encrypted record, without exporting identity or
          // credentials. A competing revision cannot silently become this result.
          const restored = await this.read(id); guard();
          if (restored.revision !== saved.revision || restored.record.status !== 'ready' || !restored.record.identity ||
            !sameSubscriptionIdentity(restored.record.identity, selected.record.identity)) authFailure('oauth_sign_in_readback_refused');
          this.#returningSignIn = { sequence: this.#signInSequence, identityMatched: true,
            registrationReused: id === selectedId, protectedReadBack: true };
        }
        guard(); this.#active = id; return saved;
      } finally {
        signal.removeEventListener('abort', cancelAttempt); attempt?.cancel(); await closeListener();
      }
    });
  }
  async refresh(id: string): Promise<SubscriptionRegistration> {
    return this.run(async signal => {
      this.#catalog = undefined; this.#active = undefined;
      const saved = await this.read(id);
      return this.transaction(id, saved.revision, async tx => {
        assertAuthActive(signal); const record = this.decode(tx.value, id), tokens = record.tokens;
        if (record.status !== 'ready' || !tokens) authFailure('oauth_reauthorization_required');
        const now = authTime(this.#clock);
        if (now < tokens.receivedAt) authFailure('oauth_clock_refused');
        if (now < tokens.refreshAfter || now < tokens.expiresAt - 60_000) authFailure('oauth_refresh_not_due');
        // The lease spans both replacements and the single network exchange.
        await this.replace(tx, { ...record, status: 'refresh_pending' }, () => assertAuthActive(signal));
        assertAuthActive(signal);
        try {
          const renewed = await this.#http.exchange(subscriptionRefreshForm(record.clientId, tokens.refreshToken),
            { clientId: record.clientId, identity: tokens.identity, nonce: tokens.nonce, refresh: true, previous: tokens }, signal);
          assertAuthActive(signal);
          if (renewed.refreshToken === tokens.refreshToken) authFailure('oauth_rotation_missing');
          const ready: SessionRecord = { ...record, profile: renewed.profile ?? record.profile ?? {}, tokens: renewed, status: 'ready' };
          await this.replace(tx, ready, () => assertAuthActive(signal)); assertAuthActive(signal);
          return this.summary(id, tx.revision, ready);
        } catch (error) {
          const code = subscriptionFailureCode(error).replace(/^oauth_remote_/, '');
          if (TERMINAL_REFRESH_CODES.has(code)) {
            const invalid = { ...record, status: 'reauthorization_required' as const }; delete invalid.tokens;
            await this.replace(tx, invalid);
          }
          // Otherwise the checkpoint remains. Never automatically reuse the old token.
          throw error;
        }
      });
    });
  }
  async models(id: string) {
    return this.run(async signal => {
      this.#catalogHttp = undefined;
      const saved = await this.read(id);
      const result = await this.transaction(id, saved.revision, async tx => {
        assertAuthActive(signal); const record = this.decode(tx.value, id), tokens = record.tokens, now = authTime(this.#clock);
        if (record.status !== 'ready' || !tokens) authFailure('oauth_reauthorization_required');
        if (now < tokens.receivedAt || now >= tokens.expiresAt - 5000) authFailure('oauth_access_expired');
        try {
          const models = await this.#http.models(tokens.accessToken, signal); assertAuthActive(signal); return models;
        } finally { this.#catalogHttp = this.#http.lastCatalogHttp; }
      });
      assertAuthActive(signal); this.#active = id;
      this.#catalog = { id, revision: saved.revision, at: authTime(this.#clock), models: result.map(model => model.slug) };
      return result;
    });
  }
  /** Internal request seam: never returns a credential. The selected registration,
   * fresh authenticated catalog and unchanged protected revision must agree under
   * one lease. No implicit renewal, account change or resend is performed. */
  async respond(id: string, supplied: PreparedSubscriptionRequest, signal: AbortSignal,
    onDelta?: (text: string, signal: AbortSignal) => void | Promise<void>) {
    this.#responses.assertReady();
    const request = validateSubscriptionRequest(supplied);
    return this.withResponse(id, request.model, signal, (token, owned) => this.#responses.respond(request, token, owned, onDelta));
  }
  async assess(id: string, operationId: string, supplied: PreparedAssessmentRequest, snapshot: Snapshot, target: AssessmentTarget,
    signal: AbortSignal, onDelta?: (text: string, signal: AbortSignal) => void | Promise<void>) {
    this.#responses.assertAssessmentReady(); idSchema.parse(operationId);
    const request = validateAssessmentRequest(supplied, snapshot, target);
    return this.withResponse(id, request.model, signal,
      (token, owned) => this.#responses.assess(operationId, request, snapshot, target, token, owned, onDelta));
  }
  async plan(id: string, operationId: string, supplied: PreparedPlanningRequest, context: PlanningContext,
    signal: AbortSignal, onDelta?: (text: string, signal: AbortSignal) => void | Promise<void>) {
    this.#responses.assertPlanningReady(); idSchema.parse(operationId);
    const request = validatePlanningRequest(supplied, context);
    return this.withResponse(id, request.model, signal,
      (token, owned) => this.#responses.plan(operationId, request, context, token, owned, onDelta));
  }
  private async withResponse<Result extends { text: string; diagnostic: Readonly<SubscriptionResponseDiagnostic>; stream?: Readonly<StreamDiagnostic> }>(
    id: string, model: string, signal: AbortSignal, send: (accessToken: string, owned: AbortSignal) => Promise<Result>) {
    return this.run(async owned => {
      const catalog = this.selectedCatalog(id, model);
      let result: Result | undefined;
      let failure: SubscriptionResponseFailure | undefined;
      try {
        await this.transaction(id, catalog.revision, async tx => {
          assertAuthActive(owned); const record = this.decode(tx.value, id);
          if (!this.summary(id, tx.revision, record).accessReady || !record.tokens) authFailure('oauth_access_expired');
          try { result = await send(record.tokens.accessToken, owned); }
          catch (error) {
            if (error instanceof SubscriptionResponseFailure) failure = error;
            else authFailure('oauth_response_failed');
          }
        });
      } catch (error) {
        // A lease-cleanup failure overrides success, but still retains the draft
        // privately. Never replay the provider operation to repair local state.
        if (result || failure) throw new SubscriptionResponseFailure(subscriptionFailureCode(error),
          result?.diagnostic ?? failure!.diagnostic, result?.text ?? failure!.draft, null, result?.stream ?? failure?.stream);
        throw error;
      }
      if (failure) throw failure;
      if (owned.aborted && result) throw new SubscriptionResponseFailure('subscription_cancelled', result.diagnostic, result.text, null, result.stream);
      assertAuthActive(owned); return result!;
    }, signal);
  }
  private selectedCatalog(id: string, model: string) {
    const catalog = this.#catalog, now = authTime(this.#clock);
    if (this.#cleanupFailed) authFailure('oauth_cleanup_failed');
    if (this.#active !== id || !catalog || catalog.id !== id || !catalog.models.includes(model)) authFailure('oauth_selected_model_required');
    if (now < catalog.at || now - catalog.at > 5 * 60_000) authFailure('oauth_model_catalog_expired');
    return catalog;
  }
  async signOut(id: string): Promise<SubscriptionRegistration> {
    // Stop owned work first. This never signs out a shared Codex client.
    await this.disconnect();
    return this.run(async signal => {
      const saved = await this.read(id);
      return this.transaction(id, saved.revision, async tx => {
        const record = this.decode(tx.value, id);
        if (record.status === 'signed_out') return this.summary(id, tx.revision, record);
        await this.replace(tx, { ...record, status: 'revocation_pending' });
        let remoteRevocation: SessionRecord['remoteRevocation'] = 'unconfirmed';
        if (record.tokens) {
          try {
            await this.#http.revoke(subscriptionRevocationForm(record.clientId, record.tokens.refreshToken), signal);
            // Empty 200 also covers an already-invalid token. After an uncertain
            // exchange/rotation it cannot prove that an unseen replacement ended.
            if (record.status === 'ready') remoteRevocation = 'confirmed';
          } catch { /* Finish local sign-out; report that remote revocation was not confirmed. */ }
        }
        const cleared: SessionRecord = { ...record, status: 'signed_out', remoteRevocation }; delete cleared.tokens;
        // Local clearing completes even if Disconnect cancelled the remote attempt.
        await this.replace(tx, cleared);
        return this.summary(id, tx.revision, cleared);
      });
    });
  }
  async disconnect(): Promise<void> {
    this.#active = undefined; this.#catalog = undefined;
    const running = this.#running; running?.controller.abort();
    try { await running?.promise; }
    catch (error) { if (subscriptionFailureCode(error).endsWith('cleanup_failed')) this.#cleanupFailed = true; }
    if (this.#cleanupFailed) authFailure('oauth_cleanup_failed');
  }
}
