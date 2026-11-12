import { z } from 'zod';
import { bytes, hash } from '../core/canonical';
import { TUTOR_OUTPUT_JSON_SCHEMA } from '../core/tutor-output';
import type { ModelProvider, TutorRequest, TutorStreamEvent } from './interface';
import { ProviderFailure } from './codex-rpc';
import type { RpcSession } from './codex-rpc';
import { CODEX_VERSION, PRODUCTION_READINESS } from './readiness';
import type { ReadinessPolicy } from './readiness';
import { verifyCandidateConfig } from './codex-controls';
import { launchCodex } from './codex-process';
import { MetadataRpc } from './metadata-rpc';
import { OwnedOperation } from './owned-operation';

const accountResponse = z.object({ account: z.union([z.object({ type: z.literal('chatgpt'), email: z.string().nullable(), planType: z.string() }).passthrough(), z.null()]) });
const modelResponse = z.object({ data: z.array(z.object({ model: z.string().regex(/^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,100}$/), hidden: z.boolean().optional() })).max(100), nextCursor: z.string().nullable().optional() });
const usageWindow = z.object({ usedPercent: z.number().min(0).max(100), resetsAt: z.number().int().min(0).nullable().optional() });
const allowanceResponse = z.object({ ordinaryUsageAllowed: z.boolean().nullable().optional(), accountId: z.string().min(1).nullable().optional(),
  rateLimits: z.object({ primary: usageWindow.nullable(), secondary: usageWindow.nullable() }).nullable().optional() }).passthrough();
export interface CodexStatus {
  connection: 'disconnected' | 'connecting' | 'signed_out' | 'connected';
  authentication: 'unknown' | 'signed_out' | 'chatgpt';
  plan: string; ordinaryUsageAllowed: boolean | null; models: string[]; model: string;
  usage: { primaryPercent: number | null; secondaryPercent: number | null; primaryResetsAt: number | null; secondaryResetsAt: number | null };
  accountIdentity: 'available' | 'unavailable';
}
export type RpcFactory = (signal: AbortSignal) => Promise<{ rpc: RpcSession; cliVersion: string; scratch: string }>;
export function productionCodexFactory(entry: () => string, outside?: () => string): RpcFactory {
  return async signal => {
    const started = await launchCodex(entry(), PRODUCTION_READINESS, outside?.(), signal);
    return { ...started, rpc: new MetadataRpc(started.rpc, true, PRODUCTION_READINESS) };
  };
}
const liveFactory: RpcFactory = productionCodexFactory(() => '');
const emptyStatus = (): CodexStatus => ({ connection: 'disconnected', authentication: 'unknown', plan: 'unknown', ordinaryUsageAllowed: null, models: [], model: '',
  usage: { primaryPercent: null, secondaryPercent: null, primaryResetsAt: null, secondaryResetsAt: null }, accountIdentity: 'unavailable' });

/** Official 0.162.1 protocol adapter. Injected factories exercise synthetic RPCs;
 * the production factory and inference have separate code-owned gates. */
