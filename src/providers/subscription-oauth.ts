import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { z } from 'zod';

export class SubscriptionAuthFailure extends Error {
  constructor(readonly code: string) { super(code); }
}
export const SUBSCRIPTION_OAUTH = Object.freeze({
  issuer: 'https://auth.openai.com',
  authorize: 'https://auth.openai.com/api/accounts/authorize',
  token: 'https://auth.openai.com/api/accounts/oauth/token',
  resource: 'https://api.openai.com/v1',
  scopes: 'openid profile email offline_access resource.invoke chatgpt.tokens.use.direct',
});
// Operational bounds are provisional, not provider limits or token lifetimes.
export const OAUTH_LIMITS = Object.freeze({ attemptMs: 10 * 60 * 1000, callbackChars: 16 * 1024, tokenChars: 32 * 1024 });
const issuedClient = z.string().min(1).max(512).regex(/^[A-Za-z0-9_.-]+$/).refine(value => value !== 'dynamic_agent_client');
const opaque = z.string().min(1).max(OAUTH_LIMITS.tokenChars).regex(/^[^\s\x00-\x1f\x7f]+$/);
const identity = z.strictObject({ issuer: z.literal(SUBSCRIPTION_OAUTH.issuer), clientId: issuedClient,
  subject: z.string().min(1).max(1024) });
export type SubscriptionIdentity = z.infer<typeof identity>;
export interface OAuthAttemptOptions {
  hostId: string;
  redirectUri: string;
  // Must come from the selected, previously verified protected registration.
  registration?: SubscriptionIdentity & { idTokenHint?: string };
  // An issued client retained after an interrupted first exchange. This is not
  // a verified identity and cannot supply hints or activate a session.
  pendingClientId?: string;
}
function fail(code: string): never { throw new SubscriptionAuthFailure(code); }
function exactSecret(left: string, right: string): boolean {
  const a = Buffer.from(left), b = Buffer.from(right);
  return a.length === b.length && timingSafeEqual(a, b);
}
function validRedirect(raw: string): void {
  const url = new URL(raw);
  if (url.protocol !== 'http:' || url.hostname !== '127.0.0.1' || url.pathname !== '/auth/callback' ||
      !url.port || Number(url.port) < 1024 || url.username || url.password ||
      raw !== `http://127.0.0.1:${url.port}/auth/callback`) fail('oauth_redirect_refused');
}

/** Offline protocol only: no listener, browser, HTTP, JWT verification, credential
 * persistence or account activation. The session controller must bind its local
 * listener before constructing this attempt and opening authorizationUrl().
 * Private fields keep transaction secrets out of JSON/error diagnostics. */
