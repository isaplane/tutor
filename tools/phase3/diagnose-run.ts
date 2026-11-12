import { CodexProvider } from '../../src/providers/codex';
import { launchCodex, preflightCodex } from '../../src/providers/codex-process';
import type { CodexPreflight } from '../../src/providers/codex-process';
import { ProviderFailure } from '../../src/providers/codex-rpc';
import { MetadataRpc } from '../../src/providers/metadata-rpc';
import { PROVIDER_GATES, PRODUCTION_READINESS } from '../../src/providers/readiness';
import { withDiagnosticPreservation } from './diagnostic-preservation';

export async function diagnoseCodexPreservingFiles(entry: string, vault: string, root: string, connect = false) {
  const { result, preservation } = await withDiagnosticPreservation(vault, root, () => diagnoseCodex(entry, vault, connect));
  return { ...result, schemaVersion: 2, preservation, passed: result.passed && preservation.passed,
    failure: preservation.passed ? result.failure : 'selected_root_changed' };
}

/** Fixed public installation utilities; optional metadata startup remains gated.
 * No browser login, account logout, thread, turn, tools or learner text. */
export async function diagnoseCodex(entry: string, vault: string, connect = false) {
  const report = { schemaVersion: 1, kind: 'phase3.codex-diagnostic', observedAt: new Date().toISOString(),
    platform: process.platform, node: process.version, gates: PROVIDER_GATES,
    scope: connect ? 'installation-and-gated-metadata' : 'installation-only',
    preflight: null as CodexPreflight | null, connection: 'not_requested', inference: 'blocked',
    authenticationAttempted: false, officialRefreshRequested: false, modelRequests: 0,
    priorWindowsAcceptanceRerun: false, cleanup: 'not_started', status: null as ReturnType<CodexProvider['status']> | null,
    failure: null as string | null, passed: false };
  let provider: CodexProvider | undefined;
  try {
    report.preflight = await preflightCodex(entry, vault); report.cleanup = 'confirmed';
    if (connect) {
      try { PRODUCTION_READINESS.connection(); }
      catch { report.connection = 'blocked'; report.failure = 'startup_isolation_unverified'; return report; }
      provider = new CodexProvider(async () => {
        report.authenticationAttempted = true;
        const started = await launchCodex(entry, PRODUCTION_READINESS, vault);
        const metadata = new MetadataRpc(started.rpc);
        return { ...started, rpc: {
          request(method: string, params?: unknown) {
            if (method === 'account/read') report.officialRefreshRequested = true;
            return metadata.request(method, params);
          },
          notify: (method: string) => metadata.notify(method), next: (signal?: AbortSignal) => metadata.next(signal), stop: () => metadata.stop(),
        } };
      });
      report.connection = 'attempted'; await provider.connect();
      report.status = provider.status(); report.connection = report.status.connection;
    }
    report.passed = true;
  } catch (error) {
    report.failure = error instanceof ProviderFailure ? error.code : 'diagnostic_failed';
  } finally {
    if (provider) {
      try { await provider.disconnect(); report.cleanup = 'confirmed'; }
      catch { report.cleanup = 'unconfirmed'; report.failure = 'cleanup_failed'; report.passed = false; }
    }
  }
  return report;
}
