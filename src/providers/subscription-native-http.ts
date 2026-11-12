import { request as httpsRequest } from 'node:https';
import { SUBSCRIPTION_ENDPOINTS } from './subscription-http';
import { SUBSCRIPTION_RESPONSES_ENDPOINT } from './subscription-responses';

const endpoints = new Set<string>([...Object.values(SUBSCRIPTION_ENDPOINTS), SUBSCRIPTION_RESPONSES_ENDPOINT]);
/** Native HTTPS for Electron: never renderer fetch, cookies, redirects, a proxy
 * override or Obsidian requestUrl (which cannot own streaming cancellation).
 * Upper layers own decoded byte/time budgets and error redaction. */
export function subscriptionNativeFetch(request: typeof httpsRequest = httpsRequest): typeof fetch {
  return async (input, init) => {
    if (typeof input !== 'string' || !endpoints.has(input) || !init || init.redirect !== 'error' ||
      init.credentials !== 'omit' || !['GET', 'POST'].includes(init.method ?? '') ||
      (init.body !== undefined && (typeof init.body !== 'string' || Buffer.byteLength(init.body) > 256 * 1024)))
      throw new Error('subscription_native_request_refused');
    if (init.signal?.aborted) throw new Error('subscription_native_cancelled');
    const headers = new Headers(init.headers), allowed = ['authorization', 'accept', 'content-type'];
    if ([...headers.keys()].some(key => !allowed.includes(key))) throw new Error('subscription_native_headers_refused');
    headers.set('accept-encoding', 'identity');
    if (typeof init.body === 'string') headers.set('content-length', String(Buffer.byteLength(init.body)));
    return new Promise<Response>((resolve, reject) => {
      let body: import('node:http').IncomingMessage | undefined;
      let stream: ReadableStreamDefaultController<Uint8Array> | undefined, ended = false;
      const cleanup = () => init.signal?.removeEventListener('abort', abort);
      const fail = () => {
        if (!ended) { ended = true; cleanup(); outgoing.destroy(); body?.destroy(); stream?.error(new Error('subscription_native_http_failed')); }
        reject(new Error('subscription_native_http_failed'));
      };
      const abort = () => { outgoing.destroy(); body?.destroy(); fail(); };
      const outgoing = request(input, { method: init.method, headers: Object.fromEntries(headers),
        agent: false, rejectUnauthorized: true, maxHeaderSize: 16 * 1024 }, incoming => {
        body = incoming;
        if (ended || init.signal?.aborted || (incoming.headers['content-encoding'] && incoming.headers['content-encoding'] !== 'identity')) {
          abort(); return;
        }
        const responseHeaders = new Headers();
        for (const key of ['content-type', 'content-length', 'x-request-id']) {
          const value = incoming.headers[key];
          if (typeof value === 'string') responseHeaders.set(key, value);
        }
        incoming.pause();
        const readable = new ReadableStream<Uint8Array>({
          start(controller) {
            stream = controller;
            incoming.on('data', (chunk: Buffer) => { incoming.pause(); if (!ended) controller.enqueue(new Uint8Array(chunk)); });
            incoming.once('end', () => { if (!ended) { ended = true; cleanup(); controller.close(); } });
            incoming.once('error', fail); incoming.once('aborted', fail);
            incoming.once('close', () => { if (!incoming.complete) fail(); });
          },
          pull() { incoming.resume(); },
          cancel() { ended = true; cleanup(); outgoing.destroy(); incoming.destroy(); },
        });
        try {
          const status = incoming.statusCode ?? 0;
          if ([204, 205, 304].includes(status)) { void readable.cancel(); resolve(new Response(null, { status, headers: responseHeaders })); }
          else resolve(new Response(readable, { status, headers: responseHeaders }));
        } catch { abort(); }
      });
      outgoing.once('error', fail);
      init.signal?.addEventListener('abort', abort, { once: true });
      if (init.signal?.aborted) abort();
      else outgoing.end(init.body);
    });
  };
}
