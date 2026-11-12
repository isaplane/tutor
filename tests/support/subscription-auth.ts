import { generateKeyPair, exportJWK, SignJWT } from 'jose';
import { SUBSCRIPTION_ENDPOINTS, SubscriptionHttpClient } from '../../src/providers/subscription-http';
import { SUBSCRIPTION_OAUTH } from '../../src/providers/subscription-oauth';

export const TEST_AUTH_NOW = 1_800_000_000_000;
const keyPromise = generateKeyPair('RS256', { extractable: true });
export const TEST_DISCOVERY = { issuer: SUBSCRIPTION_OAUTH.issuer, authorization_endpoint: SUBSCRIPTION_OAUTH.authorize,
  token_endpoint: SUBSCRIPTION_ENDPOINTS.token, jwks_uri: SUBSCRIPTION_ENDPOINTS.jwks, revocation_endpoint: SUBSCRIPTION_ENDPOINTS.revoke,
  id_token_signing_alg_values_supported: ['RS256'], code_challenge_methods_supported: ['S256'], token_endpoint_auth_methods_supported: ['none'] };
export async function testJwks(kid = 'fixture-key') {
  return { keys: [{ ...await exportJWK((await keyPromise).publicKey), kid, use: 'sig', alg: 'RS256' }] };
}
export async function testIdToken(claims: Record<string, unknown> = {}, header: Record<string, unknown> = {}) {
  return new SignJWT({ iss: SUBSCRIPTION_OAUTH.issuer, aud: 'oaiapp_test', sub: 'subject-A',
    iat: TEST_AUTH_NOW / 1000, exp: TEST_AUTH_NOW / 1000 + 3600, nonce: 'nonce-A', ...claims })
    .setProtectedHeader({ alg: 'RS256', kid: 'fixture-key', ...header }).sign((await keyPromise).privateKey);
}
export async function testTokens(claims: Record<string, unknown> = {}) {
  return { access_token: 'generated-access-token', refresh_token: 'generated-refresh-token', id_token: await testIdToken(claims),
    token_type: 'Bearer', expires_in: 3600, scope: SUBSCRIPTION_OAUTH.scopes };
}
export function jsonResponse(value: unknown, status = 200): Response {
  return new Response(JSON.stringify(value), { status, headers: { 'content-type': 'application/json' } });
}
export function testAuthHttp(handler?: (route: keyof typeof SUBSCRIPTION_ENDPOINTS, init: RequestInit) => Promise<Response | undefined>,
  clock: () => number = () => TEST_AUTH_NOW, timeout = 1000) {
  const calls: { route: string; method: string | undefined }[] = [];
  const fetcher: typeof fetch = async (url, init) => {
    const route = (Object.keys(SUBSCRIPTION_ENDPOINTS) as (keyof typeof SUBSCRIPTION_ENDPOINTS)[])
      .find(key => SUBSCRIPTION_ENDPOINTS[key] === url);
    if (!route || !init) throw new Error('Fixture received an unexpected endpoint');
    calls.push({ route, method: init.method });
    const override = await handler?.(route, init); if (override) return override;
    if (route === 'discovery') return jsonResponse(TEST_DISCOVERY);
    if (route === 'jwks') return jsonResponse(await testJwks());
    if (route === 'token') return jsonResponse(await testTokens());
    if (route === 'revoke') return new Response(null, { status: 200 });
    return jsonResponse({ models: [{ slug: 'fixture-model', display_name: 'Fixture model', visibility: 'list' }] });
  };
  return { client: new SubscriptionHttpClient(fetcher, clock, timeout), calls };
}
