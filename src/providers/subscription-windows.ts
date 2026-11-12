import { createHash } from 'node:crypto';
import { lstat, mkdir, realpath } from 'node:fs/promises';
import { isAbsolute, join, parse, relative, resolve, sep, win32 } from 'node:path';
import { LocalCredentialStore } from './credential-store';
import { createWindowsCredentialAccess } from './credential-file-access';
import { createWindowsProtector, runPrivateProcess } from './local-protection';
import { SUBSCRIPTION_OAUTH } from './subscription-oauth';
import { assertAuthActive, authFailure } from './subscription-http';

function inside(root: string, path: string): boolean {
  const rel = relative(root, path);
  return !rel || (!isAbsolute(rel) && rel !== '..' && !rel.startsWith(`..${sep}`));
}
/** A fixed app-local store, never supplied by a vault setting or shared source.
 * One marker identifies this machine's installation across registrations/sign-out.
 * An existing uninitialized directory is refused, not adopted or repaired. */
export async function openWindowsSubscriptionStore(excludedRoots: readonly string[]): Promise<LocalCredentialStore> {
  const protector = createWindowsProtector(), access = createWindowsCredentialAccess();
  const raw = process.env.LOCALAPPDATA;
  if (!raw || !isAbsolute(raw)) authFailure('oauth_local_app_data_required');
  const local = resolve(raw), root = join(local, 'Tutor', 'SubscriptionAuth');
  if (await realpath(local) !== local) authFailure('oauth_local_path_refused');
  const sync = ['OneDrive', 'OneDriveConsumer', 'OneDriveCommercial'].flatMap(key => process.env[key] ? [process.env[key]!] : []);
  const excluded = [...excludedRoots, ...sync];
  for (const excludedRoot of excluded) {
    if (!isAbsolute(excludedRoot) || inside(resolve(excludedRoot), root)) authFailure('oauth_local_path_overlap');
    try { if (inside(await realpath(excludedRoot), root)) authFailure('oauth_local_path_overlap'); }
    catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error; }
  }
  let part = parse(root).root;
  for (const component of relative(part, root).split(sep)) {
    part = join(part, component);
    try { const info = await lstat(part); if (info.isSymbolicLink() || !info.isDirectory()) authFailure('oauth_local_path_refused'); }
    catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error; }
  }
  await mkdir(join(local, 'Tutor'), { recursive: true });
  let initialize = false;
  try { await mkdir(root); initialize = true; }
  catch (error) { if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error; }
  return LocalCredentialStore.open({ root, localAppData: local, excludedRoots: excluded,
    scope: createHash('sha256').update('tutor.subscription-auth.machine-local.v1').digest('hex') }, protector, access, initialize);
}

export const SUBSCRIPTION_BROWSER_SCRIPT = String.raw`
$ErrorActionPreference = 'Stop'
$PSModuleAutoLoadingPreference = 'None'
try {
  $url = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String([Console]::In.ReadLine()))
  if ([Console]::In.ReadLine() -ne $null -or $url.Length -gt 65536) { exit 2 }
  $uri = [Uri]::new($url)
  if ($uri.Scheme -ne 'https' -or $uri.Host -ne 'auth.openai.com' -or $uri.Port -ne 443 -or $uri.AbsolutePath -ne '/api/accounts/authorize' -or $uri.UserInfo -ne '' -or $uri.Fragment -ne '') { exit 2 }
  $start = [Diagnostics.ProcessStartInfo]::new()
  $start.FileName = $url
  $start.UseShellExecute = $true
  [Diagnostics.Process]::Start($start) > $null
  [Console]::Out.Write('opened')
} catch { [Console]::Error.Write('oauth_browser_failed'); exit 1 }
`;

/** A private pipe to fixed Windows code; no URL in bridge argv/logs/files.
 * The system browser remains user-owned after launch. */
export async function openWindowsSubscriptionBrowser(url: string, signal: AbortSignal): Promise<void> {
  assertAuthActive(signal);
  if (process.platform !== 'win32') authFailure('windows_protection_required');
  let parsed: URL;
  try { parsed = new URL(url); } catch { authFailure('oauth_browser_url_refused'); }
  if (url.length > 65536 || parsed.origin + parsed.pathname !== SUBSCRIPTION_OAUTH.authorize || parsed.hash || parsed.username || parsed.password) authFailure('oauth_browser_url_refused');
  const root = process.env.SystemRoot;
  if (!root || !win32.isAbsolute(root) || root.startsWith('\\\\')) authFailure('oauth_windows_system_root_required');
  const input = Buffer.from(`${Buffer.from(url).toString('base64')}\n`);
  let output: Buffer | undefined;
  try {
    output = await runPrivateProcess(win32.join(root, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe'),
      ['-NoLogo', '-NoProfile', '-NonInteractive', '-Command', SUBSCRIPTION_BROWSER_SCRIPT], input, signal);
    assertAuthActive(signal);
    if (output.toString() !== 'opened') authFailure('oauth_browser_failed');
  } finally { input.fill(0); output?.fill(0); }
}
