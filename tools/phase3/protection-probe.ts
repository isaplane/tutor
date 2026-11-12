import { randomBytes, timingSafeEqual } from 'node:crypto';
import { lstat, mkdir, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { isAbsolute, join, parse, relative, resolve, sep } from 'node:path';
import { createWindowsProtector, LocalProtectionFailure } from '../../src/providers/local-protection';
import type { LocalDataProtector } from '../../src/providers/local-protection';
import { withDiagnosticPreservation } from './diagnostic-preservation';

function inside(root: string, path: string): boolean {
  const rel = relative(root, path);
  return !rel || (!isAbsolute(rel) && rel !== '..' && !rel.startsWith(`..${sep}`));
}
/** Only an owned new probe directory is writable. Existing ciphertext/credentials
 * are never opened; symlinked components and vault/source/sync overlap refuse. */
export async function createProtectionProbeDirectory(localAppData: string, excluded: readonly string[]) {
  if (!isAbsolute(localAppData)) throw new LocalProtectionFailure('local_protection_path_refused');
  const local = resolve(localAppData);
  if (await realpath(local) !== local) throw new LocalProtectionFailure('local_protection_path_refused');
  const base = join(local, 'Tutor', 'ProtectionProbes');
  for (const root of excluded) {
    if (!isAbsolute(root)) throw new LocalProtectionFailure('local_protection_path_refused');
    if (inside(resolve(root), base)) throw new LocalProtectionFailure('local_protection_path_overlap');
    try { if (inside(await realpath(root), base)) throw new LocalProtectionFailure('local_protection_path_overlap'); }
    catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error; }
  }
  let current = parse(base).root;
  for (const part of relative(current, base).split(sep)) {
    current = join(current, part);
    try { if ((await lstat(current)).isSymbolicLink()) throw new LocalProtectionFailure('local_protection_path_refused'); }
    catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error; }
  }
  await mkdir(base, { recursive: true });
  if (await realpath(base) !== base) throw new LocalProtectionFailure('local_protection_path_refused');
  const path = await mkdtemp(join(base, 'probe-'));
  return { path, async remove() {
    try { await rm(path, { recursive: true, force: true }); }
    catch { throw new LocalProtectionFailure('local_protection_file_cleanup_failed'); }
  } };
}

/** Testable generated-data probe. A fixture protector cannot certify Windows DPAPI. */
export async function exerciseProtectionProbe(localAppData: string, excluded: readonly string[], protector: LocalDataProtector) {
  const owned = await createProtectionProbeDirectory(localAppData, excluded);
  const plain = randomBytes(64), entropy = randomBytes(32);
  let encrypted: Buffer | undefined, restored: Buffer | undefined;
  const mustReject = async (cipher: Buffer, key: Buffer) => {
    try { const unexpected = await protector.unprotect(cipher, key); unexpected.fill(0); }
    catch (error) {
      if (error instanceof LocalProtectionFailure && error.code === 'local_protection_failed') return;
      throw error;
    }
    throw new LocalProtectionFailure('local_protection_negative_check_failed');
  };
  try {
    encrypted = await protector.protect(plain, entropy);
    if (encrypted.includes(plain)) throw new LocalProtectionFailure('local_protection_plaintext_refused');
    const path = join(owned.path, 'probe.bin');
    await writeFile(path, encrypted, { flag: 'wx', mode: 0o600 });
    const saved = await readFile(path);
    if (!saved.equals(encrypted) || saved.includes(plain)) throw new LocalProtectionFailure('local_protection_roundtrip_failed');
    restored = await protector.unprotect(saved, entropy);
    if (restored.length !== plain.length || !timingSafeEqual(restored, plain)) throw new LocalProtectionFailure('local_protection_roundtrip_failed');
    const tampered = Buffer.from(saved); tampered[tampered.length - 1] = tampered[tampered.length - 1]! ^ 1;
    await mustReject(tampered, entropy);
    await mustReject(saved, randomBytes(32));
    return { roundtrip: true, tamperRejected: true, wrongEntropyRejected: true, ciphertextOnly: true, fileCleanup: true };
  } finally { plain.fill(0); entropy.fill(0); encrypted?.fill(0); restored?.fill(0); await owned.remove(); }
}

/** Production diagnostic: no fixture flags, browser, account data or OAuth call. */
export async function diagnoseLocalProtection(vault: string, source: string, root = 'Learning') {
  const base = { schemaVersion: 1, kind: 'phase3.windows-protection-diagnostic', observedAt: new Date().toISOString(),
    platform: process.platform, node: process.version, backend: 'windows-dpapi-current-user',
    realCredentialsAccessed: false, authenticationAttempted: false, openAiRequests: 0, modelRequests: 0,
    liveReadiness: 'blocked', evidence: 'Generated data only; not OAuth, credential-store ACL/renewal or Obsidian acceptance',
    passed: false, failure: null as string | null };
  try {
    const measured = await withDiagnosticPreservation(vault, root, async () => {
      const protector = createWindowsProtector();
      const local = process.env.LOCALAPPDATA;
      if (!local) throw new LocalProtectionFailure('local_app_data_required');
      const sync = ['OneDrive', 'OneDriveConsumer', 'OneDriveCommercial'].flatMap(key => process.env[key] ? [process.env[key]!] : []);
      return exerciseProtectionProbe(local, [vault, source, ...sync], protector);
    });
    return { ...base, result: measured.result, preservation: measured.preservation,
      passed: measured.preservation.passed, failure: measured.preservation.passed ? null : 'selected_root_changed' };
  } catch (error) {
    return { ...base, failure: error instanceof LocalProtectionFailure ? error.code : 'local_protection_check_failed' };
  }
}
