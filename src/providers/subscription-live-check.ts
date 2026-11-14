import { z } from 'zod';
import { setTimeout, clearTimeout } from 'node:timers';
import { idSchema } from '../core/schemas';
import { SubscriptionLessonFailure } from '../core/subscription-lesson';
import type { SubscriptionLessonProvider } from '../core/subscription-lesson';
import type { PreparedSubscriptionRequest } from '../core/subscription-request';
import { validateSubscriptionRequest } from '../core/subscription-request';
import { SUBSCRIPTION_RESPONSES_ENDPOINT, RESPONSE_CONTENT_TYPES } from './subscription-responses';
import type { SubscriptionInferencePolicy, SubscriptionResponseReceipt } from './subscription-responses';
import { emptyStreamDiagnostic, streamDiagnosticSchema } from './subscription-stream-diagnostic';

export const LIVE_CHECK_WINDOW_MS = 15 * 60_000;
export interface LiveCheckSelection { registration: string; model: string; ready: boolean; reviewed: boolean }
function fail(code = 'subscription_live_check_required'): never { throw new SubscriptionLessonFailure(code); }
const codeSchema = z.string().regex(/^[a-z_]{1,100}$/).nullable();
const requestSchema = z.strictObject({ number: z.number().int().min(1).max(2), requestBytes: z.number().int().min(1).max(16384),
  durableBeforeHttp: z.boolean(), deltaObserved: z.boolean(), cancellationTriggered: z.boolean(), settled: z.boolean(),
  contentType: z.enum(RESPONSE_CONTENT_TYPES).nullable().optional(), // Absent in archived 0.3.10 reports.
  stream: streamDiagnosticSchema.optional(), // Absent in archived 0.3.10/0.3.11 reports.
  httpStatus: z.number().int().min(100).max(599).nullable(), receivedBytes: z.number().int().nonnegative().max(2 ** 24),
  completed: z.boolean(), code: codeSchema, remoteCode: codeSchema });
export const liveCheckContextSchema = z.strictObject({ toolVersion: z.enum(['0.3.10', '0.3.11', '0.3.12', '0.3.13', '0.3.14', '0.3.15']),
  platform: z.enum(['win32', 'linux', 'darwin']), nodeVersion: z.string().regex(/^v\d+\.\d+\.\d+$/),
  electronVersion: z.string().max(40).nullable(), chromeVersion: z.string().max(40).nullable(),
  vaultIdentity: z.string().regex(/^[a-f0-9]{64}$/), learningRoot: z.string().min(1).max(120), exactMarkerVerified: z.literal(true) });
export const liveLessonAuditSchema = z.strictObject({ attempts: z.number().int().min(0).max(8),
  exactRequestsAndSnapshots: z.boolean(), committedEvidence: z.boolean(), boundedContext: z.boolean(),
  firstReplyInserted: z.boolean(), secondCancelled: z.boolean(), noCancelledReply: z.boolean(),
  firstCancelled: z.boolean().optional() }); // Only the cancellation-only audit adds this field.
