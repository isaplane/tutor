import assert from 'node:assert/strict';
import { test } from 'node:test';
import { spawn } from 'node:child_process';
import { resolve } from 'node:path';
import { hash } from '../src/core/canonical';
import { CodexProvider } from '../src/providers/codex';
import { StdioRpc } from '../src/providers/codex-rpc';
import type { TutorRequest } from '../src/providers/interface';
import { FixtureRpc, fixtureProvider, FIXTURE_READINESS } from './support/codex';
import { DISABLED_FEATURES, verifyCandidateConfig } from '../src/providers/codex-controls';

const messages = [{ role: 'system' as const, content: 'Fixture tutor' }, { role: 'user' as const, content: 'Fixture input' }];
const request = (): TutorRequest => ({ requestId: 'fixture-request', modelId: 'fixture-model', messages,
  context: { inputHash: hash(messages), sourceIds: [], characterBudget: 16384 } });
const collect = async (provider: CodexProvider, signal = new AbortController().signal) => {
  const events = []; for await (const e of provider.stream(request(), signal)) events.push(e); return events;
};

test('production factory refuses connection, sign-in and inference without a process or credentials', async () => {
  const provider = new CodexProvider();
  await assert.rejects(provider.connect(), /GPT connection is blocked/);
  await assert.rejects(provider.signIn(() => assert.fail('No browser should open')), /isolation/);
  await assert.rejects(collect(provider), /GPT is blocked/);
  await provider.disconnect(); assert.equal(provider.status().connection, 'disconnected');
});

test('synthetic subscription protocol uses explicit model, fresh threads, per-turn included allowance and no logout', async () => {
  const { rpc, provider } = await fixtureProvider();
  const events = await collect(provider);
  assert.equal(events.at(-1)?.type, 'complete');
  assert.equal(events.filter(e => e.type === 'text_delta').map(e => e.type === 'text_delta' ? e.text : '').join(''), rpc.output);
  assert.equal(rpc.calls.filter(c => c.method === 'account/rateLimits/read').length, 3);
  const thread = rpc.calls.find(c => c.method === 'thread/start')!.params as Record<string, unknown>;
  assert.equal(thread.allowProviderModelFallback, false); assert.equal(thread.modelProvider, 'openai'); assert.equal(thread.ephemeral, true);
  assert.deepEqual(thread.environments, []); assert.deepEqual(thread.dynamicTools, []);
  assert.ok(!JSON.stringify(provider.status()).includes(rpc.email!));
  await provider.disconnect(); assert.equal(rpc.stopped, true); assert.ok(!rpc.calls.some(c => c.method === 'account/logout'));
});

for (const allowed of [false, null]) test(`included allowance ${String(allowed)} refuses before thread/turn with no fallback`, async () => {
  const rpc = new FixtureRpc(); rpc.allowed = allowed;
  const { provider } = await fixtureProvider(rpc);
  await assert.rejects(collect(provider), allowed === null ? /included_allowance_unknown/ : /included_allowance_unavailable/);
  assert.equal(rpc.calls.filter(c => ['thread/start', 'turn/start'].includes(c.method)).length, 0);
  assert.ok(rpc.stopped);
});

test('allowance is rechecked after thread creation and an external account change refuses inference', async () => {
  const first = await fixtureProvider();
  first.rpc.override = method => { if (method === 'thread/start') first.rpc.allowed = false; return undefined; };
  await assert.rejects(collect(first.provider), /included_allowance_unavailable/);
  assert.ok(!first.rpc.calls.some(c => c.method === 'turn/start'));
  const second = await fixtureProvider(); second.rpc.email = 'changed@example.invalid';
  await assert.rejects(collect(second.provider), /authentication_changed/);
  assert.ok(!second.rpc.calls.some(c => c.method === 'turn/start'));
});

test('opaque account identity detects workspace changes with the same email; nullable email is supported', async () => {
  const first = await fixtureProvider(); first.rpc.accountId = 'changed-workspace';
  await assert.rejects(collect(first.provider), /authentication_changed/);
  assert.ok(!first.rpc.calls.some(c => c.method === 'thread/start'));
  const rpc = new FixtureRpc(); rpc.email = null; const second = await fixtureProvider(rpc);
  assert.equal((await collect(second.provider)).at(-1)?.type, 'complete'); await second.provider.disconnect();
});

