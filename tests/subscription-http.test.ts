import assert from 'node:assert/strict';
import { test } from 'node:test';
import { generateKeyPair, exportJWK, SignJWT } from 'jose';
import { AUTH_HTTP_LIMITS, SubscriptionHttpClient, SUBSCRIPTION_ENDPOINTS } from '../src/providers/subscription-http';
import { SUBSCRIPTION_OAUTH } from '../src/providers/subscription-oauth';
import { jsonResponse, testAuthHttp, testTokens, testIdToken, testJwks, TEST_AUTH_NOW, TEST_DISCOVERY } from './support/subscription-auth';

const expectation = { clientId: 'oaiapp_test', nonce: 'nonce-A' };
const signal = () => new AbortController().signal;

test('account display metadata comes only from verified ID tokens and remains separate from identity', async () => {
  const { client } = testAuthHttp(), raw = await testTokens({ email: 'person@example.test', name: 'Example person' });
  const first = await client.validateTokens(raw, expectation, signal());
  assert.deepEqual(first.profile, { email: 'person@example.test', name: 'Example person' });
  const refresh = { ...expectation, refresh: true, identity: first.identity, previous: first };
  const retained = await client.validateTokens({ ...raw, id_token: undefined }, refresh, signal());
  assert.deepEqual(retained.profile, first.profile);
  const changed = await client.validateTokens(await testTokens({ email: 'updated@example.test', name: 'Updated' }), refresh, signal());
  assert.deepEqual(changed.identity, first.identity); assert.equal(changed.profile?.email, 'updated@example.test');
  await assert.rejects(client.validateTokens(await testTokens({ sub: 'different', email: 'person@example.test' }), refresh, signal()), /identity_mismatch/);
  const invalid = raw.id_token.split('.'); invalid[2] = Buffer.alloc(256, 1).toString('base64url');
  await assert.rejects(client.validateTokens({ ...raw, id_token: invalid.join('.') }, expectation, signal()), /id_token_refused/);
  for (const claims of [{ email: 'bad\naddress', name: '\u202eSpoof' }, { email: 'a'.repeat(321), name: 'x'.repeat(161) },
    { email: { secret: 'PRIVATE' }, name: ['PRIVATE'] }, {}]) {
    assert.deepEqual((await client.validateTokens(await testTokens(claims), refresh, signal())).profile, {});
  }
});

test('official JWT verification binds signature, issuer, audience, nonce, time and selected registration', async () => {
  const { client } = testAuthHttp(), raw = await testTokens();
  const tokens = await client.validateTokens(raw, expectation, signal());
  assert.deepEqual(tokens.identity, { issuer: SUBSCRIPTION_OAUTH.issuer, clientId: 'oaiapp_test', subject: 'subject-A' });
  assert.equal(tokens.expiresAt, TEST_AUTH_NOW + 3_600_000);
  assert.equal(tokens.refreshAfter, TEST_AUTH_NOW);
  for (const claims of [{ iss: 'https://untrusted.invalid' }, { aud: 'other-client' }, { sub: '' }, { exp: 1 },
    { exp: undefined }, { iat: undefined }, { iat: TEST_AUTH_NOW / 1000 + 60 }, { nbf: TEST_AUTH_NOW / 1000 + 60 },
    { nonce: 'wrong' }, { nonce: undefined }, { azp: 'other-client' }, { aud: ['oaiapp_test', 'other-client'] }]) {
    await assert.rejects(client.validateTokens({ ...raw, id_token: await testIdToken(claims) }, expectation, signal()), /oauth_id_token_refused/);
  }
  await assert.rejects(client.validateTokens(raw, { ...expectation, identity: { ...tokens.identity, subject: 'other-subject-same-email' } }, signal()), /identity_mismatch/);
  await assert.rejects(client.validateTokens(raw, { ...expectation, identity: { ...tokens.identity, clientId: 'other-workspace' } }, signal()), /identity_mismatch/);
  const multi = await testIdToken({ aud: ['oaiapp_test', 'other-client'], azp: 'oaiapp_test' });
  assert.equal((await client.validateTokens({ ...raw, id_token: multi }, expectation, signal())).identity.clientId, 'oaiapp_test');
  const bad = raw.id_token.split('.'); bad[2] = Buffer.alloc(256, 1).toString('base64url');
  await assert.rejects(client.validateTokens({ ...raw, id_token: bad.join('.') }, expectation, signal()), /id_token_refused/);
  for (const header of [{ jku: 'https://untrusted.invalid' }, { jwk: (await testJwks()).keys[0] }, { x5u: 'https://untrusted.invalid' }]) {
    await assert.rejects(client.validateTokens({ ...raw, id_token: await testIdToken({}, header) }, expectation, signal()), /id_token_refused/);
  }
  const unsigned = `${Buffer.from('{"alg":"none"}').toString('base64url')}.${Buffer.from('{}').toString('base64url')}.`;
  await assert.rejects(client.validateTokens({ ...raw, id_token: unsigned }, expectation, signal()), /id_token_refused/);
});

