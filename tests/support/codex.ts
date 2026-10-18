import type { RpcNotice, RpcSession } from '../../src/providers/codex-rpc';
import { ProviderFailure } from '../../src/providers/codex-rpc';
import { CodexProvider } from '../../src/providers/codex';
import { DISABLED_FEATURES } from '../../src/providers/codex-controls';
export const FIXTURE_READINESS = { connection() {}, inference() {} };

/** Synthetic protocol only: this fixture never invokes Codex or a network. */
export class FixtureRpc implements RpcSession {
  calls: { method: string; params: unknown }[] = [];
  notices: RpcNotice[] = [];
  stopped = false;
  signedIn = true;
  email: string | null = 'fixture@example.invalid';
  allowed: boolean | null = true;
  accountId: string | null = 'fixture-account';
  output = JSON.stringify({ replyMarkdown: 'Consider the example $x=2$.', nextQuestion: 'What changes if $x=3$?' });
  finish = 'completed';
  errorInfo: unknown = undefined;
  itemType = 'userMessage';
  replyThread = 'fixture-thread';
  override: ((method: string, params: unknown) => unknown) | undefined;
  async request(method: string, params: unknown = {}): Promise<unknown> {
    this.calls.push({ method, params });
    const override = this.override?.(method, params);
    if (override !== undefined) return override;
    if (method === 'initialize') return {};
    if (method === 'config/read') return { config: { model_provider: 'openai', forced_login_method: 'chatgpt', project_doc_max_bytes: 0,
      web_search: 'disabled', notify: [], features: Object.fromEntries(DISABLED_FEATURES.map(key => [key, false])) } };
    if (method === 'account/read') return { account: this.signedIn ? { type: 'chatgpt', email: this.email, planType: 'unknown' } : null };
    if (method === 'account/rateLimits/read') return { ordinaryUsageAllowed: this.allowed, accountId: this.accountId, privateQuotaDetail: 'never exposed' };
    if (method === 'model/list') return { data: [{ model: 'fixture-model', hidden: false }], nextCursor: null };
    if (method === 'thread/start') return { thread: { id: 'fixture-thread', ephemeral: true }, model: 'fixture-model', modelProvider: 'openai',
      serviceTier: 'default', cwd: '/synthetic-only', sandbox: { type: 'readOnly' }, approvalPolicy: 'never', instructionSources: [] };
    if (method === 'turn/start') {
      const p = { threadId: this.replyThread, turnId: 'fixture-turn' };
      this.notices.push({ method: 'item/started', params: { ...p, item: { type: this.itemType } } },
        ...Array.from(this.output).map(delta => ({ method: 'item/agentMessage/delta', params: { ...p, delta } })),
        { method: 'turn/completed', params: { threadId: this.replyThread, turn: { id: 'fixture-turn', status: this.finish, error: { codexErrorInfo: this.errorInfo } } } });
      return { turn: { id: 'fixture-turn' } };
    }
    if (method === 'account/login/start') {
      this.signedIn = true;
      this.notices.push({ method: 'account/login/completed', params: { loginId: 'fixture-login', success: true } });
      return { type: 'chatgpt', loginId: 'fixture-login', authUrl: 'https://auth.openai.com/fixture-only' };
    }
    if (method === 'turn/interrupt') return {};
    throw new ProviderFailure('fixture_unknown_method');
  }
  notify(method: string): void { this.calls.push({ method, params: {} }); }
  async next(signal?: AbortSignal): Promise<RpcNotice> {
    if (signal?.aborted) throw new ProviderFailure('cancelled');
    const notice = this.notices.shift();
    if (!notice) throw new ProviderFailure('fixture_no_notice');
    return notice;
  }
  async stop(): Promise<void> { this.stopped = true; }
}
export async function fixtureProvider(rpc = new FixtureRpc()): Promise<{ rpc: FixtureRpc; provider: CodexProvider }> {
  const provider = new CodexProvider(async () => ({ rpc, cliVersion: '0.162.1', scratch: '/synthetic-only' }), FIXTURE_READINESS);
  await provider.connect(); if (rpc.signedIn) provider.selectModel('fixture-model');
  return { rpc, provider };
}
