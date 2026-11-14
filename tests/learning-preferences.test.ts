import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hash, newId } from '../src/core/canonical';
import { CatalogIndex, createNote } from '../src/core/catalog';
import { defaultLearningPreferences, learningRulesFor, parseLearningPreferences } from '../src/core/learning-preferences';
import { normalizeMasteryPolicy } from '../src/core/mastery-policy';
import { configuredMasteryPolicy, normalizeSpacedMasteryPolicy } from '../src/core/mastery-policy-v2';
import { configuredExampleMasteryPolicy, exampleMasteryPolicy } from '../src/domain-packs/mastery-policies';
import { examples, seedId } from '../src/domain-packs/examples';

test('learning defaults and partial subject overrides inherit without mutating each other', () => {
  const defaults = defaultLearningPreferences(), a = newId(), b = newId();
  const configured = parseLearningPreferences({ ...defaults, domainOverrides: [
    { domainId: a, rules: { minimumSpacingHours: 72, minimumSuccesses: 5 } }, { domainId: b, rules: { minimumConditions: 1 } }] });
  assert.equal(learningRulesFor(configured, a).minimumSpacingHours, 72);
  configured.defaults.minimumSessions = 3;
  assert.equal(learningRulesFor(configured, a).minimumSessions, 3);
  assert.equal(learningRulesFor(configured, b).minimumSpacingHours, 0);
  assert.equal(learningRulesFor(configured, newId()).minimumSuccesses, 3);
  assert.equal(defaults.defaults.minimumSessions, 2);
  assert.equal(hash(configured), hash(parseLearningPreferences({ ...configured, domainOverrides: [...configured.domainOverrides].reverse() })));
  assert.throws(() => learningRulesFor(configured, 'invalid'), /UUID/);
});

test('learning settings refuse unknown versions, fields, duplicate subjects and incoherent bounds', () => {
  const preferences = defaultLearningPreferences(), id = newId();
  const invalid = [null, { ...preferences, version: 'learning-preferences.v2' }, { ...preferences, extra: true },
    ...[-1, 0.5, 8761, NaN, Infinity].map(minimumSpacingHours => ({ ...preferences, defaults: { ...preferences.defaults, minimumSpacingHours } })),
    ...[1, 17, '4'].map(minimumSuccesses => ({ ...preferences, defaults: { ...preferences.defaults, minimumSuccesses } })),
    { ...preferences, defaults: { ...preferences.defaults, minimumSessions: 4 } },
    { ...preferences, defaults: { ...preferences.defaults, minimumConditions: 16, successesPerCondition: 16 } },
    { ...preferences, domainOverrides: [{ domainId: id, rules: {} }] },
    { ...preferences, domainOverrides: [{ domainId: id, rules: { minimumSessions: undefined } }] },
    { ...preferences, domainOverrides: [{ domainId: id, rules: { minimumSessions: 4 } }] },
    { ...preferences, domainOverrides: [1, 2].map(() => ({ domainId: id, rules: { minimumSuccesses: 4 } })) },
    { ...preferences, domainOverrides: Array.from({ length: 65 }, () => ({ domainId: newId(), rules: { minimumSuccesses: 4 } })) }];
  for (const value of invalid) assert.throws(() => parseLearningPreferences(value), /learning_preferences_refused/);
  const boundary = { ...preferences, defaults: { minimumSpacingHours: 8760, minimumSuccesses: 16,
    minimumSessions: 16, minimumConditions: 4, successesPerCondition: 16, contradictionRecoverySuccesses: 16 } };
  assert.deepEqual(parseLearningPreferences(boundary), boundary);
});

test('new preferences explicitly opt pinned example mappings into v2 without changing v1 hashes', () => {
  const catalog = new CatalogIndex();
  for (const note of examples()) catalog.update(`Learning/${note.entity.id}.md`, createNote(note.entity, note.body));
  for (const pack of ['statistics', 'language'] as const) {
    const base = exampleMasteryPolicy(catalog, pack), old = hash(base), preferences = defaultLearningPreferences();
    preferences.domainOverrides = [{ domainId: seedId(`${pack}:domain`), rules: { minimumSpacingHours: 24, minimumSuccesses: 5 } }];
    const configured = configuredExampleMasteryPolicy(catalog, pack, preferences);
    assert.equal(configured.version, 'mastery-policy.v2'); assert.equal(configured.minimumSuccesses, 5);
    assert.equal(configured.minimumSpacingHours, 24); assert.equal(configured.minimumConditions, 2);
    assert.deepEqual(configured.criteria, [{ criterionId: 'reason', acceptedLevels: ['supported'] }]);
    assert.equal(hash(exampleMasteryPolicy(catalog, pack)), old);
    assert.throws(() => normalizeMasteryPolicy(configured), /mastery_policy_refused/);
    assert.throws(() => normalizeSpacedMasteryPolicy(base), /mastery_policy_refused/);
    preferences.defaults.minimumConditions = 3;
    assert.throws(() => configuredMasteryPolicy(base, preferences), /mastery_policy_refused/);
    assert.throws(() => normalizeSpacedMasteryPolicy({ ...configured, minimumSpacingHours: -1 }), /mastery_policy_refused/);
    assert.throws(() => normalizeSpacedMasteryPolicy({ ...configured, minimumSessions: 6 }), /mastery_policy_refused/);
  }
});
