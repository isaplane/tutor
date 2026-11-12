import { createServer } from 'node:http';
import type { Socket } from 'node:net';
import { OAUTH_LIMITS, SubscriptionAuthFailure } from './subscription-oauth';
import { assertAuthActive, authFailure } from './subscription-http';

export interface OAuthLoopback {
  readonly redirectUri: string;
  readonly callback: Promise<string>;
  close(): Promise<void>;
}

/** One owned IPv4 listener, already bound when returned. No browser launch, token
 * handling, request logging, remote assets, CORS or response reflection. */
export async function bindSubscriptionLoopback(signal: AbortSignal, timeoutMs: number = OAUTH_LIMITS.attemptMs): Promise<OAuthLoopback> {
  assertAuthActive(signal);
  if (!Number.isInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > OAUTH_LIMITS.attemptMs) authFailure('oauth_listener_options_refused');
  let accept!: (url: string) => void, refuse!: (error: Error) => void;
  const callback = new Promise<string>((resolve, reject) => { accept = resolve; refuse = reject; });
  void callback.catch(() => {});
  let used = false, host = '', redirectUri = '', closing: Promise<void> | undefined;
  const sockets = new Set<Socket>();
  const server = createServer({ maxHeaderSize: OAUTH_LIMITS.callbackChars, requestTimeout: 5000,
    headersTimeout: 5000, keepAliveTimeout: 1 }, (request, response) => {
    response.setHeader('content-type', 'text/plain; charset=utf-8');
    response.setHeader('cache-control', 'no-store'); response.setHeader('referrer-policy', 'no-referrer');
    response.setHeader('content-security-policy', "default-src 'none'; frame-ancestors 'none'");
    response.setHeader('connection', 'close'); response.setHeader('x-content-type-options', 'nosniff');
    const raw = request.url ?? '';
    if (request.method !== 'GET' || request.socket.remoteAddress !== '127.0.0.1' || request.headers.host !== host ||
      request.headers['transfer-encoding'] || (request.headers['content-length'] && request.headers['content-length'] !== '0') ||
      raw.length > OAUTH_LIMITS.callbackChars || !raw.startsWith('/auth/callback?') || raw.includes('#')) {
      response.statusCode = 400; response.end('Request refused.'); return;
    }
    if (used) { response.statusCode = 410; response.end('Attempt closed.'); return; }
    used = true;
    response.end('Authorization received. Return to Tutor to see the result.', () => accept(`${redirectUri}${raw.slice('/auth/callback'.length)}`));
  });
  server.maxConnections = 8; server.maxRequestsPerSocket = 1;
  server.on('connection', socket => {
    sockets.add(socket); socket.setTimeout(5000, () => socket.destroy());
    socket.once('close', () => sockets.delete(socket));
  });
  server.on('clientError', (_error, socket) => socket.destroy());
  const close = (): Promise<void> => {
    if (closing) return closing;
    clearTimeout(timer); signal.removeEventListener('abort', abort);
    refuse(new SubscriptionAuthFailure('oauth_cancelled')); used = true;
    closing = new Promise<void>((resolve, reject) => {
      const guard = setTimeout(() => reject(new SubscriptionAuthFailure('oauth_listener_cleanup_failed')), 2500);
      server.close(error => {
        clearTimeout(guard);
        if (error && (error as NodeJS.ErrnoException).code !== 'ERR_SERVER_NOT_RUNNING') reject(new SubscriptionAuthFailure('oauth_listener_cleanup_failed'));
        else resolve();
      });
      for (const socket of sockets) socket.destroy();
    });
    return closing;
  };
  const abort = () => { refuse(new SubscriptionAuthFailure('oauth_cancelled')); void close().catch(() => {}); };
  const timer = setTimeout(() => { refuse(new SubscriptionAuthFailure('oauth_attempt_expired')); void close().catch(() => {}); }, timeoutMs);
  signal.addEventListener('abort', abort, { once: true });
  try {
    await new Promise<void>((resolve, reject) => {
      const failed = () => reject(new SubscriptionAuthFailure('oauth_listener_failed'));
      server.once('error', failed);
      server.once('close', failed);
      server.listen({ host: '127.0.0.1', port: 0, exclusive: true, signal }, () => {
        server.removeListener('close', failed); resolve();
      });
    });
    assertAuthActive(signal);
    const address = server.address();
    if (!address || typeof address === 'string' || address.address !== '127.0.0.1' || address.port < 1024) authFailure('oauth_listener_failed');
    host = `127.0.0.1:${address.port}`; redirectUri = `http://${host}/auth/callback`;
    return { redirectUri, callback, close };
  } catch (error) {
    await close();
    if (signal.aborted) authFailure('oauth_cancelled');
    if (error instanceof SubscriptionAuthFailure) throw error;
    authFailure('oauth_listener_failed');
  }
}
