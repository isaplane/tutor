import assert from 'node:assert/strict';
import { test } from 'node:test';
import { EventEmitter } from 'node:events';
import { Readable } from 'node:stream';
import type { IncomingMessage, ClientRequest } from 'node:http';
import type { request as HttpsRequest, RequestOptions } from 'node:https';
import { subscriptionNativeFetch } from '../src/providers/subscription-native-http';
import { SUBSCRIPTION_ENDPOINTS } from '../src/providers/subscription-http';
import { SubscriptionResponseClient, SUBSCRIPTION_RESPONSES_ENDPOINT } from '../src/providers/subscription-responses';
import { prepareSubscriptionRequest } from '../src/core/subscription-request';
import { FIXTURE_SUBSCRIPTION_POLICY, RESPONSE_MODEL, RESPONSE_TEXT, responseSse } from './support/subscription-responses';

function transport(options: { hold?: boolean; encoding?: string; status?: number; premature?: boolean; body?: string; contentType?: string | null } = {}) {
  const chunks = options.body === undefined ? [Buffer.from('first '), Buffer.from('α🙂')] : [Buffer.from(options.body)];
  const incoming = Readable.from(chunks) as unknown as IncomingMessage;
  incoming.headers = { ...(options.contentType === null ? {} : { 'content-type': options.contentType ?? 'application/json' }),
    'set-cookie': ['not-retained'], ...(options.encoding ? { 'content-encoding': options.encoding } : {}) };
  incoming.statusCode = options.status ?? 200; incoming.complete = !options.premature;
  let received: { url: string; options: RequestOptions; body?: unknown } | undefined, closed = false;
  const outgoing = new EventEmitter() as ClientRequest;
  outgoing.destroy = () => { closed = true; return outgoing; };
  let callback: ((response: IncomingMessage) => void) | undefined;
  outgoing.end = ((body: unknown) => { received!.body = body; if (!options.hold) queueMicrotask(() => callback!(incoming)); return outgoing; }) as ClientRequest['end'];
  const request = ((url: string, requestOptions: RequestOptions, handler: (response: IncomingMessage) => void) => {
    received = { url, options: requestOptions }; callback = handler; return outgoing;
  }) as unknown as typeof HttpsRequest;
  return { fetch: subscriptionNativeFetch(request), incoming, outgoing, received: () => received!, closed: () => closed,
    release: () => callback!(incoming) };
}
const init = (signal = new AbortController().signal): RequestInit => ({ method: 'POST', redirect: 'error', credentials: 'omit',
  headers: { accept: 'application/json', 'content-type': 'application/x-www-form-urlencoded', authorization: 'Bearer generated-private-token' },
  body: 'generated-private-form', signal });

test('native HTTPS pins official destinations, certificate verification, no cookies/redirects and exact private request bytes', async () => {
  const native = transport(), response = await native.fetch(SUBSCRIPTION_ENDPOINTS.token, init());
  assert.equal(await response.text(), 'first α🙂');
  const sent = native.received();
  assert.equal(sent.url, SUBSCRIPTION_ENDPOINTS.token); assert.equal(sent.body, 'generated-private-form');
  assert.equal(sent.options.rejectUnauthorized, true); assert.equal(sent.options.agent, false); assert.equal(sent.options.maxHeaderSize, 16 * 1024);
  const headers = sent.options.headers as Record<string, string>;
  assert.equal(headers.authorization, 'Bearer generated-private-token'); assert.equal(headers['accept-encoding'], 'identity');
  assert.equal(Number(headers['content-length']), Buffer.byteLength('generated-private-form'));
  assert.equal(headers.cookie, undefined); assert.equal(response.headers.has('set-cookie'), false);
  for (const url of ['https://example.invalid/', SUBSCRIPTION_ENDPOINTS.models + '?redirect=1', 'http://api.openai.com/v1/models'])
    await assert.rejects(native.fetch(url, init()), /native_request_refused/);
  for (const options of [{ ...init(), redirect: 'follow' as const }, { ...init(), credentials: 'include' as const },
    { ...init(), method: 'DELETE' }, { ...init(), body: 'x'.repeat(256 * 1024 + 1) }])
    await assert.rejects(native.fetch(SUBSCRIPTION_ENDPOINTS.token, options), /native_request_refused/);
  await assert.rejects(native.fetch(SUBSCRIPTION_ENDPOINTS.token, { ...init(), headers: { cookie: 'private' } }), /native_headers_refused/);
});

test('native HTTPS abort owns headers/body and rejects late arrivals without exposing request details', async () => {
  const header = transport({ hold: true }), controller = new AbortController();
  const waiting = header.fetch(SUBSCRIPTION_ENDPOINTS.token, init(controller.signal));
  const rejected = assert.rejects(waiting, (error: Error) => { assert.equal(error.message, 'subscription_native_http_failed'); return true; });
  controller.abort(); await rejected; assert.equal(header.closed(), true);
  header.release(); assert.equal(header.incoming.destroyed, true);
  const body = transport(), stream = await body.fetch(SUBSCRIPTION_ENDPOINTS.models, init());
  await stream.body!.cancel(); assert.equal(body.closed(), true); assert.equal(body.incoming.destroyed, true);
  const cancelled = transport();
  await assert.rejects(cancelled.fetch(SUBSCRIPTION_ENDPOINTS.token, init(AbortSignal.abort())), /native_cancelled/);
  assert.equal(cancelled.received(), undefined);
  const failed = transport({ hold: true }), pending = failed.fetch(SUBSCRIPTION_ENDPOINTS.models, init());
  const rejectedError = assert.rejects(pending, { message: 'subscription_native_http_failed' });
  failed.outgoing.emit('error', new Error('PRIVATE transport details')); await rejectedError;
  assert.equal(failed.closed(), true); failed.release(); assert.equal(failed.incoming.destroyed, true);
});

test('native HTTPS refuses unrequested compression, preserves refusal statuses and handles empty revocation responses', async () => {
  const compressed = transport({ encoding: 'gzip' });
  await assert.rejects(compressed.fetch(SUBSCRIPTION_ENDPOINTS.models, init()), /native_http_failed/);
  assert.equal(compressed.closed(), true);
  const redirected = transport({ status: 302 }), response = await redirected.fetch(SUBSCRIPTION_ENDPOINTS.models, init());
  assert.equal(response.status, 302); await response.body!.cancel();
  const empty = transport({ status: 204 }), revoked = await empty.fetch(SUBSCRIPTION_ENDPOINTS.revoke, init());
  assert.equal(revoked.status, 204); assert.equal(await revoked.text(), ''); assert.equal(empty.closed(), true);
});

test('native HTTPS bridge passes SSE to the response validator even with JSON or absent Content-Type', async () => {
  for (const contentType of ['application/json', null]) {
    const native = transport({ body: responseSse(), contentType });
    const client = new SubscriptionResponseClient(native.fetch, FIXTURE_SUBSCRIPTION_POLICY);
    const request = prepareSubscriptionRequest(RESPONSE_MODEL, JSON.stringify({ question: 'Generated', answer: 'Generated' }));
    const result = await client.respond(request, 'generated-bearer', new AbortController().signal);
    assert.equal(native.received().url, SUBSCRIPTION_RESPONSES_ENDPOINT); assert.equal(native.received().body, request.body);
    assert.equal(result.text, RESPONSE_TEXT); assert.equal(result.diagnostic.contentType, contentType === null ? 'missing' : 'json');
    assert.equal(client.requestCount, 1); assert.ok(native.closed() || native.incoming.readableEnded);
  }
});
