import { z } from 'zod';
import { bytes, canonical } from './canonical';
import { MASTERY_LIMITS, masteryPolicySchema, normalizeMasteryPolicy, masteryPolicyMatches } from './mastery-policy';
import type { MasteryPolicy } from './mastery-policy';
import type { CatalogIndex } from './catalog';
import { learningRulesFor } from './learning-preferences';

export const SPACED_MASTERY_POLICY_VERSION = 'mastery-policy.v2';
/** v1 is frozen. v2 explicitly changes ordering/spacing and required coverage. */
export const spacedMasteryPolicySchema = z.strictObject({ ...masteryPolicySchema.shape, version: z.literal(SPACED_MASTERY_POLICY_VERSION),
  minimumSpacingHours: z.number().int().min(0).max(8760), minimumConditions: z.number().int().min(1).max(16),
}).refine(value => value.minimumConditions <= value.conditions.length && value.minimumSessions <= value.minimumSuccesses &&
  bytes(canonical(value)) <= MASTERY_LIMITS.policyBytes);
export type SpacedMasteryPolicy = z.infer<typeof spacedMasteryPolicySchema>;
export function normalizeSpacedMasteryPolicy(value: unknown): SpacedMasteryPolicy {
  try {
    const { minimumSpacingHours, minimumConditions, ...base } = spacedMasteryPolicySchema.parse(value);
    return { ...normalizeMasteryPolicy({ ...base, version: 'mastery-policy.v1' }),
      version: SPACED_MASTERY_POLICY_VERSION, minimumSpacingHours, minimumConditions };
  } catch { throw new Error('mastery_policy_refused'); }
}
export function spacedMasteryPolicyMatches(policy: SpacedMasteryPolicy, catalog: CatalogIndex): boolean {
  return masteryPolicyMatches({ ...policy, version: 'mastery-policy.v1' }, catalog);
}
/** An explicit, pinned rubric/condition mapping is still required. Preferences
 * cannot invent accepted levels/contexts or silently rebind changed definitions. */
export function configuredMasteryPolicy(baseValue: MasteryPolicy, preferences: unknown): SpacedMasteryPolicy {
  const base = normalizeMasteryPolicy(baseValue), rules = learningRulesFor(preferences, base.domainId);
  return normalizeSpacedMasteryPolicy({ ...base, version: SPACED_MASTERY_POLICY_VERSION,
    minimumSuccesses: rules.minimumSuccesses, minimumSessions: rules.minimumSessions,
    minimumSpacingHours: rules.minimumSpacingHours, minimumConditions: rules.minimumConditions,
    contradictionRecoverySuccesses: rules.contradictionRecoverySuccesses,
    conditions: base.conditions.map(condition => ({ ...condition, minimumSuccesses: rules.successesPerCondition })) });
}
