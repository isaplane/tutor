import { validateSubscriptionRequest } from '../core/subscription-request';
import type { PreparedSubscriptionRequest } from '../core/subscription-request';
import { validateAssessmentRequest } from '../core/assessment-request';
import type { PreparedAssessmentRequest } from '../core/assessment-request';
import type { Snapshot } from '../core/schemas';
import type { AssessmentTarget } from '../core/assessment-proposal';
import { AssessmentResponseStream } from './assessment-response-stream';
import { PlanningResponseStream } from './planning-response-stream';
import { validatePlanningRequest } from '../core/planning-request';
import type { PreparedPlanningRequest } from '../core/planning-request';
import type { PlanningContext } from '../core/planning-context';
import type { SubscriptionTextResponseStream } from './subscription-response-stream';
import { SubscriptionResponseStream, SubscriptionSseDecoder, SubscriptionStreamFailure,
  SUBSCRIPTION_RESPONSE_LIMITS, responseRemoteCode } from './subscription-response-stream';
import type { StreamDiagnostic } from './subscription-stream-diagnostic';
import { PLANNING_RESPONSE_LIMITS } from './planning-response-limits';

export const SUBSCRIPTION_RESPONSES_ENDPOINT = 'https://api.openai.com/v1/responses';
export const RESPONSE_CONTENT_TYPES = ['event_stream', 'json', 'html', 'other', 'missing'] as const;
type ResponseContentType = typeof RESPONSE_CONTENT_TYPES[number];
function contentTypeCategory(value: string | null): ResponseContentType {
  if (value === null) return 'missing';
  const media = value.split(';')[0]!.trim().toLowerCase();
  if (media === 'text/event-stream') return 'event_stream';
  if (media === 'application/json' || /^application\/[a-z0-9!#$&^_.+-]+\+json$/.test(media)) return 'json';
  if (media === 'text/html' || media === 'application/xhtml+xml') return 'html';
  return 'other';
}
export interface SubscriptionInferencePolicy { assertReady(): void }
/** Unconfigured clients remain closed. The accepted native integration must
 * supply admission; fixture policies do not attest live readiness. */
export const BLOCKED_SUBSCRIPTION_INFERENCE: SubscriptionInferencePolicy = Object.freeze({
  assertReady(): never { throw new SubscriptionStreamFailure('subscription_inference_blocked'); },
});
export interface SubscriptionResponseDiagnostic {
  httpStatus: number | null;
  contentType: ResponseContentType | null;
  requestId: string | null;
  responseId: string | null;
  receivedBytes: number;
  bodyShape: 'stream' | 'error' | 'detail' | 'other' | 'non_json' | null;
}
export interface SubscriptionResponseReceipt {
  httpStatus: number | null; receivedBytes: number; completed: boolean;
  contentType: ResponseContentType | null;
  code: string | null; remoteCode: string | null;
  stream: StreamDiagnostic;
}
export class SubscriptionResponseFailure extends Error {
  #draft: string;
  readonly diagnostic: Readonly<SubscriptionResponseDiagnostic>;
  readonly stream: Readonly<StreamDiagnostic> | undefined;
  constructor(readonly code: string, diagnostic: SubscriptionResponseDiagnostic, draft: string, readonly remoteCode: string | null = null,
    stream?: StreamDiagnostic) {
    super(code); this.#draft = draft; this.diagnostic = Object.freeze({ ...diagnostic });
    this.stream = stream && Object.freeze({ ...stream });
  }
  /** Explicit local draft recovery only; JSON/error logging never includes it. */
  get draft(): string { return this.#draft; }
}
interface Timeouts { headerMs: number; idleMs: number; totalMs: number }
const emptyDiagnostic = (): SubscriptionResponseDiagnostic => ({ httpStatus: null, contentType: null, requestId: null, responseId: null, receivedBytes: 0, bodyShape: null });

/** One explicit request to the pinned OAuth Responses endpoint, with no retry,
 * redirect, API-key fallback, remote continuation, tool dispatcher or file access. */
export class SubscriptionResponseClient {
  #fetch: typeof fetch;
  #policy: SubscriptionInferencePolicy;
  #timeouts: Timeouts;
  #busy = false;
  #requests = 0;
  #cleanupFailed = false;
  constructor(fetcher: typeof fetch = fetch, policy: SubscriptionInferencePolicy = BLOCKED_SUBSCRIPTION_INFERENCE,
    timeouts: Timeouts = SUBSCRIPTION_RESPONSE_LIMITS, private observe: (receipt: SubscriptionResponseReceipt) => void = () => {},
    private assessmentPolicy: SubscriptionInferencePolicy = BLOCKED_SUBSCRIPTION_INFERENCE,
    private planningPolicy: SubscriptionInferencePolicy = BLOCKED_SUBSCRIPTION_INFERENCE) {
    for (const name of ['headerMs', 'idleMs', 'totalMs'] as const) {
      if (!Number.isInteger(timeouts[name]) || timeouts[name] < 1 || timeouts[name] > SUBSCRIPTION_RESPONSE_LIMITS[name]) throw new Error('subscription_http_options_refused');
    }
    this.#fetch = fetcher; this.#policy = policy; this.#timeouts = { ...timeouts };
  }
  assertReady(): void {
    try { this.#policy.assertReady(); }
    catch { throw new SubscriptionResponseFailure('subscription_inference_blocked', emptyDiagnostic(), ''); }
  }
  assertAssessmentReady(): void {
    try { this.assessmentPolicy.assertReady(); }
    catch { throw new SubscriptionResponseFailure('subscription_inference_blocked', emptyDiagnostic(), ''); }
  }
  assertPlanningReady(): void {
    try { this.planningPolicy.assertReady(); }
    catch { throw new SubscriptionResponseFailure('subscription_inference_blocked', emptyDiagnostic(), ''); }
  }
  get requestCount(): number { return this.#requests; }
  async respond(prepared: PreparedSubscriptionRequest, accessToken: string, signal: AbortSignal,
    onDelta: (text: string, signal: AbortSignal) => void | Promise<void> = () => {}) {
    this.assertReady();
    const diagnostic = emptyDiagnostic();
    let request: PreparedSubscriptionRequest;
    try { request = validateSubscriptionRequest(prepared); }
    catch { throw new SubscriptionResponseFailure('subscription_request_refused', diagnostic, ''); }
    return this.exchange(request, new SubscriptionResponseStream(request.model), accessToken, signal, onDelta, () => this.assertReady());
  }
  /** Separate explicit assessment admission. Teaching configuration never enables
   * this purpose. No arbitrary prompt/stream validator is accepted by callers. */
  async assess(operationId: string, prepared: PreparedAssessmentRequest, snapshot: Snapshot, target: AssessmentTarget,
    accessToken: string, signal: AbortSignal, onDelta: (text: string, signal: AbortSignal) => void | Promise<void> = () => {}) {
    this.assertAssessmentReady();
    let request: PreparedAssessmentRequest, stream: AssessmentResponseStream;
    try { request = validateAssessmentRequest(prepared, snapshot, target); stream = new AssessmentResponseStream(operationId, request, snapshot, target); }
    catch { throw new SubscriptionResponseFailure('subscription_request_refused', emptyDiagnostic(), ''); }
    const result = await this.exchange(request, stream, accessToken, signal, onDelta, () => this.assertAssessmentReady(), true);
    if (signal.aborted) throw new SubscriptionResponseFailure('subscription_cancelled', result.diagnostic, result.text, null, result.stream);
    return { ...result, completion: stream.completion };
  }
  async plan(operationId: string, prepared: PreparedPlanningRequest, context: PlanningContext,
    accessToken: string, signal: AbortSignal, onDelta: (text: string, signal: AbortSignal) => void | Promise<void> = () => {}) {
    this.assertPlanningReady();
    let request: PreparedPlanningRequest, stream: PlanningResponseStream;
    try { request = validatePlanningRequest(prepared, context); stream = new PlanningResponseStream(operationId, request, context); }
    catch { throw new SubscriptionResponseFailure('subscription_request_refused', emptyDiagnostic(), ''); }
    const result = await this.exchange(request, stream, accessToken, signal, onDelta, () => this.assertPlanningReady(), true, 'planning');
    if (signal.aborted) throw new SubscriptionResponseFailure('subscription_cancelled', result.diagnostic, result.text, null, result.stream);
    return { ...result, completion: stream.completion };
  }
  private async exchange<Output extends object>(request: { body: string; requestHash: string }, stream: SubscriptionTextResponseStream<Output>,
    accessToken: string, signal: AbortSignal, onDelta: (text: string, signal: AbortSignal) => void | Promise<void>,
    ready: () => void, awaitCleanup = false, purpose: 'standard' | 'planning' = 'standard') {
    const diagnostic = emptyDiagnostic();
    if (this.#cleanupFailed) throw new SubscriptionResponseFailure('subscription_cleanup_failed', diagnostic, '');
    if (this.#busy) throw new SubscriptionResponseFailure('subscription_request_in_progress', diagnostic, '');
    if (process.env.NODE_TLS_REJECT_UNAUTHORIZED === '0') throw new SubscriptionResponseFailure('subscription_tls_required', diagnostic, '');
    if (typeof accessToken !== 'string' || !/^[^\s\x00-\x1f\x7f]{1,32768}$/.test(accessToken)) throw new SubscriptionResponseFailure('subscription_credential_refused', diagnostic, '');
    if (signal.aborted) throw new SubscriptionResponseFailure('subscription_cancelled', diagnostic, '');
    this.#busy = true;
    const controller = new AbortController(), decoder = new SubscriptionSseDecoder(purpose);
    const limits = purpose === 'planning' ? PLANNING_RESPONSE_LIMITS : SUBSCRIPTION_RESPONSE_LIMITS;
    let sent = false, completed = false, code: string | null = null, remoteCode: string | null = null;
    let failure = 'subscription_cancelled', reader: ReadableStreamDefaultReader<Uint8Array> | undefined;
    let responseBody: ReadableStream<Uint8Array> | null | undefined;
    const stop = (code: string) => { if (!controller.signal.aborted) { failure = code; controller.abort(); } };
    const cancel = () => stop('subscription_cancelled');
    const stopped = new Promise<never>((_, reject) => {
      controller.signal.addEventListener('abort', () => reject(new SubscriptionStreamFailure(failure)), { once: true });
    });
    // A timeout can also occur between awaited operations (e.g. a draft writer).
    void stopped.catch(() => {});
    signal.addEventListener('abort', cancel, { once: true });
    const overall = setTimeout(() => stop('subscription_http_timeout'), this.#timeouts.totalMs);
    let idle = setTimeout(() => stop('subscription_http_timeout'), this.#timeouts.headerMs);
    const active = () => { if (controller.signal.aborted) throw new SubscriptionStreamFailure(failure); };
    const resetIdle = () => { clearTimeout(idle); idle = setTimeout(() => stop('subscription_http_timeout'), this.#timeouts.idleMs); };
    const read = async () => {
      const part = await Promise.race([reader!.read(), stopped]); active();
      if (!part.done) { diagnostic.receivedBytes += part.value.byteLength; resetIdle(); }
      return part;
    };
    const accept = async (event: unknown) => {
      active(); const delta = stream.accept(event); diagnostic.responseId = stream.responseId ?? null;
      if (delta !== undefined) {
        try { await Promise.race([Promise.resolve().then(() => { active(); return onDelta(delta, controller.signal); }), stopped]); }
        catch { active(); throw new SubscriptionStreamFailure('subscription_draft_write_failed'); }
      }
      active();
    };
    try {
      if (signal.aborted) cancel(); active();
      // Recheck the policy at the actual send boundary. It never supplies a
      // different account, model or billing route if the current one refuses.
      ready();
      this.#requests++;
      sent = true;
      const response = await Promise.race([this.#fetch(SUBSCRIPTION_RESPONSES_ENDPOINT, {
        method: 'POST', headers: { authorization: `Bearer ${accessToken}`, 'content-type': 'application/json', accept: 'text/event-stream' },
        body: request.body, signal: controller.signal, redirect: 'error', credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer',
      }).then(value => { if (controller.signal.aborted) void value.body?.cancel().catch(() => {}); return value; }), stopped]);
      responseBody = response.body; active(); diagnostic.httpStatus = response.status;
      diagnostic.contentType = contentTypeCategory(response.headers.get('content-type'));
      const requestId = response.headers.get('x-request-id');
      diagnostic.requestId = requestId && /^[A-Za-z0-9_-]{1,128}$/.test(requestId) ? requestId : null;
      if (response.redirected || (response.url && response.url !== SUBSCRIPTION_RESPONSES_ENDPOINT)) throw new SubscriptionStreamFailure('subscription_http_redirect_refused');
      const cap = response.status === 200 ? limits.streamBytes : SUBSCRIPTION_RESPONSE_LIMITS.errorBytes;
      const declared = response.headers.get('content-length');
      if (declared !== null && (!/^\d+$/.test(declared) || !Number.isSafeInteger(Number(declared)) || Number(declared) > cap))
        throw new SubscriptionStreamFailure('subscription_http_response_bounds');
      // Like the official SDK, stream:true selects SSE decoding independently of
      // Content-Type. The header category is diagnostic only. JSON/HTML bodies
      // cannot bypass strict framing, identity, completion or tutor validation.
      if (response.status === 200) stream.assertModelHeaders(Object.fromEntries(response.headers));
      reader = response.body?.getReader(); resetIdle();
      if (!reader) throw new SubscriptionStreamFailure('subscription_http_empty');
      if (response.status !== 200) {
        const chunks: Uint8Array[] = [];
        try {
          while (true) {
            const part = await read(); if (part.done) break;
            if (diagnostic.receivedBytes > cap) { part.value.fill(0); throw new SubscriptionStreamFailure('subscription_http_response_bounds'); }
            chunks.push(part.value);
          }
          const data = Buffer.concat(chunks);
          try {
            let raw: unknown;
            try { raw = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(data)); }
            catch { diagnostic.bodyShape = 'non_json'; }
            const object = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw as Record<string, unknown> : undefined;
            if (diagnostic.bodyShape !== 'non_json') diagnostic.bodyShape = object && 'error' in object ? 'error' : object && 'detail' in object ? 'detail' : 'other';
            throw new SubscriptionStreamFailure('subscription_http_rejected', responseRemoteCode(object?.error));
          } finally { data.fill(0); }
        } finally { for (const chunk of chunks) chunk.fill(0); }
      }
      diagnostic.bodyShape = 'stream';
      while (!stream.complete) {
        const part = await read();
        if (diagnostic.receivedBytes > cap) { if (!part.done) part.value.fill(0); throw new SubscriptionStreamFailure('subscription_http_response_bounds'); }
        if (part.done) {
          for (const event of decoder.push(new Uint8Array(), true)) { await accept(event); if (stream.complete) break; }
          if (!stream.complete) throw new SubscriptionStreamFailure('subscription_stream_interrupted');
        } else {
          try { for (const event of decoder.push(part.value)) { await accept(event); if (stream.complete) break; } }
          finally { part.value.fill(0); }
        }
      }
      active();
      completed = true;
      return { requestHash: request.requestHash, text: stream.draft, output: stream.output!, diagnostic: Object.freeze({ ...diagnostic }),
        stream: Object.freeze(stream.diagnostic) };
    } catch (error) {
      code = controller.signal.aborted ? failure : error instanceof SubscriptionStreamFailure || error instanceof SubscriptionResponseFailure ? error.code : 'subscription_http_failed';
      remoteCode = error instanceof SubscriptionStreamFailure ? error.remoteCode : null;
      diagnostic.responseId = stream.responseId ?? null;
      throw new SubscriptionResponseFailure(code, diagnostic, stream.draft, remoteCode, stream.diagnostic);
    } finally {
      clearTimeout(overall); clearTimeout(idle); signal.removeEventListener('abort', cancel);
      if (!awaitCleanup) controller.abort();
      const cleanup = reader ? reader.cancel() : responseBody?.cancel();
      if (awaitCleanup && cleanup) {
        let timer: ReturnType<typeof setTimeout> | undefined;
        try { await Promise.race([cleanup, new Promise<never>((_, reject) => {
          timer = setTimeout(() => reject(new Error('subscription_cleanup_failed')), 2000);
        })]); }
        catch { this.#cleanupFailed = true; completed = false; code = 'subscription_cleanup_failed'; }
        finally { clearTimeout(timer); }
      } else void cleanup?.catch(() => {});
      controller.abort();
      this.#busy = false;
      if (sent) {
        try { this.observe({ httpStatus: diagnostic.httpStatus, contentType: diagnostic.contentType, receivedBytes: diagnostic.receivedBytes,
          completed, code, remoteCode, stream: stream.diagnostic }); }
        catch { /* Diagnostic failure cannot replace cleanup or expose a private draft. */ }
      }
      if (this.#cleanupFailed) throw new SubscriptionResponseFailure('subscription_cleanup_failed', diagnostic, stream.draft, null, stream.diagnostic);
    }
  }
}
