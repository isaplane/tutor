import { randomBytes } from 'node:crypto';
import { readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { LocalCredentialStore } from '../../src/providers/credential-store';
import { createWindowsCredentialAccess } from '../../src/providers/credential-file-access';
import { createWindowsProtector, LocalProtectionFailure, runPrivateProcess } from '../../src/providers/local-protection';
import type { PrivateProcessRunner } from '../../src/providers/local-protection';
import { SubscriptionSessions } from '../../src/providers/subscription-session';
import { jsonResponse, testAuthHttp, testTokens, TEST_AUTH_NOW } from '../../tests/support/subscription-auth';
import { createProtectionProbeDirectory } from './protection-probe';
import { withDiagnosticPreservation } from './diagnostic-preservation';
import { AuthConcurrencyFailure, generatedRefresh, PROBE_MARKER, probeContext, probeFailure, probeMarker, requireProbe,
  requireRefusal, runConcurrencyChild } from './auth-concurrency-worker';
import type { ConcurrencyChildResult, ConcurrencyInput, ProbeBackend } from './auth-concurrency-worker';

type Worker = (input: ConcurrencyInput) => Promise<ConcurrencyChildResult>;
export type ProbeProgress = (stage: 'create' | 'contend' | 'reopen' | 'cancel' | 'pending' | 'cleanup') => void;

/** Generated OAuth records only. Fake browser/callback, fake HTTP and a private
 * clock avoid real consent, remote refresh, inference or waiting for expiry. */
export async function exerciseAuthConcurrency(local: string, excluded: readonly string[], backend: ProbeBackend,
  worker: Worker, progress: ProbeProgress = () => {}) {
  progress('create');
  const owned = await createProtectionProbeDirectory(local, excluded), proof = randomBytes(32).toString('hex');
  const context = { local, root: owned.path, excluded: [...excluded], proof };
  let sessions: SubscriptionSessions | undefined, retain = false, checkpoint = 0, now = TEST_AUTH_NOW, nonce = '', tokenRequests = 0;
  let first: { id: string; revision: number } | undefined;
  let callback!: (url: string) => void, onToken: (() => Promise<void>) | undefined;
  let releaseLate: (() => void) | undefined, late: Promise<void> | undefined;
  let delivered: (() => void) | undefined;
  const ownedWorker: Worker = async input => {
    try { return await worker(input); }
    catch (error) { if (probeFailure(error).endsWith('cleanup_failed')) retain = true; throw error; }
  };
  try {
    const store = await LocalCredentialStore.open(probeContext(context), backend.protector, backend.access, true, async stage => {
      if (stage !== 'after_replace' || ++checkpoint !== 3) return;
      requireProbe(first);
      // The durable refresh_pending checkpoint exists and the owner still holds
      // the lease. Pause before fake HTTP, so Windows process startup/ACL checks
      // cannot consume the production HTTP timeout budget.
      progress('contend');
      const result = await ownedWorker({ ...context, id: first.id, revision: first.revision + 1, now, mode: 'contend' });
      requireProbe(result.outcome === 'credential_store_busy' && result.decryptions === 0 && result.httpRequests === 0 && result.revision === null);
    });
    const http = testAuthHttp(async route => {
      if (route !== 'token') return undefined;
      tokenRequests++;
      const response = jsonResponse({ ...await testTokens({ nonce, iat: now / 1000, exp: now / 1000 + 3600 }),
        refresh_token: generatedRefresh(proof, tokenRequests) });
      await onToken?.(); delivered?.(); return response;
    }, () => now);
    sessions = new SubscriptionSessions(store, http.client, () => now, async () => ({
      redirectUri: 'http://127.0.0.1:54321/auth/callback', callback: new Promise(resolve => { callback = resolve; }), async close() {},
    }));
    first = await sessions.signIn(async raw => {
      const url = new URL(raw); nonce = url.searchParams.get('nonce')!;
      const redirect = new URL(url.searchParams.get('redirect_uri')!);
      redirect.search = new URLSearchParams({ code: 'generated-code', state: url.searchParams.get('state')!, client_id: 'oaiapp_test' }).toString();
      callback(redirect.href);
    });
    await writeFile(join(owned.path, PROBE_MARKER), JSON.stringify(probeMarker({ proof, id: first.id })), { flag: 'wx', mode: 0o600 });
    now += 3_550_000;
    const renewed = await sessions.refresh(first.id);
    requireProbe(renewed.status === 'ready' && renewed.revision === first.revision + 2 && tokenRequests === 2 && checkpoint === 4);
    progress('reopen');
    const reopened = await ownedWorker({ ...context, id: first.id, revision: renewed.revision, now, mode: 'reopen' });
    requireProbe(reopened.outcome === 'oauth_refresh_not_due' && reopened.rotationRead && reopened.staleCallbackRefused &&
      reopened.revision === renewed.revision && reopened.httpRequests === 0 && reopened.decryptions > 0);
    now += 3_550_000;
    progress('cancel');
    let reached!: () => void;
    const started = new Promise<void>(resolve => { reached = resolve; });
    late = new Promise<void>(resolve => { releaseLate = resolve; });
    const lateDelivered = new Promise<void>(resolve => { delivered = resolve; });
    onToken = async () => { reached(); await late; };
    const pending = sessions.refresh(first.id);
    const rejected = requireRefusal(() => pending, 'oauth_cancelled');
    // A pre-HTTP failure settles this race too; never wait indefinitely for a
    // callback that was not reached. Attach the rejection handler immediately.
    await Promise.race([started, rejected]);
    requireProbe(Number(tokenRequests) === 3);
    await sessions.disconnect(); releaseLate!(); await rejected; await lateDelivered;
    requireProbe(Number(tokenRequests) === 3 && Number(checkpoint) === 5);
    progress('pending');
    const interrupted = await ownedWorker({ ...context, id: first.id, revision: renewed.revision + 1, now, mode: 'pending' });
    requireProbe(interrupted.outcome === 'oauth_reauthorization_required' && interrupted.lateResultAbsent && interrupted.rotationRead &&
      interrupted.revision === renewed.revision + 1 && interrupted.httpRequests === 0);
    requireProbe((await readdir(owned.path)).sort().join('|') === [PROBE_MARKER, 'store.json', `${first.id}.record`].sort().join('|'));
    return { contenderRefusedAtCheckpoint: true, contenderDidNotDecryptOrRequest: true, rotationReadByNewProcess: true,
      earlyRefreshRefused: true, staleRevisionCallbackRefused: true, cancelledRefreshStayedPending: true,
      pendingRefreshAndModelsRefused: true, lateRotationNotSaved: true, childProcessesClosed: true, probeCleanup: true,
      childProcesses: 3, generatedTokenResponses: tokenRequests };
  } catch (error) {
    retain ||= probeFailure(error).endsWith('cleanup_failed');
    // The store deliberately normalizes fault-hook errors after a committed
    // checkpoint. Keep the child's cleanup uncertainty visible in the report.
    if (retain && !probeFailure(error).endsWith('cleanup_failed')) throw new AuthConcurrencyFailure('auth_concurrency_child_cleanup_failed');
    throw error;
  }
  finally {
    releaseLate?.();
    try { await sessions?.disconnect(); }
    catch (error) { retain = true; throw error; }
    finally { progress('cleanup'); if (!retain) await owned.remove(); }
  }
}

export async function diagnoseAuthConcurrency(vault: string, source: string, bundle: string, root = 'Learning', progress?: ProbeProgress) {
  const report = { schemaVersion: 1, kind: 'phase3.windows-auth-concurrency', observedAt: new Date().toISOString(),
    platform: process.platform, node: process.version, backend: 'windows-dpapi-current-user-owner-acl',
    realCredentialsAccessed: false, authenticationAttempted: false, openAiRequests: 0, modelRequests: 0,
    liveReadiness: 'blocked', evidence: 'Generated records and fake HTTP; three real child processes; not real-account concurrency, crash recovery or Obsidian unload',
    passed: false, failure: null as string | null, probeRetained: false };
  const deadline = new AbortController(), timer = setTimeout(() => deadline.abort(), 180_000);
  let probeRetained = false;
  const runner: PrivateProcessRunner = (exe, args, input, signal) => runPrivateProcess(exe, args, input,
    signal ? AbortSignal.any([signal, deadline.signal]) : deadline.signal);
  try {
    const checked = await withDiagnosticPreservation(vault, root, async () => {
      try {
        const protector = createWindowsProtector(process.platform, process.env, runner), access = createWindowsCredentialAccess(process.platform, process.env, runner);
        const local = process.env.LOCALAPPDATA;
        if (!local) throw new LocalProtectionFailure('local_app_data_required');
        const excluded = [vault, source, ...['OneDrive', 'OneDriveConsumer', 'OneDriveCommercial'].flatMap(key => process.env[key] ? [process.env[key]!] : [])];
        const childRunner: PrivateProcessRunner = (exe, args, input) => runPrivateProcess(exe, args, input, deadline.signal, 60_000);
        const result = await exerciseAuthConcurrency(local, excluded, { protector, access }, input => runConcurrencyChild(bundle, input, childRunner), progress);
        return { result, passed: true, failure: null, probeRetained: false };
      } catch (error) {
        const failure = probeFailure(error);
        probeRetained = failure.endsWith('cleanup_failed');
        return { passed: false, failure, probeRetained };
      }
    });
    return { ...report, ...checked.result, preservation: checked.preservation,
      passed: checked.result.passed && checked.preservation.passed,
      failure: checked.preservation.passed ? checked.result.failure : 'selected_root_changed' };
  } catch { return { ...report, probeRetained, failure: 'auth_concurrency_diagnostic_refused' }; }
  finally { clearTimeout(timer); }
}
