import { z } from 'zod';
import { idSchema } from './schemas';

export const LEARNING_PREFERENCES_VERSION = 'learning-preferences.v1';
const counts = {
  minimumSuccesses: z.number().int().min(2).max(16),
  minimumSpacingHours: z.number().int().min(0).max(8760),
  minimumSessions: z.number().int().min(2).max(16),
  minimumConditions: z.number().int().min(1).max(16),
  successesPerCondition: z.number().int().min(1).max(16),
  contradictionRecoverySuccesses: z.number().int().min(2).max(16),
};
export type LearningRules = z.infer<typeof ruleObject>;
export type LearningRuleKey = keyof LearningRules;
const ruleObject = z.strictObject(counts);
const coherent = (rules: LearningRules) => rules.minimumSessions <= rules.minimumSuccesses &&
  rules.minimumConditions * rules.successesPerCondition <= 64;
export const learningRulesSchema = ruleObject.refine(coherent, 'learning_rules_inconsistent');
export const DEFAULT_LEARNING_RULES: Readonly<LearningRules> = Object.freeze({ minimumSuccesses: 3,
  minimumSpacingHours: 0, minimumSessions: 2, minimumConditions: 2, successesPerCondition: 1,
  contradictionRecoverySuccesses: 2 });

/** Absent subject fields inherit live general defaults. Missing/removed subjects
 * retain their overrides; names and model output are never subject identities. */
export const learningPreferencesSchema = z.strictObject({ version: z.literal(LEARNING_PREFERENCES_VERSION),
  defaults: learningRulesSchema,
  domainOverrides: z.array(z.strictObject({ domainId: idSchema,
    rules: ruleObject.partial().refine(value => Object.keys(value).length > 0 && Object.values(value).every(v => v !== undefined)) })).max(64)
    .refine(values => new Set(values.map(value => value.domainId)).size === values.length),
}).refine(value => value.domainOverrides.every(row => learningRulesSchema.safeParse({ ...value.defaults, ...row.rules }).success),
  'learning_override_inconsistent');
export type LearningPreferences = z.infer<typeof learningPreferencesSchema>;
export function defaultLearningPreferences(): LearningPreferences {
  return { version: LEARNING_PREFERENCES_VERSION, defaults: { ...DEFAULT_LEARNING_RULES }, domainOverrides: [] };
}
export function parseLearningPreferences(value: unknown): LearningPreferences {
  const result = learningPreferencesSchema.safeParse(value);
  if (!result.success) throw new Error('learning_preferences_refused');
  result.data.domainOverrides.sort((a, b) => a.domainId.localeCompare(b.domainId));
  return result.data;
}
export function learningRulesFor(value: unknown, domainId: string): LearningRules {
  const preferences = parseLearningPreferences(value), id = idSchema.parse(domainId);
  return learningRulesSchema.parse({ ...preferences.defaults, ...preferences.domainOverrides.find(row => row.domainId === id)?.rules });
}
