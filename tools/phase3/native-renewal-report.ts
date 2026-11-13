import { z } from 'zod';
import { nativeAuthReportSchema } from './native-auth-report';

// The existing 0.3.3 acceptance reader stays pinned to its original report.
// This new check consumes the current plugin's metadata-only report shape.
export const nativeRenewalReportSchema = nativeAuthReportSchema.extend({ toolVersion: z.enum(['0.3.4', '0.3.5']) });
type Report = z.infer<typeof nativeRenewalReportSchema>;
const settled = (report: Report) => report.busy === null && !report.cleanupFailed && report.lastFailure === null && report.droppedObservations === 0;
const native = (report: Report) => report.platform === 'win32' && !!report.electronVersion && !!report.chromeVersion;

/** The user explicitly refreshes local status with Load saved sign-ins. Expired
 * access is allowed: renewal uses the protected refresh grant, never model HTTP.
 * A false due flag refuses the checkpoint; no timing override or retry exists. */
export function nativeRenewalStart(raw: unknown) {
  const report = nativeRenewalReportSchema.parse(raw), last = report.observations.at(-1);
  const ready = native(report) && settled(report) && report.registrationCount > 0 && report.selectedStatus === 'ready' &&
    typeof report.accessReady === 'boolean' && report.remoteRevocation !== null && report.refreshDue === true &&
    report.connection === 'disconnected' && report.visibleModelCount === 0 && !report.modelSelected &&
    report.observations.length < 32 && last?.action === 'load' && last.outcome === 'passed' && last.code === null;
  const reason = ready ? null : !native(report) ? 'native_windows_report_required' : !settled(report) ? 'owned_work_not_settled' :
    report.selectedStatus !== 'ready' ? 'ready_selected_sign_in_required' : report.observations.length >= 32 ? 'observation_capacity' :
    report.refreshDue !== true ? 'renewal_not_due' : 'fresh_local_status_required';
  return { report, ready, reason };
}

export function evaluateNativeRenewal(first: unknown, second: unknown) {
  const { report: before, ready } = nativeRenewalStart(first), after = nativeRenewalReportSchema.parse(second);
  const appended = after.observations.slice(before.observations.length);
  const checks = {
    nativeWindowsHost: native(before) && native(after),
    sameInstanceVaultAndRuntime: before.instanceId === after.instanceId && before.toolVersion === after.toolVersion && before.vaultIdentity === after.vaultIdentity &&
      before.learningRoot === after.learningRoot && before.nodeVersion === after.nodeVersion &&
      before.electronVersion === after.electronVersion && before.chromeVersion === after.chromeVersion,
    orderedReports: Date.parse(after.observedAt) > Date.parse(before.observedAt),
    naturallyDueAfterExplicitLoad: ready,
    singleRenewalWithoutSelectionChange: appended.length === 1 && appended[0]?.action === 'renew' &&
      appended[0].outcome === 'passed' && appended[0].code === null && before.registrationCount === after.registrationCount &&
      before.remoteRevocation === after.remoteRevocation &&
      JSON.stringify(before.observations) === JSON.stringify(after.observations.slice(0, before.observations.length)),
    readyAccessAndCatalog: after.selectedStatus === 'ready' && after.accessReady === true && after.refreshDue === false &&
      after.connection === 'connected' && after.visibleModelCount > 0 && !after.modelSelected,
    ownedWorkSettled: settled(before) && settled(after),
    zeroInference: true, // Both strict reports require zero model requests and blocked inference.
  };
  return { before, after, checks, passed: Object.values(checks).every(Boolean),
    evidence: 'Same-instance reports with an unchanged observation prefix and one successful native Renew action. The pinned refresh path requires token rotation and protected replacement before catalog access. Reports omit identity/token values and do not establish a newly issued ID token, account switching, another process, pending-work unload or inference.' };
}
