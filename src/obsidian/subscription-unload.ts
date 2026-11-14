import { z } from 'zod';

const count = z.number().int().min(0).max(1024), code = z.string().regex(/^[a-z_]{1,100}$/).nullable();
const action = z.enum(['load', 'sign_in', 'connect', 'renew', 'sign_out', 'disconnect', 'select', 'model']);
const authSchema = z.strictObject({ instanceId: z.uuid(), busy: action.nullable(), connected: z.boolean(),
  selected: z.boolean(), modelSelected: z.boolean(), factoryStarts: count, cleanupFailed: z.boolean(), lastFailure: code,
  observations: z.array(z.strictObject({ action, outcome: z.enum(['passed', 'cancelled', 'failed']), code })).max(32),
  droppedObservations: count, modelRequests: count, waitingForCallback: z.boolean(),
  listenersOpened: count, listenersClosed: count, signInCheckpointWritten: z.boolean() });
const snapshotSchema = z.strictObject({ auth: authSchema, pendingTasks: count });
export type NativeUnloadSnapshot = z.infer<typeof snapshotSchema>;
const contextSchema = z.strictObject({ toolVersion: z.literal('0.3.7'), platform: z.enum(['win32', 'linux', 'darwin']),
  nodeVersion: z.string().regex(/^v\d+\.\d+\.\d+$/), electronVersion: z.string().max(40).nullable(), chromeVersion: z.string().max(40).nullable(),
  vaultIdentity: z.string().regex(/^[a-f0-9]{64}$/), learningRoot: z.string().min(1).max(120), exactMarkerVerified: z.literal(true) });
export type NativeUnloadContext = z.infer<typeof contextSchema>;
const receiptSchema = z.strictObject({ schemaVersion: z.literal(1), kind: z.literal('phase3.native-auth-unload-receipt'),
  context: contextSchema, preparedAt: z.iso.datetime(), unloadStartedAt: z.iso.datetime().nullable(), cleanupFinishedAt: z.iso.datetime().nullable(),
  prepared: snapshotSchema, before: snapshotSchema.nullable(), after: snapshotSchema.nullable(), cleanupFailure: code });
export const nativeUnloadReportSchema = z.strictObject({ schemaVersion: z.literal(1), kind: z.literal('phase3.native-auth-unload-report'),
  observedAt: z.iso.datetime(), context: contextSchema, receipt: receiptSchema, current: snapshotSchema });
export interface UnloadReceiptMemory { read(): unknown; write(value: string): void }

// A single bounded JSON string survives disable/re-enable in this renderer.
// No sessions, credentials, promises, callbacks, auth URLs or disk/browser
// storage. Ordinary plugin load/unload does not read or write this slot.
const key = Symbol.for('isaplane.tutor.phase3.native-auth-unload.v1');
const memory: UnloadReceiptMemory = {
  read: () => (globalThis as Record<symbol, unknown>)[key],
  write: value => { (globalThis as Record<symbol, unknown>)[key] = value; },
};
export class NativeUnloadFailure extends Error {
  constructor(readonly code: string) { super(code); }
}
function parse<T>(schema: z.ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value);
  if (!result.success) throw new NativeUnloadFailure('native_unload_report_refused');
  return result.data;
}
function pending(snapshot: NativeUnloadSnapshot): boolean {
  const auth = snapshot.auth;
  return auth.busy === 'sign_in' && auth.waitingForCallback && auth.listenersOpened === 1 && auth.listenersClosed === 0 &&
    auth.factoryStarts === 1 && !auth.signInCheckpointWritten && !auth.connected && !auth.selected && !auth.modelSelected &&
    !auth.cleanupFailed && auth.lastFailure === null && auth.modelRequests === 0 && auth.observations.length === 0 &&
    auth.droppedObservations === 0 && snapshot.pendingTasks === 1;
}

