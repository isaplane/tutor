import { z } from 'zod';

const code = z.string().regex(/^[a-z_]{1,100}$/).nullable();
const status = z.enum(['exchange_pending', 'ready', 'refresh_pending', 'revocation_pending', 'signed_out', 'reauthorization_required']);
export const nativeAuthReportSchema = z.strictObject({ schemaVersion: z.literal(1), kind: z.literal('phase3.native-subscription-auth'),
  observedAt: z.iso.datetime(), toolVersion: z.literal('0.3.3'), platform: z.enum(['win32', 'linux', 'darwin']),
  instanceId: z.string().uuid(), vaultIdentity: z.string().regex(/^[a-f0-9]{64}$/), learningRoot: z.string().min(1).max(120),
  nodeVersion: z.string().regex(/^v\d+\.\d+\.\d+$/), electronVersion: z.string().max(40).nullable(), chromeVersion: z.string().max(40).nullable(),
  exactMarkerVerified: z.literal(true), connection: z.enum(['connected', 'disconnected']),
  busy: z.enum(['load', 'sign_in', 'connect', 'renew', 'sign_out', 'disconnect']).nullable(),
  registrationCount: z.number().int().min(0).max(256), selectedStatus: status.nullable(),
  accessReady: z.boolean().nullable(), refreshDue: z.boolean().nullable(),
  remoteRevocation: z.enum(['not_attempted', 'confirmed', 'unconfirmed']).nullable(),
  visibleModelCount: z.number().int().min(0).max(256), modelSelected: z.boolean(), cleanupFailed: z.boolean(), lastFailure: code,
  observations: z.array(z.strictObject({ action: z.enum(['load', 'sign_in', 'connect', 'renew', 'sign_out', 'disconnect', 'select', 'model']),
    outcome: z.enum(['passed', 'cancelled', 'failed']), code })).max(32), droppedObservations: z.number().int().nonnegative(),
  modelRequests: z.literal(0), inference: z.literal('blocked'), evidence: z.string().max(512),
});
export function evaluateNativeAuth(first: unknown, second: unknown) {
  const before = nativeAuthReportSchema.parse(first), after = nativeAuthReportSchema.parse(second);
  const sequence = (report: typeof before, required: { action: string; outcome: string }[]) => {
    let position = 0;
    for (const observed of report.observations) if (observed.action === required[position]?.action && observed.outcome === required[position]?.outcome) position++;
    return position === required.length;
  };
  const checks = {
    nativeWindowsHost: [before, after].every(report => report.platform === 'win32' && !!report.electronVersion && !!report.chromeVersion),
    orderedReports: Date.parse(after.observedAt) > Date.parse(before.observedAt),
    separateInstancesSameVault: before.instanceId !== after.instanceId && before.vaultIdentity === after.vaultIdentity && before.learningRoot === after.learningRoot,
    cancelledThenConnected: sequence(before, [{ action: 'sign_in', outcome: 'cancelled' }, { action: 'disconnect', outcome: 'passed' },
      { action: 'sign_in', outcome: 'passed' }, { action: 'model', outcome: 'passed' }, { action: 'disconnect', outcome: 'passed' }]),
    disconnectedReadySession: before.connection === 'disconnected' && before.selectedStatus === 'ready' && !before.modelSelected,
    explicitRestoreConnectSignOut: sequence(after, [{ action: 'load', outcome: 'passed' }, { action: 'select', outcome: 'passed' },
      { action: 'connect', outcome: 'passed' }, { action: 'model', outcome: 'passed' }, { action: 'sign_out', outcome: 'passed' }]),
    selectedTokensCleared: after.selectedStatus === 'signed_out' && after.accessReady === false && after.connection === 'disconnected',
    revocationConfirmed: after.remoteRevocation === 'confirmed',
    ownedWorkSettled: [before, after].every(report => !report.busy && !report.cleanupFailed && report.droppedObservations === 0 && report.lastFailure === null &&
      report.observations.every(row => row.outcome !== 'failed')),
    zeroInference: true,
  };
  return { before, after, checks, passed: Object.values(checks).every(Boolean),
    evidence: 'Two owner-copied plugin-instance reports. Reload and selection of the same registration are owner-observed; redacted reports do not establish identity continuity, actual renewal, multiple processes or inference.' };
}
