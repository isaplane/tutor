import assert from 'node:assert/strict';
import { test } from 'node:test';
import { randomUUID } from 'node:crypto';
import { mkdtemp, mkdir, readFile, readdir, rm, writeFile, symlink, link } from 'node:fs/promises';
import { join, basename } from 'node:path';
import { tmpdir } from 'node:os';
import { LocalCredentialStore } from '../src/providers/credential-store';
import { createWindowsCredentialAccess, CREDENTIAL_ACL_SCRIPT } from '../src/providers/credential-file-access';
import type { CredentialFileAccess } from '../src/providers/credential-file-access';
import { LocalProtectionFailure } from '../src/providers/local-protection';
import { fixtureProtector, FIXTURE_FILE_ACCESS } from './support/local-protection';
import { exerciseCredentialStoreProbe } from '../tools/phase3/credential-store-probe';

async function fixture() {
  const local = await mkdtemp(join(tmpdir(), 'tutor-store-')), root = join(local, 'Tutor/AuthTest');
  await mkdir(root, { recursive: true });
  const context = { root, localAppData: local, scope: 'a'.repeat(64), excludedRoots: [join(local, 'Source'), join(local, 'Vault')] };
  return { local, root, context, protector: fixtureProtector(), remove: () => rm(local, { recursive: true, force: true }) };
}
const value = () => Buffer.from('synthetic-private-record\r\n\0not-an-OAuth-token');

test('Windows ACL bridge fixes executable/code, passes private paths on stdin and refuses unsafe requests', async () => {
  let calls = 0;
  const access = createWindowsCredentialAccess('win32', { SystemRoot: 'C:\\Windows' }, async (exe, args, input) => {
    calls++; assert.equal(exe, 'C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe');
    assert.deepEqual(args, ['-NoLogo', '-NoProfile', '-NonInteractive', '-Command', CREDENTIAL_ACL_SCRIPT]);
    assert.ok(!args.join(' ').includes('PrivateUser'));
    const lines = input.toString().trimEnd().split('\n'); assert.equal(lines[0], 'directory');
    assert.equal(Buffer.from(lines[1]!, 'base64').toString(), 'C:\\Users\\PrivateUser\\AppData\\Local\\Tutor\\Auth');
    return Buffer.from('owner-only');
  });
  await access.verifyDirectory('C:\\Users\\PrivateUser\\AppData\\Local\\Tutor\\Auth');
  for (const path of ['relative', '\\\\server\\share', 'C:\\bad\npath']) await assert.rejects(access.verifyFile(path), /path_refused/);
  assert.equal(calls, 1);
  assert.throws(() => createWindowsCredentialAccess('linux'), /windows_protection_required/);
  const denied = createWindowsCredentialAccess('win32', { SystemRoot: 'C:\\Windows' }, async () => Buffer.from('private unexpected output'));
  await assert.rejects(denied.verifyDirectory('C:\\Tutor'), /^Error: credential_acl_failed$/);
  let uncertainCalls = 0;
  const uncertain = createWindowsCredentialAccess('win32', { SystemRoot: 'C:\\Windows' }, async () => { uncertainCalls++; throw new LocalProtectionFailure('local_protection_cleanup_failed'); });
  await assert.rejects(uncertain.verifyDirectory('C:\\Tutor'), /cleanup_failed/);
  await assert.rejects(uncertain.verifyDirectory('C:\\Tutor'), /cleanup_failed/); assert.equal(uncertainCalls, 1);
});

test('encrypted records reopen with exact bytes, compare revisions, preserve caller data and delete only the selected record', async () => {
  const f = await fixture();
  try {
    const store = await LocalCredentialStore.open(f.context, f.protector, FIXTURE_FILE_ACCESS, true), id = randomUUID(), input = value();
    assert.deepEqual(await store.create(id, input), { revision: 1 }); assert.deepEqual(input, value());
    const disk = await readFile(join(f.root, `${id}.record`), 'utf8');
    assert.ok(!disk.includes(input.toString())); assert.ok(!disk.includes(input.toString('base64')));
    const reopened = await LocalCredentialStore.open(f.context, f.protector, FIXTURE_FILE_ACCESS), read = await reopened.read(id);
    assert.equal(read.revision, 1); assert.deepEqual(read.value, input); read.value.fill(0);
    assert.deepEqual(await reopened.update(id, 1, async old => { assert.deepEqual(old, input); return Buffer.from('replacement'); }), { revision: 2 });
    let called = false;
    await assert.rejects(store.update(id, 1, async () => { called = true; return input; }), /revision_changed/); assert.equal(called, false);
    const other = randomUUID(); await store.create(other, input);
    await assert.rejects(store.remove(id, 1), /revision_changed/); await store.remove(id, 2);
    await assert.rejects(store.read(id), /record_missing/); const remaining = await store.read(other); assert.deepEqual(remaining.value, input); remaining.value.fill(0);
    await assert.rejects(store.read('../private'), /id_refused/);
    assert.ok(!(await readdir(f.root)).some(n => n.startsWith('pending-') || n === 'store.lock'));
  } finally { await f.remove(); }
});

