import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { spawn, spawnSync } from 'node:child_process';
import { build } from 'esbuild';
import { LocalCredentialStore } from '../src/providers/credential-store';
import type { CredentialStoreFault } from '../src/providers/credential-store';
import { SubscriptionSessions } from '../src/providers/subscription-session';
import { bindSubscriptionLoopback } from '../src/providers/subscription-loopback';
import { SUBSCRIPTION_OAUTH, SubscriptionAuthFailure } from '../src/providers/subscription-oauth';
import { AUTH_HTTP_LIMITS } from '../src/providers/subscription-http';
import { exerciseSubscriptionConsent } from '../tools/phase3/oauth-check';
import { fixtureProtector, FIXTURE_FILE_ACCESS } from './support/local-protection';
import { jsonResponse, testAuthHttp, testTokens, TEST_AUTH_NOW } from './support/subscription-auth';
import { SubscriptionResponseClient, SubscriptionResponseFailure } from '../src/providers/subscription-responses';
import { prepareSubscriptionRequest } from '../src/core/subscription-request';
import { SubscriptionControls } from '../src/providers/subscription-controls';
import { responseEvents, responseSse, FIXTURE_SUBSCRIPTION_POLICY, streamResponse, RESPONSE_TEXT } from './support/subscription-responses';
import FoundationPlugin from '../src/main';
import { AppStub, EditorStub, MarkdownView, Modal, Notice, Plugin as PluginStub } from './support/obsidian';
import { NativeUnloadJournal, evaluateNativeUnload } from '../src/obsidian/subscription-unload';
import { VAULT_MARKER, VAULT_MARKER_TEXT } from '../src/obsidian/disposable';
import { hash, newId } from '../src/core/canonical';
import { evaluateNativeIdentity } from '../src/providers/subscription-identity';
import { SubscriptionLiveCheck, evaluateNativeLive, nativeLiveReportSchema } from '../src/providers/subscription-live-check';
import { NativeSubscriptionAdmission } from '../src/providers/subscription-native-admission';
import { entityFromNote } from '../src/core/catalog';
import { exampleSession } from '../src/domain-packs/examples';

async function fixture(options: { fault?: CredentialStoreFault; realListener?: boolean; responses?: SubscriptionResponseClient; earliestRefreshAt?: number } = {}) {
  const local = await mkdtemp(join(tmpdir(), 'tutor-oauth-')), root = join(local, 'Tutor/SubscriptionAuth');
  await mkdir(root, { recursive: true });
  const protector = fixtureProtector(), context = { root, localAppData: local, scope: 'c'.repeat(64), excludedRoots: [] };
  const store = await LocalCredentialStore.open(context, protector, FIXTURE_FILE_ACCESS, true, options.fault);
  let now = TEST_AUTH_NOW, nonce = '', clientId = 'oaiapp_test', subject = 'subject-A', tokenCalls = 0, refreshCalls = 0;
  let profile: Record<string, unknown> = {};
  let onToken: (() => Promise<Response | undefined>) | undefined, onRevoke: (() => Promise<Response | undefined>) | undefined;
  let onModels: (() => Promise<Response | undefined>) | undefined;
  let callback!: (value: string) => void, closed = 0, browserCalls = 0;
  const http = testAuthHttp(async (route, init) => {
    if (route === 'token') {
      tokenCalls++; if (new URLSearchParams(String(init.body)).get('grant_type') === 'refresh_token') refreshCalls++;
      const override = await onToken?.(); if (override) return override;
      return jsonResponse({ ...await testTokens({ ...profile, nonce, aud: clientId, sub: subject, iat: now / 1000, exp: now / 1000 + 3600 }),
        refresh_token: `generated-rotation-${tokenCalls}`, earliest_refresh_at: options.earliestRefreshAt === undefined ? undefined : options.earliestRefreshAt / 1000 });
    }
    if (route === 'revoke') return onRevoke?.();
    if (route === 'models') return onModels?.();
    return undefined;
  }, () => now);
  const bind = options.realListener ? bindSubscriptionLoopback : async () => ({ redirectUri: 'http://127.0.0.1:54321/auth/callback',
    callback: new Promise<string>(resolve => { callback = resolve; }), async close() { closed++; } });
  const sessions = new SubscriptionSessions(store, http.client, () => now, bind, options.responses);
  const browser = async (raw: string) => {
    browserCalls++;
    const url = new URL(raw); nonce = url.searchParams.get('nonce')!;
    assert.equal(url.searchParams.has('id_token_hint'), false);
    const redirect = new URL(url.searchParams.get('redirect_uri')!);
    redirect.search = new URLSearchParams({ code: 'generated-code', state: url.searchParams.get('state')!, client_id: clientId }).toString();
    if (options.realListener) { const response = await fetch(redirect); await response.text(); }
    else callback(redirect.href);
  };
  const reopen = async () => new SubscriptionSessions(await LocalCredentialStore.open(context, protector, FIXTURE_FILE_ACCESS), http.client, () => now, bind, options.responses);
  return { local, root, store, context, protector, sessions, browser, http, reopen,
    setNow: (value: number) => { now = value; }, changeAccount: (client: string, sub: string) => { clientId = client; subject = sub; },
    setProfile: (value: Record<string, unknown>) => { profile = value; },
    onToken: (handler: typeof onToken) => { onToken = handler; }, onRevoke: (handler: typeof onRevoke) => { onRevoke = handler; },
    onModels: (handler: typeof onModels) => { onModels = handler; },
    counts: () => ({ tokenCalls, refreshCalls, browserCalls, closed }), remove: () => rm(local, { recursive: true, force: true }) };
}

test('model readiness distinguishes catalog age from connection without touching protected records or HTTP', async () => {
  const f = await fixture(), controls = new SubscriptionControls(async () => f.sessions, f.browser);
  try {
    assert.equal(controls.status().modelReadiness, 'selection_required'); assert.equal(f.http.calls.length, 0);
    await controls.act('sign_in'); controls.selectModel('fixture-model');
    const selected = controls.status().selected, before = f.http.calls.length;
    const ciphertext = await readFile(join(f.root, `${selected}.record`));
    f.setNow(TEST_AUTH_NOW + 5 * 60_000);
    assert.equal(controls.status().modelReadiness, 'ready');
    f.setNow(TEST_AUTH_NOW + 5 * 60_000 + 1);
    assert.equal(controls.status().modelReadiness, 'refresh_required'); assert.equal(controls.status().connected, true);
    assert.equal(controls.status().model, 'fixture-model'); assert.equal(controls.status().error, null);
    f.setNow(TEST_AUTH_NOW - 1); assert.equal(controls.status().modelReadiness, 'refresh_required');
    f.setNow(NaN); assert.equal(controls.status().modelReadiness, 'unavailable');
    f.setNow(TEST_AUTH_NOW); await f.sessions.disconnect();
    assert.equal(controls.status().connected, false); assert.equal(controls.status().modelReadiness, 'selection_required');
    assert.equal(controls.diagnostic().connection, 'disconnected'); assert.equal(controls.lifecycleSnapshot().connected, false);
    assert.equal(f.http.calls.length, before); assert.deepEqual(await readFile(join(f.root, `${selected}.record`)), ciphertext);
  } finally { await controls.disconnect(); await f.remove(); }
});

test('explicit model refresh refuses a removed model and failed catalog without fallback or token renewal', async () => {
  const f = await fixture(), controls = new SubscriptionControls(async () => f.sessions, f.browser);
  try {
    await controls.act('sign_in'); controls.selectModel('fixture-model');
    const selected = controls.status().selected, before = f.http.calls.length, counts = f.counts();
    const ciphertext = await readFile(join(f.root, `${selected}.record`));
    f.onModels(async () => jsonResponse({ models: [{ slug: 'different-model', display_name: 'Different model', visibility: 'list' }] }));
    await controls.refreshModels();
    assert.equal(controls.status().selected, selected); assert.equal(controls.status().model, '');
    assert.equal(controls.status().connected, true); assert.equal(controls.status().modelReadiness, 'selection_required');
    assert.deepEqual(controls.status().models.map(row => row.slug), ['different-model']);
    controls.selectModel('different-model');
    f.onModels(async () => jsonResponse({}, 401));
    await assert.rejects(controls.refreshModels(), /oauth_http_rejected/);
    assert.equal(controls.status().connected, false); assert.equal(controls.status().model, '');
    assert.equal(controls.status().modelReadiness, 'selection_required');
    assert.deepEqual(f.http.calls.slice(before), [{ route: 'models', method: 'GET' }, { route: 'models', method: 'GET' }]);
    assert.deepEqual(f.counts(), counts); assert.equal(f.sessions.modelRequests, 0);
    assert.deepEqual(await readFile(join(f.root, `${selected}.record`)), ciphertext);
  } finally { await controls.disconnect(); await f.remove(); }
});

test('Disconnect cancels an explicit model refresh and late catalog results cannot restore the selection', async () => {
  const f = await fixture(), controls = new SubscriptionControls(async () => f.sessions, f.browser);
  let release!: (value: Response) => void, entered!: () => void;
  const waiting = new Promise<void>(resolve => { entered = resolve; });
  const response = new Promise<Response>(resolve => { release = resolve; });
  try {
    await controls.act('sign_in'); controls.selectModel('fixture-model');
    const selected = controls.status().selected, before = f.http.calls.length, counts = f.counts();
    const ciphertext = await readFile(join(f.root, `${selected}.record`));
    f.onModels(async () => { entered(); return response; });
    const pending = controls.refreshModels(), rejected = assert.rejects(pending, /oauth_cancelled/);
    await waiting; await assert.rejects(controls.refreshModels(), /oauth_operation_in_progress/);
    const stopping = controls.disconnect(); release(jsonResponse({ models: [{ slug: 'fixture-model', display_name: 'Fixture model', visibility: 'list' }] }));
    await stopping; await rejected;
    assert.equal(controls.status().busy, null); assert.equal(controls.status().connected, false);
    assert.equal(controls.status().model, ''); assert.deepEqual(controls.status().models, []);
    assert.deepEqual(f.http.calls.slice(before), [{ route: 'models', method: 'GET' }]);
    assert.deepEqual(f.counts(), counts); assert.equal(f.sessions.modelRequests, 0);
    assert.deepEqual(await readFile(join(f.root, `${selected}.record`)), ciphertext);
    assert.equal((await readdir(f.root)).some(name => name.endsWith('.lock')), false);
  } finally { release(jsonResponse({})); await controls.disconnect(); await f.remove(); }
});