export class NativeUnloadJournal {
  #armed: z.infer<typeof receiptSchema> | undefined;
  constructor(private storage: UnloadReceiptMemory = memory, private clock: () => number = Date.now) {}
  private read() {
    const raw = this.storage.read();
    if (raw === undefined) return undefined;
    if (typeof raw !== 'string' || raw.length > 16 * 1024) throw new NativeUnloadFailure('native_unload_report_refused');
    try { return parse(receiptSchema, JSON.parse(raw)); }
    catch { throw new NativeUnloadFailure('native_unload_report_refused'); }
  }
  private save(receipt: z.infer<typeof receiptSchema>) {
    this.storage.write(JSON.stringify(parse(receiptSchema, receipt)));
  }
  prepare(context: unknown, snapshot: NativeUnloadSnapshot): void {
    const prepared = parse(snapshotSchema, snapshot);
    if (!pending(prepared)) throw new NativeUnloadFailure('native_unload_pending_new_sign_in_required');
    const previous = this.read();
    if (this.#armed || previous && previous.cleanupFinishedAt === null) throw new NativeUnloadFailure('native_unload_previous_check_pending');
    const receipt = parse(receiptSchema, { schemaVersion: 1, kind: 'phase3.native-auth-unload-receipt', context,
      preparedAt: new Date(this.clock()).toISOString(), unloadStartedAt: null, cleanupFinishedAt: null,
      prepared, before: null, after: null, cleanupFailure: null });
    this.save(receipt); this.#armed = receipt;
  }
  begin(snapshot: NativeUnloadSnapshot): void {
    if (!this.#armed) return;
    this.#armed = { ...this.#armed, unloadStartedAt: new Date(this.clock()).toISOString(), before: parse(snapshotSchema, snapshot) };
    this.save(this.#armed);
  }
  finish(snapshot: NativeUnloadSnapshot, cleanupFailure: string | null): void {
    if (!this.#armed?.unloadStartedAt) return;
    const receipt = { ...this.#armed, after: parse(snapshotSchema, snapshot), cleanupFailure, cleanupFinishedAt: new Date(this.clock()).toISOString() };
    this.save(receipt); this.#armed = undefined;
  }
  /** Missing/unfinished receipts never count as success. Collection waits at
   * most ten seconds for the old instance; no credential restore or retry. */
  async collect(context: unknown, snapshot: () => NativeUnloadSnapshot, waitMs = 10_000) {
    if (!Number.isInteger(waitMs) || waitMs < 0 || waitMs > 10_000) throw new NativeUnloadFailure('native_unload_wait_refused');
    let receipt = this.read();
    if (!receipt) throw new NativeUnloadFailure('native_unload_receipt_missing');
    for (let elapsed = 0; receipt.unloadStartedAt && !receipt.cleanupFinishedAt && elapsed < waitMs; elapsed += 50) {
      await new Promise(resolve => setTimeout(resolve, Math.min(50, waitMs - elapsed)));
      const current = this.read();
      if (!current || current.prepared.auth.instanceId !== receipt.prepared.auth.instanceId || current.preparedAt !== receipt.preparedAt)
        throw new NativeUnloadFailure('native_unload_receipt_changed');
      receipt = current;
    }
    return parse(nativeUnloadReportSchema, { schemaVersion: 1, kind: 'phase3.native-auth-unload-report',
      observedAt: new Date(this.clock()).toISOString(), context, receipt, current: snapshot() });
  }
}

/** Recomputed by the helper from redacted metadata. This attests only the
 * observed pending-consent disable/re-enable flow, not process termination. */
export function evaluateNativeUnload(raw: unknown) {
  const report = parse(nativeUnloadReportSchema, raw), { receipt, current } = report;
  const before = receipt.before, after = receipt.after, old = receipt.prepared.auth;
  const start = Date.parse(receipt.preparedAt), began = receipt.unloadStartedAt ? Date.parse(receipt.unloadStartedAt) : NaN,
    finished = receipt.cleanupFinishedAt ? Date.parse(receipt.cleanupFinishedAt) : NaN, observed = Date.parse(report.observedAt);
  const fresh = current.auth;
  const checks = {
    nativeWindowsRuntime: [receipt.context, report.context].every(context => context.platform === 'win32' && !!context.electronVersion && !!context.chromeVersion),
    sameVaultAndRuntime: JSON.stringify(receipt.context) === JSON.stringify(report.context),
    orderedWithinFifteenMinutes: start <= began && began <= finished && finished <= observed && observed - start <= 15 * 60_000,
    separatePluginInstances: old.instanceId !== fresh.instanceId && before?.auth.instanceId === old.instanceId && after?.auth.instanceId === old.instanceId,
    pendingConsentAtUnload: pending(receipt.prepared) && !!before && pending(before) && JSON.stringify(receipt.prepared) === JSON.stringify(before),
    cancelledThroughNativeControls: after?.auth.observations.length === 2 && after.auth.observations[0]?.action === 'sign_in' &&
      after.auth.observations[0].outcome === 'cancelled' && after.auth.observations[0].code === 'oauth_cancelled' &&
      after.auth.observations[1]?.action === 'disconnect' && after.auth.observations[1].outcome === 'passed' && after.auth.observations[1].code === null,
    ownedListenerClosed: !!after && !after.auth.waitingForCallback && after.auth.listenersOpened === 1 && after.auth.listenersClosed === 1,
    ownedWorkSettled: !!after && after.pendingTasks === 0 && after.auth.busy === null && !after.auth.connected && !after.auth.selected &&
      !after.auth.modelSelected && after.auth.factoryStarts === 1 && !after.auth.cleanupFailed && after.auth.lastFailure === 'oauth_cancelled' && after.auth.droppedObservations === 0 && receipt.cleanupFailure === null,
    noSignInCheckpoint: [receipt.prepared, before, after, current].every(snapshot => !!snapshot && !snapshot.auth.signInCheckpointWritten),
    noAutomaticRestoreAfterReload: fresh.factoryStarts === 0 && fresh.busy === null && !fresh.connected && !fresh.selected && !fresh.modelSelected &&
      !fresh.cleanupFailed && fresh.lastFailure === null && fresh.observations.length === 0 && fresh.droppedObservations === 0 &&
      !fresh.waitingForCallback && fresh.listenersOpened === 0 && fresh.listenersClosed === 0 && current.pendingTasks === 0,
    zeroInference: [receipt.prepared, before, after, current].every(snapshot => !!snapshot && snapshot.auth.modelRequests === 0),
  };
  return { report, checks, passed: Object.values(checks).every(Boolean),
    evidence: 'Same-renderer pending-consent disable/re-enable receipts. Listener close and tracked cleanup observed; no callback URL or credentials. Does not attest app exit/crash, account switching, pending refresh/HTTP or inference.' };
}
