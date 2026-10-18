import { ProviderFailure } from './codex-rpc';
import type { RpcSession, RpcNotice } from './codex-rpc';
import type { ReadinessPolicy } from './readiness';

const metadataMethods = new Set(['initialize', 'config/read', 'account/read', 'account/rateLimits/read', 'model/list']);
/** Independent metadata-only diagnostic barrier by default. The production
 * connection may add official login and code-gated thread/turn methods. Never
 * permits logout, configuration writes, commands, tools or billing RPCs. */
export class MetadataRpc implements RpcSession {
  constructor(private rpc: RpcSession, private authentication = false, private inference?: ReadinessPolicy) {}
  request(method: string, params?: unknown): Promise<unknown> {
    if (this.inference && ['thread/start', 'turn/start', 'turn/interrupt'].includes(method)) {
      try { this.inference.inference(); } catch (error) { return Promise.reject(error); }
      return this.rpc.request(method, params);
    }
    const authMethod = this.authentication && ['account/login/start', 'account/login/cancel'].includes(method);
    if (!metadataMethods.has(method) && !authMethod) return Promise.reject(new ProviderFailure('metadata_method_refused'));
    if (method === 'account/login/start' && (!params || typeof params !== 'object' || (params as { type?: unknown }).type !== 'chatgpt'))
      return Promise.reject(new ProviderFailure('subscription_authentication_required'));
    return this.rpc.request(method, params);
  }
  notify(method: string): void {
    if (method !== 'initialized') throw new ProviderFailure('metadata_method_refused');
    this.rpc.notify(method);
  }
  async next(signal?: AbortSignal): Promise<RpcNotice> {
    const notice = await this.rpc.next(signal);
    if (notice.method.startsWith('item/') || notice.method.startsWith('turn/') || notice.method.startsWith('thread/')) {
      try {
        if (!this.inference) throw new ProviderFailure('unexpected_inference_activity');
        this.inference.inference();
      } catch { await this.rpc.stop(); throw new ProviderFailure('unexpected_inference_activity'); }
    }
    return notice;
  }
  stop(): Promise<void> { return this.rpc.stop(); }
}