test('synthetic consent over a real loopback validates and encrypts one registration; restart/disconnect make no requests', async () => {
  const f = await fixture({ realListener: true });
  try {
    const result = await f.sessions.signIn(f.browser); assert.equal(result.status, 'ready'); assert.equal(f.sessions.connected, true);
    const ciphertext = await readFile(join(f.root, `${result.id}.record`), 'utf8');
    for (const secret of ['generated-access', 'generated-rotation', 'subject-A', 'oaiapp_test']) assert.ok(!ciphertext.includes(secret));
    assert.equal(JSON.stringify(f.sessions), '{}');
    assert.deepEqual(await f.sessions.models(result.id), [{ slug: 'fixture-model', displayName: 'Fixture model' }]);
    const before = f.http.calls.length; await f.sessions.disconnect(); assert.equal(f.sessions.connected, false);
    const reopened = await f.reopen(); assert.equal(reopened.connected, false); assert.deepEqual(await reopened.registrations(), [result]);
    assert.equal(f.http.calls.length, before);
    const oldHost = f.store.hostIdentifier;
    assert.equal((await LocalCredentialStore.open(f.context, f.protector, FIXTURE_FILE_ACCESS)).hostIdentifier, oldHost);
    const signedOut = await reopened.signOut(result.id); assert.equal(signedOut.remoteRevocation, 'confirmed'); assert.equal(signedOut.status, 'signed_out');
    const record = await f.store.read(result.id);
    try {
      assert.ok(!record.value.toString().includes('generated-rotation')); assert.ok(!record.value.toString().includes('idToken'));
      assert.ok(record.value.toString().includes('oaiapp_test')); assert.ok(record.value.toString().includes('subject-A'));
    } finally { record.value.fill(0); }
    const returned = await reopened.signIn(async url => {
      assert.equal(new URL(url).searchParams.get('client_id'), 'oaiapp_test'); assert.equal(new URL(url).searchParams.has('id_token_hint'), false);
      await f.browser(url);
    }, result.id);
    assert.equal(returned.id, result.id); assert.equal(returned.status, 'ready');
  } finally { await f.sessions.disconnect(); await f.remove(); }
});

test('separate registrations never merge by subject/email and reauthorization cannot replace selected identity/client', async () => {
  const f = await fixture();
  try {
    const first = await f.sessions.signIn(f.browser); f.changeAccount('oaiapp_second_workspace', 'subject-A');
    const second = await f.sessions.signIn(f.browser); assert.notEqual(first.id, second.id);
    assert.equal((await f.sessions.registrations()).length, 2);
    await assert.rejects(f.sessions.signIn(f.browser, first.id), /registration_mismatch/);
    assert.equal(f.counts().tokenCalls, 2);
    f.changeAccount('oaiapp_test', 'subject-B');
    await assert.rejects(f.sessions.signIn(f.browser, first.id), /identity_mismatch/);
    const saved = await f.store.read(first.id);
    try { assert.ok(saved.value.toString().includes('subject-A')); assert.ok(!saved.value.toString().includes('subject-B')); } finally { saved.value.fill(0); }
    assert.equal((await f.sessions.registrations()).find(row => row.id === second.id)?.status, 'ready');
  } finally { await f.remove(); }
});

test('refresh holds one lease across pending checkpoint, exchange and replacement; concurrent processes refuse before HTTP', async () => {
  const f = await fixture();
  try {
    const first = await f.sessions.signIn(f.browser); const other = await f.reopen();
    await assert.rejects(f.sessions.refresh(first.id), /refresh_not_due/); assert.equal(f.counts().refreshCalls, 0);
    f.setNow(TEST_AUTH_NOW + 3_550_000);
    f.onToken(async () => {
      await assert.rejects(other.refresh(first.id), /credential_store_busy/);
      const raw = await readFile(join(f.root, `${first.id}.record`), 'utf8'); assert.ok(!raw.includes('generated-rotation'));
      return undefined;
    });
    const refreshed = await f.sessions.refresh(first.id);
    assert.equal(refreshed.revision, first.revision + 2); assert.equal(f.counts().refreshCalls, 1);
    const bytes = await f.store.read(first.id);
    try { assert.ok(bytes.value.toString().includes('generated-rotation-2')); assert.ok(!bytes.value.toString().includes('generated-rotation-1')); }
    finally { bytes.value.fill(0); }
    await assert.rejects(other.refresh(first.id), /refresh_not_due/); assert.equal(f.counts().refreshCalls, 1);
  } finally { await f.remove(); }
});

test('a separate native process cannot begin refresh while the owner holds the rotating-token lease', async () => {
  const f = await fixture(), output = await mkdtemp(join(process.cwd(), 'work/oauth-contender-'));
  try {
    const bundle = join(output, 'child.cjs');
    await build({ entryPoints: ['tests/support/subscription-contender.ts'], outfile: bundle, bundle: true, platform: 'node', format: 'cjs', target: 'node24', logLevel: 'silent' });
    const first = await f.sessions.signIn(f.browser); f.setNow(TEST_AUTH_NOW + 3_550_000);
    f.onToken(async () => {
      await new Promise<void>((resolve, reject) => {
        const child = spawn(process.execPath, [bundle, f.local, f.root, first.id], { stdio: ['ignore', 'pipe', 'pipe'] });
        let stdout = ''; const timer = setTimeout(() => { child.kill(); reject(new Error('contender_timeout')); }, 10_000);
        child.stdout.on('data', bytes => { stdout += String(bytes); }); child.stderr.resume();
        child.on('error', error => { clearTimeout(timer); reject(error); });
        child.on('close', code => { clearTimeout(timer); try { assert.equal(code, 0); assert.equal(stdout, 'credential_store_busy'); resolve(); } catch (error) { reject(error); } });
      });
      return undefined;
    });
    assert.equal((await f.sessions.refresh(first.id)).status, 'ready'); assert.equal(f.counts().refreshCalls, 1);
  } finally { await rm(output, { recursive: true, force: true }); await f.remove(); }
});

test('an uncertain exchange survives restart without replay and reuses only its issued client for an explicit fresh sign-in', async () => {
  const f = await fixture();
  try {
    f.onToken(async () => { throw new Error('PRIVATE-NETWORK-DETAIL'); });
    await assert.rejects(f.sessions.signIn(f.browser), /^Error: oauth_http_failed$/);
    const restored = await f.reopen(), [pending] = await restored.registrations();
    assert.equal(pending!.status, 'exchange_pending'); assert.equal(f.counts().tokenCalls, 1);
    await assert.rejects(restored.models(pending!.id), /reauthorization_required/);
    await assert.rejects(restored.refresh(pending!.id), /reauthorization_required/); assert.equal(f.counts().tokenCalls, 1);
    f.onToken(undefined);
    const ready = await restored.signIn(async url => {
      const params = new URL(url).searchParams; assert.equal(params.get('client_id'), 'oaiapp_test');
      assert.equal(params.has('id_token_hint'), false); assert.equal(params.has('agent_name_hint'), false); await f.browser(url);
    }, pending!.id);
    assert.equal(ready.status, 'ready'); assert.equal(f.counts().tokenCalls, 2);
  } finally { await f.remove(); }
});

test('uncertain refresh preserves pending state and terminal refresh errors clear unusable tokens without retry', async () => {
  for (const terminal of [false, true]) {
    const f = await fixture();
    try {
      const first = await f.sessions.signIn(f.browser); f.setNow(TEST_AUTH_NOW + 3_550_000);
      f.onToken(async () => { if (terminal) return jsonResponse({ error: 'refresh_token_reused', error_description: 'PRIVATE' }, 400); throw new Error('PRIVATE'); });
      await assert.rejects(f.sessions.refresh(first.id), terminal ? /oauth_remote_refresh_token_reused/ : /oauth_http_failed/);
      const reopened = await f.reopen(), [saved] = await reopened.registrations();
      assert.equal(saved!.status, terminal ? 'reauthorization_required' : 'refresh_pending');
      await assert.rejects(reopened.refresh(first.id), /reauthorization_required/);
      await assert.rejects(reopened.models(first.id), /reauthorization_required/);
      assert.equal(f.counts().refreshCalls, 1);
      const bytes = await f.store.read(first.id);
      try { assert.equal(bytes.value.toString().includes('generated-rotation'), !terminal); } finally { bytes.value.fill(0); }
    } finally { await f.remove(); }
  }
});

test('checkpoint failure prevents HTTP; final replacement failures reconcile locally without replaying a rotating token', async () => {
  for (const faultAt of [1, 3, 4]) for (const stage of ['before_replace', 'after_replace'] as const) {
    let replacements = 0, injected = false;
    const f = await fixture({ fault(step) {
      if (step === 'before_replace') replacements++;
      if (!injected && replacements === faultAt && step === stage) { injected = true; throw new Error('PRIVATE-DISK-ERROR'); }
    } });
    try {
      if (faultAt === 1) {
        await assert.rejects(f.sessions.signIn(f.browser), /credential_(store_failed|commit_uncertain)/);
        assert.equal(f.counts().tokenCalls, 0);
      } else {
        const first = await f.sessions.signIn(f.browser); f.setNow(TEST_AUTH_NOW + 3_550_000);
        await assert.rejects(f.sessions.refresh(first.id), /credential_(store_failed|commit_uncertain)/);
        const before = f.counts().tokenCalls, reopened = await f.reopen(), [saved] = await reopened.registrations();
        assert.equal(f.counts().tokenCalls, before);
        if (faultAt === 3) assert.equal(f.counts().refreshCalls, 0);
        else assert.equal(f.counts().refreshCalls, 1);
        assert.equal(saved!.status, (faultAt === 3 && stage === 'before_replace') || (faultAt === 4 && stage === 'after_replace') ? 'ready' : 'refresh_pending');
      }
      assert.ok(!(await readdir(f.root)).includes('store.lock'));
    } finally { await f.remove(); }
  }
});