test('lease covers the renewal callback across store instances; stale locks are not automatically broken', async () => {
  const f = await fixture();
  try {
    const first = await LocalCredentialStore.open(f.context, f.protector, FIXTURE_FILE_ACCESS, true), second = await LocalCredentialStore.open(f.context, f.protector, FIXTURE_FILE_ACCESS), id = randomUUID();
    await first.create(id, value()); let competitor = 0;
    await first.update(id, 1, async old => {
      await assert.rejects(second.update(id, 1, async () => { competitor++; return value(); }), /store_busy/);
      return old!;
    });
    assert.equal(competitor, 0);
    await writeFile(join(f.root, 'store.lock'), 'unknown-owner', { flag: 'wx' });
    await assert.rejects(second.read(id), /store_busy/);
    assert.equal(await readFile(join(f.root, 'store.lock'), 'utf8'), 'unknown-owner');
  } finally { await f.remove(); }
});

test('faults before replace preserve the previous record; after replace is uncertain and reconciles without callback retry', async () => {
  const f = await fixture();
  try {
    const store = await LocalCredentialStore.open(f.context, f.protector, FIXTURE_FILE_ACCESS, true), id = randomUUID(); await store.create(id, value());
    for (const stage of ['before_replace', 'after_replace'] as const) {
      let callbacks = 0;
      const fault = await LocalCredentialStore.open(f.context, f.protector, FIXTURE_FILE_ACCESS, false, step => { if (step === stage) throw new Error('private error text'); });
      await assert.rejects(fault.update(id, 1, async () => { callbacks++; return Buffer.from('new'); }), stage === 'before_replace' ? /^Error: credential_store_failed$/ : /^Error: credential_commit_uncertain$/);
      assert.equal(callbacks, 1);
      const current = await store.read(id);
      assert.equal(current.revision, stage === 'before_replace' ? 1 : 2); assert.deepEqual(current.value, stage === 'before_replace' ? value() : Buffer.from('new')); current.value.fill(0);
      assert.ok(!(await readdir(f.root)).some(n => n.startsWith('pending-') || n === 'store.lock'));
    }
  } finally { await f.remove(); }
});

test('host/scope/id/revision binding refuses transplanted or relabeled ciphertext without repairing the file', async () => {
  const f = await fixture();
  try {
    const store = await LocalCredentialStore.open(f.context, f.protector, FIXTURE_FILE_ACCESS, true), id = randomUUID(); await store.create(id, value());
    const path = join(f.root, `${id}.record`), original = await readFile(path, 'utf8');
    const other = await LocalCredentialStore.open({ ...f.context, scope: 'b'.repeat(64) }, f.protector, FIXTURE_FILE_ACCESS);
    await assert.rejects(other.read(id), /context_mismatch/);
    for (const change of [{ scope: 'b'.repeat(64) }, { revision: 2 }]) {
      const changed = JSON.stringify({ ...JSON.parse(original) as object, ...change }); await writeFile(path, changed);
      await assert.rejects(('scope' in change ? other : store).read(id), /local_protection_failed/); assert.equal(await readFile(path, 'utf8'), changed);
    }
    await writeFile(path, original); const copiedId = randomUUID();
    await writeFile(join(f.root, `${copiedId}.record`), JSON.stringify({ ...JSON.parse(original) as object, id: copiedId }));
    await assert.rejects(store.read(copiedId), /local_protection_failed/);
    const marker = JSON.parse(await readFile(join(f.root, 'store.json'), 'utf8')) as object;
    await writeFile(join(f.root, 'store.json'), JSON.stringify({ ...marker, hostId: randomUUID() }));
    await assert.rejects(store.read(id), /host_changed/);
  } finally { await f.remove(); }
});

