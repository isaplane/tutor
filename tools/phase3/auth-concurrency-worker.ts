import { createHash } from 'node:crypto';
import { lstat, readFile } from 'node:fs/promises';
import { basename, dirname, join, resolve } from 'node:path';
import { z } from 'zod';
import { LocalCredentialStore } from '../../src/providers/credential-store';
import type { CredentialFileAccess } from '../../src/providers/credential-file-access';
import { runPrivateProcess } from '../../src/providers/local-protection';
import type { LocalDataProtector, PrivateProcessRunner } from '../../src/providers/local-protection';
import { SubscriptionHttpClient } from '../../src/providers/subscription-http';
import { SubscriptionSessions, subscriptionFailureCode } from '../../src/providers/subscription-session';

export class AuthConcurrencyFailure extends Error {
  constructor(readonly code: string) { super(code); }
}
export function requireProbe(value: unknown): asserts value {
  if (!value) throw new AuthConcurrencyFailure('auth_concurrency_check_failed');
}
export function probeFailure(error: unknown): string {
  return error instanceof AuthConcurrencyFailure ? error.code : subscriptionFailureCode(error);
}
export async function requireRefusal(operation: () => Promise<unknown>, code: string): Promise<void> {
  try { await operation(); }
  catch (error) { if (probeFailure(error) === code) return; throw error; }
  throw new AuthConcurrencyFailure('auth_concurrency_refusal_missing');
}
const pathSchema = z.string().min(1).max(2048);
export const concurrencyInputSchema = z.strictObject({ local: pathSchema, root: pathSchema,
  excluded: z.array(pathSchema).max(8), proof: z.string().regex(/^[0-9a-f]{64}$/), id: z.uuid(),
  now: z.number().int().positive().max(8_000_000_000_000), revision: z.number().int().min(2).max(16),
  mode: z.enum(['contend', 'reopen', 'pending']) });
export type ConcurrencyInput = z.infer<typeof concurrencyInputSchema>;
export interface ProbeBackend { protector: LocalDataProtector; access: CredentialFileAccess }
export const PROBE_MARKER = 'generated-auth-concurrency.json';
export function probeMarker(input: Pick<ConcurrencyInput, 'proof' | 'id'>) {
  return { kind: 'tutor.generated-auth-concurrency', version: 1,
    proofHash: createHash('sha256').update(input.proof).digest('hex'), id: input.id };
}
export function probeContext(input: Pick<ConcurrencyInput, 'local' | 'root' | 'proof' | 'excluded'>) {
  return { root: input.root, localAppData: input.local, excludedRoots: input.excluded,
    scope: createHash('sha256').update(`tutor.generated-auth-concurrency.v1\0${input.proof}`).digest('hex') };
}
export function generatedRefresh(proof: string, rotation: number) { return `generated-${proof}-rotation-${rotation}`; }
const childResultSchema = z.strictObject({ mode: concurrencyInputSchema.shape.mode, pid: z.number().int().positive(),
  httpRequests: z.literal(0), decryptions: z.number().int().min(0).max(16),
  outcome: z.enum(['credential_store_busy', 'oauth_refresh_not_due', 'oauth_reauthorization_required']),
  revision: z.number().int().positive().max(16).nullable(),
  rotationRead: z.boolean(), staleCallbackRefused: z.boolean(), lateResultAbsent: z.boolean() });
export type ConcurrencyChildResult = z.infer<typeof childResultSchema>;

/** No caller-selected credential store: only a fresh generated probe with its
 * private parent challenge. Production SubscriptionAuth is refused before I/O. */