test('cancel during exchange rejects late tokens, duplicate operations refuse and disconnect waits for owned listener cleanup', async () => {
  const f = await fixture();
  try {
    let started!: () => void, finish!: () => void;
    const began = new Promise<void>(resolve => { started = resolve; }), delay = new Promise<void>(resolve => { finish = resolve; });
    f.onToken(async () => { started(); await delay; return undefined; });
    const signing = f.sessions.signIn(f.browser); const rejection = assert.rejects(signing, /cancelled/);
    await began; await assert.rejects(f.sessions.signIn(f.browser), /operation_in_progress/);
    await f.sessions.disconnect(); finish(); await rejection;
    assert.equal(f.sessions.connected, false); assert.ok(f.counts().closed >= 1);
    const [saved] = await f.sessions.registrations(); assert.equal(saved!.status, 'exchange_pending');
    const bytes = await f.store.read(saved!.id);
    try { assert.ok(!bytes.value.toString().includes('generated-rotation')); } finally { bytes.value.fill(0); }
    assert.equal(f.counts().tokenCalls, 1);
  } finally { await f.remove(); }
});

test('sign-out retains mapping/host, clears selected tokens and reports unconfirmed remote revocation accurately', async () => {
  const f = await fixture();
  try {
    const first = await f.sessions.signIn(f.browser); f.changeAccount('oaiapp_second', 'subject-A'); const other = await f.sessions.signIn(f.browser);
    f.onRevoke(async () => { throw new Error('PRIVATE-NETWORK-DETAIL'); });
    const out = await f.sessions.signOut(first.id); assert.equal(out.remoteRevocation, 'unconfirmed'); assert.equal(out.status, 'signed_out');
    const before = f.http.calls.length; assert.deepEqual(await f.sessions.signOut(first.id), out); assert.equal(f.http.calls.length, before);
    assert.equal((await f.sessions.registrations()).find(row => row.id === other.id)?.status, 'ready');
    const bytes = await f.store.read(first.id);
    try { const record = JSON.parse(bytes.value.toString()) as Record<string, unknown>; assert.equal(record.tokens, undefined); assert.equal(record.clientId, 'oaiapp_test'); }
    finally { bytes.value.fill(0); }
    assert.equal(f.sessions.connected, false); assert.equal(SUBSCRIPTION_OAUTH.issuer, 'https://auth.openai.com');
  } finally { await f.remove(); }
});

test('cancellation during final encryption cannot commit or activate a ready session', async () => {
  let replacements = 0, cancel!: () => void;
  const f = await fixture({ fault(stage) { if (stage === 'before_replace' && ++replacements === 2) cancel(); } });
  try {
    cancel = () => { void f.sessions.disconnect(); };
    await assert.rejects(f.sessions.signIn(f.browser), /oauth_cancelled/);
    const [pending] = await f.sessions.registrations(); assert.equal(pending!.status, 'exchange_pending');
    assert.equal(f.sessions.connected, false);
    const bytes = await f.store.read(pending!.id);
    try { assert.ok(!bytes.value.toString().includes('generated-access')); } finally { bytes.value.fill(0); }
  } finally { await f.remove(); }
});

test('cancelled refresh cannot replay; revoking an old uncertain token cannot claim the unseen replacement was revoked', async () => {
  const f = await fixture();
  try {
    const first = await f.sessions.signIn(f.browser); f.setNow(TEST_AUTH_NOW + 3_550_000);
    f.onToken(async () => { void f.sessions.disconnect(); return undefined; });
    await assert.rejects(f.sessions.refresh(first.id), /cancelled/);
    const reopened = await f.reopen(); assert.equal((await reopened.registrations())[0]!.status, 'refresh_pending');
    await assert.rejects(reopened.refresh(first.id), /reauthorization_required/); assert.equal(f.counts().refreshCalls, 1);
    const cleared = await reopened.signOut(first.id);
    assert.equal(cleared.status, 'signed_out'); assert.equal(cleared.remoteRevocation, 'unconfirmed');
  } finally { await f.remove(); }
});

test('consent helper confines requests to metadata/auth, signs out, and reports no identity or credentials', async () => {
  const f = await fixture();
  try {
    const report = await exerciseSubscriptionConsent(f.sessions, f.browser, { signal: new AbortController().signal,
      async choose(rows) { assert.equal(rows.length, 0); return undefined; }, status() {} });
    assert.equal(report.passed, true); assert.equal(report.modelRequests, 0); assert.equal(report.remoteRevocation, 'confirmed');
    assert.equal(report.visibleModelCount, 1); assert.equal(report.liveReadiness, 'blocked');
    assert.equal(report.catalogHttp?.stage, 'complete'); assert.equal(report.failureStage, null); assert.equal(report.cleanupFailure, null);
    assert.ok(f.http.calls.every(call => ['discovery', 'jwks', 'token', 'models', 'revoke'].includes(call.route)));
    const printed = JSON.stringify(report);
    for (const secret of ['generated-', 'subject-A', 'oaiapp_', 'nonce', f.store.hostIdentifier]) assert.ok(!printed.includes(secret));
    assert.equal((await f.sessions.registrations())[0]!.status, 'signed_out');
  } finally { await f.remove(); }
});

test('consent helper does not infer ownership or sign out an existing registration when selection is cancelled', async () => {
  const f = await fixture();
  try {
    const prior = await f.sessions.signIn(f.browser), before = f.http.calls.length;
    const report = await exerciseSubscriptionConsent(f.sessions, f.browser, { signal: new AbortController().signal,
      async choose() { throw new Error('cancelled choice'); }, status() {} });
    assert.equal(report.passed, false); assert.equal(report.localSignOut, false);
    assert.deepEqual(await f.sessions.registrations(), [prior]); assert.equal(f.http.calls.length, before);
  } finally { await f.remove(); }
});

test('consent helper cleans its owned interrupted registration without claiming remote revocation', async () => {
  const f = await fixture();
  try {
    f.onToken(async () => { throw new Error('PRIVATE'); });
    const report = await exerciseSubscriptionConsent(f.sessions, f.browser, { signal: new AbortController().signal,
      async choose() { return undefined; }, status() {} });
    assert.equal(report.passed, false); assert.equal(report.failure, 'oauth_http_failed');
    assert.equal(report.localSignOut, true); assert.equal(report.remoteRevocation, 'unconfirmed');
    assert.equal((await f.sessions.registrations())[0]!.status, 'signed_out');
  } finally { await f.remove(); }
});

test('consent helper retains catalog failure diagnostics across sign-out and can retry the saved registration with fresh consent', async () => {
  const f = await fixture();
  try {
    f.onModels(async () => new Response(null, { headers: { 'content-length': String(AUTH_HTTP_LIMITS.catalogBytes + 1) } }));
    const report = await exerciseSubscriptionConsent(f.sessions, f.browser, { signal: new AbortController().signal,
      async choose() { return undefined; }, status() {} });
    assert.equal(report.passed, false); assert.equal(report.failure, 'oauth_http_response_bounds');
    assert.equal(report.failureStage, 'catalog'); assert.equal(report.cleanupFailure, null);
    assert.equal(report.consentValidated, true); assert.equal(report.protectedReadBack, true);
    assert.equal(report.disconnectPreservedSession, true); assert.equal(report.modelCatalogRead, false); assert.equal(report.visibleModelCount, null);
    assert.deepEqual(report.catalogHttp, { stage: 'headers', status: 200, byteLimit: AUTH_HTTP_LIMITS.catalogBytes,
      declaredBytes: AUTH_HTTP_LIMITS.catalogBytes + 1, receivedBytes: 0, sizeRefusal: 'declared_length' });
    assert.equal(report.localSignOut, true); assert.equal(report.remoteRevocation, 'confirmed'); assert.equal(report.ownedCleanup, true);
    assert.equal(report.modelRequests, 0); assert.equal(report.liveReadiness, 'blocked');
    assert.deepEqual(f.http.calls.map(call => call.route), ['discovery', 'token', 'jwks', 'models', 'revoke']);
    const [saved] = await f.sessions.registrations(); assert.equal(saved!.status, 'signed_out');
    await assert.rejects(f.sessions.models(saved!.id), /reauthorization_required/);
    assert.equal(f.sessions.lastCatalogHttp, undefined); // No stale request diagnostics for a refused operation.
    f.onModels(undefined);
    const retry = await exerciseSubscriptionConsent(f.sessions, f.browser, { signal: new AbortController().signal,
      async choose(rows) { assert.equal(rows.length, 1); return saved!.id; }, status() {} });
    assert.equal(retry.passed, true); assert.equal(retry.catalogHttp?.stage, 'complete');
    assert.equal((await f.sessions.registrations())[0]!.id, saved!.id);
    assert.equal(f.counts().refreshCalls, 0); assert.equal(f.counts().browserCalls, 2);
    for (const secret of ['generated-', 'subject-A', 'oaiapp_', 'nonce', f.store.hostIdentifier]) assert.ok(!JSON.stringify(report).includes(secret));
  } finally { await f.remove(); }
});

test('bound direct requests require the selected protected revision and authenticated model; bearer never leaves the session seam', async () => {
  let sends = 0, leased = false;
  const responses = new SubscriptionResponseClient(async (_url, init) => {
    sends++; assert.equal(new Headers(init?.headers).get('authorization'), 'Bearer generated-access-token');
    await assert.rejects(f.store.read(registration.id), /credential_store_busy/); leased = true;
    return streamResponse();
  }, FIXTURE_SUBSCRIPTION_POLICY);
  const f = await fixture({ responses }), request = prepareSubscriptionRequest('fixture-model', 'exact question/answer');
  const registration = await f.sessions.signIn(f.browser);
  try {
    await assert.rejects(f.sessions.respond(registration.id, request, new AbortController().signal), /selected_model_required/);
    await f.sessions.models(registration.id);
    const result = await f.sessions.respond(registration.id, request, new AbortController().signal);
    assert.equal(result.text, RESPONSE_TEXT); assert.equal(result.requestHash, request.requestHash); assert.equal(leased, true); assert.equal(sends, 1);
    assert.ok(!JSON.stringify(result).includes('generated-access-token'));
    await assert.rejects(f.sessions.respond(registration.id, prepareSubscriptionRequest('foreign-model', 'x'), new AbortController().signal), /selected_model_required/);
    assert.equal(sends, 1);
    await f.sessions.models(registration.id);
    f.setNow(TEST_AUTH_NOW + 5 * 60_000 + 1);
    await assert.rejects(f.sessions.respond(registration.id, request, new AbortController().signal), /model_catalog_expired/);
    await f.sessions.models(registration.id);
    const other = await f.reopen();
    await other.signOut(registration.id);
    await assert.rejects(f.sessions.respond(registration.id, request, new AbortController().signal), /revision_changed/);
    assert.equal(sends, 1); assert.equal(f.counts().refreshCalls, 0);
  } finally { await f.sessions.disconnect(); await f.remove(); }
});