test('missing authoritative account identity refuses inference even with affirmative allowance', async () => {
  const rpc = new FixtureRpc(); rpc.accountId = null;
  const { provider } = await fixtureProvider(rpc);
  assert.equal(provider.status().accountIdentity, 'unavailable');
  await assert.rejects(collect(provider), /account_identity_unavailable/);
  assert.ok(!rpc.calls.some(c => c.method === 'thread/start'));
});

test('API authentication, unknown CLI and unsolicited model fallback are refused', async () => {
  const rpc = new FixtureRpc(); rpc.override = method => method === 'account/read' ? { account: { type: 'apiKey', apiKey: 'PRIVATE' } } : undefined;
  await assert.rejects(fixtureProvider(rpc), /subscription_authentication_required/);
  const wrong = new CodexProvider(async () => ({ rpc: new FixtureRpc(), cliVersion: '0.999.0', scratch: '/synthetic-only' }), FIXTURE_READINESS);
  await assert.rejects(wrong.connect(), /unsupported_cli_version/);
  const c = await fixtureProvider(); c.rpc.override = method => method === 'thread/start' ? { model: 'other' } : undefined;
  await assert.rejects(collect(c.provider), /invalid_protocol/);
  assert.ok(!c.rpc.calls.some(c => c.method === 'turn/start'));
});

for (const type of ['commandExecution', 'fileChange', 'mcpToolCall', 'dynamicToolCall', 'futureUnknown']) test(`unexpected ${type} stops synthetic turn`, async () => {
  const c = await fixtureProvider(); c.rpc.itemType = type;
  await assert.rejects(collect(c.provider), /unexpected_tool_attempt/); assert.ok(c.rpc.stopped);
});

test('mismatched turns, subscription limits and interrupted/incomplete turns never complete successfully', async () => {
  const mismatch = await fixtureProvider(); mismatch.rpc.replyThread = 'other-thread';
  await assert.rejects(collect(mismatch.provider), /unexpected_turn/);
  const quota = await fixtureProvider(); quota.rpc.finish = 'failed'; quota.rpc.errorInfo = 'usageLimitExceeded';
  await assert.rejects(collect(quota.provider), /subscription_limit/);
  const interrupted = await fixtureProvider(); interrupted.rpc.finish = 'interrupted';
  await assert.rejects(collect(interrupted.provider), /cancelled/);
});

test('cancellation interrupts and closes only the owned process, preserving received partial text', async () => {
  const c = await fixtureProvider(), controller = new AbortController(); let partial = '';
  for await (const e of c.provider.stream(request(), controller.signal)) {
    assert.notEqual(e.type, 'complete');
    if (e.type === 'text_delta') { partial += e.text; controller.abort(); }
  }
  assert.ok(partial); assert.ok(c.rpc.calls.some(c => c.method === 'turn/interrupt')); assert.ok(c.rpc.stopped);
});

test('official browser sign-in stays in the client; disconnect never logs out shared clients', async () => {
  const rpc = new FixtureRpc(); rpc.signedIn = false; const c = await fixtureProvider(rpc);
  let url = ''; await c.provider.signIn(value => { url = value; });
  assert.equal(url, 'https://auth.openai.com/fixture-only');
  assert.equal(c.provider.status().authentication, 'chatgpt');
  await c.provider.disconnect(); assert.ok(!rpc.calls.some(c => c.method === 'account/logout'));
});

test('untrusted login URLs and browser-opening failures cancel login and close the owned connection', async () => {
  for (const unsafeUrl of [true, false]) {
    const rpc = new FixtureRpc(); rpc.signedIn = false; const c = await fixtureProvider(rpc);
    if (unsafeUrl) rpc.override = method => method === 'account/login/start' ? { type: 'chatgpt', loginId: 'fixture-login', authUrl: 'https://example.invalid/private' } : undefined;
    await assert.rejects(c.provider.signIn(() => { if (unsafeUrl) assert.fail('Untrusted browser URL'); else throw new Error('private browser error'); }),
      unsafeUrl ? /untrusted_login_url/ : /^Error: login_failed$/);
    assert.ok(rpc.stopped); assert.ok(rpc.calls.some(call => call.method === 'account/login/cancel'));
    assert.ok(!rpc.calls.some(call => call.method === 'account/logout'));
  }
});

for (const [mode, failure] of [['overflow', 'protocol_overflow'], ['server-request', 'unexpected_server_request'], ['tool', 'unexpected_tool_attempt'], ['malformed', 'invalid_protocol'], ['missing-result', 'invalid_protocol'], ['stall', 'timeout']] as const)
  test(`real subprocess fixture: ${mode} has bounded failure and shutdown`, async () => {
    const child = spawn(process.execPath, [resolve('tools/phase3/fixtures/fake-rpc.mjs'), mode], { stdio: ['pipe', 'pipe', 'pipe'], shell: false });
    const rpc = new StdioRpc(child, 1000);
    await assert.rejects(rpc.request('fixture'), new RegExp(failure)); await rpc.stop();
    assert.ok(child.exitCode !== null || child.signalCode !== null);
  });