test('returned grant and renewable token shape are required; refresh may omit nonce but cannot change identity', async () => {
  const { client } = testAuthHttp(), raw = await testTokens();
  for (const change of [{ scope: 'openid email' }, { scope: '' }, { refresh_token: '' }, { token_type: 'Basic' },
    { expires_in: 0 }, { expires_in: 86401 }, { earliest_refresh_at: 'unrecognized-format' }, { scope: `${raw.scope} openid` }]) {
    await assert.rejects(client.validateTokens({ ...raw, ...change }, expectation, signal()), /oauth_(plan_grant_missing|grant_refused|token_response_refused)/);
  }
  const tokens = await client.validateTokens({ ...raw, id_token: await testIdToken({ nonce: undefined }) },
    { ...expectation, refresh: true, identity: { issuer: SUBSCRIPTION_OAUTH.issuer, subject: 'subject-A', clientId: 'oaiapp_test' } }, signal());
  assert.equal(tokens.nonce, expectation.nonce);
  await assert.rejects(client.validateTokens({ ...raw, id_token: await testIdToken({ nonce: 'another-attempt' }) }, { ...expectation, refresh: true }, signal()), /id_token_refused/);
  const previous = await client.validateTokens(raw, expectation, signal());
  const omitted = { ...raw, id_token: undefined, scope: undefined, token_type: 'bearer', earliest_refresh_at: new Date(TEST_AUTH_NOW + 300_000).toISOString() };
  const refresh = { ...expectation, refresh: true, identity: previous.identity, previous };
  const renewed = await client.validateTokens(omitted, refresh, signal());
  assert.equal(renewed.idToken, previous.idToken); assert.deepEqual(renewed.scopes, previous.scopes);
  assert.equal(renewed.refreshAfter, TEST_AUTH_NOW + 300_000);
  await assert.rejects(client.validateTokens(omitted, expectation, signal()), /token_response_refused/);
  await assert.rejects(client.validateTokens(omitted, { ...refresh, identity: { ...previous.identity, subject: 'different' } }, signal()), /refresh_binding_refused/);
});

test('discovery pins every endpoint and required capabilities before any credential request', async () => {
  for (const changed of ['issuer', 'authorization_endpoint', 'token_endpoint', 'jwks_uri', 'revocation_endpoint']) {
    const { client, calls } = testAuthHttp(async route => route === 'discovery' ? jsonResponse({ ...TEST_DISCOVERY, [changed]: 'https://untrusted.invalid/token' }) : undefined);
    await assert.rejects(client.exchange(new URLSearchParams({ code: 'private-code' }), expectation, signal()), /discovery_refused/);
    assert.deepEqual(calls, [{ route: 'discovery', method: 'GET' }]);
  }
  for (const changed of ['id_token_signing_alg_values_supported', 'code_challenge_methods_supported', 'token_endpoint_auth_methods_supported']) {
    const { client } = testAuthHttp(async () => jsonResponse({ ...TEST_DISCOVERY, [changed]: [] }));
    await assert.rejects(client.discover(signal()), /discovery_refused/);
  }
});

