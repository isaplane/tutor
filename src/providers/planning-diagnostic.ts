import { planningDiagnosticSchema, planningFailureCodeSchema } from '../core/planning-diagnostic';
import type { PlanningDiagnostic } from '../core/planning-diagnostic';
import { SubscriptionResponseFailure } from './subscription-responses';
import { responseRemoteCode } from './subscription-response-stream';

/** Diagnostics explain a failed attempt; they never confer completion authority. */
export function planningFailureDiagnostic(error: unknown, stage: PlanningDiagnostic['stage']): PlanningDiagnostic {
  const code = planningFailureCodeSchema.safeParse(error instanceof Error ? error.message : '').data ?? 'unknown';
  const diagnostic: PlanningDiagnostic = { version: 'study.planning-diagnostic.v1', stage, code };
  if (error instanceof SubscriptionResponseFailure) {
    const { httpStatus, contentType, receivedBytes, bodyShape } = error.diagnostic;
    const transport = { httpStatus, contentType, receivedBytes, bodyShape,
      remoteCode: responseRemoteCode({ code: error.remoteCode }), ...(error.stream ? { stream: error.stream } : {}) };
    const parsed = planningDiagnosticSchema.safeParse({ ...diagnostic, transport });
    if (parsed.success) return parsed.data;
  }
  return diagnostic;
}