export async function exerciseConcurrencyChild(raw: unknown, backend: ProbeBackend): Promise<ConcurrencyChildResult> {
  const input = concurrencyInputSchema.parse(raw);
  if (input.root !== resolve(input.root) || dirname(input.root) !== join(resolve(input.local), 'Tutor', 'ProtectionProbes') ||
    !/^probe-[A-Za-z0-9]{6}$/.test(basename(input.root))) throw new AuthConcurrencyFailure('auth_concurrency_path_refused');
  let decryptions = 0, httpRequests = 0;
  const protector: LocalDataProtector = {
    protect: (data, entropy, signal) => backend.protector.protect(data, entropy, signal),
    unprotect: (data, entropy, signal) => { decryptions++; return backend.protector.unprotect(data, entropy, signal); },
  };
  const store = await LocalCredentialStore.open(probeContext(input), protector, backend.access);
  const marker = join(input.root, PROBE_MARKER), info = await lstat(marker);
  requireProbe(info.isFile() && !info.isSymbolicLink() && info.nlink === 1 && info.size <= 1024);
  await backend.access.verifyFile(marker);
  requireProbe((await readFile(marker, 'utf8')) === JSON.stringify(probeMarker(input)));
  const http = new SubscriptionHttpClient(async () => { httpRequests++; throw new Error('generated_worker_http_refused'); }, () => input.now);
  const sessions = new SubscriptionSessions(store, http, () => input.now);
  const outcome = input.mode === 'contend' ? 'credential_store_busy'
    : input.mode === 'reopen' ? 'oauth_refresh_not_due' : 'oauth_reauthorization_required';
  const result = { mode: input.mode, pid: process.pid, httpRequests: 0 as const, decryptions: 0,
    outcome, revision: null as number | null, rotationRead: false, staleCallbackRefused: false, lateResultAbsent: false };
  try {
    if (input.mode !== 'contend') {
      const rows = await sessions.registrations(), row = rows[0];
      requireProbe(rows.length === 1 && row?.id === input.id && row.revision === input.revision && !row.refreshDue);
      requireProbe(row.status === (input.mode === 'reopen' ? 'ready' : 'refresh_pending') && row.accessReady === (input.mode === 'reopen'));
      result.revision = row.revision;
      const saved = await store.read(input.id);
      try {
        const value = JSON.parse(saved.value.toString('utf8')) as { tokens: { refreshToken: string } };
        requireProbe(value.tokens.refreshToken === generatedRefresh(input.proof, 2));
        result.rotationRead = true;
        result.lateResultAbsent = input.mode === 'pending';
      } finally { saved.value.fill(0); }
      if (input.mode === 'reopen') {
        let called = false;
        await requireRefusal(() => store.update(input.id, input.revision - 2, async () => {
          called = true; return Buffer.from('must-not-write');
        }), 'credential_revision_changed');
        requireProbe(!called); result.staleCallbackRefused = true;
      }
    }
    await requireRefusal(() => sessions.refresh(input.id), outcome);
    if (input.mode === 'pending') await requireRefusal(() => sessions.models(input.id), 'oauth_reauthorization_required');
    requireProbe(httpRequests === 0 && (input.mode !== 'contend' || decryptions === 0));
    return childResultSchema.parse({ ...result, decryptions });
  } finally { await sessions.disconnect(); }
}

/** Parent waits for confirmed child close. Any broken transport retains the
 * probe, including possible descendant cleanup uncertainty after a forced exit. */
export async function runConcurrencyChild(bundle: string, input: ConcurrencyInput,
  runner: PrivateProcessRunner = runPrivateProcess): Promise<ConcurrencyChildResult> {
  const bytes = Buffer.from(JSON.stringify(concurrencyInputSchema.parse(input)));
  let output: Buffer | undefined;
  try {
    try { output = await runner(process.execPath, [bundle], bytes); }
    catch { throw new AuthConcurrencyFailure('auth_concurrency_child_cleanup_failed'); }
    requireProbe(output.length <= 4096);
    const raw = JSON.parse(output.toString('utf8')) as { failure?: unknown };
    if (raw.failure === 'child_cleanup_failed') throw new AuthConcurrencyFailure('auth_concurrency_child_cleanup_failed');
    const result = childResultSchema.parse(raw);
    requireProbe(result.pid !== process.pid && result.mode === input.mode);
    return result;
  } finally { bytes.fill(0); output?.fill(0); }
}

export async function readConcurrencyInput(): Promise<unknown> {
  const chunks: Buffer[] = []; let size = 0;
  try {
    for await (const chunk of process.stdin) {
      const bytes = Buffer.from(chunk as Uint8Array); chunks.push(bytes);
      if ((size += bytes.length) > 24 * 1024) throw new AuthConcurrencyFailure('auth_concurrency_input_refused');
    }
    const input = Buffer.concat(chunks);
    try { return JSON.parse(input.toString('utf8')) as unknown; } finally { input.fill(0); }
  } finally { for (const chunk of chunks) chunk.fill(0); }
}
export function childFailure(error: unknown) {
  // No raw error, path, input, decrypted record, key or token can reach stdout.
  return { failure: probeFailure(error).endsWith('cleanup_failed') ? 'child_cleanup_failed' : 'child_refused' };
}
