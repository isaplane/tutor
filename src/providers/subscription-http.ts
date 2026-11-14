import { createLocalJWKSet, decodeProtectedHeader, jwtVerify } from 'jose';
import { timingSafeEqual } from 'node:crypto';
import { z } from 'zod';
import { OAUTH_LIMITS, SUBSCRIPTION_OAUTH, SubscriptionAuthFailure } from './subscription-oauth';
import type { SubscriptionIdentity } from './subscription-oauth';

export const SUBSCRIPTION_ENDPOINTS = Object.freeze({
  discovery: 'https://auth.openai.com/.well-known/openid-configuration',
  jwks: 'https://auth.openai.com/.well-known/jwks.json',
  token: SUBSCRIPTION_OAUTH.token,
  revoke: 'https://auth.openai.com/api/accounts/oauth/revoke',
  models: 'https://api.openai.com/v1/models',
});
export const AUTH_HTTP_LIMITS = Object.freeze({ timeoutMs: 15_000, bytes: 256 * 1024, catalogBytes: 2 * 1024 * 1024,
  cacheMs: 5 * 60_000, keyCooldownMs: 30_000, keys: 16, models: 256 });
export function authFailure(code: string): never { throw new SubscriptionAuthFailure(code); }
export function assertAuthActive(signal: AbortSignal): void { if (signal.aborted) authFailure('oauth_cancelled'); }
export function authTime(clock: () => number): number {
  const now = clock();
  if (!Number.isSafeInteger(now) || now < 0 || now > Number.MAX_SAFE_INTEGER - 86_400_000) authFailure('oauth_clock_refused');
  return now;
}
const secret = z.string().min(1).max(OAUTH_LIMITS.tokenChars).regex(/^[^\s\x00-\x1f\x7f]+$/);
export const subscriptionIdentitySchema = z.strictObject({ issuer: z.literal(SUBSCRIPTION_OAUTH.issuer),
  clientId: z.string().min(1).max(512).regex(/^[A-Za-z0-9_.-]+$/).refine(s => s !== 'dynamic_agent_client'),
  subject: z.string().min(1).max(1024) });
// Display metadata only, extracted after signature/claim validation. Never use
// email/name for identity matching, workspace selection or usage permission.
const displayText = z.string().trim().min(1).max(320).regex(/^[^\x00-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069]+$/);
export const subscriptionProfileSchema = z.strictObject({ email: displayText.pipe(z.email()).optional(),
  name: displayText.max(160).optional() });
export const subscriptionTokensSchema = z.strictObject({
  identity: subscriptionIdentitySchema, accessToken: secret, refreshToken: secret, idToken: secret,
  profile: subscriptionProfileSchema.optional(),
  nonce: z.string().min(1).max(256), scopes: z.array(z.string().min(1).max(256)).min(1).max(32),
  receivedAt: z.number().int().nonnegative(), expiresAt: z.number().int().positive(), refreshAfter: z.number().int().nonnegative(),
});
export type SubscriptionTokens = z.infer<typeof subscriptionTokensSchema>;
export function sameSubscriptionIdentity(a: SubscriptionIdentity, b: SubscriptionIdentity): boolean {
  return a.issuer === b.issuer && a.subject === b.subject && a.clientId === b.clientId;
}
function equalSecret(a: unknown, b: string): boolean {
  if (typeof a !== 'string') return false;
  const left = Buffer.from(a), right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}
const refreshTime = z.union([z.number().int().nonnegative().max(8_000_000_000),
  z.string().max(64).regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/)
    .refine(value => Number.isFinite(Date.parse(value)) && Date.parse(value) >= 0)]);
const responseSchema = z.object({ access_token: secret, refresh_token: secret, id_token: secret.optional(),
  token_type: z.string().refine(value => value.toLowerCase() === 'bearer'), expires_in: z.number().int().positive().max(86400),
  scope: z.string().min(1).max(8192).optional(), earliest_refresh_at: refreshTime.optional() });
export const TERMINAL_REFRESH_CODES = new Set(['invalid_grant', 'invalid_refresh_token', 'token_expired',
  'refresh_token_expired', 'refresh_token_invalidated', 'refresh_token_reused']);
