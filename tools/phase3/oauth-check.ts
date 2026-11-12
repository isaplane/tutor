import { SubscriptionSessions, subscriptionFailureCode } from '../../src/providers/subscription-session';
import type { OpenSubscriptionBrowser, SubscriptionRegistration } from '../../src/providers/subscription-session';
import { openWindowsSubscriptionBrowser, openWindowsSubscriptionStore } from '../../src/providers/subscription-windows';
import { authFailure } from '../../src/providers/subscription-http';
import type { SubscriptionCatalogHttp } from '../../src/providers/subscription-http';
import { withDiagnosticPreservation } from './diagnostic-preservation';

export interface ConsentCheckHooks {
  choose(registrations: SubscriptionRegistration[]): Promise<string | undefined>;
  status(message: string): void;
  signal: AbortSignal;
}

/** This is an authentication/metadata check, with no inference method or prompt.
 * Always finish the chosen registration's local sign-out when it can be identified;
 * retain mappings/host ID, and do not touch other registrations. */
export async function exerciseSubscriptionConsent(sessions: SubscriptionSessions, openBrowser: OpenSubscriptionBrowser,
  hooks: ConsentCheckHooks) {
  const result = { consentValidated: false, protectedReadBack: false, modelCatalogRead: false, visibleModelCount: null as number | null,
    disconnectPreservedSession: false, localSignOut: false, remoteRevocation: 'not_attempted', ownedCleanup: false,
    catalogHttp: null as SubscriptionCatalogHttp | null, failureStage: null as string | null, cleanupFailure: null as string | null,
    modelRequests: 0, liveReadiness: 'blocked', passed: false, failure: null as string | null };
  let stage = 'select_registration';
  let target: string | undefined, attemptBegun = false;
  const cancel = () => { void sessions.disconnect().catch(() => {}); };
  hooks.signal.addEventListener('abort', cancel, { once: true });
  try {
    if (hooks.signal.aborted) authFailure('oauth_cancelled');
    const baseline = await sessions.registrations(); target = await hooks.choose(baseline);
    if (target && !baseline.some(row => row.id === target)) authFailure('oauth_selection_refused');
    if (hooks.signal.aborted) authFailure('oauth_cancelled');
    hooks.status('Continue with ChatGPT in the system browser. This check sends no tutoring requests.');
    attemptBegun = true; stage = 'consent';
    const registered = await sessions.signIn(openBrowser, target); target = registered.id; result.consentValidated = true;
    stage = 'protected_read_back';
    const reopened = (await sessions.registrations()).find(row => row.id === target);
    result.protectedReadBack = reopened?.revision === registered.revision && reopened.status === 'ready';
    if (hooks.signal.aborted) authFailure('oauth_cancelled');
    stage = 'disconnect';
    await sessions.disconnect();
    const disconnected = (await sessions.registrations()).find(row => row.id === target);
    result.disconnectPreservedSession = !sessions.connected && disconnected?.revision === registered.revision && disconnected.status === 'ready';
    if (hooks.signal.aborted) authFailure('oauth_cancelled');
    stage = 'catalog';
    try {
      const models = await sessions.models(target); result.modelCatalogRead = true; result.visibleModelCount = models.length;
    } finally { result.catalogHttp = sessions.lastCatalogHttp ?? null; }
  } catch (error) { result.failure = subscriptionFailureCode(error); result.failureStage = stage; }
  finally {
    hooks.status('Closing the check and signing out locally; attempting revocation for this registration.');
    try {
      await sessions.disconnect();
      target ??= attemptBegun ? sessions.lastSignInRegistration : undefined;
      if (target && attemptBegun) {
        const signedOut = await sessions.signOut(target);
        result.localSignOut = signedOut.status === 'signed_out'; result.remoteRevocation = signedOut.remoteRevocation;
      }
      await sessions.disconnect(); result.ownedCleanup = true;
    } catch (error) {
      result.cleanupFailure = subscriptionFailureCode(error);
      if (!result.failure) { result.failure = result.cleanupFailure; result.failureStage = 'cleanup'; }
    }
    hooks.signal.removeEventListener('abort', cancel);
  }
  result.passed = !result.failure && result.consentValidated && result.protectedReadBack && result.modelCatalogRead &&
    result.disconnectPreservedSession && result.localSignOut && result.remoteRevocation === 'confirmed' && result.ownedCleanup;
  if (!result.passed && !result.failure) result.failure = result.remoteRevocation === 'unconfirmed' ? 'oauth_revocation_unconfirmed' : 'oauth_check_incomplete';
  return result;
}

export async function checkSubscriptionConsent(vault: string, source: string, hooks: ConsentCheckHooks, root = 'Learning') {
  const base = { schemaVersion: 2, kind: 'phase3.windows-subscription-consent', observedAt: new Date().toISOString(),
    platform: process.platform, node: process.version, modelRequests: 0, liveReadiness: 'blocked',
    evidence: 'Fresh app-owned OAuth and model metadata only; not included-use, refresh or Obsidian acceptance',
    passed: false, failure: null as string | null };
  try {
    const measured = await withDiagnosticPreservation(vault, root, async () => {
      try {
        const store = await openWindowsSubscriptionStore([vault, source]);
        return await exerciseSubscriptionConsent(new SubscriptionSessions(store), openWindowsSubscriptionBrowser, hooks);
      } catch (error) { return { passed: false, failure: subscriptionFailureCode(error) }; }
    });
    return { ...base, result: measured.result, preservation: measured.preservation,
      passed: measured.result.passed && measured.preservation.passed,
      failure: measured.preservation.passed ? measured.result.failure : 'selected_root_changed' };
  } catch (error) { return { ...base, failure: subscriptionFailureCode(error) }; }
}