export class SubscriptionOAuthAttempt {
  #state = randomBytes(32).toString('base64url');
  #nonce = randomBytes(32).toString('base64url');
  #verifier = randomBytes(64).toString('base64url');
  #phase: 'waiting' | 'exchange' | 'closed' = 'waiting';
  #expires: number;
  #options: OAuthAttemptOptions;
  #clock: () => number;
  constructor(options: OAuthAttemptOptions, clock: () => number = Date.now) {
    try {
      validRedirect(options.redirectUri);
      if (!/^urn:uuid:[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(options.hostId)) fail('oauth_host_refused');
      const registration = options.registration;
      if (options.pendingClientId !== undefined) {
        issuedClient.parse(options.pendingClientId);
        if (registration) fail('oauth_options_refused');
      }
      if (registration) {
        identity.parse({ issuer: registration.issuer, clientId: registration.clientId, subject: registration.subject });
        if (registration.idTokenHint !== undefined) opaque.parse(registration.idTokenHint);
      }
      this.#options = { hostId: options.hostId, redirectUri: options.redirectUri,
        ...(options.pendingClientId ? { pendingClientId: options.pendingClientId } : {}),
        ...(registration ? { registration: { ...registration } } : {}) };
      this.#clock = clock; const now = clock();
      if (!Number.isSafeInteger(now) || now < 0 || now > Number.MAX_SAFE_INTEGER - OAUTH_LIMITS.attemptMs) fail('oauth_clock_refused');
      this.#expires = now + OAUTH_LIMITS.attemptMs;
    } catch (error) { if (error instanceof SubscriptionAuthFailure) throw error; fail('oauth_options_refused'); }
  }
  private active(phase: 'waiting' | 'exchange'): void {
    const now = this.#clock();
    if (this.#phase !== phase || !Number.isSafeInteger(now) || now < this.#expires - OAUTH_LIMITS.attemptMs || now >= this.#expires) {
      this.cancel(); fail('oauth_attempt_inactive');
    }
  }
  authorizationUrl(): string {
    this.active('waiting');
    const { registration, pendingClientId, hostId, redirectUri } = this.#options;
    const url = new URL(SUBSCRIPTION_OAUTH.authorize);
    url.search = new URLSearchParams({ client_id: registration?.clientId ?? pendingClientId ?? 'dynamic_agent_client',
      ext_agent_host_id: hostId, redirect_uri: redirectUri, response_type: 'code', scope: SUBSCRIPTION_OAUTH.scopes,
      resource: SUBSCRIPTION_OAUTH.resource, state: this.#state, nonce: this.#nonce,
      code_challenge_method: 'S256', code_challenge: createHash('sha256').update(this.#verifier).digest('base64url'),
      ...(!registration && !pendingClientId ? { agent_name_hint: 'Tutor' } : {}),
      ...(registration?.idTokenHint ? { id_token_hint: registration.idTokenHint } : {}) }).toString();
    return url.href;
  }
  consumeCallback(raw: string): { clientId: string; body: URLSearchParams; expectedNonce: string; expectedIdentity?: SubscriptionIdentity } {
    this.active('waiting'); this.#phase = 'exchange';
    try {
      if (typeof raw !== 'string' || raw.length > OAUTH_LIMITS.callbackChars) fail('oauth_callback_refused');
      const url = new URL(raw), redirect = new URL(this.#options.redirectUri), params = url.searchParams;
      if (!raw.startsWith(`${this.#options.redirectUri}?`) || url.origin !== redirect.origin || url.pathname !== redirect.pathname ||
          url.hash || url.username || url.password) fail('oauth_callback_refused');
      for (const key of params.keys()) if (params.getAll(key).length !== 1) fail('oauth_callback_refused');
      if (!exactSecret(params.get('state') ?? '', this.#state)) fail('oauth_state_mismatch');
      if (params.has('iss') && params.get('iss') !== SUBSCRIPTION_OAUTH.issuer) fail('oauth_issuer_mismatch');
      if (params.has('error')) fail(params.get('error') === 'access_denied' ? 'oauth_consent_declined' : 'oauth_authorization_failed');
      const code = opaque.safeParse(params.get('code'));
      if (!code.success) fail('oauth_code_missing');
      const expected = this.#options.registration, supplied = params.get('client_id');
      const retainedClient = expected?.clientId ?? this.#options.pendingClientId;
      if (retainedClient && supplied !== null && supplied !== retainedClient) fail('oauth_registration_mismatch');
      const client = issuedClient.safeParse(retainedClient ?? supplied);
      if (!client.success) fail('oauth_registration_incomplete');
      const body = new URLSearchParams({ grant_type: 'authorization_code', client_id: client.data, code: code.data,
        code_verifier: this.#verifier, redirect_uri: this.#options.redirectUri, resource: SUBSCRIPTION_OAUTH.resource });
      this.#verifier = ''; this.#state = '';
      return { clientId: client.data, body, expectedNonce: this.#nonce,
        ...(expected ? { expectedIdentity: { issuer: expected.issuer, clientId: expected.clientId, subject: expected.subject } } : {}) };
    } catch (error) {
      this.cancel(); if (error instanceof SubscriptionAuthFailure) throw error; fail('oauth_callback_refused');
    }
  }
  // The session controller rechecks after awaited exchange/JWKS validation.
  // This does not verify identity or authorize persisting/activating credentials.
  assertExchangeActive(): void { this.active('exchange'); }
  cancel(): void {
    this.#phase = 'closed'; this.#state = ''; this.#nonce = ''; this.#verifier = '';
    if (this.#options?.registration) delete this.#options.registration.idTokenHint;
  }
}

export function subscriptionRefreshForm(clientId: string, refreshToken: string): URLSearchParams {
  if (!issuedClient.safeParse(clientId).success || !opaque.safeParse(refreshToken).success) fail('oauth_refresh_parameters_refused');
  return new URLSearchParams({ grant_type: 'refresh_token', client_id: clientId, refresh_token: refreshToken,
    resource: SUBSCRIPTION_OAUTH.resource });
}
export function subscriptionRevocationForm(clientId: string, refreshToken: string): URLSearchParams {
  if (!issuedClient.safeParse(clientId).success || !opaque.safeParse(refreshToken).success) fail('oauth_revocation_parameters_refused');
  return new URLSearchParams({ client_id: clientId, token: refreshToken, token_type_hint: 'refresh_token' });
}