export const nativeLiveReportSchema = z.strictObject({ schemaVersion: z.literal(1), kind: z.enum(['phase3.native-live-report', 'phase3.native-cancellation-report']),
  preparedAt: z.iso.datetime(), observedAt: z.iso.datetime(), preparedContext: liveCheckContextSchema, context: liveCheckContextSchema,
  lessonId: idSchema, closed: z.literal(true), requests: z.array(requestSchema).max(2),
  requestLimit: z.union([z.literal(1), z.literal(2)]).optional(),
  modelRequests: z.number().int().nonnegative().max(1024), disconnected: z.boolean(), cleanupFailed: z.boolean(),
  workSettled: z.boolean(), recoveryRefusedResend: z.boolean(), recoveryPreservedAuthoredText: z.boolean(),
  recoverySentNothing: z.boolean(), audit: liveLessonAuditSchema }).superRefine((report, context) => {
  const cancellation = report.kind === 'phase3.native-cancellation-report';
  const latest = report.context.toolVersion === '0.3.15' || report.preparedContext.toolVersion === '0.3.15';
  if (cancellation !== latest || (cancellation && (report.context.toolVersion !== '0.3.15' ||
    report.preparedContext.toolVersion !== '0.3.15' || report.audit.firstCancelled === undefined)) ||
    (!cancellation && report.audit.firstCancelled !== undefined))
    context.addIssue({ code: 'custom', message: 'Cancellation check kind, versions and audit must agree' });
  const metadataCountsRequired = latest || report.context.toolVersion === '0.3.14' || report.preparedContext.toolVersion === '0.3.14';
  const fingerprintRequired = metadataCountsRequired || report.context.toolVersion === '0.3.13' || report.preparedContext.toolVersion === '0.3.13';
  const current = fingerprintRequired || report.context.toolVersion === '0.3.12' || report.preparedContext.toolVersion === '0.3.12';
  if (current && (report.requestLimit !== 1 || report.requests.length > 1))
    context.addIssue({ code: 'custom', path: ['requestLimit'], message: 'Single diagnostic request required' });
  if (current || report.context.toolVersion === '0.3.11' || report.preparedContext.toolVersion === '0.3.11') {
    for (const [index, request] of report.requests.entries()) {
      if (request.contentType === undefined || (request.httpStatus !== null && request.contentType === null))
        context.addIssue({ code: 'custom', path: ['requests', index, 'contentType'], message: 'Response header category required' });
      if (current && !request.stream)
        context.addIssue({ code: 'custom', path: ['requests', index, 'stream'], message: 'Stream diagnostic required' });
      if (fingerprintRequired && request.stream?.rejectedEventTypeSha256 === undefined)
        context.addIssue({ code: 'custom', path: ['requests', index, 'stream', 'rejectedEventTypeSha256'], message: 'Event fingerprint field required' });
      if (metadataCountsRequired && (request.stream?.metadataEventsSeen === undefined || request.stream.metadataEventsAccepted === undefined))
        context.addIssue({ code: 'custom', path: ['requests', index, 'stream'], message: 'Metadata event counts required' });
    }
  }
});
export type NativeLiveReport = z.infer<typeof nativeLiveReportSchema>;

/** A one-instance, one-lesson acceptance permit, not a production enable flag.
 * The native HTTPS wrapper admits only the exact request currently owned by the
 * lesson wrapper, after its durable checkpoint is verified. Nothing is persisted. */