test('bound inference defaults to blocked and cancelled streams release the lease while retaining only an explicit private draft', async () => {
  const blocked = await fixture(), request = prepareSubscriptionRequest('fixture-model', 'untrusted input');
  try {
    const before = blocked.http.calls.length;
    await assert.rejects(blocked.sessions.respond('not-an-id', request, new AbortController().signal), /subscription_inference_blocked/);
    assert.equal(blocked.http.calls.length, before);
  } finally { await blocked.remove(); }
  const partial = responseSse(responseEvents().slice(0, 5));
  let cancelled = false;
  const responses = new SubscriptionResponseClient(async () => new Response(new ReadableStream<Uint8Array>({
    start(controller) { controller.enqueue(new TextEncoder().encode(partial)); }, cancel() { cancelled = true; },
  }), { headers: { 'content-type': 'text/event-stream' } }), FIXTURE_SUBSCRIPTION_POLICY);
  const f = await fixture({ responses });
  try {
    const registration = await f.sessions.signIn(f.browser); await f.sessions.models(registration.id);
    const controller = new AbortController();
    await assert.rejects(f.sessions.respond(registration.id, request, controller.signal, () => controller.abort()), (error: unknown) => {
      assert.ok(error instanceof SubscriptionResponseFailure); assert.equal(error.code, 'subscription_cancelled');
      assert.equal(error.draft, RESPONSE_TEXT.slice(0, 9)); assert.ok(!JSON.stringify(error).includes(error.draft)); return true;
    });
    assert.equal(cancelled, true); assert.equal(f.sessions.connected, false);
    assert.equal((await f.sessions.registrations())[0]!.status, 'ready');
  } finally { await f.sessions.disconnect(); await f.remove(); }
});

test('lesson binding is specific to machine, vault, registration, model and lesson, and survives an explicit reconnect', async () => {
  const responses = () => new SubscriptionResponseClient(async () => streamResponse(), FIXTURE_SUBSCRIPTION_POLICY);
  const f = await fixture({ responses: responses() }), other = await fixture({ responses: responses() });
  try {
    const first = await f.sessions.signIn(f.browser); await f.sessions.models(first.id);
    const lesson = newId(), scope = hash('fixture-vault'), binding = f.sessions.lessonBinding(first.id, scope, lesson, 'fixture-model');
    assert.match(binding, /^[0-9a-f]{64}$/);
    assert.notEqual(f.sessions.lessonBinding(first.id, hash('other-vault'), lesson, 'fixture-model'), binding);
    assert.notEqual(f.sessions.lessonBinding(first.id, scope, newId(), 'fixture-model'), binding);
    assert.throws(() => f.sessions.lessonBinding(first.id, scope, lesson, 'foreign-model'), /selected_model_required/);
    const second = await other.sessions.signIn(other.browser); await other.sessions.models(second.id);
    assert.notEqual(other.sessions.lessonBinding(second.id, scope, lesson, 'fixture-model'), binding);
    await f.sessions.disconnect(); assert.throws(() => f.sessions.lessonBinding(first.id, scope, lesson, 'fixture-model'), /selected_model_required/);
    const restored = await f.reopen(); await restored.models(first.id);
    assert.equal(restored.lessonBinding(first.id, scope, lesson, 'fixture-model'), binding); await restored.disconnect();
    f.changeAccount('oaiapp_another', 'subject-B'); const changed = await f.sessions.signIn(f.browser); await f.sessions.models(changed.id);
    assert.notEqual(f.sessions.lessonBinding(changed.id, scope, lesson, 'fixture-model'), binding);
  } finally { await f.sessions.disconnect(); await other.sessions.disconnect(); await f.remove(); await other.remove(); }
});

test('native lesson seam needs a selected included-use review, checks it at send and cancels runs beyond HTTP completion', async () => {
  let sends = 0;
  const f = await fixture({ responses: new SubscriptionResponseClient(async () => { sends++; return streamResponse(); }, FIXTURE_SUBSCRIPTION_POLICY) });
  const controls = new SubscriptionControls(async () => f.sessions, f.browser, FIXTURE_SUBSCRIPTION_POLICY);
  const lessons = controls.forLessons(hash('fixture-vault')), lessonId = newId();
  try {
    await controls.act('sign_in'); controls.selectModel('fixture-model');
    assert.throws(() => lessons.identity(lessonId), /included_use_review_required/); assert.equal(sends, 0);
    controls.reviewPersonalCreditsOff(); const identity = lessons.identity(lessonId);
    const run = lessons.open(lessonId, identity, new AbortController().signal);
    const result = await run.respond(prepareSubscriptionRequest('fixture-model', 'exact input'), async () => {});
    assert.equal(result.text, RESPONSE_TEXT); assert.equal(controls.diagnostic().modelRequests, 1);
    await assert.rejects(run.respond(prepareSubscriptionRequest('fixture-model', 'repeat'), async () => {}), /lesson_binding_refused/);
    await controls.disconnect(); assert.equal(run.signal.aborted, true); assert.throws(run.assertActive, /subscription_cancelled/);
    assert.equal(controls.status().includedUseReviewed, false); run.close();
    await controls.act('connect'); controls.selectModel('fixture-model');
    assert.throws(() => lessons.open(lessonId, identity, new AbortController().signal), /included_use_review_required/);
    controls.reviewPersonalCreditsOff(); assert.deepEqual(lessons.identity(lessonId), identity);
    const cancelled = lessons.open(lessonId, identity, new AbortController().signal);
    controls.selectModel('fixture-model'); assert.equal(cancelled.signal.aborted, true); cancelled.close();
    assert.equal(sends, 1);
    const blocked = new SubscriptionControls(async () => { throw new Error('must not initialize'); }, f.browser);
    assert.throws(() => blocked.forLessons(hash('unused')).identity(lessonId), /subscription_inference_blocked/);
    assert.equal(blocked.diagnostic().modelRequests, 0);
  } finally { await controls.disconnect(); await f.remove(); }
});

test('native controls require explicit local selection, never infer accounts/models on reload and expose no credentials or inference', async () => {
  const f = await fixture(); let opens = 0;
  const controls = new SubscriptionControls(async () => { opens++; return f.sessions; }, f.browser);
  try {
    assert.equal(opens, 0); assert.equal(controls.status().selected, ''); assert.equal(controls.diagnostic().modelRequests, 0);
    await controls.act('load'); assert.equal(opens, 1); assert.equal(f.http.calls.length, 0);
    await controls.act('sign_in'); const selected = controls.status().selected;
    assert.ok(selected); assert.equal(controls.status().connected, true); assert.equal(controls.status().model, '');
    controls.selectModel('fixture-model'); assert.equal(controls.status().model, 'fixture-model');
    assert.throws(() => controls.selectModel('foreign-model'), /selected_model_required/);
    const before = f.http.calls.length;
    await controls.disconnect(); assert.equal(f.http.calls.length, before); assert.equal(controls.status().model, '');
    const restored = new SubscriptionControls(f.reopen, f.browser);
    assert.equal(f.http.calls.length, before); await restored.act('load'); assert.equal(f.http.calls.length, before);
    assert.equal(restored.status().selected, ''); await assert.rejects(restored.act('connect'), /registration_required/);
    await restored.select(selected); await restored.act('connect'); assert.equal(restored.status().connected, true);
    assert.equal(restored.status().model, ''); assert.equal(restored.status().registrations[0]!.refreshDue, false);
    await assert.rejects(restored.act('renew'), /refresh_not_due/); assert.equal(f.counts().refreshCalls, 0);
    await restored.act('sign_out'); assert.equal(restored.status().registrations[0]!.status, 'signed_out');
    assert.equal(restored.diagnostic().remoteRevocation, 'confirmed');
    for (const value of [JSON.stringify(controls), JSON.stringify(restored.status()), JSON.stringify(restored.diagnostic())])
      for (const secret of ['subject-A', 'oaiapp_test', 'generated-access', 'generated-rotation', 'id_token']) assert.ok(!value.includes(secret));
    assert.ok(!JSON.stringify(restored.diagnostic()).includes(selected));
  } finally { await controls.disconnect(); await f.remove(); }
});

test('local renewal timing survives early loads and restart, and respects both expiry and a later server boundary', async () => {
  for (const earliestRefreshAt of [undefined, TEST_AUTH_NOW + 7_200_000]) {
    const f = await fixture(earliestRefreshAt === undefined ? {} : { earliestRefreshAt });
    const controls = new SubscriptionControls(async () => f.sessions, f.browser);
    const restored = new SubscriptionControls(f.reopen, f.browser);
    try {
      await controls.act('sign_in'); const id = controls.status().selected;
      const due = earliestRefreshAt ?? TEST_AUTH_NOW + 3_540_000;
      assert.equal(controls.status().registrations[0]!.renewAt, due);
      assert.equal(controls.status().registrations[0]!.refreshDue, false);
      assert.equal(Object.hasOwn(controls.diagnostic(), 'renewAt'), false);
      const recordPath = join(f.root, `${id}.record`), original = await readFile(recordPath), calls = f.http.calls.length;
      await controls.act('load'); await controls.act('load'); await controls.disconnect();
      assert.equal(restored.status().selected, ''); assert.deepEqual(restored.status().registrations, []);
      await restored.act('load'); await restored.select(id);
      f.setNow(TEST_AUTH_NOW + 3_539_999); await restored.act('load');
      assert.equal(restored.status().registrations[0]!.refreshDue, false);
      f.setNow(due - 1); await restored.act('load');
      assert.equal(restored.status().registrations[0]!.renewAt, due);
      assert.equal(restored.status().registrations[0]!.refreshDue, false);
      await assert.rejects(restored.act('renew'), /refresh_not_due/);
      f.setNow(due); await restored.act('load');
      assert.equal(restored.status().selected, id); assert.equal(restored.status().registrations[0]!.refreshDue, true);
      assert.equal(f.http.calls.length, calls); assert.deepEqual(await readFile(recordPath), original);
      await restored.act('renew');
      assert.equal(restored.status().registrations[0]!.renewAt, due + 3_540_000);
      assert.equal(restored.status().registrations[0]!.refreshDue, false);
      await restored.act('sign_out'); assert.equal(restored.status().registrations[0]!.renewAt, null);
    } finally { await restored.disconnect(); await controls.disconnect(); await f.remove(); }
  }
});

