import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createHash, randomUUID } from 'node:crypto';
import { OAUTH_LIMITS, SUBSCRIPTION_OAUTH, SubscriptionAuthFailure, SubscriptionOAuthAttempt,
  subscriptionRefreshForm, subscriptionRevocationForm } from '../src/providers/subscription-oauth';

const options = () => ({ hostId: `urn:uuid:${randomUUID()}`, redirectUri: 'http://127.0.0.1:54321/auth/callback' });
const registration = () => ({ issuer: SUBSCRIPTION_OAUTH.issuer, subject: 'verified-subject', clientId: 'oaiapp_original',
  idTokenHint: 'synthetic.retained.token' });
function callback(attempt: SubscriptionOAuthAttempt, changes: Record<string, string | null> = {}) {
  const auth = new URL(attempt.authorizationUrl()), uri = new URL(auth.searchParams.get('redirect_uri')!);
  uri.search = new URLSearchParams({ code: 'synthetic-private-code', state: auth.searchParams.get('state')!,
    client_id: 'oaiapp_new', ...Object.fromEntries(Object.entries(changes).filter(([,value]) => value !== null)) }).toString();
  for (const [key,value] of Object.entries(changes)) if (value === null) uri.searchParams.delete(key);
  return uri.href;
}
function refusal(work: () => unknown, code: string) {
  assert.throws(work, error => error instanceof SubscriptionAuthFailure && error.message === code && error.code === code);
}

test('subscription OAuth generates independent PKCE/state/nonce, exact direct scopes and issued-client code exchange', () => {
  const input = options(), first = new SubscriptionOAuthAttempt(input), second = new SubscriptionOAuthAttempt(input);
  const a = new URL(first.authorizationUrl()), b = new URL(second.authorizationUrl());
  assert.equal(a.origin + a.pathname, SUBSCRIPTION_OAUTH.authorize);
  for (const key of ['state','nonce','code_challenge']) {
    assert.match(a.searchParams.get(key)!, /^[A-Za-z0-9_-]{43}$/);
    assert.notEqual(a.searchParams.get(key), b.searchParams.get(key));
  }
  assert.equal(a.searchParams.get('client_id'), 'dynamic_agent_client');
  assert.equal(a.searchParams.get('agent_name_hint'), 'Tutor'); assert.equal(a.searchParams.get('ext_agent_host_id'), input.hostId);
  assert.equal(a.searchParams.get('scope'), SUBSCRIPTION_OAUTH.scopes); assert.equal(a.searchParams.get('resource'), SUBSCRIPTION_OAUTH.resource);
  assert.equal(a.searchParams.get('code_challenge_method'), 'S256');
  const exchange = first.consumeCallback(callback(first, { scope: 'untrusted-callback-scope' }));
  assert.equal(exchange.clientId, 'oaiapp_new'); assert.equal(exchange.expectedIdentity, undefined);
  assert.equal(exchange.expectedNonce, a.searchParams.get('nonce'));
  assert.equal(exchange.body.get('client_id'), 'oaiapp_new'); assert.equal(exchange.body.get('grant_type'), 'authorization_code');
  assert.equal(exchange.body.get('redirect_uri'), input.redirectUri); assert.equal(exchange.body.get('resource'), SUBSCRIPTION_OAUTH.resource);
  assert.equal(exchange.body.has('client_secret'), false); assert.equal(exchange.body.has('scope'), false);
  assert.match(exchange.body.get('code_verifier')!, /^[A-Za-z0-9_-]{86}$/);
  assert.equal(createHash('sha256').update(exchange.body.get('code_verifier')!).digest('base64url'), a.searchParams.get('code_challenge'));
  first.assertExchangeActive(); assert.equal(JSON.stringify(first), '{}');
});

test('subscription reauthorization retains the selected subject/client/host and never substitutes registrations', () => {
  const input = { ...options(), registration: registration() }, attempt = new SubscriptionOAuthAttempt(input);
  const auth = new URL(attempt.authorizationUrl());
  assert.equal(auth.searchParams.get('client_id'), 'oaiapp_original');
  assert.equal(auth.searchParams.has('agent_name_hint'), false); assert.equal(auth.searchParams.get('id_token_hint'), 'synthetic.retained.token');
  input.registration.clientId = 'oaiapp_mutated'; input.registration.subject = 'changed'; input.hostId = `urn:uuid:${randomUUID()}`;
  const request = attempt.consumeCallback(callback(attempt, { client_id: null }));
  assert.equal(request.clientId, 'oaiapp_original');
  assert.deepEqual(request.expectedIdentity, { issuer: SUBSCRIPTION_OAUTH.issuer, clientId: 'oaiapp_original', subject: 'verified-subject' });
  for (const returned of ['oaiapp_different-workspace', 'dynamic_agent_client', '']) {
    const selected = new SubscriptionOAuthAttempt({ ...options(), registration: registration() });
    refusal(() => selected.consumeCallback(callback(selected, { client_id: returned })), 'oauth_registration_mismatch');
  }
});