export class SubscriptionLiveCheck implements SubscriptionInferencePolicy {
  #lesson: string | undefined;
  #selection: LiveCheckSelection | undefined;
  #preparedAt: number | undefined;
  #lastTime = 0;
  #closed = false;
  #cancelNext = false;
  #pending: { body: string; used: boolean; row: z.infer<typeof requestSchema> } | undefined;
  #requests: z.infer<typeof requestSchema>[] = [];
  #runs = new Set<AbortController>();
  #timer: ReturnType<typeof setTimeout> | undefined;
  constructor(private selection: () => LiveCheckSelection, private clock: () => number = Date.now,
    private nativeWindows: () => boolean = () => process.platform === 'win32' && !!process.versions.electron,
    readonly requestLimit: 1 | 2 = 2, readonly cancellationOnly = false) {}
  get lessonId(): string | undefined { return this.#lesson; }
  get prepared(): boolean { return this.#preparedAt !== undefined; }
  get active(): boolean { try { this.assertReady(); return true; } catch { return false; } }
  get requests(): number { return this.#requests.length; }
  prepare(lesson: string): void {
    if (this.prepared || !this.nativeWindows() || (this.cancellationOnly && this.requestLimit !== 1)) fail('subscription_live_check_preparation_refused');
    const selected = this.selection(), now = this.clock();
    if (!idSchema.safeParse(lesson).success || !selected.registration || !selected.model || !selected.ready || !selected.reviewed || !Number.isSafeInteger(now))
      fail('subscription_live_check_selection_required');
    this.#lesson = lesson; this.#selection = { ...selected }; this.#preparedAt = this.#lastTime = now;
    this.#cancelNext = this.cancellationOnly; // The new check cannot spend a request on repeating the accepted reply test.
    this.#timer = setTimeout(() => this.close(), LIVE_CHECK_WINDOW_MS); this.#timer.unref();
  }
  private stop(except?: AbortController): void {
    if (this.prepared) this.#closed = true;
    clearTimeout(this.#timer); this.#timer = undefined;
    for (const controller of this.#runs) if (controller !== except) controller.abort();
  }
  close(): void { this.stop(); }
  assertReady(): void {
    if (this.#preparedAt === undefined || this.#closed) fail();
    const now = this.clock(), selected = this.selection();
    if (!Number.isSafeInteger(now) || now < this.#lastTime || now - this.#preparedAt > LIVE_CHECK_WINDOW_MS ||
      !this.nativeWindows() || !selected.ready || !selected.reviewed || selected.registration !== this.#selection!.registration || selected.model !== this.#selection!.model) {
      this.close(); fail('subscription_live_check_expired_or_changed');
    }
    this.#lastTime = now;
  }
  private assertLesson(id: string): void { this.assertReady(); if (id !== this.#lesson) fail('subscription_live_check_lesson_refused'); }
  cancelNextResponse(id: string): void {
    this.assertLesson(id);
    if (this.requestLimit === 1) fail('subscription_live_check_diagnostic_only');
    if (this.#pending || this.#requests.length !== 1 || !this.#requests[0]?.completed || this.#cancelNext)
      fail('subscription_live_check_first_reply_required');
    this.#cancelNext = true;
  }
  /** Called only with transport-owned redacted fields; no body, bearer or IDs. */
  observe(receipt: SubscriptionResponseReceipt): void {
    const row = this.#pending?.row;
    if (row && this.#pending?.used) Object.assign(row, receipt, { settled: true });
  }
  fetch(fetcher: typeof fetch): typeof fetch {
    return async (url, init) => {
      this.assertReady();
      const pending = this.#pending;
      if (!pending || pending.used || !pending.row.durableBeforeHttp || this.#requests.length >= this.requestLimit || url !== SUBSCRIPTION_RESPONSES_ENDPOINT ||
        init?.method !== 'POST' || init.body !== pending.body || !init.signal || init.signal.aborted) fail('subscription_live_check_request_refused');
      pending.used = true; this.#requests.push(pending.row);
      return fetcher(url, init);
    };
  }
  wrap(provider: SubscriptionLessonProvider,
    durable: (id: string, request: PreparedSubscriptionRequest) => Promise<void>, cancel: (id: string) => void): SubscriptionLessonProvider {
    return {
      identity: id => { this.assertLesson(id); return provider.identity(id); },
      open: (id, identity, signal) => {
        this.assertLesson(id);
        if (this.#requests.length >= this.requestLimit) fail('subscription_live_check_request_limit');
        if (this.#requests.length === 1 && !this.#cancelNext) fail('subscription_live_check_cancel_step_required');
        const controller = new AbortController(), abort = () => controller.abort();
        signal.addEventListener('abort', abort, { once: true }); if (signal.aborted) abort();
        this.#runs.add(controller);
        const release = () => { controller.abort(); this.#runs.delete(controller); signal.removeEventListener('abort', abort); };
        let run: ReturnType<SubscriptionLessonProvider['open']>;
        try { run = provider.open(id, identity, controller.signal); } catch (error) { release(); throw error; }
        return { signal: run.signal, close: () => { try { run.close(); } finally { release(); } }, assertActive: () => { this.assertLesson(id); run.assertActive(); },
          respond: async (supplied, onDelta) => {
            this.assertLesson(id);
            if (this.#pending) fail('subscription_live_check_request_in_progress');
            const request = validateSubscriptionRequest(supplied);
            const input = JSON.parse(JSON.parse(request.body).input[0].content) as { definitions: unknown[]; excerpts: unknown[]; recent: unknown[] };
            if (!Array.isArray(input.definitions) || input.definitions.length || !Array.isArray(input.excerpts) || input.excerpts.length ||
              !Array.isArray(input.recent) || input.recent.length !== this.#requests.length || request.model !== this.#selection!.model)
              fail('subscription_live_check_context_refused');
            const cancelling = this.#cancelNext;
            const pending = { body: request.body, used: false, row: { number: this.#requests.length + 1, requestBytes: request.requestBytes,
              durableBeforeHttp: false, deltaObserved: false, cancellationTriggered: false, settled: false,
              httpStatus: null, contentType: null, receivedBytes: 0, completed: false, code: null, remoteCode: null,
              stream: emptyStreamDiagnostic() } as z.infer<typeof requestSchema> };
            this.#pending = pending;
            try {
              await durable(id, request); this.assertLesson(id); run.assertActive(); pending.row.durableBeforeHttp = true;
              return await run.respond(request, async (delta, owned) => {
                await onDelta(delta, owned);
                if (delta) pending.row.deltaObserved = true;
                if (delta && cancelling && !pending.row.cancellationTriggered) {
                  pending.row.cancellationTriggered = true; cancel(id);
                }
              });
            } catch (error) { this.stop(controller); throw error; }
            finally { if (this.#pending === pending) this.#pending = undefined; }
          } };
      },
    };
  }
  receipt() {
    if (this.#preparedAt === undefined || !this.#lesson || this.#pending) fail('subscription_live_check_unsettled');
    return { preparedAt: new Date(this.#preparedAt).toISOString(), lessonId: this.#lesson,
      closed: this.#closed, requestLimit: this.requestLimit, requests: this.#requests.map(row => structuredClone(row)) };
  }
}

export function evaluateNativeLive(raw: unknown) {
  const report = nativeLiveReportSchema.parse(raw), [first, second] = report.requests;
  const start = Date.parse(report.preparedAt), finish = Date.parse(report.observedAt);
  if (report.kind === 'phase3.native-cancellation-report') {
    const checks = {
      nativeWindowsRuntime: [report.context, report.preparedContext].every(c => c.platform === 'win32' && !!c.electronVersion && !!c.chromeVersion),
      sameContext: JSON.stringify(report.context) === JSON.stringify(report.preparedContext),
      boundedWindow: finish >= start && finish - start <= LIVE_CHECK_WINDOW_MS,
      singleBoundRequest: report.requestLimit === 1 && report.modelRequests === 1 && report.requests.length === 1 &&
        first?.number === 1 && first.durableBeforeHttp && first.settled,
      cancelledOnFirstText: !!first && first.httpStatus === 200 && first.deltaObserved && first.cancellationTriggered &&
        !first.completed && first.code === 'subscription_cancelled' && first.remoteCode === null &&
        first.stream?.lastAcceptedEvent === 'response.output_text.delta' && first.stream.rejectedEvent === null,
      exactDurableRequest: report.audit.attempts === 1 && report.audit.exactRequestsAndSnapshots && report.audit.committedEvidence && report.audit.boundedContext,
      noInsertedReply: report.audit.firstCancelled === true && !report.audit.firstReplyInserted && !report.audit.secondCancelled && report.audit.noCancelledReply,
      offlineRecovery: report.recoveryRefusedResend && report.recoveryPreservedAuthoredText && report.recoverySentNothing,
      stoppedAndSettled: report.closed && report.disconnected && !report.cleanupFailed && report.workSettled,
    };
    return { report, checks, passed: Object.values(checks).every(Boolean),
      evidence: 'One fresh request cancelled locally on its first text, no reply inserted, and fresh-service recovery without resend. Separate from accepted first-reply compatibility; does not attest remote stopping/refunds, two-turn continuity or general live readiness.' };
  }
  const checks = {
    nativeWindowsRuntime: [report.context, report.preparedContext].every(c => c.platform === 'win32' && !!c.electronVersion && !!c.chromeVersion),
    sameContext: JSON.stringify(report.context) === JSON.stringify(report.preparedContext),
    boundedWindow: finish >= start && finish - start <= LIVE_CHECK_WINDOW_MS,
    twoBoundRequests: report.modelRequests === 2 && report.requests.length === 2 && first?.number === 1 && second?.number === 2 &&
      report.requests.every(r => r.durableBeforeHttp && r.settled),
    firstCompleted: !!first && first.httpStatus === 200 && first.completed && first.deltaObserved && !first.cancellationTriggered && first.code === null && first.remoteCode === null,
    secondCancelled: !!second && second.httpStatus === 200 && !second.completed && second.deltaObserved && second.cancellationTriggered && second.code === 'subscription_cancelled',
    exactDurableRequests: report.audit.attempts === 2 && report.audit.exactRequestsAndSnapshots && report.audit.committedEvidence && report.audit.boundedContext,
    validatedEditorReply: report.audit.firstReplyInserted && report.audit.noCancelledReply && report.audit.secondCancelled,
    offlineRecovery: report.recoveryRefusedResend && report.recoveryPreservedAuthoredText && report.recoverySentNothing,
    stoppedAndSettled: report.closed && report.disconnected && !report.cleanupFailed && report.workSettled,
  };
  return { report, checks, passed: Object.values(checks).every(Boolean),
    evidence: 'Two explicit requests for one lesson: completed reply, cancellation on first text and fresh-service recovery without resend. Does not attest remote cancellation timing, process crashes, different accounts or general live readiness.' };
}
