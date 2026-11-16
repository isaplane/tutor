import { z } from 'zod';
import { bytes } from '../core/canonical';
import { parseTutorOutput } from '../core/tutor-output';
import { emptyStreamDiagnostic, diagnosticEventName, diagnosticEventFingerprint, diagnosticItemType } from './subscription-stream-diagnostic';
import { PLANNING_RESPONSE_LIMITS } from './planning-response-limits';

export const SUBSCRIPTION_RESPONSE_LIMITS = Object.freeze({ headerMs: 15_000, idleMs: 30_000, totalMs: 120_000,
  eventBytes: 64 * 1024, streamBytes: 512 * 1024, errorBytes: 32 * 1024, events: 4096, outputBytes: 8192, items: 8 });
const identifier = z.string().min(1).max(200).regex(/^[A-Za-z0-9_-]+$/);
const index = z.number().int().min(0).max(SUBSCRIPTION_RESPONSE_LIMITS.items - 1);
const envelope = z.object({ type: z.string().min(1).max(100), sequence_number: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER) });
const response = z.object({ id: identifier, status: z.string().max(32), model: z.string().min(1).max(200),
  store: z.boolean().optional(), tools: z.array(z.unknown()).max(0).optional(),
  output: z.array(z.unknown()).max(SUBSCRIPTION_RESPONSE_LIMITS.items), error: z.unknown().optional() });
const message = (outputBytes: number) => z.object({ id: identifier, type: z.literal('message'), role: z.literal('assistant'),
  status: z.enum(['in_progress', 'completed']), content: z.array(z.object({ type: z.literal('output_text'),
    text: z.string().max(outputBytes), annotations: z.array(z.unknown()).max(0) })).max(1) });
const itemShape = z.object({ id: identifier, type: z.string().max(80) });
const located = z.object({ item_id: identifier, output_index: index });
const metadataStrings = z.array(z.string().min(1).max(200)).max(64);
const safetyBuffering = z.strictObject({ use_cases: metadataStrings, reasons: metadataStrings,
  retry_model: z.string().min(1).max(200).nullable().optional() });
const wireHeaders = z.record(z.string(), z.unknown());
const metadataDetails = z.strictObject({
  openai_chatgpt_moderation_metadata: z.record(z.string(), z.unknown()).optional(),
  openai_verification_recommendation: metadataStrings.optional(),
  guardian: z.strictObject({ item_id: identifier, requires_review: z.boolean() }).optional(),
  type: z.literal('safety_buffering').optional(), use_cases: metadataStrings.optional(), reasons: metadataStrings.optional(),
  retry_model: z.string().min(1).max(200).nullable().optional(),
});
const metadataEvent = z.strictObject({ type: z.literal('response.metadata'), sequence_number: envelope.shape.sequence_number,
  response_id: identifier.optional(), headers: wireHeaders.optional(), metadata: metadataDetails.nullable().optional(),
  response: z.strictObject({ id: identifier.optional(), model: z.string().min(1).max(200).optional(), headers: wireHeaders.optional(),
    status: z.literal('in_progress').optional(), error: z.null().optional(), store: z.literal(false).optional(),
    tools: z.array(z.unknown()).length(0).optional() }).optional(),
  safety_buffering: z.union([z.literal(false), z.null(), safetyBuffering]).optional(), error: z.null().optional() });
export const SUBSCRIPTION_REMOTE_CODES = new Set(['subscription_sharing_user_not_eligible', 'subscription_sharing_usage_limit_exceeded',
  'subscription_sharing_usage_unavailable', 'subscription_sharing_unsupported_capability', 'subscription_sharing_route_not_supported',
  'subscription_sharing_invalid_user', 'chatpass_v2_scope_not_authorized', 'chatpass_v2_invalid_authorization_context',
  'subscription_sharing_user_unavailable']);
export function responseRemoteCode(value: unknown): string | null {
  const parsed = z.object({ code: z.string() }).safeParse(value);
  return parsed.success && SUBSCRIPTION_REMOTE_CODES.has(parsed.data.code) ? parsed.data.code : null;
}
export class SubscriptionStreamFailure extends Error {
  constructor(readonly code: string, readonly remoteCode: string | null = null) { super(code); }
}
function refuse(code = 'subscription_stream_protocol'): never { throw new SubscriptionStreamFailure(code); }
interface Item { id: string; type: 'message' | 'reasoning'; done: boolean }

/** Shared text protocol. All output items must be accounted for; tool,
 * refusal, annotation and unknown event output cannot masquerade as success. */
