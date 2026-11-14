import { z } from 'zod';

const count = z.number().int().min(0).max(1024);
const failure = z.string().regex(/^[a-z_]{1,100}$/).nullable();
const context = z.strictObject({ toolVersion: z.literal('0.3.8'), platform: z.enum(['win32', 'linux', 'darwin']),
  nodeVersion: z.string().regex(/^v\d+\.\d+\.\d+$/), electronVersion: z.string().max(40).nullable(), chromeVersion: z.string().max(40).nullable(),
  vaultIdentity: z.string().regex(/^[a-f0-9]{64}$/), learningRoot: z.string().min(1).max(120), exactMarkerVerified: z.literal(true) });
export const nativeIdentitySnapshotSchema = z.strictObject({ instanceId: z.uuid(), registrationCount: count,
  selectedStatus: z.enum(['exchange_pending', 'ready', 'refresh_pending', 'revocation_pending', 'signed_out', 'reauthorization_required']).nullable(),
  selectedRevision: z.number().int().nonnegative().nullable(), hasValidatedIdentity: z.boolean(), accessReady: z.boolean(),
  connected: z.boolean(), visibleModelCount: count, busy: z.boolean(), pendingTasks: count, cleanupFailed: z.boolean(), lastFailure: failure,
  includedUseReviewed: z.boolean(), modelRequests: count, signInSequence: count,
  waitingForCallback: z.boolean(), listenersOpened: count, listenersClosed: count });
export type NativeIdentitySnapshot = z.infer<typeof nativeIdentitySnapshotSchema>;
export const nativeIdentityContextSchema = context;
export const nativeIdentityReportSchema = z.strictObject({ schemaVersion: z.literal(1), kind: z.literal('phase3.native-identity-report'),
  preparedAt: z.iso.datetime(), observedAt: z.iso.datetime(), preparedContext: context, context,
  before: nativeIdentitySnapshotSchema, after: nativeIdentitySnapshotSchema,
  selectedRegistrationUnchanged: z.boolean(), otherRegistrationsUnchanged: z.boolean(), observationsDropped: z.boolean(),
  observations: z.array(z.strictObject({ action: z.enum(['load', 'sign_in', 'connect', 'renew', 'sign_out', 'disconnect', 'select', 'model']),
    outcome: z.enum(['passed', 'cancelled', 'failed']), code: failure })).max(32),
  returningSignIn: z.strictObject({ sequence: count, identityMatched: z.boolean(), registrationReused: z.boolean(), protectedReadBack: z.boolean() }).nullable(),
});

/** Only redacted lifecycle facts. Identity comparisons occur inside the native
 * controller; the helper never receives an email, subject, client ID or token. */
export function evaluateNativeIdentity(raw: unknown) {
  const report = nativeIdentityReportSchema.parse(raw), { before, after, returningSignIn: signIn, observations } = report;
  const start = Date.parse(report.preparedAt), finish = Date.parse(report.observedAt);
  const checks = {
    nativeWindowsRuntime: [report.preparedContext, report.context].every(value => value.platform === 'win32' && !!value.electronVersion && !!value.chromeVersion),
    sameContextAndInstance: JSON.stringify(report.context) === JSON.stringify(report.preparedContext) && before.instanceId === after.instanceId,
    orderedWithinFifteenMinutes: finish >= start && finish - start <= 15 * 60_000,
    savedIdentitySelected: before.hasValidatedIdentity && before.selectedRevision !== null && !before.busy && before.pendingTasks === 0 && !before.cleanupFailed && before.lastFailure === null,
    oneSuccessfulReturningSignIn: !report.observationsDropped && observations.length === 1 && observations[0]?.action === 'sign_in' &&
      observations[0].outcome === 'passed' && observations[0].code === null && after.signInSequence === before.signInSequence + 1,
    validatedIdentityAndReadback: !!signIn && signIn.sequence === after.signInSequence && signIn.identityMatched && signIn.registrationReused && signIn.protectedReadBack,
    selectedRegistrationPreserved: report.selectedRegistrationUnchanged && before.selectedRevision !== null && after.selectedRevision === before.selectedRevision + 2 && after.hasValidatedIdentity,
    otherRegistrationsPreserved: report.otherRegistrationsUnchanged && before.registrationCount === after.registrationCount,
    readyCatalogAfterSignIn: after.connected && after.selectedStatus === 'ready' && after.accessReady && after.visibleModelCount > 0,
    listenerAndWorkSettled: !after.busy && after.pendingTasks === 0 && !after.cleanupFailed && after.lastFailure === null && !after.waitingForCallback &&
      after.listenersOpened === before.listenersOpened + 1 && after.listenersClosed === after.listenersOpened,
    includedUseReviewCleared: !after.includedUseReviewed,
    zeroInference: before.modelRequests === 0 && after.modelRequests === 0,
  };
  return { report, checks, passed: Object.values(checks).every(Boolean),
    evidence: 'One explicit returning sign-in: verified identity/client match and protected read-back. Local labels stay private. Does not attest different-account/workspace switching, concurrent remote grants or inference.' };
}