test('HTTP refuses redirects, unexpected response URLs, media/JSON/size errors and exposes only fixed errors', async () => {
  const responses = [() => new Response(null, { status: 302, headers: { location: 'https://untrusted.invalid' } }),
    () => new Response('PRIVATE-HTML', { headers: { 'content-type': 'text/html' } }),
    () => new Response('PRIVATE-NOT-JSON', { headers: { 'content-type': 'application/json' } }),
    () => new Response('x', { headers: { 'content-length': `${AUTH_HTTP_LIMITS.bytes + 1}` } }),
    () => new Response('x'.repeat(AUTH_HTTP_LIMITS.bytes + 1)),
    () => { const response = jsonResponse(TEST_DISCOVERY); Object.defineProperty(response, 'url', { value: 'https://untrusted.invalid' }); return response; }];
  for (const response of responses) {
    const client = new SubscriptionHttpClient(async () => response());
    await assert.rejects(client.discover(signal()), error => error instanceof Error && /^oauth_http_/.test(error.message) && !JSON.stringify(error).includes('PRIVATE'));
  }
  const { client } = testAuthHttp(async (route, init) => {
    assert.equal(init.redirect, 'error'); assert.equal(init.credentials, 'omit'); assert.equal(init.cache, 'no-store');
    if (route === 'token') return jsonResponse({ error: 'invalid_grant', error_description: 'PRIVATE' }, 400);
    return undefined;
  });
  await assert.rejects(client.exchange(new URLSearchParams({ code: 'private' }), expectation, signal()), /^Error: oauth_remote_invalid_grant$/);
});

test('HTTP cancellation/deadlines cover fetch and streamed body and refuse late completions', async () => {
  const stopped = new AbortController(); stopped.abort(); let calls = 0;
  const client = new SubscriptionHttpClient(async () => { calls++; return jsonResponse(TEST_DISCOVERY); });
  await assert.rejects(client.discover(stopped.signal), /cancelled/); assert.equal(calls, 0);
  let late!: (value: Response) => void;
  const hanging = new SubscriptionHttpClient(async () => new Promise<Response>(resolve => { late = resolve; }), Date.now, 15);
  await assert.rejects(hanging.discover(signal()), /timeout/); late(jsonResponse(TEST_DISCOVERY));
  let cancelled = false;
  const streamed = new SubscriptionHttpClient(async () => new Response(new ReadableStream({ cancel() { cancelled = true; } }),
    { headers: { 'content-type': 'application/json' } }), Date.now, 15);
  await assert.rejects(streamed.discover(signal()), /timeout/); assert.equal(cancelled, true);
  const controller = new AbortController();
  const aborting = new SubscriptionHttpClient(async () => { controller.abort(); return jsonResponse(TEST_DISCOVERY); });
  await assert.rejects(aborting.discover(controller.signal), /cancelled/);
});

test('JWKS cache is bounded and unknown-key rotation is rate limited without signature-error retries', async () => {
  let now = TEST_AUTH_NOW, rotated = false;
  const key = await generateKeyPair('RS256', { extractable: true }), newJwk = { ...await exportJWK(key.publicKey), kid: 'rotated', use: 'sig', alg: 'RS256' };
  const { client, calls } = testAuthHttp(async route => route === 'jwks' && rotated ? jsonResponse({ keys: [newJwk] }) : undefined, () => now);
  const raw = await testTokens(); await client.validateTokens(raw, expectation, signal()); await client.validateTokens(raw, expectation, signal());
  assert.equal(calls.filter(call => call.route === 'jwks').length, 1);
  const changed = { ...raw, id_token: await new SignJWT({ iss: SUBSCRIPTION_OAUTH.issuer, sub: 'subject-A', aud: expectation.clientId,
    nonce: expectation.nonce, iat: now / 1000, exp: now / 1000 + 3600 }).setProtectedHeader({ alg: 'RS256', kid: 'rotated' }).sign(key.privateKey) };
  await assert.rejects(client.validateTokens(changed, expectation, signal()), /jwks_cooldown/);
  now += AUTH_HTTP_LIMITS.keyCooldownMs; rotated = true;
  await client.validateTokens(changed, expectation, signal());
  assert.equal(calls.filter(call => call.route === 'jwks').length, 2);
  const jwks = await testJwks();
  for (const keys of [[...jwks.keys, ...jwks.keys], [{ ...jwks.keys[0], d: 'private-key' }], Array(17).fill(jwks.keys[0])]) {
    const invalid = testAuthHttp(async route => route === 'jwks' ? jsonResponse({ keys }) : undefined);
    await assert.rejects(invalid.client.validateTokens(raw, expectation, signal()), /jwks_refused/);
  }
});