test('native Disconnect cancels pending consent and late factory arrivals without activation or implicit work', async () => {
  const f = await fixture({ realListener: true });
  let entered!: () => void;
  const started = new Promise<void>(resolve => { entered = resolve; });
  const controls = new SubscriptionControls(async () => f.sessions, async (_url, signal) => {
    entered(); await new Promise<void>((_resolve, reject) => signal.addEventListener('abort', () => reject(new Error('discard private browser failure')), { once: true }));
  });
  try {
    const pending = controls.act('sign_in'), rejected = assert.rejects(pending, /oauth_operation_failed|oauth_cancelled/);
    await started; await assert.rejects(controls.act('load'), /operation_in_progress/);
    await controls.disconnect(); await rejected;
    assert.equal(controls.status().connected, false); assert.equal(f.counts().tokenCalls, 0); assert.equal(f.sessions.connected, false);
    assert.ok(!JSON.stringify(controls.diagnostic()).includes('private browser'));
    let release!: (sessions: SubscriptionSessions) => void;
    const late = new SubscriptionControls(async () => new Promise(resolve => { release = resolve; }), f.browser);
    const before = f.http.calls.length, pendingLate = late.act('sign_in'), rejectLate = assert.rejects(pendingLate, /oauth_cancelled/);
    await Promise.resolve(); const closing = late.disconnect(); release(f.sessions); await closing; await rejectLate;
    assert.equal(late.status().connected, false); assert.equal(f.http.calls.length, before);
  } finally { await controls.disconnect(); await f.remove(); }
});

test('plugin native auth starts only on explicit action, keeps GPT lessons blocked and unload awaits cancelled consent', async () => {
  const f = await fixture({ realListener: true }), app = new AppStub();
  app.io.files.set(VAULT_MARKER, VAULT_MARKER_TEXT);
  const plugin = new FoundationPlugin(app.asApp(), { id: 'adaptive-learning-foundation', name: 'Tutor', version: '0.3.3',
    minAppVersion: '1.11.4', author: 'test', description: 'fixture', isDesktopOnly: true });
  let opened = 0, entered!: () => void;
  const started = new Promise<void>(resolve => { entered = resolve; });
  const controls = new SubscriptionControls(async () => { opened++; return f.sessions; }, async (_url, signal) => {
    entered(); await new Promise<void>((_resolve, reject) => signal.addEventListener('abort', () => reject(new Error('private')), { once: true }));
  });
  Object.defineProperty(plugin, 'subscription', { value: controls });
  try {
    await plugin.onload(); const stub = plugin as unknown as PluginStub;
    assert.equal(opened, 0); assert.equal(f.http.calls.length, 0);
    for (const id of ['subscription-load', 'subscription-sign_in', 'subscription-disconnect', 'subscription-sign_out', 'subscription-status'])
      assert.ok(stub.commands.some(command => command.id === id));
    await plugin.updateProviderSettings({ provider: 'subscription' }); const before = new Map(app.io.files);
    stub.commands.find(command => command.id === 'start-statistics')!.callback!(); await plugin.settled();
    assert.deepEqual(app.io.files, before); assert.equal(f.http.calls.length, 0);
    const pending = plugin.subscriptionControl('sign_in'), rejected = assert.rejects(pending, /oauth_cancelled/);
    await started; stub.unload(); await plugin.settled(); await rejected;
    assert.equal(controls.status().connected, false); assert.equal(controls.status().busy, null);
    assert.equal(f.counts().tokenCalls, 0); assert.equal(app.vault.listenerCount(), 0); assert.deepEqual(app.io.files, before);
    assert.ok(!JSON.stringify(app.saved).includes('subscription-session'));
    assert.equal(controls.diagnostic().observations.find(row => row.action === 'sign_in')!.outcome, 'cancelled');
  } finally { (plugin as unknown as PluginStub).unload(); await plugin.settled(); await f.remove(); }
});

test('actual plugin unload records owned listener cancellation across reload; receipt failure never prevents cleanup', async () => {
  for (const refuseReceipt of [false, true]) {
    const f = await fixture({ realListener: true }), app = new AppStub(); app.io.files.set(VAULT_MARKER, VAULT_MARKER_TEXT);
    let saved: unknown, refuse = false, redirect = '';
    const storage = { read: () => saved, write: (value: string) => { if (refuse) throw new Error('PRIVATE receipt failure'); saved = value; } };
    const manifest = { id: 'adaptive-learning-foundation', name: 'Tutor', version: '0.3.7', minAppVersion: '1.11.4', author: 'test', description: 'fixture', isDesktopOnly: true };
    const first = new FoundationPlugin(app.asApp(), manifest), next = new FoundationPlugin(app.asApp(), manifest);
    const controls = new SubscriptionControls(async () => f.sessions, async url => { redirect = new URL(url).searchParams.get('redirect_uri')!; });
    Object.defineProperty(first, 'subscription', { value: controls });
    for (const plugin of [first, next]) Object.defineProperty(plugin, 'unloadJournal', { value: new NativeUnloadJournal(storage) });
    const until = async (ready: () => boolean) => { for (let i = 0; i < 100 && !ready(); i++) await new Promise(resolve => setTimeout(resolve, 10)); assert.ok(ready()); };
    try {
      await first.onload(); const before = new Map(app.io.files);
      assert.equal(saved, undefined); assert.equal(controls.lifecycleSnapshot().factoryStarts, 0);
      const pending = first.subscriptionControl('sign_in'), rejected = assert.rejects(pending, /oauth_cancelled/);
      await until(() => controls.lifecycleSnapshot().waitingForCallback);
      (first as unknown as PluginStub).commands.find(command => command.id === 'subscription-prepare-unload')!.callback!();
      await until(() => typeof saved === 'string'); assert.match(Notice.messages.at(-1)!, /Unload check ready/);
      refuse = refuseReceipt;
      (first as unknown as PluginStub).unload(); await first.settled(); await rejected;
      assert.equal(controls.lifecycleSnapshot().listenersClosed, 1); assert.equal(f.counts().tokenCalls, 0);
      await assert.rejects(fetch(redirect)); assert.deepEqual(app.io.files, before); assert.equal(app.vault.listenerCount(), 0);
      await next.onload();
      (next as unknown as PluginStub).commands.find(command => command.id === 'subscription-unload-report')!.callback!();
      await next.settled();
      const text = Modal.shown.at(-1)!.contentEl.children.find(child => child.tag === 'pre')!.text;
      assert.ok(!text.includes(redirect) && !text.includes('PRIVATE'));
      const result = evaluateNativeUnload(JSON.parse(text));
      assert.equal(result.checks.nativeWindowsRuntime, false); // This actual host is Linux, not synthetic Windows evidence.
      assert.equal(result.checks.ownedWorkSettled, !refuseReceipt);
      assert.equal(result.checks.ownedListenerClosed, !refuseReceipt);
      assert.equal(result.checks.noAutomaticRestoreAfterReload, true);
      if (!refuseReceipt) for (const [key, passed] of Object.entries(result.checks)) if (key !== 'nativeWindowsRuntime') assert.equal(passed, true, key);
      assert.equal(next.subscription.lifecycleSnapshot().factoryStarts, 0);
    } finally { (first as unknown as PluginStub).unload(); (next as unknown as PluginStub).unload(); await first.settled(); await next.settled(); await f.remove(); }
  }
});

test('unconfirmed listener cleanup cannot produce a closed-listener receipt or allow session reuse', async () => {
  const f = await fixture();
  const sessions = new SubscriptionSessions(f.store, f.http.client, () => TEST_AUTH_NOW, async signal => {
    const listener = await bindSubscriptionLoopback(signal);
    return { ...listener, async close() { await listener.close(); throw new SubscriptionAuthFailure('oauth_listener_cleanup_failed'); } };
  });
  try {
    const signing = sessions.signIn(async () => {}), rejected = assert.rejects(signing, /cleanup_failed/);
    for (let i = 0; i < 100 && !sessions.consentLifecycle().waitingForCallback; i++) await new Promise(resolve => setTimeout(resolve, 10));
    assert.equal(sessions.consentLifecycle().waitingForCallback, true);
    await assert.rejects(sessions.disconnect(), /cleanup_failed/); await rejected;
    assert.deepEqual(sessions.consentLifecycle(), { waitingForCallback: false, listenersOpened: 1, listenersClosed: 0, signInCheckpointWritten: false });
    await assert.rejects(sessions.signIn(async () => {}), /cleanup_failed/); assert.equal(f.counts().tokenCalls, 0);
  } finally { await sessions.disconnect().catch(() => {}); await f.remove(); }
});

const identityContext = { toolVersion: '0.3.8', platform: 'win32', nodeVersion: 'v20.18.2', electronVersion: '34.2.0',
  chromeVersion: '132.0.6834.196', vaultIdentity: 'a'.repeat(64), learningRoot: 'Learning', exactMarkerVerified: true };