test('unsafe roots, unrecognized content, weak ACLs, oversized records and file aliases refuse before use', async () => {
  const f = await fixture();
  try {
    await assert.rejects(LocalCredentialStore.open({ ...f.context, excludedRoots: [f.local] }, f.protector, FIXTURE_FILE_ACCESS, true), /root_overlap/);
    await writeFile(join(f.root, 'Existing.txt'), 'untouched');
    await assert.rejects(LocalCredentialStore.open(f.context, f.protector, FIXTURE_FILE_ACCESS, true), /not_empty/); assert.equal(await readFile(join(f.root, 'Existing.txt'), 'utf8'), 'untouched'); await rm(join(f.root, 'Existing.txt'));
    const denied: CredentialFileAccess = { ...FIXTURE_FILE_ACCESS, async initializeEmptyDirectory() { throw new LocalProtectionFailure('credential_acl_failed'); } };
    await assert.rejects(LocalCredentialStore.open(f.context, f.protector, denied, true), /acl_failed/); assert.deepEqual(await readdir(f.root), []);
    const store = await LocalCredentialStore.open(f.context, f.protector, FIXTURE_FILE_ACCESS, true), id = randomUUID();
    await writeFile(join(f.root, `${id}.record`), Buffer.alloc(256 * 1024 + 1)); await assert.rejects(store.read(id), /file_refused/); await rm(join(f.root, `${id}.record`));
    if (process.platform !== 'win32') {
      const target = join(f.local, 'Alias'); await writeFile(target, 'unrelated');
      await symlink(target, join(f.root, `${id}.record`)); await assert.rejects(store.read(id), /file_refused/); await rm(join(f.root, `${id}.record`));
      await link(target, join(f.root, `${id}.record`)); await assert.rejects(store.read(id), /file_refused/);
      assert.equal(await readFile(target, 'utf8'), 'unrelated');
    }
  } finally { await f.remove(); }
});

test('plaintext echo and invalid payloads never become persisted records', async () => {
  const f = await fixture();
  try {
    const echo = { async protect(data: Buffer) { return Buffer.from(data); }, async unprotect(data: Buffer) { return Buffer.from(data); } };
    const store = await LocalCredentialStore.open(f.context, echo, FIXTURE_FILE_ACCESS, true);
    await assert.rejects(store.create(randomUUID(), value()), /plaintext_refused/);
    await assert.rejects(store.create(randomUUID(), Buffer.alloc(0)), /value_bounds/);
    await assert.rejects(store.create(randomUUID(), Buffer.alloc(65537)), /value_bounds/);
    assert.deepEqual(await readdir(f.root), ['store.json']);
  } finally { await f.remove(); }
});

test('root context is captured before awaited access checks rather than following later caller mutations', async () => {
  const f = await fixture();
  try {
    const context = { ...f.context, excludedRoots: [...f.context.excludedRoots] };
    const access: CredentialFileAccess = { ...FIXTURE_FILE_ACCESS, async initializeEmptyDirectory(path) {
      assert.equal(path, f.root); context.root = join(f.local, 'unrelated'); context.excludedRoots.push(f.local);
    } };
    const store = await LocalCredentialStore.open(context, f.protector, access, true);
    await store.create(randomUUID(), value()); assert.equal((await readdir(f.root)).length, 2);
    assert.ok((await readFile(join(f.root, 'store.json'), 'utf8')).includes('tutor.local-credentials'));
  } finally { await f.remove(); }
});

test('generated store diagnostic checks all operations and cleans only its owned directory', async () => {
  const f = await fixture();
  try {
    await writeFile(join(f.root, 'Prior.txt'), 'prior');
    const result = await exerciseCredentialStoreProbe(f.local, f.context.excludedRoots, f.context.scope, f.protector, FIXTURE_FILE_ACCESS);
    assert.ok(Object.values(result).every(x => x === true)); assert.equal(result.competingStoreRefused, true); assert.equal(result.uncertainReplaceReconciled, true);
    assert.deepEqual(await readdir(join(f.local, 'Tutor/ProtectionProbes')), []); assert.equal(await readFile(join(f.root, 'Prior.txt'), 'utf8'), 'prior');
    assert.equal('hostId' in result, false);
    const unknown: CredentialFileAccess = { ...FIXTURE_FILE_ACCESS, async initializeEmptyDirectory() { throw new LocalProtectionFailure('local_protection_cleanup_failed'); } };
    await assert.rejects(exerciseCredentialStoreProbe(f.local, f.context.excludedRoots, f.context.scope, f.protector, unknown), /cleanup_failed/);
    const kept = await readdir(join(f.local, 'Tutor/ProtectionProbes')); assert.equal(kept.length, 1); assert.ok(basename(kept[0]!).startsWith('probe-'));
  } finally { await f.remove(); }
});