test('model metadata sends only the selected bearer to the official catalog; revocation requires empty HTTP 200', async () => {
  const { client, calls } = testAuthHttp(async (route, init) => {
    if (route === 'models') {
      assert.equal((init.headers as Record<string, string>).authorization, 'Bearer generated-access');
      return jsonResponse({ models: [{ slug: 'hidden', display_name: 'Hidden', visibility: 'hide' },
        { slug: 'visible', display_name: 'Visible', visibility: 'list' }] });
    }
    return undefined;
  });
  assert.deepEqual(await client.models('generated-access', signal()), [{ slug: 'visible', displayName: 'Visible' }]);
  await client.revoke(new URLSearchParams({ token: 'synthetic' }), signal());
  assert.ok(calls.every(call => call.route !== 'responses'));
  const invalid = testAuthHttp(async route => route === 'revoke' ? jsonResponse({ private: 'not-success' }) : undefined);
  await assert.rejects(invalid.client.revoke(new URLSearchParams({ token: 'synthetic' }), signal()), /revocation_unconfirmed/);
  const duplicates = testAuthHttp(async route => route === 'models' ? jsonResponse({ models: Array(2).fill({ slug: 'same', display_name: 'Same', visibility: 'list' }) }) : undefined);
  await assert.rejects(duplicates.client.models('generated', signal()), /models_refused/);
  assert.equal(SUBSCRIPTION_ENDPOINTS.models, 'https://api.openai.com/v1/models');
});

test('catalog has a separate bounded budget and projects only visible model names, never rich remote content', async () => {
  const raw = JSON.stringify({ models: [{ slug: 'visible', display_name: 'Visible', visibility: 'list',
    instructions: 'PRIVATE-REMOTE-CONTENT'.repeat(20_000) }] });
  assert.ok(Buffer.byteLength(raw) > AUTH_HTTP_LIMITS.bytes);
  const body = raw.padEnd(AUTH_HTTP_LIMITS.catalogBytes, ' ');
  const { client, calls } = testAuthHttp(async route => route === 'models' ? new Response(body,
    { headers: { 'content-type': 'application/json', 'content-length': String(Buffer.byteLength(body)) } }) : undefined);
  assert.deepEqual(await client.models('generated-access', signal()), [{ slug: 'visible', displayName: 'Visible' }]);
  assert.deepEqual(client.lastCatalogHttp, { stage: 'complete', status: 200, byteLimit: AUTH_HTTP_LIMITS.catalogBytes,
    declaredBytes: AUTH_HTTP_LIMITS.catalogBytes, receivedBytes: AUTH_HTTP_LIMITS.catalogBytes, sizeRefusal: null });
  const snapshot = client.lastCatalogHttp!; snapshot.status = 999;
  assert.equal(client.lastCatalogHttp!.status, 200);
  assert.ok(!JSON.stringify(client.lastCatalogHttp).includes('PRIVATE'));
  assert.deepEqual(calls, [{ route: 'models', method: 'GET' }]);
  const oversized = testAuthHttp(async route => route === 'models' ? jsonResponse({ models:
    Array.from({ length: AUTH_HTTP_LIMITS.models + 1 }, (_, i) => ({ slug: `model-${i}`, display_name: 'Fixture', visibility: 'list' })) }) : undefined);
  await assert.rejects(oversized.client.models('generated', signal()), /models_refused/);
});