export abstract class SubscriptionTextResponseStream<Output extends object> {
  #model: string;
  #lastSequence = -1;
  #id: string | undefined;
  #items: Item[] = [];
  #text = '';
  #part = false;
  #textDone = false;
  #partDone = false;
  #complete = false;
  #output: Output | undefined;
  #diagnostic = emptyStreamDiagnostic();
  protected constructor(model: string, private readonly outputBytes: number,
    private readonly outputStage: 'tutor_output' | 'assessment_output' | 'planning_output') { this.#model = model; }
  protected abstract validateOutput(text: string): Output;
  get draft(): string { return this.#text; }
  get complete(): boolean { return this.#complete; }
  get output(): Output | undefined { return this.#output && structuredClone(this.#output); }
  get responseId(): string | undefined { return this.#id; }
  get diagnostic() { return { ...this.#diagnostic }; }
  /** Official metadata can report safety routing; never silently accept a
   * different model. Header values and opaque affinity never leave this method. */
  assertModelHeaders(raw: unknown): void {
    if (raw === undefined) return;
    const headers = wireHeaders.safeParse(raw);
    if (!headers.success) refuse('subscription_metadata_refused');
    for (const [key, rawValue] of Object.entries(headers.data)) {
      if (!['openai-model', 'x-openai-model'].includes(key.toLowerCase())) continue;
      const values = z.array(z.string().min(1).max(200)).min(1).max(8).safeParse(Array.isArray(rawValue) ? rawValue : [rawValue]);
      if (!values.success) refuse('subscription_metadata_refused');
      if (values.data.some(value => value !== this.#model)) refuse('subscription_model_mismatch');
    }
  }
  private buffering(raw: unknown): void {
    // The official client treats explicit false/null as no notification. Do
    // not fall back to another carrier when an explicit value is present.
    if (raw === undefined || raw === false || raw === null) return;
    if (!safetyBuffering.safeParse(raw).success) refuse('subscription_metadata_refused');
    // Tutor already withholds every reply until matching terminal validation.
    // retry_model is only a suggestion; never retry, change model or bypass a hold.
  }
  private acceptMetadata(raw: unknown): void {
    // Source: openai/codex 336b19a codex-api/{common,guardian_assessment,
    // sse/responses}.rs. Only this known event is admitted, never an unknown
    // event or tool. Metadata cannot add output, complete a response or grant use.
    const parsed = metadataEvent.safeParse(raw);
    if (!parsed.success) refuse('subscription_metadata_refused');
    const value = parsed.data, details = value.metadata;
    if ((value.response_id !== undefined && value.response_id !== this.#id) ||
      (value.response?.id !== undefined && value.response.id !== this.#id)) refuse('subscription_metadata_identity');
    if (value.response?.model !== undefined && value.response.model !== this.#model) refuse('subscription_model_mismatch');
    if (details?.openai_verification_recommendation?.length) refuse('subscription_verification_required');
    if (details?.guardian) {
      const item = this.#items.find(item => item.id === details.guardian!.item_id);
      if (!value.response_id || !item || item.done) refuse('subscription_metadata_identity');
      if (details.guardian.requires_review) refuse('subscription_guardian_review_required');
      // A false assessment grants no capability: the referenced item already
      // passed the text/reasoning allowlist, and its completion must still match.
    }
    if (details?.type === 'safety_buffering') {
      if (value.safety_buffering === undefined) this.buffering({ use_cases: details.use_cases, reasons: details.reasons,
        retry_model: details.retry_model });
    } else if (details && ['use_cases', 'reasons', 'retry_model'].some(key => key in details)) refuse('subscription_metadata_refused');
    // Known first-party moderation presentation metadata is opaque, bounded by
    // SSE framing and never rendered, persisted or interpreted as permission.
    // Explicit refusal/failed/incomplete events remain authoritative failures.
  }
  private metadata(raw: unknown, status: string) {
    const value = response.parse(raw);
    if (value.model !== this.#model) refuse('subscription_model_mismatch');
    if (value.store === true) refuse('subscription_storage_refused');
    if (value.status !== status || (this.#id && value.id !== this.#id)) refuse();
    return value;
  }
  private locate(raw: unknown, kind: Item['type']): Item {
    const value = located.parse(raw), item = this.#items[value.output_index];
    if (!item || item.id !== value.item_id || item.type !== kind || item.done) refuse();
    return item;
  }
  private textPart(raw: unknown): void {
    this.locate(raw, 'message');
    if (z.object({ content_index: z.number().int() }).parse(raw).content_index !== 0 || !this.#part) refuse();
  }
  private verifyMessage(raw: unknown): void {
    const value = message(this.outputBytes).parse(raw);
    if (value.status !== 'completed' || value.content.length !== 1 || value.content[0]!.text !== this.#text || !this.#textDone || !this.#partDone) refuse();
  }
  accept(raw: unknown): string | undefined {
    const fields = raw && typeof raw === 'object' ? raw as Record<string, unknown> : {};
    const name = diagnosticEventName(fields.type);
    this.#diagnostic.eventsSeen++;
    if (name === 'response.metadata') this.#diagnostic.metadataEventsSeen!++;
    try {
      const delta = this.acceptEvent(raw);
      this.#diagnostic.eventsAccepted++; this.#diagnostic.lastAcceptedEvent = name;
      if (name === 'response.metadata') this.#diagnostic.metadataEventsAccepted!++;
      return delta;
    } catch (error) {
      this.#diagnostic.rejectedEvent = name;
      this.#diagnostic.rejectedEventTypeSha256 = name === 'unknown' ? diagnosticEventFingerprint(fields.type) : null;
      const code = error instanceof SubscriptionStreamFailure ? error.code : 'subscription_stream_protocol';
      this.#diagnostic.rejectionStage = code === 'subscription_unexpected_capability' ?
        (name === 'response.output_item.added' ? 'output_item' : 'event_type') :
        code === 'subscription_invalid_output' ? this.outputStage : 'event_validation';
      if (this.#diagnostic.rejectionStage === 'output_item') {
        const item = fields.item && typeof fields.item === 'object' ? fields.item as Record<string, unknown> : {};
        this.#diagnostic.rejectedItemType = diagnosticItemType(item.type);
      }
      if (error instanceof SubscriptionStreamFailure) throw error;
      refuse();
    }
  }
  private acceptEvent(raw: unknown): string | undefined {
    const event = envelope.parse(raw);
    if (this.#complete || event.sequence_number <= this.#lastSequence) refuse();
    this.#lastSequence = event.sequence_number;
    const fields = raw as Record<string, unknown>;
    this.assertModelHeaders(fields.headers);
    if (fields.response && typeof fields.response === 'object')
      this.assertModelHeaders((fields.response as Record<string, unknown>).headers);
    this.buffering(fields.safety_buffering);
    if (event.type === 'error') throw new SubscriptionStreamFailure('subscription_remote_error', responseRemoteCode(raw));
    if (event.type === 'response.created') {
      if (this.#id) refuse();
      const value = this.metadata(fields.response, 'in_progress');
      if (value.output.length || value.error) refuse();
      this.#id = value.id; return;
    }
    if (event.type === 'response.failed' || event.type === 'response.incomplete') {
      const value = this.metadata(fields.response, event.type === 'response.failed' ? 'failed' : 'incomplete');
      this.#id = value.id;
      throw new SubscriptionStreamFailure(event.type === 'response.failed' ? 'subscription_remote_error' : 'subscription_response_incomplete', responseRemoteCode(value.error));
    }
    if (!this.#id) refuse();
    if (event.type === 'response.metadata') { this.acceptMetadata(raw); return; }
    if (event.type === 'response.in_progress') { this.metadata(fields.response, 'in_progress'); return; }
    if (event.type === 'response.output_item.added') {
      const value = z.object({ output_index: index, item: itemShape }).parse(raw);
      if (value.output_index !== this.#items.length || this.#items.some(item => item.id === value.item.id)) refuse();
      if (value.item.type !== 'message' && value.item.type !== 'reasoning') refuse('subscription_unexpected_capability');
      if (value.item.type === 'message') {
        const added = message(this.outputBytes).parse(fields.item);
        if (this.#items.some(item => item.type === 'message') || added.content.length || added.status !== 'in_progress') refuse();
      }
      this.#items.push({ id: value.item.id, type: value.item.type, done: false }); return;
    }
    if (event.type === 'response.output_item.done') {
      const value = z.object({ output_index: index, item: itemShape }).parse(raw), item = this.#items[value.output_index];
      if (!item || item.done || item.id !== value.item.id || item.type !== value.item.type) refuse();
      if (item.type === 'message') this.verifyMessage(fields.item);
      item.done = true; return;
    }
    if (event.type === 'response.content_part.added') {
      this.locate(raw, 'message');
      const value = z.object({ content_index: index, part: z.object({ type: z.literal('output_text'), text: z.literal(''), annotations: z.array(z.unknown()).length(0) }) }).parse(raw);
      if (value.content_index !== 0 || this.#part) refuse();
      this.#part = true; return;
    }
    if (event.type === 'response.output_text.delta') {
      this.textPart(raw);
      const value = z.object({ delta: z.string() }).parse(raw);
      if (this.#textDone || bytes(this.#text) + bytes(value.delta) > this.outputBytes) refuse('subscription_output_bounds');
      this.#text += value.delta; return value.delta;
    }
    if (event.type === 'response.output_text.done') {
      this.textPart(raw);
      if (this.#textDone || fields.text !== this.#text) refuse();
      this.#textDone = true; return;
    }
    if (event.type === 'response.content_part.done') {
      this.textPart(raw);
      const value = z.object({ part: z.object({ type: z.literal('output_text'), text: z.string(), annotations: z.array(z.unknown()).length(0) }) }).parse(raw);
      if (!this.#textDone || this.#partDone || value.part.text !== this.#text) refuse();
      this.#partDone = true; return;
    }
    if (['response.reasoning_summary_part.added', 'response.reasoning_summary_part.done', 'response.reasoning_summary_text.delta',
      'response.reasoning_summary_text.done', 'response.reasoning_text.delta', 'response.reasoning_text.done'].includes(event.type)) {
      this.locate(raw, 'reasoning'); return; // Bounded by framing; never retained or presented as tutor output.
    }
    if (event.type === 'response.completed') {
      const value = this.metadata(fields.response, 'completed');
      if (value.error || value.output.length !== this.#items.length || !this.#items.some(item => item.type === 'message')) refuse();
      for (let i = 0; i < value.output.length; i++) {
        const final = itemShape.parse(value.output[i]), item = this.#items[i]!;
        if (!item.done || final.id !== item.id || final.type !== item.type) refuse();
        if (item.type === 'message') this.verifyMessage(value.output[i]);
      }
      try { this.#output = this.validateOutput(this.#text); }
      catch { refuse('subscription_invalid_output'); }
      this.#complete = true; return;
    }
    if (event.type.startsWith('response.refusal.')) refuse('subscription_refused');
    refuse('subscription_unexpected_capability');
  }
}

/** Existing teaching entry point keeps its exact envelope and 8 KiB limit. */
export class SubscriptionResponseStream extends SubscriptionTextResponseStream<ReturnType<typeof parseTutorOutput>> {
  constructor(model: string) { super(model, SUBSCRIPTION_RESPONSE_LIMITS.outputBytes, 'tutor_output'); }
  protected validateOutput(text: string): ReturnType<typeof parseTutorOutput> { return parseTutorOutput(text); }
}

/** Bounded UTF-8 SSE framing; transport supplies byte/time bounds. */
export class SubscriptionSseDecoder {
  #decoder = new TextDecoder('utf-8', { fatal: true });
  #buffer = '';
  #data: string[] = [];
  #name: string | undefined;
  #bytes = 0;
  #count = 0;
  private readonly limits: { readonly eventBytes: number; readonly events: number };
  constructor(purpose: 'standard' | 'planning' = 'standard') {
    this.limits = purpose === 'planning' ? PLANNING_RESPONSE_LIMITS : SUBSCRIPTION_RESPONSE_LIMITS;
  }
  *push(chunk: Uint8Array, final = false): Generator<unknown> {
    try { this.#buffer += this.#decoder.decode(chunk, { stream: !final }); }
    catch { refuse('subscription_stream_encoding'); }
    while (true) {
      const end = this.#buffer.search(/[\r\n]/);
      if (end < 0 || (!final && this.#buffer[end] === '\r' && end === this.#buffer.length - 1)) break;
      const line = this.#buffer.slice(0, end), step = this.#buffer[end] === '\r' && this.#buffer[end + 1] === '\n' ? 2 : 1;
      this.#buffer = this.#buffer.slice(end + step);
      this.#bytes += bytes(line) + step;
      if (this.#bytes > this.limits.eventBytes) refuse('subscription_event_bounds');
      if (!line) {
        if (this.#data.length) {
          if (++this.#count > this.limits.events) refuse('subscription_event_bounds');
          let event: unknown;
          try { event = JSON.parse(this.#data.join('\n')); } catch { refuse(); }
          const tagged = z.object({ type: z.string() }).safeParse(event);
          if (this.#name && (!tagged.success || tagged.data.type !== this.#name)) refuse();
          this.#data = []; this.#name = undefined; this.#bytes = 0; yield event;
        } else { this.#bytes = 0; this.#name = undefined; }
      } else if (!line.startsWith(':')) {
        const colon = line.indexOf(':'), field = colon < 0 ? line : line.slice(0, colon);
        const value = colon < 0 ? '' : line.slice(colon + 1).replace(/^ /, '');
        if (field === 'data') this.#data.push(value);
        else if (field === 'event' && !this.#name && /^[a-z_.]{1,100}$/.test(value)) this.#name = value;
        else if (field !== 'id' && field !== 'retry') refuse(); // Never reconnect or use remote retry values.
      }
    }
    if (this.#bytes + bytes(this.#buffer) > this.limits.eventBytes) refuse('subscription_event_bounds');
  }
}
