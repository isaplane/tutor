import { readFile, realpath, stat } from 'node:fs/promises';
import { dirname, isAbsolute, join, relative, sep } from 'node:path';
import { createRequire } from 'node:module';
import { CODEX_VERSION } from './readiness';
import { ProviderFailure } from './codex-rpc';

export const CODEX_TARGETS: Record<string, { package: string; triple: string }> = {
  'win32:x64': { package: 'codex-win32-x64', triple: 'x86_64-pc-windows-msvc' },
  'win32:arm64': { package: 'codex-win32-arm64', triple: 'aarch64-pc-windows-msvc' },
  'linux:x64': { package: 'codex-linux-x64', triple: 'x86_64-unknown-linux-musl' },
  'linux:arm64': { package: 'codex-linux-arm64', triple: 'aarch64-unknown-linux-musl' },
};
export interface CodexInstallation { executable: string; packageVersion: string; target: string }

/** Resolve the official package's native executable directly. Obsidian's
 * process.execPath is Electron, so running the npm JS launcher with it is wrong.
 * No PATH/current-directory search, shell wrapper or package installation occurs. */
export async function resolveCodexInstallation(entry: string, platform: string = process.platform, arch: string = process.arch): Promise<CodexInstallation> {
  if (!entry || !isAbsolute(entry) || entry.startsWith('\\\\') || !/[\\/]bin[\\/]codex\.js$/.test(entry))
    throw new ProviderFailure('official_cli_entry_required');
  const target = CODEX_TARGETS[`${platform}:${arch}`];
  if (!target) throw new ProviderFailure('unsupported_platform');
  try {
    const canonicalEntry = await realpath(entry), root = dirname(dirname(canonicalEntry));
    const pkg = JSON.parse(await readFile(join(root, 'package.json'), 'utf8')) as { name?: unknown; version?: unknown; optionalDependencies?: Record<string, unknown> };
    if (pkg.name !== '@openai/codex' || pkg.version !== CODEX_VERSION) throw new ProviderFailure('unsupported_cli_package');
    const nativeVersion = `${CODEX_VERSION}-${platform}-${arch}`;
    if (pkg.optionalDependencies?.[`@openai/${target.package}`] !== `npm:@openai/codex@${nativeVersion}`) throw new ProviderFailure('unsupported_cli_package');
    let vendorRoot = root, vendor = join(root, 'vendor');
    try {
      const manifest = createRequire(canonicalEntry).resolve(`@openai/${target.package}/package.json`);
      const native = JSON.parse(await readFile(manifest, 'utf8')) as { name?: unknown; version?: unknown };
      if (native.name !== '@openai/codex' || native.version !== nativeVersion) throw new ProviderFailure('unsupported_cli_package');
      vendorRoot = dirname(await realpath(manifest)); vendor = join(vendorRoot, 'vendor');
    } catch (error) {
      if (error instanceof ProviderFailure) throw error;
      if ((error as NodeJS.ErrnoException).code !== 'MODULE_NOT_FOUND') throw error;
    }
    const executable = await realpath(join(vendor, target.triple, 'bin', platform === 'win32' ? 'codex.exe' : 'codex'));
    const rel = relative(await realpath(vendorRoot), executable);
    if (rel.startsWith(`..${sep}`) || isAbsolute(rel) || !(await stat(executable)).isFile()) throw new ProviderFailure('cli_path_escape');
    return { executable, packageVersion: CODEX_VERSION, target: target.triple };
  } catch (error) { throw error instanceof ProviderFailure ? error : new ProviderFailure('official_cli_installation_unavailable'); }
}