test('real subprocess fixture: UTF-8 split across chunks and graceful EOF shutdown', async () => {
  const child = spawn(process.execPath, [resolve('tools/phase3/fixtures/fake-rpc.mjs'), 'echo'], { stdio: ['pipe', 'pipe', 'pipe'], shell: false });
  const rpc = new StdioRpc(child, 1000);
  assert.deepEqual(await rpc.request('fixture'), { text: 'α🙂' }); await rpc.stop(); assert.equal(child.exitCode, 0);
});

test('real subprocess fixture: bounded signal fallback waits for confirmed child exit', async () => {
  const child = spawn(process.execPath, [resolve('tools/phase3/fixtures/fake-rpc.mjs'), 'ignore-eof'], { stdio: ['pipe', 'pipe', 'pipe'], shell: false });
  const rpc = new StdioRpc(child, 1000); await rpc.request('fixture'); await rpc.stop();
  assert.ok(child.exitCode !== null || child.signalCode !== null);
});

test('candidate isolation checks refuse custom routes, enabled MCP/hooks and missing effective controls', () => {
  const config = { model_provider: 'openai', forced_login_method: 'chatgpt', project_doc_max_bytes: 0,
    web_search: 'disabled', notify: [], features: Object.fromEntries(DISABLED_FEATURES.map(key => [key, false])) };
  verifyCandidateConfig({ config });
  for (const extra of [{ chatgpt_base_url: 'https://example.invalid' }, { mcp_servers: { tool: { enabled: true } } },
    { features: { ...config.features, hooks: true } }, { model_providers: { openai: { env_key: 'PRIVATE' } } }, { notify: ['arbitrary-script'] }])
    assert.throws(() => verifyCandidateConfig({ config: { ...config, ...extra } }));
});

test('disconnect during a pending factory does not revive its process', async () => {
  const rpc = new FixtureRpc(); let release!: () => void, started!: () => void, signal: AbortSignal | undefined;
  const gate = new Promise<void>(resolve => { release = resolve; });
  const factoryStarted = new Promise<void>(resolve => { started = resolve; });
  const provider = new CodexProvider(async cancellation => { signal = cancellation; started(); await gate; return { rpc, cliVersion: '0.162.1', scratch: '/synthetic-only' }; }, FIXTURE_READINESS);
  const connecting = provider.connect(), rejected = assert.rejects(connecting, /disconnected/); await factoryStarted;
  const disconnecting = provider.disconnect(); assert.ok(signal?.aborted);
  await assert.rejects(provider.connect(), /already_connected/); release(); await disconnecting; await rejected;
  assert.equal(provider.status().connection, 'disconnected'); assert.ok(rpc.stopped);
});

for (const stage of ['initialize', 'account/read']) test(`disconnect during ${stage} ignores late metadata and awaits the pending connection`, async () => {
  const rpc = new FixtureRpc(); let entered!: () => void, release!: () => void;
  const ready = new Promise<void>(resolve => { entered = resolve; }), blocked = new Promise<void>(resolve => { release = resolve; });
  rpc.override = method => method === stage ? (async () => { entered(); await blocked; return stage === 'account/read' ? { account: null } : {}; })() : undefined;
  const provider = new CodexProvider(async () => ({ rpc, cliVersion: '0.162.1', scratch: '/synthetic-only' }), FIXTURE_READINESS);
  const connecting = provider.connect(), rejected = assert.rejects(connecting, /disconnected/); await ready;
  const closing = provider.disconnect(); assert.ok(rpc.stopped); release(); await closing; await rejected;
  assert.equal(provider.status().connection, 'disconnected');
  if (stage === 'initialize') assert.ok(!rpc.calls.some(call => call.method === 'initialized' || call.method === 'config/read'));
});

test('unconfirmed RPC cleanup prevents reconnection rather than launching another process', async () => {
  const { provider, rpc } = await fixtureProvider();
  rpc.stop = async () => { throw new Error('private native process error'); };
  await assert.rejects(provider.disconnect(), /^Error: cleanup_failed$/);
  await assert.rejects(provider.connect(), /^Error: cleanup_failed$/);
});
