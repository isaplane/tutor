import type { CatalogIndex } from '../core/catalog';
import { createMasteryPolicy } from '../core/mastery-policy';
import { configuredMasteryPolicy } from '../core/mastery-policy-v2';
import { seedId } from './examples';

/** Inspectable provisional examples, never auto-applied to imported definitions.
 * Three distinct successful prompts across two sessions and both named contexts
 * provide repeated evidence without a universal score or ordered-label inference.
 * Callers must explicitly choose/configure the conditions when capturing work. */
export function exampleMasteryPolicy(catalog: CatalogIndex, pack: 'statistics' | 'language') {
  const contexts = pack === 'statistics' ? ['statistics.sample_size', 'statistics.repeated_sampling'] :
    ['language.literal_meaning', 'language.situational_meaning'];
  return createMasteryPolicy(catalog, seedId(`${pack}:competency`), {
    id: `${pack}.explanation.mastery`, revision: 'provisional.1', acceptedConfidence: ['moderate', 'high'],
    criteria: [{ criterionId: 'reason', acceptedLevels: ['supported'] }], minimumSuccesses: 3, minimumSessions: 2,
    conditions: contexts.map(contextKey => ({ contextKey, exerciseType: 'explanation', minimumSuccesses: 1 })),
    contradictionRecoverySuccesses: 2,
  });
}

/** New calculations explicitly opt into v2; old v1 callers retain their rules. */
export function configuredExampleMasteryPolicy(catalog: CatalogIndex, pack: 'statistics' | 'language', preferences: unknown) {
  return configuredMasteryPolicy(exampleMasteryPolicy(catalog, pack), preferences);
}