test('authentication and discovery responses retain the smaller limit independently of the catalog', async () => {
  for (const endpoint of ['discovery', 'jwks', 'token', 'revoke']) {
    const { client, calls } = testAuthHttp(async route => route === endpoint ? jsonResponse({ private: 'x'.repeat(AUTH_HTTP_LIMITS.bytes) }) : undefined);
    const action = endpoint === 'discovery' ? client.discover(signal())
      : endpoint === 'jwks' ? client.validateTokens(await testTokens(), expectation, signal())
      : endpoint === 'token' ? client.exchange(new URLSearchParams({ code: 'generated' }), expectation, signal())
      : client.revoke(new URLSearchParams({ token: 'generated' }), signal());
    await assert.rejects(action, /oauth_http_response_bounds/);
    assert.equal(calls.filter(call => call.route === endpoint).length, 1);
    assert.equal(client.lastCatalogHttp, undefined);
  }
});

test('catalog diagnostics distinguish invalid headers, declared overflow and streamed overflow without remote text or retries', async () => {
  const limit = AUTH_HTTP_LIMITS.catalogBytes;
  for (const item of [
    { length: 'PRIVATE-INVALID-LENGTH', bodyBytes: 0, declaredBytes: null, reason: 'invalid_length' },
    { length: '99999999999999999999', bodyBytes: 0, declaredBytes: null, reason: 'invalid_length' },
    { length: String(limit + 1), bodyBytes: 0, declaredBytes: limit + 1, reason: 'declared_length' },
    { length: undefined, bodyBytes: limit + 1, declaredBytes: null, reason: 'streamed_body' },
    // A compressed/incorrectly small wire length must not bypass the decoded-body cap.
    { length: '100', bodyBytes: limit + 1, declaredBytes: 100, reason: 'streamed_body' },
  ]) {
    let cancelled = false;
    const { client, calls } = testAuthHttp(async () => new Response(new ReadableStream<Uint8Array>({
      start(controller) { if (item.bodyBytes) controller.enqueue(new Uint8Array(item.bodyBytes).fill(120)); },
      cancel() { cancelled = true; },
    }), { headers: { 'content-type': 'application/json', ...(item.length ? { 'content-length': item.length } : {}) } }));
    await assert.rejects(client.models('generated-access', signal()), /^Error: oauth_http_response_bounds$/);
    assert.deepEqual(client.lastCatalogHttp, { stage: item.bodyBytes ? 'body' : 'headers', status: 200, byteLimit: limit,
      declaredBytes: item.declaredBytes, receivedBytes: item.bodyBytes, sizeRefusal: item.reason });
    assert.equal(cancelled, true); assert.equal(calls.length, 1);
    assert.ok(!JSON.stringify(client.lastCatalogHttp).includes('PRIVATE'));
  }
});

test('catalog deadlines and cancellation retain safe progress and close the owned body', async () => {
  let cancelled = false;
  const client = new SubscriptionHttpClient(async () => new Response(new ReadableStream({
    start(controller) { controller.enqueue(new TextEncoder().encode('{')); }, cancel() { cancelled = true; },
  }), { headers: { 'content-type': 'application/json' } }), Date.now, 15);
  await assert.rejects(client.models('generated', signal()), /oauth_http_timeout/);
  assert.equal(cancelled, true);
  assert.deepEqual(client.lastCatalogHttp, { stage: 'body', status: 200, byteLimit: AUTH_HTTP_LIMITS.catalogBytes,
    declaredBytes: null, receivedBytes: 1, sizeRefusal: null });
  const stopped = new AbortController(); stopped.abort();
  await assert.rejects(client.models('generated', stopped.signal), /oauth_cancelled/);
  assert.deepEqual(client.lastCatalogHttp, { stage: 'request', status: null, byteLimit: AUTH_HTTP_LIMITS.catalogBytes,
    declaredBytes: null, receivedBytes: 0, sizeRefusal: null });
});
