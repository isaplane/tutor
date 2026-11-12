import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { LocalCredentialStore, CredentialStoreFailure } from '../../src/providers/credential-store';
import { createWindowsCredentialAccess } from '../../src/providers/credential-file-access';
import type { CredentialFileAccess } from '../../src/providers/credential-file-access';
import { createWindowsProtector, LocalProtectionFailure } from '../../src/providers/local-protection';
import type { LocalDataProtector } from '../../src/providers/local-protection';
import { createProtectionProbeDirectory } from './protection-probe';
import { withDiagnosticPreservation } from './diagnostic-preservation';

async function requiresCode(work: () => Promise<unknown>, code: string) {
  try { await work(); }
  catch (error) {
    if ((error instanceof CredentialStoreFailure || error instanceof LocalProtectionFailure) && error.code === code) return;
    throw error;
  }
  throw new CredentialStoreFailure('credential_probe_refusal_failed');
}
function requireTrue(value: boolean): void { if (!value) throw new CredentialStoreFailure('credential_probe_check_failed'); }

/** All records/host identities here are generated and removed in a fresh owned
 * probe directory. Existing OAuth records are never opened. Fixture callers
 * cannot certify Windows ACL/DPAPI or real token refresh. */
export async function exerciseCredentialStoreProbe(local: string, excluded: readonly string[], scope: string,
  protector: LocalDataProtector, access: CredentialFileAccess) {
  const owned = await createProtectionProbeDirectory(local, excluded), first = randomBytes(64), second = randomBytes(64);
  let retain = false;
  try {
    const context = { root: owned.path, localAppData: local, scope, excludedRoots: excluded };
    const store = await LocalCredentialStore.open(context, protector, access, true);
    const marker = await readFile(join(owned.path, 'store.json'));
    const id = randomUUID(); requireTrue((await store.create(id, first)).revision === 1);
    const reopened = await LocalCredentialStore.open(context, protector, access);
    const read = await reopened.read(id);
    try { requireTrue(read.revision === 1 && read.value.equals(first)); } finally { read.value.fill(0); }
    requireTrue((await store.update(id, 1, async value => { requireTrue(value?.equals(first) === true); return second; })).revision === 2);
    let staleCalled = false;
    await requiresCode(() => reopened.update(id, 1, async () => { staleCalled = true; return first; }), 'credential_revision_changed');
    requireTrue(!staleCalled);
    let competingCalled = false;
    await store.update(id, 2, async value => {
      await requiresCode(() => reopened.update(id, 2, async () => { competingCalled = true; return first; }), 'credential_store_busy');
      requireTrue(!competingCalled && value?.equals(second) === true); return second;
    });
    let beforeInjected = false;
    const interrupted = await LocalCredentialStore.open(context, protector, access, false, stage => {
      if (stage === 'before_replace') { beforeInjected = true; throw new CredentialStoreFailure('credential_probe_injected'); }
    });
    await requiresCode(() => interrupted.update(id, 3, async () => first), 'credential_probe_injected');
    const prior = await store.read(id);
    try { requireTrue(beforeInjected && prior.revision === 3 && prior.value.equals(second)); } finally { prior.value.fill(0); }
    let afterInjected = false;
    const uncertain = await LocalCredentialStore.open(context, protector, access, false, stage => {
      if (stage === 'after_replace') { afterInjected = true; throw new CredentialStoreFailure('credential_probe_injected'); }
    });
    await requiresCode(() => uncertain.update(id, 3, async () => first), 'credential_commit_uncertain');
    const committed = await reopened.read(id);
    try { requireTrue(afterInjected && committed.revision === 4 && committed.value.equals(first)); } finally { committed.value.fill(0); }
    const otherScope = createHash('sha256').update(`other:${scope}`).digest('hex');
    const wrong = await LocalCredentialStore.open({ ...context, scope: otherScope }, protector, access);
    await requiresCode(() => wrong.read(id), 'credential_context_mismatch');
    const other = randomUUID(); await store.create(other, second);
    const file = join(owned.path, `${other}.record`), raw = JSON.parse(await readFile(file, 'utf8')) as { ciphertext: string };
    const cipher = Buffer.from(raw.ciphertext, 'base64'); cipher[cipher.length - 1] = cipher[cipher.length - 1]! ^ 1;
    raw.ciphertext = cipher.toString('base64'); await writeFile(file, JSON.stringify(raw));
    await requiresCode(() => store.read(other), 'local_protection_failed');
    await store.remove(id, 4); await requiresCode(() => store.read(id), 'credential_record_missing');
    requireTrue(marker.equals(await readFile(join(owned.path, 'store.json'))));
    const names = (await readdir(owned.path)).sort();
    requireTrue(names.length === 2 && names.includes('store.json') && names.includes(`${other}.record`));
    return { ownerOnlyDirectory: true, ownerOnlyFiles: true, ciphertextOnly: true, reopenRead: true, replacement: true,
      staleCallbackRefused: true, competingStoreRefused: true, preReplacePreserved: true,
      uncertainReplaceReconciled: true, scopeMismatchRefused: true, tamperRefused: true,
      deletion: true, hostIdentityStable: true, noPendingFiles: true, probeCleanup: true };
  } catch (error) {
    if ((error instanceof LocalProtectionFailure || error instanceof CredentialStoreFailure) && error.code.endsWith('cleanup_failed')) retain = true;
    throw error;
  } finally { first.fill(0); second.fill(0); if (!retain) await owned.remove(); }
}

export async function diagnoseCredentialStore(vault: string, source: string, root = 'Learning') {
  const report = { schemaVersion: 1, kind: 'phase3.windows-credential-store-diagnostic', observedAt: new Date().toISOString(),
    platform: process.platform, node: process.version, backend: 'windows-dpapi-current-user-owner-acl',
    realCredentialsAccessed: false, authenticationAttempted: false, openAiRequests: 0, modelRequests: 0,
    liveReadiness: 'blocked', evidence: 'Generated records only; fresh owned directory; two store instances, not OAuth or Obsidian acceptance',
    passed: false, failure: null as string | null };
  try {
    const checked = await withDiagnosticPreservation(vault, root, async () => {
      const protector = createWindowsProtector(), access = createWindowsCredentialAccess(), local = process.env.LOCALAPPDATA;
      if (!local) throw new LocalProtectionFailure('local_app_data_required');
      const sync = ['OneDrive', 'OneDriveConsumer', 'OneDriveCommercial'].flatMap(key => process.env[key] ? [process.env[key]!] : []);
      return exerciseCredentialStoreProbe(local, [vault, source, ...sync], createHash('sha256').update(vault).digest('hex'), protector, access);
    });
    return { ...report, result: checked.result, preservation: checked.preservation,
      passed: checked.preservation.passed, failure: checked.preservation.passed ? null : 'selected_root_changed' };
  } catch (error) {
    return { ...report, failure: error instanceof CredentialStoreFailure || error instanceof LocalProtectionFailure ? error.code : 'credential_store_diagnostic_failed',
      probeRetained: (error instanceof LocalProtectionFailure || error instanceof CredentialStoreFailure) && error.code.endsWith('cleanup_failed') };
  }
}