test('subscription callbacks consume once, bind state, reject duplicate parameters and never expose OAuth errors', () => {
  for (const [changes, code] of [
    [{ state: 'wrong-private-state' }, 'oauth_state_mismatch'], [{ state: null }, 'oauth_state_mismatch'],
    [{ iss: 'https://untrusted.invalid' }, 'oauth_issuer_mismatch'],
    [{ code: null }, 'oauth_code_missing'], [{ code: '' }, 'oauth_code_missing'],
    [{ client_id: null }, 'oauth_registration_incomplete'], [{ client_id: 'dynamic_agent_client' }, 'oauth_registration_incomplete'],
    [{ error: 'access_denied', error_description: 'PRIVATE-DETAIL' }, 'oauth_consent_declined'],
    [{ error: 'PRIVATE-REMOTE-ERROR' }, 'oauth_authorization_failed'],
    [{ error: 'access_denied', state: 'wrong' }, 'oauth_state_mismatch'],
  ] as const) {
    const attempt = new SubscriptionOAuthAttempt(options()), uri = callback(attempt, changes);
    refusal(() => attempt.consumeCallback(uri), code);
    refusal(() => attempt.consumeCallback(uri), 'oauth_attempt_inactive');
    assert.equal(JSON.stringify(attempt), '{}');
  }
  for (const key of ['code','state','client_id','scope','unknown']) {
    const attempt = new SubscriptionOAuthAttempt(options()), uri = callback(attempt);
    refusal(() => attempt.consumeCallback(`${uri}&${key}=one&${key}=two`), 'oauth_callback_refused');
  }
  const attempt = new SubscriptionOAuthAttempt(options()), uri = callback(attempt); attempt.consumeCallback(uri);
  refusal(() => attempt.consumeCallback(uri), 'oauth_attempt_inactive');
});

test('subscription attempt cancellation/expiry refuses late callbacks and late exchange completion', () => {
  let now = 10_000;
  const cancelled = new SubscriptionOAuthAttempt(options(), () => now), uri = callback(cancelled);
  cancelled.cancel(); cancelled.cancel(); refusal(() => cancelled.consumeCallback(uri), 'oauth_attempt_inactive');
  const pending = new SubscriptionOAuthAttempt(options(), () => now); pending.consumeCallback(callback(pending));
  pending.cancel(); refusal(() => pending.assertExchangeActive(), 'oauth_attempt_inactive');
  const expired = new SubscriptionOAuthAttempt(options(), () => now), expiredUri = callback(expired);
  now += OAUTH_LIMITS.attemptMs; refusal(() => expired.consumeCallback(expiredUri), 'oauth_attempt_inactive');
  const late = new SubscriptionOAuthAttempt(options(), () => now); late.consumeCallback(callback(late));
  now += OAUTH_LIMITS.attemptMs; refusal(() => late.assertExchangeActive(), 'oauth_attempt_inactive');
  const rollback = new SubscriptionOAuthAttempt(options(), () => now); now--;
  refusal(() => rollback.authorizationUrl(), 'oauth_attempt_inactive');
});

test('subscription OAuth accepts only the exact canonical loopback URI and refuses unsafe host/registration options', () => {
  for (const redirectUri of ['http://localhost:54321/auth/callback','http://127.1:54321/auth/callback',
    'https://127.0.0.1:54321/auth/callback','http://127.0.0.1:54321/callback','http://127.0.0.1:54321/auth/callback?',
    'http://127.0.0.1:54321/auth/callback#secret','http://user@127.0.0.1:54321/auth/callback','http://127.0.0.1:80/auth/callback']) {
    refusal(() => new SubscriptionOAuthAttempt({ ...options(), redirectUri }), 'oauth_redirect_refused');
  }
  refusal(() => new SubscriptionOAuthAttempt({ ...options(), hostId: 'source-shared-machine-name' }), 'oauth_host_refused');
  refusal(() => new SubscriptionOAuthAttempt({ ...options(), registration: { ...registration(), clientId: 'dynamic_agent_client' } }), 'oauth_options_refused');
  refusal(() => new SubscriptionOAuthAttempt(options(), () => NaN), 'oauth_clock_refused');
  for (const change of [(uri: string) => uri.replace('127.0.0.1','localhost'), (uri: string) => uri.replace('127.0.0.1','127.1'),
    (uri: string) => uri.replace(':54321',':54322'), (uri: string) => uri.replace('/auth/callback','/callback'),
    (uri: string) => `${uri}#private`, (uri: string) => `${uri}&oversize=${'x'.repeat(OAUTH_LIMITS.callbackChars)}`]) {
    const attempt = new SubscriptionOAuthAttempt(options());
    refusal(() => attempt.consumeCallback(change(callback(attempt))), 'oauth_callback_refused');
  }
});

test('subscription renewal/revocation forms stay with the issued public client and omit refresh scope', () => {
  const refresh = subscriptionRefreshForm('oaiapp_selected','generated-rotating-token');
  assert.deepEqual(Object.fromEntries(refresh), { grant_type: 'refresh_token', client_id: 'oaiapp_selected',
    refresh_token: 'generated-rotating-token', resource: SUBSCRIPTION_OAUTH.resource });
  assert.deepEqual(Object.fromEntries(subscriptionRevocationForm('oaiapp_selected','generated-rotating-token')),
    { client_id: 'oaiapp_selected', token: 'generated-rotating-token', token_type_hint: 'refresh_token' });
  for (const client of ['dynamic_agent_client','', 'private\ninvalid']) {
    refusal(() => subscriptionRefreshForm(client,'generated'), 'oauth_refresh_parameters_refused');
    refusal(() => subscriptionRevocationForm(client,'generated'), 'oauth_revocation_parameters_refused');
  }
  refusal(() => subscriptionRefreshForm('oaiapp_selected','x'.repeat(OAUTH_LIMITS.tokenChars + 1)), 'oauth_refresh_parameters_refused');
  refusal(() => subscriptionRevocationForm('oaiapp_selected',''), 'oauth_revocation_parameters_refused');
});
