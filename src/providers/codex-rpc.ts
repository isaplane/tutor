import type { ChildProcessWithoutNullStreams } from 'node:child_process';
import { StringDecoder } from 'node:string_decoder';
import { bytes } from '../core/canonical';

export class ProviderFailure extends Error {
  constructor(readonly code: string) { super(code); }
}
export interface RpcNotice { method: string; params?: Record<string, unknown> }
export interface RpcSession {
  request(method: string, params?: unknown): Promise<unknown>;
  notify(method: string): void;
  next(signal?: AbortSignal): Promise<RpcNotice>;
  stop(): Promise<void>;
}
export const RPC_LIMITS = Object.freeze({ lineBytes: 256 * 1024, queuedBytes: 512 * 1024, notices: 512, pending: 8, deadlineMs: 30_000 });

/** Bounded stdio driver; raw stderr, RPC errors, tokens and model text never enter
 * diagnostics. Production does not create a child while readiness is unresolved. */
export class StdioRpc implements RpcSession {
  private partial = '';
  private decoder = new StringDecoder('utf8');
  private notices: RpcNotice[] = [];
  private queuedBytes = 0;
  private pending = new Map<number, { resolve: (value: unknown) => void; reject: (e: Error) => void; timer: ReturnType<typeof setTimeout> }>();
  private waiter: { resolve: (n: RpcNotice) => void; reject: (e: Error) => void } | undefined;
  private fault: Error | undefined;
  private id = 0;
  private stopping: Promise<void> | undefined;
  constructor(private child: ChildProcessWithoutNullStreams, private deadlineMs: number = RPC_LIMITS.deadlineMs) {
    child.stderr.on('data', () => { /* Drain without retaining private diagnostics. */ });
    child.stdout.on('data', (chunk: Buffer) => this.receive(this.decoder.write(chunk)));
    child.stdin.on('error', () => this.fail('process_closed'));
    child.on('error', () => this.fail('process_start_failed'));
    child.on('close', () => this.fail('process_closed'));
  }
  private fail(code: string): void {
    if (this.fault) return;
    const error = this.fault = new ProviderFailure(code);
    this.partial = ''; this.notices = []; this.queuedBytes = 0;
    for (const entry of this.pending.values()) { clearTimeout(entry.timer); entry.reject(error); }
    this.pending.clear(); this.waiter?.reject(error); this.waiter = undefined;
    void this.stop().catch(() => { /* A caller awaiting stop receives cleanup_failed. */ });
  }
  private receive(chunk: string): void {
    if (this.fault) return;
    // Bound unterminated data before parsing; readline's line callback is too late.
    if (bytes(this.partial) + bytes(chunk) > RPC_LIMITS.queuedBytes) { this.fail('protocol_overflow'); return; }
    this.partial += chunk;
    let newline: number;
    while ((newline = this.partial.indexOf('\n')) >= 0) {
      const line = this.partial.slice(0, newline); this.partial = this.partial.slice(newline + 1);
      if (bytes(line) > RPC_LIMITS.lineBytes) { this.fail('protocol_overflow'); return; }
      try {
        const message: unknown = JSON.parse(line);
        if (!message || typeof message !== 'object') throw new Error();
        const m = message as Record<string, unknown>;
        if (typeof m.method === 'string') {
          if (m.id !== undefined) { this.fail('unexpected_server_request'); return; }
          const notice = { method: m.method, ...(m.params && typeof m.params === 'object' ? { params: m.params as Record<string, unknown> } : {}) };
          if (notice.method === 'item/started' || notice.method === 'item/completed') {
            const type = (notice.params?.item as { type?: unknown } | undefined)?.type;
            if (typeof type !== 'string' || !['userMessage', 'agentMessage', 'reasoning'].includes(type)) { this.fail('unexpected_tool_attempt'); return; }
          }
          if (notice.method === 'error') { this.fail('provider_error'); return; }
          if (this.waiter) { const waiter = this.waiter; this.waiter = undefined; waiter.resolve(notice); }
          else {
            this.notices.push(notice); this.queuedBytes += bytes(line);
            if (this.notices.length > RPC_LIMITS.notices || this.queuedBytes > RPC_LIMITS.queuedBytes) { this.fail('protocol_overflow'); return; }
          }
        } else {
          if (typeof m.id !== 'number') throw new Error();
          const entry = this.pending.get(m.id);
          if (!entry) throw new Error();
          if (('error' in m) === ('result' in m)) throw new Error();
          this.pending.delete(m.id); clearTimeout(entry.timer);
          if (m.error !== undefined) entry.reject(new ProviderFailure('rpc_refused'));
          else if ('result' in m) entry.resolve(m.result);
          else throw new Error();
        }
      } catch { this.fail('invalid_protocol'); return; }
    }
    if (bytes(this.partial) > RPC_LIMITS.lineBytes) this.fail('protocol_overflow');
  }
  request(method: string, params: unknown = {}): Promise<unknown> {
    if (this.fault) return Promise.reject(this.fault);
    if (this.pending.size >= RPC_LIMITS.pending) return Promise.reject(new ProviderFailure('pending_limit'));
    const id = ++this.id, text = JSON.stringify({ id, method, params }) + '\n';
    if (bytes(text) > RPC_LIMITS.lineBytes) return Promise.reject(new ProviderFailure('request_overflow'));
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => this.fail('timeout'), this.deadlineMs);
      this.pending.set(id, { resolve, reject, timer });
      this.child.stdin.write(text);
    });
  }
  notify(method: string): void {
    if (this.fault) throw this.fault;
    this.child.stdin.write(JSON.stringify({ method }) + '\n');
  }
  next(signal?: AbortSignal): Promise<RpcNotice> {
    if (signal?.aborted) return Promise.reject(new ProviderFailure('cancelled'));
    if (this.fault) return Promise.reject(this.fault);
    const notice = this.notices.shift();
    if (notice) { this.queuedBytes = this.notices.reduce((sum, n) => sum + bytes(JSON.stringify(n)), 0); return Promise.resolve(notice); }
    if (this.waiter) return Promise.reject(new ProviderFailure('concurrent_reader'));
    return new Promise((resolve, reject) => {
      const cleanup = () => { clearTimeout(timer); signal?.removeEventListener('abort', aborted); this.waiter = undefined; };
      const aborted = () => { cleanup(); reject(new ProviderFailure('cancelled')); };
      const timer = setTimeout(() => { cleanup(); this.fail('timeout'); reject(new ProviderFailure('timeout')); }, this.deadlineMs);
      this.waiter = { resolve: n => { cleanup(); resolve(n); }, reject: e => { cleanup(); reject(e); } };
      signal?.addEventListener('abort', aborted, { once: true });
    });
  }
  stop(): Promise<void> {
    if (this.stopping) return this.stopping;
    this.stopping = new Promise<void>((resolve, reject) => {
      if (this.child.exitCode !== null || this.child.signalCode !== null) { resolve(); return; }
      let forced: ReturnType<typeof setTimeout> | undefined;
      const done = () => { clearTimeout(timer); clearTimeout(forced); resolve(); };
      const timer = setTimeout(() => {
        this.child.kill('SIGKILL'); forced = setTimeout(() => reject(new ProviderFailure('cleanup_failed')), 500);
      }, 2000);
      this.child.once('close', done); this.child.stdin.end();
    });
    if (!this.fault) this.fail('disconnected');
    return this.stopping;
  }
}