test('returning sign-in keeps registration labels stable, verifies protected identity and excludes local profile from reports', async () => {
  const f = await fixture(), controls = new SubscriptionControls(async () => f.sessions, f.browser);
  try {
    f.setProfile({ email: 'local-person@example.test', name: 'Local person' });
    await controls.act('sign_in'); const first = controls.status().registrations[0]!;
    f.changeAccount('oaiapp_second', 'subject-A'); await controls.select(''); await controls.act('sign_in');
    const second = controls.status().registrations.find(row => row.id !== first.id)!;
    assert.notEqual(first.label, second.label); assert.ok(first.label.startsWith('local-person@example.test'));
    assert.equal(controls.status().registrations.find(row => row.id === first.id)!.label, first.label);
    const otherBytes = await readFile(join(f.root, `${second.id}.record`));
    await controls.select(first.id); controls.prepareIdentityCheck(identityContext);
    assert.throws(() => controls.prepareIdentityCheck(identityContext), /already_prepared/);
    assert.equal(evaluateNativeIdentity(controls.identityCheckReport(identityContext)).passed, false);
    f.changeAccount('oaiapp_test', 'subject-A'); await controls.act('sign_in');
    const result = evaluateNativeIdentity(controls.identityCheckReport(identityContext));
    assert.equal(result.passed, true); assert.equal(Object.keys(result.checks).length, 12);
    assert.deepEqual(await readFile(join(f.root, `${second.id}.record`)), otherBytes);
    assert.equal(controls.status().registrations.find(row => row.id === first.id)!.label, first.label);
    const ciphertext = await readFile(join(f.root, `${first.id}.record`), 'utf8');
    for (const text of [JSON.stringify(result), JSON.stringify(controls.diagnostic()), JSON.stringify(controls.lifecycleSnapshot()), ciphertext]) {
      for (const secret of ['local-person@example.test', 'Local person', 'subject-A', 'oaiapp_test', 'generated-access', first.label]) assert.ok(!text.includes(secret));
    }
    await controls.act('load'); assert.equal(evaluateNativeIdentity(controls.identityCheckReport(identityContext)).passed, false);
    await controls.act('sign_out');
    const restored = await f.reopen(); assert.equal((await restored.registrations()).find(row => row.id === first.id)!.label, first.label);
    assert.equal(f.sessions.modelRequests, 0);
  } finally { await controls.disconnect(); await f.remove(); }
});

test('legacy protected records load without display metadata; mismatched returning identity cannot produce success evidence', async () => {
  const f = await fixture();
  try {
    const saved = await f.sessions.signIn(f.browser);
    await f.store.transaction(saved.id, saved.revision, async tx => {
      const record = JSON.parse(tx.value!.toString()); delete record.profile; delete record.tokens.profile;
      const data = Buffer.from(JSON.stringify(record)); try { await tx.replace(data); } finally { data.fill(0); }
    });
    const controls = new SubscriptionControls(f.reopen, f.browser);
    await controls.act('load'); await controls.select(saved.id);
    assert.ok(controls.status().registrations[0]!.label.startsWith('Saved sign-in · '));
    controls.prepareIdentityCheck(identityContext); f.changeAccount('oaiapp_test', 'subject-B');
    await assert.rejects(controls.act('sign_in'), /identity_mismatch/);
    const result = evaluateNativeIdentity(controls.identityCheckReport(identityContext));
    assert.equal(result.passed, false); assert.equal(result.report.returningSignIn, null);
    assert.equal(result.checks.validatedIdentityAndReadback, false); assert.equal(result.checks.oneSuccessfulReturningSignIn, false);
    assert.equal(result.checks.zeroInference, true);
    const bytes = await f.store.read(saved.id);
    try { assert.ok(bytes.value.toString().includes('subject-A')); assert.ok(!bytes.value.toString().includes('subject-B')); }
    finally { bytes.value.fill(0); }
    await controls.disconnect();
  } finally { await f.sessions.disconnect(); await f.remove(); }
});

test('native identity commands keep account details out of plugin settings and copied reports; reload loses the checkpoint', async () => {
  const f = await fixture({ realListener: true }), app = new AppStub(); app.io.files.set(VAULT_MARKER, VAULT_MARKER_TEXT);
  const manifest = { id: 'adaptive-learning-foundation', name: 'Tutor', version: '0.3.8', minAppVersion: '1.11.4', author: 'test', description: 'fixture', isDesktopOnly: true };
  const plugin = new FoundationPlugin(app.asApp(), manifest), next = new FoundationPlugin(app.asApp(), manifest);
  const controls = new SubscriptionControls(async () => f.sessions, f.browser);
  Object.defineProperty(plugin, 'subscription', { value: controls });
  const run = async (id: string) => { (plugin as unknown as PluginStub).commands.find(command => command.id === id)!.callback!(); await plugin.settled(); };
  try {
    f.setProfile({ email: 'local@example.test' }); const first = await f.sessions.signIn(f.browser);
    await plugin.onload(); const bytes = new Map(app.io.files), calls = f.counts().tokenCalls;
    assert.equal((plugin as unknown as PluginStub).commands.some(command => command.id === 'subscription-prepare-unload'), false);
    await plugin.subscriptionControl('load'); await plugin.subscriptionControl('select', first.id);
    await run('subscription-prepare-identity'); assert.match(Notice.messages.at(-1)!, /Identity check ready/);
    assert.equal(f.counts().tokenCalls, calls);
    await plugin.subscriptionControl('sign_in'); await run('subscription-identity-report');
    const text = Modal.shown.at(-1)!.contentEl.children.find(child => child.tag === 'pre')!.text;
    const result = evaluateNativeIdentity(JSON.parse(text)); assert.equal(result.checks.nativeWindowsRuntime, false);
    for (const [key, value] of Object.entries(result.checks)) if (key !== 'nativeWindowsRuntime') assert.equal(value, true, key);
    assert.ok(!text.includes('local@example.test')); assert.ok(!JSON.stringify(app.saved).includes('local@example.test'));
    assert.deepEqual(app.io.files, bytes);
    (plugin as unknown as PluginStub).unload(); await plugin.settled(); await next.onload();
    assert.throws(() => next.subscription.identityCheckReport(identityContext), /not_prepared/);
    assert.equal(next.subscription.lifecycleSnapshot().factoryStarts, 0);
  } finally { (plugin as unknown as PluginStub).unload(); (next as unknown as PluginStub).unload(); await plugin.settled(); await next.settled(); await f.remove(); }
});

test('uncertain returning sign-in read-back cannot activate the session or claim verified continuity', async () => {
  for (const cancel of [false, true]) {
    const f = await fixture();
    try {
      const first = await f.sessions.signIn(f.browser), originalRead = f.store.read.bind(f.store);
      let reads = 0;
      f.store.read = async id => {
        const result = await originalRead(id);
        if (++reads === 2) {
          if (cancel) void f.sessions.disconnect();
          else result.revision++;
        }
        return result;
      };
      await assert.rejects(f.sessions.signIn(f.browser, first.id), cancel ? /cancelled/ : /readback_refused/);
      assert.equal(f.sessions.connected, false); assert.equal(f.sessions.returningSignInEvidence().result, null);
      assert.equal(f.counts().tokenCalls, 2); assert.equal(f.sessions.modelRequests, 0);
      f.store.read = originalRead;
      assert.equal((await f.sessions.registrations())[0]!.status, 'ready'); // Committed tokens are retained, never replayed.
    } finally { await f.sessions.disconnect(); await f.remove(); }
  }
});

