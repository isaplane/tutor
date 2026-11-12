import { spawn } from 'node:child_process';
import type { SpawnOptionsWithoutStdio } from 'node:child_process';
import { mkdtemp, readdir, lstat, rm, realpath } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, relative, isAbsolute, sep } from 'node:path';
import { bytes } from '../core/canonical';
import { ProviderFailure, StdioRpc } from './codex-rpc';
import type { RpcSession } from './codex-rpc';
import { resolveCodexInstallation } from './codex-installation';
import type { CodexInstallation } from './codex-installation';
import { readGeneratedProtocol } from './codex-protocol';
import { CODEX_VERSION, PRODUCTION_READINESS } from './readiness';
import type { ReadinessPolicy } from './readiness';
import { DISABLED_FEATURES } from './codex-controls';
import { cleanupFailure } from './owned-operation';

function requireNotCancelled(signal?: AbortSignal): void {
  if (signal?.aborted) throw new ProviderFailure('cancelled');
}

/** Authentication locations, runtime guard headers and proxies are preserved.
 * Only API/custom-route and Node code-injection selectors are excluded. */
export function codexEnvironment(original: NodeJS.ProcessEnv): NodeJS.ProcessEnv {
  const result = { ...original };
  for (const key of Object.keys(result)) if (/^(OPENAI_API_KEY|CODEX_API_KEY|OPENAI_BASE_URL|OPENAI_ORG_ID|OPENAI_PROJECT_ID|NODE_OPTIONS|NODE_PATH)$/i.test(key)) delete result[key];
  return result;
}
export function codexStartupArgs(scratch: string): string[] {
  const overrides: Record<string, string | boolean | number | string[]> = {
    sqlite_home: scratch, log_dir: scratch, model_provider: 'openai', forced_login_method: 'chatgpt',
    approval_policy: 'never', sandbox_mode: 'read-only', web_search: 'disabled', project_doc_max_bytes: 0,
    'history.persistence': 'none', notify: [], 'features.skip_host_skill_discovery': true,
    ...Object.fromEntries(DISABLED_FEATURES.map(key => [`features.${key}`, false])),
  };
  return [...Object.entries(overrides).flatMap(([key, value]) => ['-c', `${key}=${JSON.stringify(value)}`]), 'app-server', '--stdio', '--strict-config'];
}

export async function createCodexScratch(outside?: string): Promise<{ path: string; remove(): Promise<void> }> {
  const parent = await realpath(tmpdir());
  if (outside) {
    const rel = relative(await realpath(outside), parent);
    if (!rel || (!isAbsolute(rel) && rel !== '..' && !rel.startsWith(`..${sep}`))) throw new ProviderFailure('scratch_inside_vault_refused');
  }
  const path = await mkdtemp(join(parent, 'tutor-codex-'));
  return { path, async remove() {
    try { await rm(path, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 }); }
    catch { throw new ProviderFailure('scratch_cleanup_failed'); }
  } };
}

/** Fixed utility calls only: --version and schema generation do not start the
 * app-server/auth manager. Never forward untrusted arguments through a shell. */
