import assert from 'node:assert/strict';
import { test } from 'node:test';
import { request } from 'node:http';
import { connect } from 'node:net';
import { bindSubscriptionLoopback } from '../src/providers/subscription-loopback';

function get(url: string, host?: string): Promise<{ status: number; body: string; headers: object }> {
  return new Promise((resolve, reject) => {
    const req = request(url, { ...(host ? { headers: { host } } : {}) }, response => {
      let body = ''; response.on('data', chunk => { body += chunk; });
      response.on('end', () => resolve({ status: response.statusCode!, body, headers: response.headers }));
    });
    req.on('error', reject); req.end();
  });
}

test('owned listener is bound to IPv4 loopback before launch; validates host/path, serves fixed text and closes sockets', async () => {
  const listener = await bindSubscriptionLoopback(new AbortController().signal), url = new URL(listener.redirectUri);
  assert.equal(url.hostname, '127.0.0.1'); assert.equal(url.pathname, '/auth/callback');
  const privateQuery = '?state=PRIVATE-STATE&code=PRIVATE-CODE&client_id=oaiapp_test';
  assert.equal((await get(`${listener.redirectUri}${privateQuery}`, 'untrusted.invalid')).status, 400);
  assert.equal((await get(`${url.origin}/other${privateQuery}`)).status, 400);
  const response = await get(`${listener.redirectUri}${privateQuery}`);
  assert.equal(response.status, 200); assert.ok(!response.body.includes('PRIVATE'));
  assert.equal((response.headers as Record<string, string>)['cache-control'], 'no-store');
  assert.equal(await listener.callback, `${listener.redirectUri}${privateQuery}`);
  assert.equal((await get(`${listener.redirectUri}${privateQuery}`)).status, 410);
  const socket = connect(Number(url.port), '127.0.0.1'); await new Promise<void>(resolve => socket.once('connect', resolve));
  socket.on('error', error => assert.equal((error as NodeJS.ErrnoException).code, 'ECONNRESET'));
  socket.write('GET /auth/callback? HTTP/1.1\r\n');
  const closed = new Promise<void>(resolve => socket.once('close', () => resolve()));
  await listener.close(); await closed; await listener.close();
  await assert.rejects(get(listener.redirectUri), /ECONNREFUSED/);
});

test('listener timeout/cancel reject pending callbacks, close the port and refuse binding after cancellation', async () => {
  const controller = new AbortController(), listener = await bindSubscriptionLoopback(controller.signal);
  controller.abort(); await assert.rejects(listener.callback, /cancelled/); await listener.close();
  await assert.rejects(get(listener.redirectUri), /ECONNREFUSED/);
  await assert.rejects(bindSubscriptionLoopback(controller.signal), /cancelled/);
  const expired = await bindSubscriptionLoopback(new AbortController().signal, 15);
  await assert.rejects(expired.callback, /expired/); await expired.close();
  await assert.rejects(get(expired.redirectUri), /ECONNREFUSED/);
});