test('native bounded live flow uses protected selection, exact editor capture, two fixture sends, deterministic cancellation and read-only saved audit', async () => {
  const vault = await mkdtemp(join(tmpdir(), 'tutor-native-live-')), outputs: string[] = [];
  let sends = 0;
  // Generated Windows metadata only. No native Windows/real provider attestation.
  const gate: SubscriptionLiveCheck = new SubscriptionLiveCheck(() => {
    const status = controls.status();
    return { registration: status.selected, model: status.model, ready: status.connected && !status.busy, reviewed: status.includedUseReviewed };
  }, Date.now, () => true);
  const responses = new SubscriptionResponseClient(gate.fetch(async () => {
    sends++; const response = streamResponse();
    if (sends === 1) response.headers.set('content-type', 'application/json'); else response.headers.delete('content-type');
    return response;
  }), gate, undefined, receipt => gate.observe(receipt));
  const f = await fixture({ responses });
  const controls: SubscriptionControls = new SubscriptionControls(async () => f.sessions, f.browser, gate);
  const app = new AppStub(); app.io.files.set(VAULT_MARKER, VAULT_MARKER_TEXT); app.vault.adapter.getBasePath = () => vault;
  const plugin = new FoundationPlugin(app.asApp(), { id: 'adaptive-learning-foundation', name: 'tutor', version: '0.3.11', minAppVersion: '1.11.4', author: 'test', description: 'fixture', isDesktopOnly: true });
  Object.defineProperty(plugin, 'subscription', { value: controls }); Object.defineProperty(plugin, 'liveCheck', { value: gate });
  Object.defineProperty(plugin, 'authCheckContext', { value: () => ({ toolVersion: '0.3.11', platform: 'win32', nodeVersion: 'v20.18.2',
    electronVersion: '34.2.0', chromeVersion: '132.0.6834.196', vaultIdentity: hash(vault), learningRoot: 'Learning', exactMarkerVerified: true }) });
  const stub = plugin as unknown as PluginStub;
  const invoke = async (id: string) => { const command = stub.commands.find(c => c.id === id); assert.ok(command?.callback); command.callback(); await plugin.settled(); };
  const helper = (args: string[], input = '') => spawnSync(process.execPath, ['tools/phase3/native-live.mjs', vault, ...args], { input, encoding: 'utf8', timeout: 20000 });
  const collect = async (text: string) => {
    const path = text.match(/Report saved: ([^\r\n]+)/)?.[1]; assert.ok(path, text); outputs.push(path); return JSON.parse(await readFile(path, 'utf8'));
  };
  try {
    assert.equal(helper(['--before', 'Learning']).status, 1);
    await writeFile(join(vault, VAULT_MARKER), VAULT_MARKER_TEXT); await mkdir(join(vault, 'Learning'));
    const original = Buffer.from([0xff, 0, 13, 10]); await writeFile(join(vault, 'Learning/kept.bin'), original);
    const baselineResult = helper(['--before', 'Learning']); assert.equal(baselineResult.status, 0, baselineResult.stderr);
    const baseline: string = JSON.parse(baselineResult.stdout).baselineFile; outputs.push(baseline);
    await plugin.onload(); await plugin.updateProviderSettings({ provider: 'subscription' });
    await plugin.subscriptionControl('sign_in'); await plugin.subscriptionControl('model', 'fixture-model'); await plugin.subscriptionControl('review_included');
    await invoke('prepare-live-check'); const id = gate.lessonId; assert.ok(id); const path = plugin.catalog.path(id); assert.ok(path);
    const file = app.vault.getAbstractFileByPath(path); assert.ok(file);
    const initial = app.io.files.get(path)!, editor = new EditorStub(initial.replace('### You 1\n\n', '### You 1\nGenerated unsaved first answer α🙂.\n'));
    app.workspace.active = file; app.workspace.view = new MarkdownView(file, editor);
    await invoke('submit-answer'); assert.equal(sends, 1); assert.equal(editor.edits, 1);
    assert.ok(editor.text.includes('Feedback α🙂.')); assert.equal(app.io.files.get(path), initial);
    assert.equal((await plugin.lessons.store.load(id))!.state.attempt!.snapshot.responseText, 'Generated unsaved first answer α🙂.\n');
    await invoke('submit-answer'); assert.equal(sends, 1);
    editor.text = editor.text.replace('### You 2\n\n', '### You 2\nGenerated cancellation answer.\n');
    // Ordinary Submit cannot spend the second request; its explicit cancel step owns it.
    await invoke('submit-answer'); assert.equal(sends, 1); assert.equal((await plugin.lessons.store.load(id))!.state.attemptCount, 1);
    await invoke('submit-live-cancel'); assert.equal(sends, 2); assert.equal(gate.active, false);
    const cancelled = (await plugin.lessons.store.load(id))!.state;
    assert.equal(cancelled.attempt?.status, 'cancelled'); assert.ok(cancelled.attempt!.draft); assert.ok(!editor.text.includes('### Tutor reply 2'));
    const beforeThird = new Map(app.io.files); await invoke('new-attempt'); assert.equal(sends, 2); assert.deepEqual(app.io.files, beforeThird);
    await invoke('finish-live-check');
    const modal = Modal.shown.at(-1)!; const copied = modal.contentEl.children.find(el => el.tag === 'pre')?.text; assert.ok(copied, Notice.messages.slice(-5).join('\n'));
    const report = nativeLiveReportSchema.parse(JSON.parse(copied)); assert.equal(evaluateNativeLive(report).passed, true, copied);
    for (const privateValue of ['generated-access', 'generated-rotation', 'subject-A', 'oaiapp_test', 'Generated unsaved', 'Feedback α', controls.status().selected])
      assert.ok(!copied.includes(privateValue), privateValue);
    assert.equal(report.requests[1]!.code, 'subscription_cancelled'); assert.equal(report.modelRequests, 2);
    assert.equal(report.requests[0]!.contentType, 'json'); assert.equal(report.requests[1]!.contentType, 'missing');
    assert.ok(!JSON.stringify(app.saved).includes('live')); assert.equal(controls.status().connected, false);
    // Simulate the owner's save/close before the collector reads actual files.
    app.io.files.set(path, editor.text); stub.unload(); await plugin.settled();
    for (const [name, value] of app.io.files) { await mkdir(dirname(join(vault, name)), { recursive: true }); await writeFile(join(vault, name), value); }
    const result = helper(['--after', 'Learning', baseline], copied); assert.equal(result.status, 0, result.stderr + result.stdout);
    const accepted = await collect(result.stdout); assert.equal(accepted.passed, true); assert.equal(accepted.savedMatchesNative, true);
    assert.equal(accepted.preservation.unchanged, 1); assert.equal(accepted.helperModelRequests, 0); assert.equal(accepted.modelRequests, 2);
    assert.deepEqual(await readFile(join(vault, 'Learning/kept.bin')), original);
    const failed = structuredClone(report); failed.requests[1]!.cancellationTriggered = false;
    const negative = helper(['--after', 'Learning', baseline], JSON.stringify(failed)); assert.equal(negative.status, 1); assert.equal((await collect(negative.stdout)).passed, false);
    for (const privateInput of [JSON.stringify({ ...report, email: 'PRIVATE' }), 'PRIVATE'.repeat(6000)]) {
      const refused = helper(['--after', 'Learning', baseline], privateInput); assert.equal(refused.status, 1); assert.match(refused.stderr, /native_live_check_refused/);
      assert.ok(!refused.stdout.includes('PRIVATE') && !refused.stderr.includes('PRIVATE'));
    }
    assert.equal((await readdir('work')).some(name => name.startsWith('native-live-helper-')), false);
  } finally {
    stub.unload(); await plugin.settled(); await f.sessions.disconnect(); await f.remove();
    for (const output of outputs) await rm(output, { force: true }); await rm(vault, { recursive: true, force: true });
  }
});

for (const outcome of ['unknown', 'completed', 'cancelled'] as const) test(`native single-request ${outcome} flow preserves data without replay or private metadata and the collector agrees`, async () => {
  const completed = outcome === 'completed', cancellationOnly = outcome === 'cancelled', version = cancellationOnly ? '0.3.15' : '0.3.14';
  const vault = await mkdtemp(join(tmpdir(), 'tutor-stream-diagnostic-')), outputs: string[] = [];
  let sends = 0;
  const gate: SubscriptionLiveCheck = new SubscriptionLiveCheck(() => {
    const status = controls.status();
    return { registration: status.selected, model: status.model, ready: status.connected && !status.busy, reviewed: status.includedUseReviewed };
  }, Date.now, () => true, 1, cancellationOnly);
  const events = outcome !== 'unknown' ? responseEvents() : responseEvents().slice(0, 6);
  // Public-source metadata shape; the owner's payload was not recorded.
  events.splice(6, 0, outcome !== 'unknown' ? { type: 'response.metadata', response_id: 'resp_fixture',
    metadata: { openai_chatgpt_moderation_metadata: { presentation: 'inline', opaque: 'PRIVATE_PRESENTATION' },
      guardian: { item_id: 'msg_fixture', requires_review: false } } } :
    { type: 'response.generated_private_event', item_id: 'PRIVATE_ID', annotation: { url: 'PRIVATE_URL' } });
  const responses = new SubscriptionResponseClient(gate.fetch(async () => {
    sends++; const response = streamResponse(responseSse(events.map((event, sequence_number) => ({ ...event, sequence_number })))); response.headers.delete('content-type'); return response;
  }), gate, undefined, receipt => gate.observe(receipt));
  const f = await fixture({ responses });
  const controls: SubscriptionControls = new SubscriptionControls(async () => f.sessions, f.browser, gate);
  const app = new AppStub(); app.io.files.set(VAULT_MARKER, VAULT_MARKER_TEXT); app.vault.adapter.getBasePath = () => vault;
  const plugin = new FoundationPlugin(app.asApp(), { id: 'adaptive-learning-foundation', name: 'tutor', version, minAppVersion: '1.11.4', author: 'test', description: 'fixture', isDesktopOnly: true });
  assert.equal((plugin as unknown as { liveCheck: SubscriptionLiveCheck }).liveCheck.requestLimit, 1);
  assert.equal((plugin as unknown as { liveCheck: SubscriptionLiveCheck }).liveCheck.cancellationOnly, true);
  Object.defineProperty(plugin, 'subscription', { value: controls }); Object.defineProperty(plugin, 'liveCheck', { value: gate });
  Object.defineProperty(plugin, 'authCheckContext', { value: () => ({ toolVersion: version, platform: 'win32', nodeVersion: 'v20.18.2',
    electronVersion: '34.2.0', chromeVersion: '132.0.6834.196', vaultIdentity: hash(vault), learningRoot: 'Learning', exactMarkerVerified: true }) });
  const stub = plugin as unknown as PluginStub;
  const invoke = async (id: string) => { const command = stub.commands.find(c => c.id === id); assert.ok(command?.callback); command.callback(); await plugin.settled(); };
  const helper = (args: string[], input = '') => spawnSync(process.execPath, ['tools/phase3/native-live.mjs', vault, ...args], { input, encoding: 'utf8', timeout: 20000 });
  try {
    await writeFile(join(vault, VAULT_MARKER), VAULT_MARKER_TEXT); await mkdir(join(vault, 'Learning'));
    const original = Buffer.from([0xff, 0, 13, 10]); await writeFile(join(vault, 'Learning/kept.bin'), original);
    const baselineResult = helper(['--before', 'Learning']); assert.equal(baselineResult.status, 0, baselineResult.stderr);
    const baseline: string = JSON.parse(baselineResult.stdout).baselineFile; outputs.push(baseline);
    await plugin.onload(); await plugin.updateProviderSettings({ provider: 'subscription' });
    await plugin.subscriptionControl('sign_in'); await plugin.subscriptionControl('model', 'fixture-model'); await plugin.subscriptionControl('review_included');
    await invoke('prepare-live-check'); const id = gate.lessonId; assert.ok(id); const path = plugin.catalog.path(id); assert.ok(path);
    const file = app.vault.getAbstractFileByPath(path); assert.ok(file);
    const editor = new EditorStub(app.io.files.get(path)!.replace('### You 1\n\n', '### You 1\nGenerated private answer.\n'));
    app.workspace.active = file; app.workspace.view = new MarkdownView(file, editor);
    await invoke(cancellationOnly ? 'submit-live-cancel' : 'submit-answer'); assert.equal(sends, 1); assert.equal(editor.edits, completed ? 1 : 0);
    assert.equal(gate.active, completed); assert.ok((await plugin.lessons.store.load(id))!.state.attempt!.draft);
    if (cancellationOnly) {
      assert.equal((await plugin.lessons.store.load(id))!.state.attempt!.status, 'cancelled');
      assert.ok(!editor.text.includes('### Tutor reply 1'));
    }
    const before = new Map(app.io.files);
    for (const command of ['submit-answer', 'new-attempt', 'submit-live-cancel']) await invoke(command);
    assert.equal(sends, 1); assert.deepEqual(app.io.files, before);
    await invoke('finish-live-check');
    const copied = Modal.shown.at(-1)!.contentEl.children.find(el => el.tag === 'pre')?.text; assert.ok(copied, Notice.messages.slice(-5).join('\n'));
    const report = nativeLiveReportSchema.parse(JSON.parse(copied));
    assert.equal(report.requestLimit, 1); assert.equal(report.requests[0]!.stream!.rejectedEvent, outcome === 'unknown' ? 'unknown' : null);
    if (outcome === 'unknown') assert.match(report.requests[0]!.stream!.rejectedEventTypeSha256!, /^[a-f0-9]{64}$/);
    assert.equal(report.requests[0]!.stream!.metadataEventsSeen, completed ? 1 : 0);
    assert.equal(report.requests[0]!.stream!.metadataEventsAccepted, completed ? 1 : 0);
    assert.equal(report.requests[0]!.stream!.lastAcceptedEvent, completed ? 'response.completed' : 'response.output_text.delta');
    assert.equal(report.recoverySentNothing && report.recoveryPreservedAuthoredText, true);
    if (!completed) assert.equal(report.recoveryRefusedResend, true);
    const evaluated = evaluateNativeLive(report);
    if (cancellationOnly) {
      assert.equal(report.kind, 'phase3.native-cancellation-report'); assert.equal(report.audit.firstCancelled, true);
      assert.equal(report.audit.noCancelledReply, true); assert.ok('cancelledOnFirstText' in evaluated.checks);
      assert.equal(evaluated.checks.cancelledOnFirstText, true);
    } else { assert.ok('firstCompleted' in evaluated.checks); assert.equal(evaluated.checks.firstCompleted, completed); }
    assert.equal(report.audit.firstReplyInserted, completed);
    assert.equal(evaluateNativeLive(report).passed, cancellationOnly); // Separate cancellation acceptance; legacy two-request results remain unchanged.
    for (const secret of ['PRIVATE', 'response.generated_private_event', 'Generated private', 'Feedback α', 'generated-access', controls.status().selected]) assert.ok(!copied.includes(secret));
    app.io.files.set(path, editor.text); stub.unload(); await plugin.settled();
    for (const [name, value] of app.io.files) { await mkdir(dirname(join(vault, name)), { recursive: true }); await writeFile(join(vault, name), value); }
    const result = helper(['--after', 'Learning', baseline], copied); assert.equal(result.status, cancellationOnly ? 0 : 1, result.stderr + result.stdout);
    const output = result.stdout.match(/Report saved: ([^\r\n]+)/)?.[1]; assert.ok(output, result.stderr); outputs.push(output);
    const saved = JSON.parse(await readFile(output, 'utf8'));
    assert.deepEqual(saved.result.report.requests[0].stream, report.requests[0]!.stream);
    assert.equal(saved.passed, cancellationOnly); assert.equal(saved.savedMatchesNative, true); assert.equal(saved.preservation.unchanged, 1);
    assert.equal(saved.modelRequests, 1); assert.equal(saved.helperModelRequests, 0); assert.deepEqual(await readFile(join(vault, 'Learning/kept.bin')), original);
    if (cancellationOnly) {
      assert.equal(saved.kind, 'phase3.native-cancellation-acceptance'); assert.equal(saved.liveReadiness, 'blocked');
      const changed = structuredClone(report); changed.audit.firstCancelled = false;
      const negative = helper(['--after', 'Learning', baseline], JSON.stringify(changed)); assert.equal(negative.status, 1);
      const negativePath = negative.stdout.match(/Report saved: ([^\r\n]+)/)?.[1]; assert.ok(negativePath); outputs.push(negativePath);
      const rejected = JSON.parse(await readFile(negativePath, 'utf8'));
      assert.equal(rejected.passed, false); assert.equal(rejected.savedMatchesNative, false);
    }
  } finally {
    stub.unload(); await plugin.settled(); await f.sessions.disconnect(); await f.remove();
    for (const output of outputs) await rm(output, { force: true }); await rm(vault, { recursive: true, force: true });
  }
});

