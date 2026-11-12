import { win32 } from 'node:path';
import { LocalProtectionFailure, runPrivateProcess } from './local-protection';
import type { PrivateProcessRunner } from './local-protection';

export interface CredentialFileAccess {
  initializeEmptyDirectory(path: string): Promise<void>;
  verifyDirectory(path: string): Promise<void>;
  verifyFile(path: string): Promise<void>;
}
// Paths are private stdin data, never interpolated into PowerShell code. Only
// the app-owned store calls this API; it does not enumerate system credentials.
export const CREDENTIAL_ACL_SCRIPT = String.raw`
$ErrorActionPreference = 'Stop'
$PSModuleAutoLoadingPreference = 'None'
try {
  [System.Reflection.Assembly]::Load('System.Security, Version=4.0.0.0, Culture=neutral, PublicKeyToken=b03f5f7f11d50a3a') > $null
  $mode = [Console]::In.ReadLine()
  $path = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String([Console]::In.ReadLine()))
  if ([Console]::In.ReadLine() -ne $null -or -not [IO.Path]::IsPathRooted($path)) { exit 2 }
  $drive = [IO.DriveInfo]::new([IO.Path]::GetPathRoot($path))
  if ($drive.DriveType -ne [IO.DriveType]::Fixed) { exit 2 }
  if (([IO.File]::GetAttributes($path) -band [IO.FileAttributes]::ReparsePoint) -ne 0) { exit 2 }
  $sid = [Security.Principal.WindowsIdentity]::GetCurrent().User
  if ($mode -eq 'init') {
    if ([IO.Directory]::GetFileSystemEntries($path).Length -ne 0) { exit 2 }
    $info = [IO.DirectoryInfo]::new($path)
    $acl = [Security.AccessControl.DirectorySecurity]::new()
    $acl.SetAccessRuleProtection($true, $false)
    $acl.SetOwner($sid)
    $rule = [Security.AccessControl.FileSystemAccessRule]::new($sid, [Security.AccessControl.FileSystemRights]::FullControl, [Security.AccessControl.InheritanceFlags]3, [Security.AccessControl.PropagationFlags]::None, [Security.AccessControl.AccessControlType]::Allow)
    $acl.SetAccessRule($rule)
    $info.SetAccessControl($acl)
  } elseif ($mode -eq 'directory') {
    $info = [IO.DirectoryInfo]::new($path)
  } elseif ($mode -eq 'file') {
    $info = [IO.FileInfo]::new($path)
  } else { exit 2 }
  $acl = $info.GetAccessControl()
  if (-not $acl.GetOwner([Security.Principal.SecurityIdentifier]).Equals($sid)) { exit 2 }
  if ($mode -ne 'file' -and -not $acl.AreAccessRulesProtected) { exit 2 }
  $rules = $acl.GetAccessRules($true, $true, [Security.Principal.SecurityIdentifier])
  $granted = $false
  foreach ($rule in $rules) {
    if (-not $rule.IdentityReference.Equals($sid) -or $rule.AccessControlType -ne [Security.AccessControl.AccessControlType]::Allow) { exit 2 }
    if (($rule.FileSystemRights -band [Security.AccessControl.FileSystemRights]::FullControl) -eq [Security.AccessControl.FileSystemRights]::FullControl -and ($rule.PropagationFlags -band [Security.AccessControl.PropagationFlags]::InheritOnly) -eq 0) {
      if ($mode -eq 'file' -or ($rule.InheritanceFlags -band [Security.AccessControl.InheritanceFlags]3) -eq [Security.AccessControl.InheritanceFlags]3) { $granted = $true }
    }
  }
  if (-not $granted) { exit 2 }
  [Console]::Out.Write('owner-only')
} catch { [Console]::Error.Write('credential_acl_failed'); exit 1 }
`;

export function createWindowsCredentialAccess(platform = process.platform, env = process.env,
  runner: PrivateProcessRunner = runPrivateProcess): CredentialFileAccess {
  if (platform !== 'win32') throw new LocalProtectionFailure('windows_protection_required');
  const root = env.SystemRoot;
  if (!root || !win32.isAbsolute(root) || root.startsWith('\\\\') || root.includes('\0'))
    throw new LocalProtectionFailure('windows_system_root_required');
  const exe = win32.join(root, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
  const args = ['-NoLogo', '-NoProfile', '-NonInteractive', '-Command', CREDENTIAL_ACL_SCRIPT];
  let unusable = false;
  const call = async (mode: string, path: string) => {
    if (unusable) throw new LocalProtectionFailure('local_protection_cleanup_failed');
    if (!win32.isAbsolute(path) || path.startsWith('\\\\') || path.length > 2048 || /[\0\r\n]/.test(path)) throw new LocalProtectionFailure('credential_acl_path_refused');
    const input = Buffer.from(`${mode}\n${Buffer.from(path).toString('base64')}\n`, 'ascii');
    let output: Buffer | undefined;
    try {
      output = await runner(exe, args, input);
      if (output.toString('utf8') !== 'owner-only') throw new LocalProtectionFailure('credential_acl_failed');
    } catch (error) {
      if (error instanceof LocalProtectionFailure) {
        if (error.code === 'local_protection_cleanup_failed') unusable = true;
        if (error.code === 'local_protection_failed') throw new LocalProtectionFailure('credential_acl_failed');
        throw error;
      }
      throw new LocalProtectionFailure('credential_acl_failed');
    } finally { input.fill(0); output?.fill(0); }
  };
  return { initializeEmptyDirectory: path => call('init', path), verifyDirectory: path => call('directory', path), verifyFile: path => call('file', path) };
}
