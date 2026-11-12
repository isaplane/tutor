import { spawn } from 'node:child_process';
import { dirname, isAbsolute, win32 } from 'node:path';

export class LocalProtectionFailure extends Error {
  constructor(readonly code: string) { super(code); }
}
export const PROTECTION_LIMITS = Object.freeze({ plainBytes: 64 * 1024, cipherBytes: 128 * 1024,
  outputBytes: 192 * 1024, deadlineMs: 10_000, exitMs: 2500 });
export interface LocalDataProtector {
  protect(data: Buffer, entropy: Buffer, signal?: AbortSignal): Promise<Buffer>;
  unprotect(data: Buffer, entropy: Buffer, signal?: AbortSignal): Promise<Buffer>;
}

// Windows PowerShell/.NET Framework only. Fixed code, no profiles, module
// autoload, filesystem paths, user commands, environment tokens or network calls.
// Private base64 data travels on stdin/stdout, never argv, stderr or a script file.
export const DPAPI_SCRIPT = String.raw`
$ErrorActionPreference = 'Stop'
$PSModuleAutoLoadingPreference = 'None'
try {
  [System.Reflection.Assembly]::Load('System.Security, Version=4.0.0.0, Culture=neutral, PublicKeyToken=b03f5f7f11d50a3a') > $null
  $operation = [Console]::In.ReadLine()
  $data = [Convert]::FromBase64String([Console]::In.ReadLine())
  $entropy = [Convert]::FromBase64String([Console]::In.ReadLine())
  if ([Console]::In.ReadLine() -ne $null -or $data.Length -gt 131072 -or $entropy.Length -lt 16 -or $entropy.Length -gt 64) { exit 2 }
  if ($operation -eq 'protect') {
    if ($data.Length -gt 65536) { exit 2 }
    $result = [System.Security.Cryptography.ProtectedData]::Protect($data, $entropy, [System.Security.Cryptography.DataProtectionScope]::CurrentUser)
  } elseif ($operation -eq 'unprotect') {
    $result = [System.Security.Cryptography.ProtectedData]::Unprotect($data, $entropy, [System.Security.Cryptography.DataProtectionScope]::CurrentUser)
  } else { exit 2 }
  [Console]::Out.Write([Convert]::ToBase64String($result))
} catch {
  [Console]::Error.Write('local_protection_failed')
  exit 1
}
`;

export type PrivateProcessRunner = (executable: string, args: readonly string[], input: Buffer,
  signal?: AbortSignal) => Promise<Buffer>;

/** Bounded private transport. Fixed errors never retain raw process output.
 * A successful or failed invocation must confirm close; unknown exit is distinct. */
export async function runPrivateProcess(executable: string, args: readonly string[], input: Buffer,
  signal?: AbortSignal, deadlineMs: number = PROTECTION_LIMITS.deadlineMs): Promise<Buffer> {
  if (signal?.aborted) throw new LocalProtectionFailure('cancelled');
  if (!isAbsolute(executable)) throw new LocalProtectionFailure('local_protection_start_failed');
  return new Promise((resolve, reject) => {
    const child = spawn(executable, [...args], { shell: false, windowsHide: true,
      cwd: dirname(executable),
      stdio: ['pipe', 'pipe', 'pipe'] });
    let output: Buffer[] = [], size = 0, finished = false, failure: string | undefined;
    let exitTimer: ReturnType<typeof setTimeout> | undefined;
    const clear = () => { clearTimeout(timer); clearTimeout(exitTimer); signal?.removeEventListener('abort', abort); };
    const wipe = () => { for (const b of output) b.fill(0); output = []; };
    const stop = (code: string) => {
      if (finished) return;
      failure ??= code;
      if (exitTimer) return;
      clearTimeout(timer);
      exitTimer = setTimeout(() => { finished = true; clear(); wipe(); reject(new LocalProtectionFailure('local_protection_cleanup_failed')); }, PROTECTION_LIMITS.exitMs);
      try { child.kill('SIGKILL'); } catch { /* The deadline reports unconfirmed close. */ }
    };
    const abort = () => stop('cancelled');
    const timer = setTimeout(() => stop('local_protection_timeout'), deadlineMs);
    signal?.addEventListener('abort', abort, { once: true });
    child.stdout.on('data', (chunk: Buffer) => {
      if (failure || finished) return;
      if ((size += chunk.length) > PROTECTION_LIMITS.outputBytes) { stop('local_protection_overflow'); return; }
      output.push(chunk);
    });
    child.stderr.on('data', () => { /* Drain without retaining private diagnostics. */ });
    child.stdin.on('error', () => stop('local_protection_pipe_failed'));
    child.on('error', () => {
      if (finished) return;
      if (child.pid === undefined) { finished = true; clear(); wipe(); reject(new LocalProtectionFailure('local_protection_start_failed')); }
      else stop('local_protection_failed');
    });
    child.on('close', code => {
      if (finished) return;
      finished = true; clear();
      if (failure || code !== 0) { wipe(); reject(new LocalProtectionFailure(failure ?? 'local_protection_failed')); }
      else { const result = Buffer.concat(output); wipe(); resolve(result); }
    });
    child.stdin.end(input);
    if (signal?.aborted) abort();
  });
}

export function createWindowsProtector(platform = process.platform, env = process.env,
  runner: PrivateProcessRunner = runPrivateProcess): LocalDataProtector {
  if (platform !== 'win32') throw new LocalProtectionFailure('windows_protection_required');
  const root = env.SystemRoot;
  if (!root || !win32.isAbsolute(root) || root.startsWith('\\\\') || root.includes('\0'))
    throw new LocalProtectionFailure('windows_system_root_required');
  const executable = win32.join(root, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
  const args = ['-NoLogo', '-NoProfile', '-NonInteractive', '-Command', DPAPI_SCRIPT];
  let unusable = false;
  const invoke = async (operation: 'protect' | 'unprotect', data: Buffer, entropy: Buffer, signal?: AbortSignal): Promise<Buffer> => {
    if (unusable) throw new LocalProtectionFailure('local_protection_cleanup_failed');
    if (data.length < 1 || data.length > (operation === 'protect' ? PROTECTION_LIMITS.plainBytes : PROTECTION_LIMITS.cipherBytes) || entropy.length < 16 || entropy.length > 64)
      throw new LocalProtectionFailure('local_protection_input_bounds');
    if (signal?.aborted) throw new LocalProtectionFailure('cancelled');
    const input = Buffer.from(`${operation}\n${data.toString('base64')}\n${entropy.toString('base64')}\n`, 'ascii');
    let output: Buffer | undefined;
    try {
      output = await runner(executable, args, input, signal);
      const encoded = output.toString('utf8').trim();
      if (!encoded || !/^[A-Za-z0-9+/]+={0,2}$/.test(encoded)) throw new LocalProtectionFailure('local_protection_invalid_output');
      const result = Buffer.from(encoded, 'base64');
      const max = operation === 'protect' ? PROTECTION_LIMITS.cipherBytes : PROTECTION_LIMITS.plainBytes;
      if (result.length < 1 || result.length > max || result.toString('base64') !== encoded)
        throw new LocalProtectionFailure('local_protection_invalid_output');
      return result;
    } catch (error) {
      if (error instanceof LocalProtectionFailure) { if (error.code === 'local_protection_cleanup_failed') unusable = true; throw error; }
      throw new LocalProtectionFailure('local_protection_failed');
    } finally { input.fill(0); output?.fill(0); }
  };
  return { protect: (data, entropy, signal) => invoke('protect', data, entropy, signal),
    unprotect: (data, entropy, signal) => invoke('unprotect', data, entropy, signal) };
}