export class CodexProvider implements ModelProvider {
  readonly id = 'codex' as const;
  readonly processing = 'cloud' as const;
  private rpc: RpcSession | undefined;
  private scratch = '';
  private current = emptyStatus();
  private accountHash: string | undefined;
  private loginId: string | undefined;
  private generation = 0;
  private active: AbortController | undefined;
  private busy = false;
  private connectionTask = new OwnedOperation('connection_in_progress');
  private shutdown: Promise<void> | undefined;
  private cleanupFailed = false;
  constructor(private factory: RpcFactory = liveFactory,
    private policy: ReadinessPolicy = PRODUCTION_READINESS) {}
  status(): CodexStatus { return structuredClone(this.current); }
  assertReady(modelId: string): void {
    this.policy.inference();
    if (!this.rpc || this.current.authentication !== 'chatgpt' || this.current.connection !== 'connected') throw new ProviderFailure('connect_required');
    if (!modelId || modelId !== this.current.model || !this.current.models.includes(modelId)) throw new ProviderFailure('explicit_model_selection_required');
  }
  async connect(): Promise<void> {
    this.policy.connection();
    if (this.cleanupFailed) throw new ProviderFailure('cleanup_failed');
    if (this.shutdown || this.connectionTask.running || this.rpc || this.current.connection === 'connecting') throw new ProviderFailure('already_connected');
    const generation = ++this.generation;
    this.current = { ...emptyStatus(), connection: 'connecting' };
    try {
      await this.connectionTask.run(async signal => {
        const started = await this.factory(signal);
        if (signal.aborted || generation !== this.generation) { await started.rpc.stop(); throw new ProviderFailure('disconnected'); }
        const rpc = this.rpc = started.rpc;
        const requireCurrent = () => { if (signal.aborted || generation !== this.generation || this.rpc !== rpc) throw new ProviderFailure('disconnected'); };
        if (started.cliVersion !== CODEX_VERSION) throw new ProviderFailure('unsupported_cli_version');
        this.scratch = started.scratch;
        await rpc.request('initialize', { clientInfo: { name: 'adaptive_learning_tutor', title: 'Adaptive Learning', version: '0.3.2' }, capabilities: { experimentalApi: true, requestAttestation: false } });
        requireCurrent(); rpc.notify('initialized');
        verifyCandidateConfig(await rpc.request('config/read', { includeLayers: false, cwd: this.scratch }));
        requireCurrent();
        await this.refresh(true);
        requireCurrent();
      });
    } catch (error) {
      if (generation === this.generation) await this.disconnect();
      throw error instanceof ProviderFailure ? error : new ProviderFailure('connection_refused');
    }
  }
  private async refresh(acceptAccount = false): Promise<void> {
    const rpc = this.rpc;
    if (!rpc) throw new ProviderFailure('connect_required');
    let account: z.infer<typeof accountResponse>;
    try { account = accountResponse.parse(await rpc.request('account/read', { refreshToken: true })); }
    catch { throw new ProviderFailure('subscription_authentication_required'); }
    if (rpc !== this.rpc) throw new ProviderFailure('disconnected');
    if (!account.account) {
      this.current = { ...emptyStatus(), connection: 'signed_out', authentication: 'signed_out' }; this.accountHash = undefined;
      if (!acceptAccount) throw new ProviderFailure('authentication_changed');
      return;
    }
    const usage = allowanceResponse.parse(await rpc.request('account/rateLimits/read', { supportsLunaReserve: false, excludeResetCreditDetails: true }));
    const fingerprint = hash({ email: account.account.email, accountId: usage.accountId ?? null });
    if (!acceptAccount && fingerprint !== this.accountHash) throw new ProviderFailure('authentication_changed');
    const models = modelResponse.parse(await rpc.request('model/list', { limit: 100, includeHidden: false }));
    if (models.nextCursor) throw new ProviderFailure('catalog_pagination_unsupported');
    if (rpc !== this.rpc) throw new ProviderFailure('disconnected');
    this.accountHash = fingerprint;
    const plan = ['free', 'go', 'plus', 'pro', 'business', 'enterprise', 'edu'].includes(account.account.planType) ? account.account.planType : 'unknown';
    this.current = { ...this.current, connection: 'connected', authentication: 'chatgpt', plan,
      ordinaryUsageAllowed: usage.ordinaryUsageAllowed ?? null, models: models.data.filter(m => !m.hidden).map(m => m.model),
      accountIdentity: usage.accountId ? 'available' : 'unavailable',
      usage: { primaryPercent: usage.rateLimits?.primary?.usedPercent ?? null, secondaryPercent: usage.rateLimits?.secondary?.usedPercent ?? null,
        primaryResetsAt: usage.rateLimits?.primary?.resetsAt ?? null, secondaryResetsAt: usage.rateLimits?.secondary?.resetsAt ?? null } };
  }
  selectModel(model: string): void {
    if (this.busy) throw new ProviderFailure('turn_in_progress');
    if (model === '') { this.current.model = ''; return; }
    if (!this.current.models.includes(model)) throw new ProviderFailure('model_not_in_catalog');
    this.current.model = model;
  }
  async signIn(openBrowser: (url: string) => void): Promise<void> {
    this.policy.connection();
    const rpc = this.rpc;
    if (!rpc || this.current.connection !== 'signed_out' || this.loginId) throw new ProviderFailure('sign_in_unavailable');
    let login: { type: 'chatgpt'; loginId: string; authUrl: string };
    try { login = z.object({ type: z.literal('chatgpt'), loginId: z.string().min(1), authUrl: z.url() }).parse(await rpc.request('account/login/start', { type: 'chatgpt' })); }
    catch { throw new ProviderFailure('login_failed'); }
    if (rpc !== this.rpc) throw new ProviderFailure('disconnected');
    this.loginId = login.loginId;
    const controller = new AbortController(), timer = setTimeout(() => controller.abort(), 120_000);
    try {
      const url = new URL(login.authUrl);
      if (url.protocol !== 'https:' || !['auth.openai.com', 'auth0.openai.com', 'chatgpt.com'].includes(url.hostname) || url.username || url.password)
        throw new ProviderFailure('untrusted_login_url');
      openBrowser(login.authUrl);
      for (let i = 0; i < 128; i++) {
        const n = await rpc.next(controller.signal);
        if (n.method === 'account/login/completed' && n.params?.loginId === login.loginId) {
          if (n.params.success !== true) throw new ProviderFailure('login_failed');
          await this.refresh(true); return;
        }
      }
      throw new ProviderFailure('protocol_overflow');
    } catch (error) {
      await this.disconnect(); throw error instanceof ProviderFailure ? error : new ProviderFailure('login_failed');
    } finally { clearTimeout(timer); this.loginId = undefined; }
  }
  async disconnect(): Promise<void> {
    if (this.shutdown) return this.shutdown;
    ++this.generation; this.active?.abort('disconnected');
    const rpc = this.rpc, loginId = this.loginId; this.rpc = undefined; this.accountHash = undefined;
    this.current = emptyStatus(); this.scratch = ''; this.loginId = undefined;
    const shutdown = this.shutdown = (async () => {
      // Both start before waiting: closing RPC unblocks a pending initialize or
      // account request; cancellation stops native preflight before the RPC exists.
      const cancel = this.connectionTask.cancel();
      // No account/logout, token reads, credential copies or shared-config writes.
      if (rpc && loginId) void rpc.request('account/login/cancel', { loginId }).catch(() => {});
      const results = await Promise.allSettled([cancel, rpc?.stop()]);
      const failed = results.find(result => result.status === 'rejected');
      if (failed?.status === 'rejected') { this.cleanupFailed = true; throw new ProviderFailure('cleanup_failed'); }
    })();
    try { await shutdown; }
    finally { if (this.shutdown === shutdown) this.shutdown = undefined; }
  }
  async *stream(request: TutorRequest, signal: AbortSignal): AsyncIterable<TutorStreamEvent> {
    this.assertReady(request.modelId);
    if (this.busy) throw new ProviderFailure('turn_in_progress');
    if (request.context.inputHash !== hash(request.messages) || bytes(JSON.stringify(request.messages)) > 16 * 1024)
      throw new ProviderFailure('invalid_context');
    if (signal.aborted) return;
    let threadId: string | undefined, turnId: string | undefined;
    let completed = false;
    const rpc = this.rpc!, controller = new AbortController(); this.active = controller; this.busy = true;
    const interrupt = () => { if (threadId && turnId) void rpc.request('turn/interrupt', { threadId, turnId }).catch(() => {}); };
    const abort = () => { controller.abort('cancelled'); interrupt(); void rpc.stop().catch(() => {}); };
    signal.addEventListener('abort', abort, { once: true });
    const timer = setTimeout(() => { controller.abort('timeout'); void rpc.stop().catch(() => {}); }, 120_000);
    try {
      await this.refresh(); this.assertReady(request.modelId);
      if (this.current.accountIdentity !== 'available') throw new ProviderFailure('account_identity_unavailable');
      verifyCandidateConfig(await rpc.request('config/read', { includeLayers: false, cwd: this.scratch }));
      if (this.current.ordinaryUsageAllowed !== true) throw new ProviderFailure(this.current.ordinaryUsageAllowed === false ? 'included_allowance_unavailable' : 'included_allowance_unknown');
      if (controller.signal.aborted) return;
      // Fresh ephemeral thread for every request: no hidden provider conversation.
      const result = await rpc.request('thread/start', { model: request.modelId, modelProvider: 'openai', allowProviderModelFallback: false,
        serviceTier: 'default', cwd: this.scratch, ephemeral: true, approvalPolicy: 'never', sandbox: 'read-only',
        environments: [], dynamicTools: [], selectedCapabilityRoots: [],
        baseInstructions: request.messages[0]!.content, developerInstructions: 'Use only the supplied context. No tools, files, hooks, plugins, agents or external actions.' });
      const thread = z.object({ thread: z.object({ id: z.string().min(1), ephemeral: z.literal(true) }), model: z.literal(request.modelId),
        modelProvider: z.literal('openai'), serviceTier: z.literal('default').nullable(), cwd: z.literal(this.scratch),
        sandbox: z.object({ type: z.literal('readOnly') }), approvalPolicy: z.literal('never'), instructionSources: z.array(z.string()).length(0) }).parse(result);
      threadId = thread.thread.id;
      // Recheck allowance/account immediately before the billable turn.
      await this.refresh(); this.assertReady(request.modelId);
      verifyCandidateConfig(await rpc.request('config/read', { includeLayers: false, cwd: this.scratch }));
      if (this.current.ordinaryUsageAllowed !== true) throw new ProviderFailure(this.current.ordinaryUsageAllowed === false ? 'included_allowance_unavailable' : 'included_allowance_unknown');
      if (controller.signal.aborted) return;
      const turn = z.object({ turn: z.object({ id: z.string().min(1) }) }).parse(await rpc.request('turn/start', { threadId,
        serviceTierForTurn: 'default', input: [{ type: 'text', text: request.messages[1]!.content, text_elements: [] }], outputSchema: TUTOR_OUTPUT_JSON_SCHEMA }));
      turnId = turn.turn.id;
      let length = 0, count = 0;
      while (++count <= 4096) {
        const n = await rpc.next(controller.signal), p = n.params ?? {};
        const terminal = p.turn as { id?: string; status?: string; error?: { codexErrorInfo?: unknown } } | undefined;
        if (n.method === 'account/updated') {
          throw new ProviderFailure('authentication_changed');
        }
        if (n.method === 'account/rateLimits/updated') { if (p.ordinaryUsageAllowed !== true) throw new ProviderFailure('included_allowance_unavailable'); continue; }
        if (n.method === 'error') throw new ProviderFailure('provider_error');
        if (n.method.startsWith('item/') || n.method.startsWith('turn/')) {
          if (p.threadId !== threadId || (p.turnId ?? terminal?.id) !== turnId) throw new ProviderFailure('unexpected_turn');
        }
        if (n.method.startsWith('item/') && !['item/started', 'item/completed', 'item/agentMessage/delta', 'item/reasoning/summaryTextDelta', 'item/reasoning/summaryPartAdded', 'item/reasoning/textDelta'].includes(n.method))
          throw new ProviderFailure('unexpected_tool_attempt');
        if (n.method === 'item/started' || n.method === 'item/completed') {
          const type = (p.item as { type?: string } | undefined)?.type;
          if (!type || !['userMessage', 'agentMessage', 'reasoning'].includes(type)) throw new ProviderFailure('unexpected_tool_attempt');
        }
        if (n.method === 'item/agentMessage/delta') {
          if (typeof p.delta !== 'string' || (length += bytes(p.delta)) > 8192) throw new ProviderFailure('output_overflow');
          yield { type: 'text_delta', text: p.delta };
        }
        if (n.method === 'turn/completed') {
          if (terminal?.status !== 'completed') {
            const info = terminal?.error?.codexErrorInfo;
            throw new ProviderFailure(info === 'usageLimitExceeded' ? 'subscription_limit' : info === 'rateLimitExceeded' ? 'rate_limit' : terminal?.status === 'interrupted' ? 'cancelled' : 'provider_error');
          }
          if (!length) throw new ProviderFailure('invalid_output');
          completed = true; yield { type: 'complete', reason: 'stop' }; return;
        }
      }
      throw new ProviderFailure('protocol_overflow');
    } catch (error) {
      if (controller.signal.aborted) interrupt();
      const abortReason: unknown = controller.signal.aborted ? controller.signal.reason : undefined;
      await this.disconnect();
      if (signal.aborted) return;
      if (abortReason === 'timeout') throw new ProviderFailure('timeout');
      if (abortReason === 'disconnected') throw new ProviderFailure('disconnected');
      throw error instanceof ProviderFailure ? error : new ProviderFailure('invalid_protocol');
    } finally {
      clearTimeout(timer); signal.removeEventListener('abort', abort); this.active = undefined; this.busy = false;
      if (!completed && this.rpc) { interrupt(); await this.disconnect(); }
    }
  }
}
