import { randomUUID, createHash } from 'node:crypto';
import { lstat, open, readdir, realpath, rename, unlink } from 'node:fs/promises';
import { isAbsolute, join, parse, relative, resolve, sep } from 'node:path';
import { z } from 'zod';
import { LocalProtectionFailure, PROTECTION_LIMITS } from './local-protection';
import type { LocalDataProtector } from './local-protection';
import type { CredentialFileAccess } from './credential-file-access';

export class CredentialStoreFailure extends Error {
  constructor(readonly code: string) { super(code); }
}
const uuid = z.string().regex(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
const digest = z.string().regex(/^[0-9a-f]{64}$/);
const markerSchema = z.strictObject({ version: z.literal(1), kind: z.literal('tutor.local-credentials'), hostId: uuid });
const recordSchema = z.strictObject({ version: z.literal(1), kind: z.literal('tutor.encrypted-record'), hostId: uuid,
  scope: digest, id: uuid, revision: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
  ciphertext: z.string().min(1).max(192 * 1024).regex(/^[A-Za-z0-9+/]+={0,2}$/) });
type RecordEnvelope = z.infer<typeof recordSchema>;
export interface CredentialStoreContext { root: string; localAppData: string; scope: string; excludedRoots: readonly string[] }
export type CredentialStoreFault = (stage: 'before_replace' | 'after_replace') => void | Promise<void>;
export interface CredentialTransaction {
  readonly revision: number;
  readonly value: Buffer | null;
  // Each checkpoint is flushed/replaced while the same exclusive lease is held.
  replace(value: Buffer, beforeCommit?: () => void): Promise<void>;
}
function fail(code: string): never { throw new CredentialStoreFailure(code); }
function normalize(error: unknown): never {
  if (error instanceof CredentialStoreFailure || error instanceof LocalProtectionFailure) throw error;
  fail('credential_store_failed');
}
function within(root: string, path: string): boolean {
  const rel = relative(root, path);
  return !rel || (!isAbsolute(rel) && rel !== '..' && !rel.startsWith(`..${sep}`));
}
async function boundedFile(path: string, max = 256 * 1024): Promise<Buffer> {
  const info = await lstat(path);
  if (!info.isFile() || info.isSymbolicLink() || info.nlink !== 1 || info.size > max) fail('credential_file_refused');
  const handle = await open(path, 'r');
  try {
    const actual = await handle.stat();
    if (!actual.isFile() || actual.nlink !== 1 || actual.size > max) fail('credential_file_refused');
    const data = Buffer.alloc(max + 1); let total = 0;
    while (total < data.length) {
      const n = (await handle.read(data, total, data.length - total, total)).bytesRead;
      if (!n) break; total += n;
    }
    if (total > max || total !== actual.size) fail('credential_file_changed');
    return data.subarray(0, total);
  } finally { await handle.close(); }
}
async function assertRoot(context: CredentialStoreContext): Promise<void> {
  if (!isAbsolute(context.root) || !isAbsolute(context.localAppData) || !digest.safeParse(context.scope).success) fail('credential_root_refused');
  const root = resolve(context.root), local = resolve(context.localAppData);
  if (await realpath(root) !== root || await realpath(local) !== local || root === join(local, 'Tutor') || !within(join(local, 'Tutor'), root)) fail('credential_root_refused');
  for (const excluded of context.excludedRoots) {
    if (!isAbsolute(excluded) || within(resolve(excluded), root)) fail('credential_root_overlap');
    try { if (within(await realpath(excluded), root)) fail('credential_root_overlap'); }
    catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error; }
  }
  let part = parse(root).root;
  for (const component of relative(part, root).split(sep)) {
    part = join(part, component);
    if ((await lstat(part)).isSymbolicLink()) fail('credential_root_refused');
  }
}

/** Encrypted byte records only. Identity/token validation belongs to the
 * OAuth controller. This module never authenticates, scans other credentials or retries.
 * A lease covers read -> caller renewal -> atomic replace across processes. */
