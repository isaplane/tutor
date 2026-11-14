import { z } from 'zod';
import { bytes, hash, textHash } from './canonical';
import { domainSchema, goalSchema, competencySchema, idSchema, hashSchema } from './schemas';
import type { Snapshot } from './schemas';
import type { CatalogRepository } from './catalog';
import { CONTEXT_LIMITS, TUTOR_PROMPT_VERSION, contextBundleSchema, selectTutorContext } from './tutor-context';
import type { ContextSelection, RecentTurn } from './tutor-context';
import { SUBSCRIPTION_REQUEST_VERSION, SUBSCRIPTION_PROMPT_VERSION, SUBSCRIPTION_PROMPTS, prepareSubscriptionRequest, subscriptionModelSchema, validateSubscriptionRequest } from './subscription-request';

export const subscriptionLessonProviderSchema = z.strictObject({ id: z.literal('subscription'), modelId: subscriptionModelSchema,
  transport: z.literal(SUBSCRIPTION_REQUEST_VERSION), binding: hashSchema });
export type SubscriptionLessonIdentity = z.infer<typeof subscriptionLessonProviderSchema>;
const preparedSchema = z.strictObject({ version: z.literal(SUBSCRIPTION_REQUEST_VERSION), model: subscriptionModelSchema,
  body: z.string().min(1).max(CONTEXT_LIMITS.requestBytes), requestHash: hashSchema,
  requestBytes: z.number().int().min(1).max(CONTEXT_LIMITS.requestBytes),
}).superRefine((value, context) => {
  try { validateSubscriptionRequest(value); } catch { context.addIssue({ code: 'custom', message: 'Invalid exact subscription request' }); }
});
const recentSchema = z.strictObject({ id: idSchema, question: z.string(), answer: z.string(), reply: z.string() });
const inputSchema = z.strictObject({ question: z.string(), answer: z.string(),
  definitions: z.array(z.union([domainSchema, goalSchema, competencySchema])).max(CONTEXT_LIMITS.definitions),
  excerpts: z.array(z.strictObject({ id: idSchema, content: z.string() })).max(CONTEXT_LIMITS.excerpts),
  recent: z.array(recentSchema).max(CONTEXT_LIMITS.recentTurns) });
const oldManifest = contextBundleSchema.shape.manifest.shape;
export const subscriptionContextSchema = z.strictObject({ request: preparedSchema,
  manifest: z.strictObject({ ...oldManifest, version: z.literal(2), promptVersion: z.enum([TUTOR_PROMPT_VERSION, SUBSCRIPTION_PROMPT_VERSION]), providerVersion: z.literal(SUBSCRIPTION_REQUEST_VERSION),
    domainId: idSchema, modelId: subscriptionModelSchema, binding: hashSchema }),
}).superRefine((value, context) => {
  try {
    const wire = validateSubscriptionRequest(value.request), m = value.manifest, payload = JSON.parse(wire.body);
    const input = inputSchema.parse(JSON.parse(payload.input[0].content));
    if (payload.instructions !== SUBSCRIPTION_PROMPTS[m.promptVersion] ||
      m.requestHash !== wire.requestHash || m.requestBytes !== wire.requestBytes || m.modelId !== wire.model ||
      m.estimatedTokens !== Math.ceil(wire.requestBytes / 3) || m.inputHash !== textHash(JSON.stringify([input.question, input.answer]))) throw new Error();
    const exact = m.sources[0];
    if (!exact || exact.reason !== 'exact_submission' || exact.id !== m.snapshotId || exact.start !== undefined || exact.end !== undefined) throw new Error();
    let offset = 1;
    for (const definition of input.definitions) {
      const source = m.sources[offset++];
      if ((definition.kind === 'domain' ? definition.id : definition.domainId) !== m.domainId || !source ||
        source.reason !== 'explicit_definition' || source.id !== definition.id || source.hash !== hash(definition) ||
        source.revision !== definition.updatedAt || source.start !== undefined || source.end !== undefined) throw new Error();
    }
    for (const excerpt of input.excerpts) {
      const source = m.sources[offset++];
      if (!source || source.reason !== 'explicit_excerpt' || source.id !== excerpt.id || source.hash !== textHash(excerpt.content) ||
        source.start === undefined || source.end === undefined || source.end - source.start !== excerpt.content.length ||
        bytes(excerpt.content) > CONTEXT_LIMITS.excerptBytes) throw new Error();
    }
    for (const turn of input.recent) {
      const source = m.sources[offset++];
      if (!source || source.reason !== 'recent_turn' || source.id !== turn.id || source.hash !== hash(turn) || source.revision !== hash(turn) ||
        source.start !== undefined || source.end !== undefined) throw new Error();
    }
    if (m.sources.length !== offset) throw new Error();
  } catch { context.addIssue({ code: 'custom', message: 'Subscription context/provenance mismatch' }); }
});
export type SubscriptionContext = z.infer<typeof subscriptionContextSchema>;

/** Fresh explicit selection, measured against the complete direct wire JSON.
 * The required snapshot is never truncated to make optional context fit. */
export async function buildSubscriptionContext(snapshot: Snapshot, domainId: string, selected: ContextSelection,
  provider: SubscriptionLessonIdentity, notes: CatalogRepository, recent: readonly RecentTurn[] = []): Promise<SubscriptionContext> {
  const identity = subscriptionLessonProviderSchema.parse(provider);
  const { input, sources, omissions } = await selectTutorContext(snapshot, domainId, selected, notes, recent, input => {
    try { prepareSubscriptionRequest(identity.modelId, JSON.stringify(input)); return true; } catch { return false; }
  });
  const request = prepareSubscriptionRequest(identity.modelId, JSON.stringify(input));
  return subscriptionContextSchema.parse({ request, manifest: { version: 2, promptVersion: SUBSCRIPTION_PROMPT_VERSION,
    providerVersion: SUBSCRIPTION_REQUEST_VERSION, snapshotId: snapshot.id, domainId, modelId: identity.modelId, binding: identity.binding,
    inputHash: textHash(JSON.stringify([snapshot.exerciseText, snapshot.responseText])), requestHash: request.requestHash,
    sources, omissions, requestBytes: request.requestBytes, budgetBytes: CONTEXT_LIMITS.requestBytes,
    estimatedTokens: Math.ceil(request.requestBytes / 3), tokenEstimate: 'UTF-8 bytes / 3; estimate only' } });
}