const errorCodes = new Set([...TERMINAL_REFRESH_CODES, 'invalid_client', 'access_denied']);
const discoverySchema = z.object({ issuer: z.literal(SUBSCRIPTION_OAUTH.issuer),
  authorization_endpoint: z.literal(SUBSCRIPTION_OAUTH.authorize), token_endpoint: z.literal(SUBSCRIPTION_ENDPOINTS.token),
  jwks_uri: z.literal(SUBSCRIPTION_ENDPOINTS.jwks), revocation_endpoint: z.literal(SUBSCRIPTION_ENDPOINTS.revoke),
  id_token_signing_alg_values_supported: z.array(z.string()).max(16).refine(v => v.includes('RS256')),
  code_challenge_methods_supported: z.array(z.string()).max(16).refine(v => v.includes('S256')),
  token_endpoint_auth_methods_supported: z.array(z.string()).max(16).refine(v => v.includes('none')),
});
const publicKeySchema = z.object({ kty: z.literal('RSA'), kid: z.string().min(1).max(256),
  n: z.string().min(1).max(1400).regex(/^[A-Za-z0-9_-]+$/), e: z.string().min(1).max(16).regex(/^[A-Za-z0-9_-]+$/),
  alg: z.literal('RS256').optional(), use: z.literal('sig').optional(),
  key_ops: z.array(z.literal('verify')).max(1).optional(), d: z.never().optional(), k: z.never().optional(),
}).refine(key => Buffer.from(key.n, 'base64url').length >= 256);
const keySetSchema = z.object({ keys: z.array(publicKeySchema).min(1).max(AUTH_HTTP_LIMITS.keys) });
type KeyResolver = ReturnType<typeof createLocalJWKSet>;
export interface TokenExpectation {
  clientId: string; nonce: string; identity?: SubscriptionIdentity; refresh?: boolean; previous?: SubscriptionTokens;
}
export interface SubscriptionModel { slug: string; displayName: string }
/** Fixed metadata only: never response/header text, model names or credentials. */
export interface SubscriptionCatalogHttp {
  stage: 'request' | 'headers' | 'body' | 'json' | 'complete';
  status: number | null;
  byteLimit: number;
  declaredBytes: number | null;
  receivedBytes: number;
  sizeRefusal: 'invalid_length' | 'declared_length' | 'streamed_body' | null;
}

/** Only the five pinned metadata/auth endpoints exist here. No inference method,
 * custom origins, cookie jar, redirects, remote JWT URLs or automatic retry. */