export class LocalCredentialStore {
  private constructor(private context: CredentialStoreContext, private hostId: string,
    private protector: LocalDataProtector, private access: CredentialFileAccess, private fault?: CredentialStoreFault) {}
  get hostIdentifier(): string { return `urn:uuid:${this.hostId}`; }
  static async open(rawContext: CredentialStoreContext, protector: LocalDataProtector, access: CredentialFileAccess,
    initialize = false, fault?: CredentialStoreFault): Promise<LocalCredentialStore> {
    try {
      const context = { ...rawContext, excludedRoots: [...rawContext.excludedRoots] };
      await assertRoot(context);
      const markerPath = join(context.root, 'store.json');
      if (initialize) {
        if ((await readdir(context.root)).length) fail('credential_store_not_empty');
        await access.initializeEmptyDirectory(context.root);
        const marker = markerSchema.parse({ version: 1, kind: 'tutor.local-credentials', hostId: randomUUID() });
        const file = await open(markerPath, 'wx', 0o600);
        try { await file.writeFile(JSON.stringify(marker)); await file.sync(); } finally { await file.close(); }
      }
      await access.verifyDirectory(context.root); await access.verifyFile(markerPath);
      const marker = markerSchema.parse(JSON.parse((await boundedFile(markerPath, 1024)).toString('utf8')));
      return new LocalCredentialStore({ ...context, excludedRoots: [...context.excludedRoots] }, marker.hostId, protector, access, fault);
    } catch (error) { return normalize(error); }
  }
  private path(id: string): string { if (!uuid.safeParse(id).success) fail('credential_id_refused'); return join(this.context.root, `${id}.record`); }
  private entropy(id: string, revision: number): Buffer {
    return createHash('sha256').update(JSON.stringify(['tutor.local-credentials.v1', this.hostId, this.context.scope, id, revision])).digest();
  }
  private async lease<T>(operation: () => Promise<T>): Promise<T> {
    let leaseOwned = false, file: Awaited<ReturnType<typeof open>> | undefined;
    const path = join(this.context.root, 'store.lock'), owner = randomUUID();
    try {
      await assertRoot(this.context); await this.access.verifyDirectory(this.context.root);
      await this.access.verifyFile(join(this.context.root, 'store.json'));
      const marker = markerSchema.parse(JSON.parse((await boundedFile(join(this.context.root, 'store.json'), 1024)).toString('utf8')));
      if (marker.hostId !== this.hostId) fail('credential_host_changed');
      try { file = await open(path, 'wx', 0o600); leaseOwned = true; }
      catch (error) { if ((error as NodeJS.ErrnoException).code === 'EEXIST') fail('credential_store_busy'); throw error; }
      await file.writeFile(owner); await file.sync();
      return await operation();
    } catch (error) { return normalize(error); }
    finally {
      try { await file?.close(); } catch { fail('credential_lock_cleanup_failed'); }
      if (leaseOwned) {
        try { if ((await boundedFile(path, 128)).toString() !== owner) fail('credential_lock_changed'); await unlink(path); }
        catch { fail('credential_lock_cleanup_failed'); }
      }
    }
  }
  private async readUnlocked(id: string): Promise<{ revision: number; value: Buffer } | undefined> {
    const path = this.path(id);
    try { await lstat(path); } catch (error) { if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined; throw error; }
    await this.access.verifyFile(path);
    const raw = await boundedFile(path);
    const record = recordSchema.parse(JSON.parse(raw.toString('utf8')));
    if (record.id !== id || record.scope !== this.context.scope || record.hostId !== this.hostId) fail('credential_context_mismatch');
    const cipher = Buffer.from(record.ciphertext, 'base64');
    if (cipher.length > PROTECTION_LIMITS.cipherBytes || cipher.toString('base64') !== record.ciphertext) fail('credential_record_refused');
    const value = await this.protector.unprotect(cipher, this.entropy(id, record.revision));
    if (!Buffer.isBuffer(value) || !value.length || value.length > PROTECTION_LIMITS.plainBytes) { if (Buffer.isBuffer(value)) value.fill(0); fail('credential_value_bounds'); }
    return { revision: record.revision, value };
  }
  async read(id: string): Promise<{ revision: number; value: Buffer }> {
    this.path(id);
    return this.lease(async () => { const value = await this.readUnlocked(id); if (!value) fail('credential_record_missing'); return value; });
  }
  async create(id: string, value: Buffer): Promise<{ revision: number }> {
    return this.update(id, 0, async () => value);
  }
  async update(id: string, expected: number, produce: (value: Buffer | null) => Promise<Buffer>): Promise<{ revision: number }> {
    return this.transaction(id, expected, async tx => {
      await tx.replace(await produce(tx.value));
      return { revision: tx.revision };
    });
  }
  async listIds(): Promise<string[]> {
    return this.lease(async () => {
      const names = await readdir(this.context.root);
      if (names.length > 130) fail('credential_record_limit');
      return names.filter(name => name.endsWith('.record') && uuid.safeParse(name.slice(0, -7)).success)
        .map(name => name.slice(0, -7)).sort();
    });
  }
  /** Checkpoint BEFORE a rotating-token request. A crash or failed final replace
   * leaves a durable pending record, so a later process cannot reuse the token. */
  async transaction<T>(id: string, expected: number, operation: (tx: CredentialTransaction) => Promise<T>): Promise<T> {
    const path = this.path(id);
    if (!Number.isSafeInteger(expected) || expected < 0 || expected >= Number.MAX_SAFE_INTEGER) fail('credential_revision_refused');
    return this.lease(async () => {
      let current: { revision: number; value: Buffer } | undefined, openTransaction = true, replacing = false;
      try {
        current = await this.readUnlocked(id);
        if ((current?.revision ?? 0) !== expected) fail('credential_revision_changed');
        const replace = async (supplied: Buffer, beforeCommit?: () => void) => {
          if (!openTransaction || replacing) fail('credential_transaction_inactive');
          replacing = true;
          let next: Buffer | undefined, temp: string | undefined, committed = false, retainPending = false;
          try {
            if (!Buffer.isBuffer(supplied) || supplied.length < 1 || supplied.length > PROTECTION_LIMITS.plainBytes) fail('credential_value_bounds');
            next = Buffer.from(supplied);
            const revision = (current?.revision ?? 0) + 1;
            if (!Number.isSafeInteger(revision)) fail('credential_revision_refused');
            const cipher = await this.protector.protect(next, this.entropy(id, revision));
            if (!cipher.length || cipher.length > PROTECTION_LIMITS.cipherBytes || cipher.includes(next)) fail('credential_plaintext_refused');
            const record: RecordEnvelope = { version: 1, kind: 'tutor.encrypted-record', hostId: this.hostId,
              scope: this.context.scope, id, revision, ciphertext: cipher.toString('base64') };
            const candidate = join(this.context.root, `pending-${randomUUID()}.record`), file = await open(candidate, 'wx', 0o600); temp = candidate;
            try { await file.writeFile(JSON.stringify(record)); await file.sync(); } finally { await file.close(); }
            await this.access.verifyFile(temp);
            await this.fault?.('before_replace');
            beforeCommit?.();
            await rename(temp, path); temp = undefined; committed = true;
            await this.fault?.('after_replace'); await this.access.verifyFile(path);
            current?.value.fill(0); current = { revision, value: next }; next = undefined;
          } catch (error) {
            openTransaction = false;
            if (error instanceof LocalProtectionFailure && error.code === 'local_protection_cleanup_failed') {
              retainPending = true;
              if (committed) fail('credential_commit_cleanup_failed');
              throw error;
            }
            if (committed) fail('credential_commit_uncertain'); return normalize(error);
          } finally {
            replacing = false; next?.fill(0);
            if (temp && !retainPending) { try { await unlink(temp); } catch { fail('credential_pending_cleanup_failed'); } }
          }
        };
        return await operation({ get revision() { return current?.revision ?? 0; }, get value() { return current?.value ?? null; }, replace });
      } finally { openTransaction = false; current?.value.fill(0); }
    });
  }
  async remove(id: string, expected: number): Promise<void> {
    const path = this.path(id);
    return this.lease(async () => {
      const current = await this.readUnlocked(id);
      if (!current) fail('credential_record_missing');
      try { if (current.revision !== expected) fail('credential_revision_changed'); await unlink(path); }
      finally { current.value.fill(0); }
    });
  }
}