// Generated auth/HTTP and injected Windows availability: real Windows evidence is archived separately.
test('normal native commands support selected context and continued editor turns, with cancellation and no automatic recovery send', async () => {
  let sends = 0, lessonId = '';
  const inputs: { definitions: unknown[]; recent: unknown[]; answer: string }[] = [];
  const admission: NativeSubscriptionAdmission = new NativeSubscriptionAdmission(() => {
    const status = controls.status();
    return { registration: status.selected, model: status.model, ready: status.connected && !status.busy, reviewed: status.includedUseReviewed };
  }, () => true);
  const responses = new SubscriptionResponseClient(admission.fetch(async (_url, init) => {
    sends++; const state = (await plugin.lessons.store.load(lessonId))!.state;
    assert.equal(state.schemaVersion, 3); if (state.schemaVersion !== 3) throw new Error();
    assert.equal(state.attempt!.status, 'streaming'); assert.equal(state.request!.request.body, init?.body);
    assert.deepEqual(await plugin.ledger.getSnapshot(state.attempt!.snapshot.id), state.attempt!.snapshot);
    assert.deepEqual(await plugin.ledger.getEvent(state.attempt!.submittedEvent.id), state.attempt!.submittedEvent);
    inputs.push(JSON.parse(JSON.parse(String(init?.body)).input[0].content));
    return streamResponse(responseSse(responseEvents(sends === 3 ? JSON.stringify({ replyMarkdown: 'x'.repeat(1400), nextQuestion: 'Why?' }) : RESPONSE_TEXT)));
  }), admission);
  const f = await fixture({ responses });
  const controls: SubscriptionControls = new SubscriptionControls(async () => f.sessions, f.browser, admission);
  const app = new AppStub(); app.io.files.set(VAULT_MARKER, VAULT_MARKER_TEXT);
  app.io.files.set('Learning/owner-kept.md', 'Generated preserved bytes\r\n');
  const manifest = { id: 'adaptive-learning-foundation', name: 'tutor', version: '0.3.16', minAppVersion: '1.11.4', author: 'test', description: 'fixture', isDesktopOnly: true };
  const plugin = new FoundationPlugin(app.asApp(), manifest);
  Object.defineProperty(plugin, 'subscription', { value: controls }); Object.defineProperty(plugin, 'nativeAdmission', { value: admission });
  const stub = plugin as unknown as PluginStub;
  const command = (id: string) => { const command = stub.commands.find(c => c.id === id); assert.ok(command?.callback, id); return command.callback; };
  const invoke = async (id: string) => { command(id)(); await plugin.settled(); };
  try {
    await plugin.onload(); assert.equal(f.http.calls.length, 0); assert.equal(sends, 0);
    for (const id of ['prepare-live-check', 'finish-live-check', 'submit-live-cancel']) assert.ok(!stub.commands.some(c => c.id === id));
    await plugin.updateProviderSettings({ provider: 'subscription', contextSelection: { definitionIds: [exampleSession('statistics').domainId], excerpts: [] } });
    const before = new Map(app.io.files); await invoke('start-statistics'); assert.deepEqual(app.io.files, before); assert.equal(sends, 0);
    await plugin.subscriptionControl('sign_in'); await plugin.subscriptionControl('model', 'fixture-model');
    await invoke('start-statistics'); assert.deepEqual(app.io.files, before); assert.equal(sends, 0);
    await plugin.subscriptionControl('review_included'); await invoke('start-statistics'); assert.equal(sends, 0);
    const file = app.workspace.active; assert.ok(file); const entity = entityFromNote(app.io.files.get(file.path)!); assert.ok(entity); lessonId = entity.id;
    const editor = new EditorStub(app.io.files.get(file.path)!); app.workspace.view = new MarkdownView(file, editor);
    for (const turn of [1, 2]) {
      editor.text = editor.text.replace(`### You ${turn}\n\n`, `### You ${turn}\nGenerated explicit answer ${turn}.\n`);
      await invoke('submit-answer'); assert.equal(sends, turn); assert.equal(editor.edits, turn);
      await invoke('submit-answer'); assert.equal(sends, turn);
    }
    assert.equal(inputs[0]!.definitions.length, 1); assert.equal(inputs[0]!.recent.length, 0); assert.equal(inputs[1]!.recent.length, 1);
    assert.equal(inputs[1]!.answer, 'Generated explicit answer 2.\n');
    let entered!: () => void, release!: () => void, held = false;
    const started = new Promise<void>(resolve => { entered = resolve; }), checkpoint = new Promise<void>(resolve => { release = resolve; });
    const originalWrite = app.io.write.bind(app.io);
    app.io.write = async (path, value) => {
      await originalWrite(path, value);
      if (!held && path.includes('/Intent/') && value.includes('"status":"streaming"') && value.includes('x'.repeat(1024))) {
        held = true; entered(); await checkpoint;
      }
    };
    editor.text = editor.text.replace('### You 3\n\n', '### You 3\nGenerated cancellation answer.\n');
    const pending = invoke('submit-answer'); await started; command('cancel-turn')(); release(); await pending;
    assert.equal(sends, 3); assert.equal(inputs[2]!.recent.length, 2); assert.equal(editor.edits, 2);
    const cancelled = (await plugin.lessons.store.load(lessonId))!.state;
    assert.equal(cancelled.attempt!.status, 'cancelled'); assert.ok(cancelled.attempt!.draft); assert.ok(!editor.text.includes('### Tutor reply 3'));
    await plugin.subscriptionControl('disconnect'); await invoke('resume-lesson'); await invoke('submit-answer'); assert.equal(sends, 3);
    assert.equal(controls.status().includedUseReviewed, false); assert.equal(app.io.files.get('Learning/owner-kept.md'), 'Generated preserved bytes\r\n');
    assert.ok(!JSON.stringify(app.saved).includes(controls.status().registrations[0]!.id));
    await invoke('subscription-status'); const copied = Modal.shown.at(-1)!.contentEl.children.find(el => el.tag === 'pre')?.text; assert.ok(copied);
    assert.equal(JSON.parse(copied).inference, 'explicit_submit_gated');
    for (const privateValue of ['Generated explicit', 'generated-access', 'generated-rotation']) assert.ok(!copied.includes(privateValue));
    app.io.files.set(file.path, editor.text); stub.unload(); await plugin.settled();
    const restored = new FoundationPlugin(app.asApp(), manifest); await restored.onload();
    assert.equal(restored.subscription.lifecycleSnapshot().factoryStarts, 0); assert.equal(restored.subscription.status().selected, '');
    assert.equal(restored.subscription.status().includedUseReviewed, false); assert.equal(sends, 3);
    (restored as unknown as PluginStub).unload(); await restored.settled();
  } finally { stub.unload(); await plugin.settled(); await controls.disconnect(); await f.remove(); }
});
