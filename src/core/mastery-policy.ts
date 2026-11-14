import { z } from 'zod';
import { bytes, canonical, hash } from './canonical';
import type { CatalogIndex } from './catalog';
import { confidenceSchema, hashSchema, idSchema } from './schemas';

export const MASTERY_POLICY_VERSION = 'mastery-policy.v1';
export const MASTERY_LIMITS = Object.freeze({ policyBytes: 16 * 1024, queryAssessments: 64, dependencyRecords: 256 });
const token = z.string().regex(/^[a-zA-Z0-9_.-]{1,80}$/);
const unique = (values: readonly string[]) => new Set(values).size === values.length;
export const masteryPolicySchema = z.strictObject({ version: z.literal(MASTERY_POLICY_VERSION),
  id: token, revision: token, provisional: z.literal(true), domainId: idSchema, competencyId: idSchema,
  domainHash: hashSchema, competencyHash: hashSchema,
  acceptedConfidence: z.array(confidenceSchema).min(1).max(3).refine(unique),
  criteria: z.array(z.strictObject({ criterionId: token,
    acceptedLevels: z.array(z.string().min(1).max(200)).min(1).max(16).refine(unique) })).min(1).max(32)
    .refine(values => unique(values.map(v => v.criterionId))),
  minimumSuccesses: z.number().int().min(2).max(16), minimumSessions: z.number().int().min(2).max(16),
  conditions: z.array(z.strictObject({ contextKey: z.string().min(1).max(200), exerciseType: token,
    minimumSuccesses: z.number().int().min(1).max(16) })).min(1).max(16)
    .refine(values => unique(values.map(v => canonical([v.contextKey, v.exerciseType])))),
  contradictionRecoverySuccesses: z.number().int().min(2).max(16),
}).refine(value => bytes(canonical(value)) <= MASTERY_LIMITS.policyBytes && value.minimumSessions <= value.minimumSuccesses,
  'mastery_policy_bounds');
export type MasteryPolicy = z.infer<typeof masteryPolicySchema>;
export type MasteryRules = Omit<MasteryPolicy, 'version' | 'provisional' | 'domainId' | 'competencyId' | 'domainHash' | 'competencyHash'>;

/** Set-like configuration is normalized. No label ordering or percentage implies success. */
export function normalizeMasteryPolicy(value: unknown): MasteryPolicy {
  try {
    const policy = masteryPolicySchema.parse(value);
    policy.acceptedConfidence.sort();
    policy.criteria.sort((a, b) => a.criterionId.localeCompare(b.criterionId));
    for (const criterion of policy.criteria) criterion.acceptedLevels.sort();
    policy.conditions.sort((a, b) => canonical(a).localeCompare(canonical(b)));
    return policy;
  } catch { throw new Error('mastery_policy_refused'); }
}
export function masteryPolicyMatches(policy: MasteryPolicy, catalog: CatalogIndex): boolean {
  const competency = catalog.resolve(policy.competencyId, 'competency'), domain = catalog.resolve(policy.domainId, 'domain');
  return competency?.kind === 'competency' && domain?.kind === 'domain' && competency.domainId === domain.id &&
    !catalog.problemsFor(competency.id).length && !catalog.problemsFor(domain.id).length &&
    hash(competency) === policy.competencyHash && hash(domain) === policy.domainHash &&
    policy.criteria.length === competency.rubric.criteria.length && policy.criteria.every(rule => {
      const criterion = competency.rubric.criteria.find(c => c.id === rule.criterionId);
      return criterion && rule.acceptedLevels.every(level => criterion.performanceLevels.includes(level));
    }) && policy.conditions.every(condition => domain.assessmentTypes.includes(condition.exerciseType));
}
/** Explicit application configuration, never a model proposal or inferred rubric threshold. */
export function createMasteryPolicy(catalog: CatalogIndex, competencyId: string, rules: MasteryRules): MasteryPolicy {
  const competency = catalog.resolve(idSchema.parse(competencyId), 'competency');
  if (competency?.kind !== 'competency') throw new Error('mastery_policy_target_refused');
  const domain = catalog.resolve(competency.domainId, 'domain');
  if (!domain) throw new Error('mastery_policy_target_refused');
  const policy = normalizeMasteryPolicy({ ...rules, version: MASTERY_POLICY_VERSION, provisional: true,
    competencyId, domainId: domain.id, competencyHash: hash(competency), domainHash: hash(domain) });
  if (!masteryPolicyMatches(policy, catalog)) throw new Error('mastery_policy_target_refused');
  return policy;
}
