import { z } from 'zod';
import { bytes, canonical, textHash } from './canonical';
import { CONTEXT_LIMITS, TUTOR_INSTRUCTIONS, TUTOR_PROMPT_VERSION } from './tutor-context';

export const SUBSCRIPTION_REQUEST_VERSION = 'subscription.responses.v1';
export const SUBSCRIPTION_PROMPT_VERSION = 'tutor.v2';
/** Keep v1 exact for saved requests and the legacy Codex context. New direct
 * submissions use v2; reading an old request never upgrades or resends it. */
export const SUBSCRIPTION_PROMPTS = Object.freeze({
  [TUTOR_PROMPT_VERSION]: TUTOR_INSTRUCTIONS,
  [SUBSCRIPTION_PROMPT_VERSION]: TUTOR_INSTRUCTIONS + ' Format both replyMarkdown and nextQuestion for Obsidian: use $...$ for inline math and $$ on separate lines for display math. Do not use \\(...\\) or \\[...\\] math delimiters, escape dollar delimiters, or wrap rendered equations in code fences. Escape backslashes and newlines only as required by JSON; the decoded Markdown must contain normal LaTeX commands and real line breaks.',
});
export const subscriptionModelSchema = z.string().min(1).max(200).regex(/^[A-Za-z0-9_.:-]+$/);
/** This is a new wire format. Old Codex messages/manifests are never converted. */
export const subscriptionRequestSchema = z.strictObject({
  model: subscriptionModelSchema,
  instructions: z.union([z.literal(SUBSCRIPTION_PROMPTS['tutor.v1']), z.literal(SUBSCRIPTION_PROMPTS['tutor.v2'])]),
  input: z.tuple([z.strictObject({ role: z.literal('user'), content: z.string().min(1).max(CONTEXT_LIMITS.requestBytes) })]),
  store: z.literal(false), stream: z.literal(true), tools: z.tuple([]), tool_choice: z.literal('none'),
  parallel_tool_calls: z.literal(false),
}).superRefine((value, context) => {
  if (bytes(canonical(value)) > CONTEXT_LIMITS.requestBytes) context.addIssue({ code: 'custom', message: 'subscription_request_bounds' });
});
export interface PreparedSubscriptionRequest {
  readonly version: typeof SUBSCRIPTION_REQUEST_VERSION;
  readonly model: string;
  readonly body: string;
  readonly requestHash: string;
  readonly requestBytes: number;
}

/** input is the exact, already-selected learner context, treated as untrusted
 * text under the fixed Tutor instructions. No file reads or automatic omissions. */
export function prepareSubscriptionRequest(model: string, input: string): PreparedSubscriptionRequest {
  const parsed = subscriptionRequestSchema.safeParse({ model, instructions: SUBSCRIPTION_PROMPTS[SUBSCRIPTION_PROMPT_VERSION],
    input: [{ role: 'user', content: input }], store: false, stream: true, tools: [], tool_choice: 'none', parallel_tool_calls: false });
  if (!parsed.success) throw new Error('subscription_request_refused');
  const body = canonical(parsed.data);
  return Object.freeze({ version: SUBSCRIPTION_REQUEST_VERSION, model, body, requestHash: textHash(body), requestBytes: bytes(body) });
}

/** Recheck serialized bytes immediately before HTTP, including restored input.
 * Return our own immutable copy so caller mutation cannot change a queued send. */
export function validateSubscriptionRequest(value: PreparedSubscriptionRequest): PreparedSubscriptionRequest {
  try {
    if (value.version !== SUBSCRIPTION_REQUEST_VERSION || typeof value.body !== 'string' || bytes(value.body) > CONTEXT_LIMITS.requestBytes)
      throw new Error();
    const request = subscriptionRequestSchema.parse(JSON.parse(value.body));
    const body = canonical(request);
    if (body !== value.body || request.model !== value.model || value.requestHash !== textHash(body) || value.requestBytes !== bytes(body)) throw new Error();
    return Object.freeze({ version: SUBSCRIPTION_REQUEST_VERSION, model: request.model, body, requestHash: textHash(body), requestBytes: bytes(body) });
  } catch { throw new Error('subscription_request_refused'); }
}