export async function runCodexUtility(executable: string, args: readonly string[], cwd: string,
  options: { timeoutMs?: number; outputBytes?: number; env?: NodeJS.ProcessEnv; signal?: AbortSignal | undefined } = {}): Promise<string> {
  requireNotCancelled(options.signal);
  return new Promise((resolve, reject) => {
    let output = '', failure: string | undefined, finished = false;
    let deadline: ReturnType<typeof setTimeout> | undefined;
    const child = spawn(executable, [...args], { cwd, env: codexEnvironment(options.env ?? process.env), shell: false,
      windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
    const cleanup = () => { clearTimeout(timer); clearTimeout(deadline); options.signal?.removeEventListener('abort', abort); };
    const stop = (code: string) => {
      if (finished) return;
      failure ??= code;
      if (deadline) return;
      clearTimeout(timer);
      deadline = setTimeout(() => { finished = true; cleanup(); reject(new ProviderFailure('cleanup_failed')); }, 2500);
      try { child.kill('SIGKILL'); } catch { /* The exit deadline reports unconfirmed cleanup. */ }
    };
    const abort = () => stop('cancelled');
    const timer = setTimeout(() => stop('cli_utility_timeout'), options.timeoutMs ?? 20_000);
    options.signal?.addEventListener('abort', abort, { once: true });
    child.stdout.on('data', (chunk: Buffer) => {
      if (failure || finished) return;
      if (bytes(output) + chunk.length > (options.outputBytes ?? 8192)) { stop('cli_utility_overflow'); return; }
      output += chunk.toString('utf8');
    });
    child.stderr.on('data', () => { /* Drain; do not expose private process diagnostics. */ });
    child.on('error', () => {
      if (finished) return;
      if (child.pid === undefined) { finished = true; cleanup(); reject(new ProviderFailure('cli_utility_start_failed')); }
      else stop('cli_utility_failed');
    });
    child.on('close', code => {
      if (finished) return;
      finished = true; cleanup();
      if (failure || code !== 0) reject(new ProviderFailure(failure ?? 'cli_utility_failed')); else resolve(output);
    });
    if (options.signal?.aborted) abort();
  });
}
async function boundGeneratedFiles(folder: string): Promise<void> {
  const queue = [folder]; let count = 0, total = 0;
  for (let i = 0; i < queue.length; i++) for (const entry of await readdir(queue[i]!, { withFileTypes: true })) {
    if (++count > 2048 || entry.isSymbolicLink()) throw new ProviderFailure('protocol_schema_limit');
    const path = join(queue[i]!, entry.name);
    if (entry.isDirectory()) queue.push(path);
    else { total += (await lstat(path)).size; if (total > 32 * 1024 * 1024) throw new ProviderFailure('protocol_schema_limit'); }
  }
}
export interface CodexPreflight {
  cliVersion: string; packageVersion: string; target: string; schemaHash: string; methods: string[];
  authenticationAttempted: false; modelRequests: 0; scratchCleaned: true;
}
export async function preflightCodex(entry: string, outside?: string, signal?: AbortSignal): Promise<CodexPreflight> {
  requireNotCancelled(signal);
  const installation = await resolveCodexInstallation(entry);
  requireNotCancelled(signal);
  const scratch = await createCodexScratch(outside);
  let mayRemove = true;
  try {
    const output = (await runCodexUtility(installation.executable, ['--version'], scratch.path, { signal })).trim();
    if (output !== `codex-cli ${CODEX_VERSION}`) throw new ProviderFailure('unsupported_cli_version');
    const schemas = join(scratch.path, 'schemas');
    await runCodexUtility(installation.executable, ['app-server', 'generate-json-schema', '--experimental', '--out', schemas], scratch.path, { signal });
    await boundGeneratedFiles(schemas);
    const protocol = await readGeneratedProtocol(schemas);
    requireNotCancelled(signal);
    return { cliVersion: CODEX_VERSION, packageVersion: installation.packageVersion, target: installation.target, ...protocol,
      authenticationAttempted: false, modelRequests: 0, scratchCleaned: true };
  } catch (error) {
    // A live/unknown process may still own this directory. Do not delete it or
    // describe cancellation as clean when exit confirmation failed.
    if (cleanupFailure(error)) mayRemove = false;
    throw error;
  } finally { if (mayRemove) await scratch.remove(); }
}

class OwnedCodexRpc implements RpcSession {
  private cleanup: Promise<void> | undefined;
  private abort = () => { void this.stop().catch(() => {}); };
  constructor(private rpc: StdioRpc, private remove: () => Promise<void>, private signal?: AbortSignal) {
    signal?.addEventListener('abort', this.abort, { once: true });
    if (signal?.aborted) this.abort();
  }
  request(method: string, params?: unknown): Promise<unknown> { return this.rpc.request(method, params); }
  notify(method: string): void { this.rpc.notify(method); }
  next(signal?: AbortSignal) { return this.rpc.next(signal); }
  stop(): Promise<void> {
    this.signal?.removeEventListener('abort', this.abort);
    this.cleanup ??= (async () => { await this.rpc.stop(); await this.remove(); })();
    return this.cleanup;
  }
}
export interface LaunchedCodex { rpc: RpcSession; cliVersion: string; scratch: string; preflight: CodexPreflight }
/** The policy check precedes utilities, scratch allocation and all official-client
 * startup. Tests inject an explicit fixture policy, never a settings override. */
export async function launchCodex(entry: string, policy: ReadinessPolicy = PRODUCTION_READINESS, outside?: string, signal?: AbortSignal): Promise<LaunchedCodex> {
  policy.connection();
  const preflight = await preflightCodex(entry, outside, signal), installation: CodexInstallation = await resolveCodexInstallation(entry);
  requireNotCancelled(signal);
  const scratch = await createCodexScratch(outside);
  try {
    requireNotCancelled(signal);
    const options: SpawnOptionsWithoutStdio = { cwd: scratch.path, env: codexEnvironment(process.env), shell: false, windowsHide: true };
    const child = spawn(installation.executable, codexStartupArgs(scratch.path), { ...options, stdio: ['pipe', 'pipe', 'pipe'] });
    const rpc = new StdioRpc(child);
    return { rpc: new OwnedCodexRpc(rpc, () => scratch.remove(), signal), cliVersion: preflight.cliVersion, scratch: scratch.path, preflight };
  } catch (error) { await scratch.remove(); throw error instanceof ProviderFailure ? error : new ProviderFailure('process_start_failed'); }
}