export class SubscriptionHttpClient {
  #fetch: typeof fetch;
  #clock: () => number;
  #timeout: number;
  #discoveryAt: number | undefined;
  #keys: { resolver: KeyResolver; kids: Set<string>; at: number } | undefined;
  #lastKeyFetch: number | undefined;
  #catalogHttp: SubscriptionCatalogHttp | undefined;
  constructor(fetcher: typeof fetch = fetch, clock: () => number = Date.now, timeoutMs: number = AUTH_HTTP_LIMITS.timeoutMs) {
    if (process.env.NODE_TLS_REJECT_UNAUTHORIZED === '0') authFailure('oauth_tls_required');
    if (!Number.isInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > AUTH_HTTP_LIMITS.timeoutMs) authFailure('oauth_http_options_refused');
    this.#fetch = fetcher; this.#clock = clock; this.#timeout = timeoutMs;
  }
  get lastCatalogHttp(): SubscriptionCatalogHttp | undefined { return this.#catalogHttp && { ...this.#catalogHttp }; }
  private async request(route: keyof typeof SUBSCRIPTION_ENDPOINTS, signal: AbortSignal,
    form?: URLSearchParams, accessToken?: string): Promise<unknown> {
    const byteLimit = route === 'models' ? AUTH_HTTP_LIMITS.catalogBytes : AUTH_HTTP_LIMITS.bytes;
    const diagnostic: SubscriptionCatalogHttp | undefined = route === 'models' ? {
      stage: 'request', status: null, byteLimit, declaredBytes: null, receivedBytes: 0, sizeRefusal: null,
    } : undefined;
    if (diagnostic) this.#catalogHttp = diagnostic;
    assertAuthActive(signal);
    if ((route === 'token' || route === 'revoke') !== !!form || (route === 'models') !== !!accessToken) authFailure('oauth_http_route_refused');
    if (accessToken && !secret.safeParse(accessToken).success) authFailure('oauth_http_token_refused');
    const body = form?.toString();
    if (body && Buffer.byteLength(body) > 128 * 1024) authFailure('oauth_http_request_bounds');
    const controller = new AbortController();
    let expired = false, reader: ReadableStreamDefaultReader<Uint8Array> | undefined;
    let responseBody: ReadableStream<Uint8Array> | null | undefined;
    const abort = () => controller.abort();
    signal.addEventListener('abort', abort, { once: true });
    const timer = setTimeout(() => { expired = true; controller.abort(); }, this.#timeout);
    const stopped = new Promise<never>((_, reject) => {
      controller.signal.addEventListener('abort', () => reject(new SubscriptionAuthFailure(expired ? 'oauth_http_timeout' : 'oauth_cancelled')), { once: true });
    });
    if (signal.aborted) abort();
    const chunks: Uint8Array[] = [];
    try {
      const response = await Promise.race([this.#fetch(SUBSCRIPTION_ENDPOINTS[route], {
        method: form ? 'POST' : 'GET', redirect: 'error', credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer',
        headers: { accept: 'application/json', ...(form ? { 'content-type': 'application/x-www-form-urlencoded' } : {}),
          ...(accessToken ? { authorization: `Bearer ${accessToken}` } : {}) },
        ...(body ? { body } : {}), signal: controller.signal,
      }).then(response => {
        if (controller.signal.aborted) void response.body?.cancel().catch(() => {});
        return response;
      }), stopped]);
      responseBody = response.body;
      if (diagnostic) { diagnostic.stage = 'headers'; diagnostic.status = response.status; }
      assertAuthActive(controller.signal);
      if (response.redirected || (response.url && response.url !== SUBSCRIPTION_ENDPOINTS[route])) authFailure('oauth_http_redirect_refused');
      const length = response.headers.get('content-length');
      if (length !== null) {
        const declared = Number(length);
        if (!/^\d+$/.test(length) || !Number.isSafeInteger(declared)) {
          if (diagnostic) diagnostic.sizeRefusal = 'invalid_length';
          authFailure('oauth_http_response_bounds');
        }
        if (diagnostic) diagnostic.declaredBytes = declared;
        if (declared > byteLimit) {
          if (diagnostic) diagnostic.sizeRefusal = 'declared_length';
          authFailure('oauth_http_response_bounds');
        }
      }
      let size = 0;
      reader = response.body?.getReader();
      if (diagnostic) diagnostic.stage = 'body';
      if (reader) while (true) {
        const part = await Promise.race([reader.read(), stopped]);
        assertAuthActive(controller.signal);
        if (part.done) break;
        size += part.value.byteLength;
        if (diagnostic) diagnostic.receivedBytes = size;
        if (size > byteLimit) {
          part.value.fill(0);
          if (diagnostic) diagnostic.sizeRefusal = 'streamed_body';
          authFailure('oauth_http_response_bounds');
        }
        chunks.push(part.value);
      }
      assertAuthActive(controller.signal);
      const bytes = Buffer.concat(chunks);
      try {
        if (diagnostic) diagnostic.stage = 'json';
        if (route === 'revoke' && response.status === 200 && !bytes.length) return undefined;
        if (!/^application\/(?:json|jwk-set\+json)(?:\s*;|$)/i.test(response.headers.get('content-type') ?? '')) authFailure('oauth_http_content_refused');
        let data: unknown;
        try { data = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)); }
        catch { authFailure('oauth_http_json_refused'); }
        if (response.status !== 200) {
          const code = z.object({ error: z.string() }).safeParse(data);
          if (route === 'token' && code.success && errorCodes.has(code.data.error)) authFailure(`oauth_remote_${code.data.error}`);
          authFailure(response.status === 429 ? 'oauth_http_rate_limited' : 'oauth_http_rejected');
        }
        if (route === 'revoke') authFailure('oauth_revocation_unconfirmed');
        if (diagnostic) diagnostic.stage = 'complete';
        return data;
      } finally { bytes.fill(0); }
    } catch (error) {
      if (expired) authFailure('oauth_http_timeout');
      if (signal.aborted) authFailure('oauth_cancelled');
      if (error instanceof SubscriptionAuthFailure) throw error;
      authFailure('oauth_http_failed');
    } finally {
      clearTimeout(timer); signal.removeEventListener('abort', abort); controller.abort();
      if (reader) void reader.cancel().catch(() => {});
      else void responseBody?.cancel().catch(() => {});
      for (const chunk of chunks) chunk.fill(0);
    }
  }
  async discover(signal: AbortSignal): Promise<void> {
    assertAuthActive(signal); const now = authTime(this.#clock);
    if (this.#discoveryAt !== undefined && now >= this.#discoveryAt && now - this.#discoveryAt < AUTH_HTTP_LIMITS.cacheMs) return;
    if (!discoverySchema.safeParse(await this.request('discovery', signal)).success) authFailure('oauth_discovery_refused');
    assertAuthActive(signal); this.#discoveryAt = authTime(this.#clock);
  }
  private async keys(kid: string, signal: AbortSignal): Promise<KeyResolver> {
    const now = authTime(this.#clock), cached = this.#keys;
    if (cached && now >= cached.at && now - cached.at < AUTH_HTTP_LIMITS.cacheMs && cached.kids.has(kid)) return cached.resolver;
    if (this.#lastKeyFetch !== undefined && now - this.#lastKeyFetch < AUTH_HTTP_LIMITS.keyCooldownMs) authFailure('oauth_jwks_cooldown');
    this.#lastKeyFetch = now;
    const parsed = keySetSchema.safeParse(await this.request('jwks', signal));
    if (!parsed.success) authFailure('oauth_jwks_refused');
    const kids = new Set(parsed.data.keys.map(key => key.kid));
    if (kids.size !== parsed.data.keys.length) authFailure('oauth_jwks_refused');
    assertAuthActive(signal);
    this.#keys = { resolver: createLocalJWKSet({ keys: parsed.data.keys.map(key => ({
      kty: key.kty, kid: key.kid, n: key.n, e: key.e, alg: 'RS256', use: 'sig',
    })) }), kids, at: authTime(this.#clock) };
    if (!kids.has(kid)) authFailure('oauth_jwks_key_missing');
    return this.#keys.resolver;
  }
  async validateTokens(raw: unknown, expected: TokenExpectation, signal: AbortSignal): Promise<SubscriptionTokens> {
    assertAuthActive(signal);
    const parsed = responseSchema.safeParse(raw);
    if (!parsed.success) authFailure('oauth_token_response_refused');
    const value = parsed.data, receivedAt = authTime(this.#clock);
    const previous = expected.previous && subscriptionTokensSchema.safeParse(expected.previous);
    if (previous && (!previous.success || !expected.refresh || !expected.identity ||
      !sameSubscriptionIdentity(previous.data.identity, expected.identity) || previous.data.identity.clientId !== expected.clientId ||
      previous.data.nonce !== expected.nonce)) authFailure('oauth_refresh_binding_refused');
    const retained = previous?.success ? previous.data : undefined;
    const idToken = value.id_token ?? retained?.idToken, scope = value.scope ?? retained?.scopes.join(' ');
    if (!idToken || !scope) authFailure('oauth_token_response_refused');
    await this.discover(signal);
    try {
      let identity = retained?.identity, profile = retained?.profile;
      if (value.id_token) {
        const header = decodeProtectedHeader(value.id_token);
        if (header.alg !== 'RS256' || typeof header.kid !== 'string' || !header.kid || header.kid.length > 256 ||
          header.jku || header.jwk || header.x5u || header.crit) authFailure('oauth_id_token_refused');
        const resolver = await this.keys(header.kid, signal);
        const { payload } = await jwtVerify(value.id_token, resolver, {
          issuer: SUBSCRIPTION_OAUTH.issuer, audience: expected.clientId, algorithms: ['RS256'],
          requiredClaims: ['sub', 'exp', 'iat'], clockTolerance: 5, currentDate: new Date(authTime(this.#clock)),
        });
        assertAuthActive(signal);
        if (!Number.isSafeInteger(payload.iat) || !Number.isSafeInteger(payload.exp) || payload.iat! > this.#clock() / 1000 + 5 ||
          payload.exp! <= payload.iat! || (payload.azp !== undefined && payload.azp !== expected.clientId) ||
          (Array.isArray(payload.aud) && payload.aud.length > 1 && payload.azp !== expected.clientId) ||
          ((!expected.refresh || payload.nonce !== undefined) && !equalSecret(payload.nonce, expected.nonce))) authFailure('oauth_id_token_refused');
        identity = subscriptionIdentitySchema.parse({ issuer: payload.iss, subject: payload.sub, clientId: expected.clientId });
        const email = subscriptionProfileSchema.shape.email.safeParse(payload.email);
        const name = subscriptionProfileSchema.shape.name.safeParse(payload.name);
        profile = { ...(email.success && email.data ? { email: email.data } : {}),
          ...(name.success && name.data ? { name: name.data } : {}) };
      }
      if (!identity) authFailure('oauth_id_token_refused');
      if (expected.identity && !sameSubscriptionIdentity(identity, expected.identity)) authFailure('oauth_identity_mismatch');
      const scopes = scope.split(' ');
      if (scopes.length > 32 || new Set(scopes).size !== scopes.length || scopes.some(scope => !/^[\x21\x23-\x5b\x5d-\x7e]{1,256}$/.test(scope))) authFailure('oauth_grant_refused');
      for (const scope of ['openid', 'offline_access', 'resource.invoke', 'chatgpt.tokens.use.direct']) {
        if (!scopes.includes(scope)) authFailure('oauth_plan_grant_missing');
      }
      const earliest = value.earliest_refresh_at;
      const refreshAfter = earliest === undefined ? receivedAt : typeof earliest === 'number' ? earliest * 1000 : Date.parse(earliest);
      assertAuthActive(signal);
      return subscriptionTokensSchema.parse({ identity, ...(profile ? { profile } : {}), accessToken: value.access_token, refreshToken: value.refresh_token,
        idToken, nonce: expected.nonce, scopes, receivedAt, expiresAt: receivedAt + value.expires_in * 1000,
        refreshAfter: Math.max(receivedAt, refreshAfter) });
    } catch (error) {
      if (error instanceof SubscriptionAuthFailure) throw error;
      authFailure('oauth_id_token_refused');
    }
  }
  async exchange(form: URLSearchParams, expected: TokenExpectation, signal: AbortSignal): Promise<SubscriptionTokens> {
    await this.discover(signal);
    const raw = await this.request('token', signal, form);
    return this.validateTokens(raw, expected, signal);
  }
  async revoke(form: URLSearchParams, signal: AbortSignal): Promise<void> {
    await this.discover(signal); await this.request('revoke', signal, form);
  }
  async models(token: string, signal: AbortSignal): Promise<SubscriptionModel[]> {
    const parsed = z.object({ models: z.array(z.object({ slug: z.string().min(1).max(200).regex(/^[A-Za-z0-9_.:-]+$/),
      display_name: z.string().min(1).max(200).regex(/^[^\x00-\x1f\x7f]+$/), visibility: z.string().max(64) })).max(AUTH_HTTP_LIMITS.models) })
      .safeParse(await this.request('models', signal, undefined, token));
    if (!parsed.success) authFailure('oauth_models_refused');
    const models = parsed.data.models.filter(model => model.visibility === 'list');
    if (new Set(models.map(model => model.slug)).size !== models.length) authFailure('oauth_models_refused');
    return models.map(model => ({ slug: model.slug, displayName: model.display_name }));
  }
}
