import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hash } from '../src/core/canonical';
import { createNote } from '../src/core/catalog';
import { defaultLearningPreferences } from '../src/core/learning-preferences';
import { createMasteryPolicy } from '../src/core/mastery-policy';
import type { MasteryPolicy } from '../src/core/mastery-policy';
import { GoalPlanner } from '../src/core/planner';
import type { PlanningMasterySource } from '../src/core/planner';
import { catalogSchema, eventSchema } from '../src/core/schemas';
import { seedId } from '../src/domain-packs/examples';
import { masteryFixture } from './support/mastery';
import { deferred } from './support/assessment-attempt';

async function fixture(pack: 'statistics' | 'language' = 'statistics', native = true) {
  const f = await masteryFixture(pack, native), preferences = defaultLearningPreferences();
  const goalId = seedId(`${pack}:goal`), policies = new Map<string, MasteryPolicy>([[f.target.competency.id, f.policy]]);
  const calls: { id: string; limit: number }[] = []; let revision = 0;
  const source: PlanningMasterySource = { revision: () => String(revision), policyFor: id => policies.get(id),
    querySpaced: async (id, policy, limit) => { calls.push({ id, limit }); return f.mastery.querySpaced(id, policy, limit); } };
  const planner = new GoalPlanner(f.catalog, source, () => preferences);
  const put = (value: unknown) => {
    const entity = catalogSchema.parse(value); f.catalog.update(`Learning/${entity.id}.md`, createNote(entity, 'Generated planner definition'));
    return entity;
  };
  const node = (key: string, prerequisites: string[] = []) => {
    const value = put({ ...f.target.competency, id: seedId(key), name: key, prerequisiteIds: prerequisites });
    policies.set(value.id, createMasteryPolicy(f.catalog, value.id, f.rules)); return value.id;
  };
  const retarget = (...ids: string[]) => put({ ...f.catalog.resolve(goalId), targetCompetencyIds: ids });
  return { ...f, preferences, goalId, policies, calls, source, planner, put, node, retarget,
    changed: () => { revision++; }, plan: (options: Parameters<GoalPlanner['plan']>[1] = {}) => planner.plan([goalId], options) };
}

test('a new goal recommends study with reasons and explicit selection has no provider or evidence side effects', async () => {
  const f = await fixture(), files = [...f.memory.files], auth = f.provider.identities;
  const plan = await f.plan(), candidate = plan.candidates[0]!;
  assert.equal(candidate.activity, 'study'); assert.equal(candidate.readiness, 'ready');
  assert.equal(plan.recommendedId, candidate.id); assert.ok(candidate.reasons.includes('explicit_goal_target'));
  const choice = f.planner.choose(plan, candidate.id);
  assert.equal(choice.override, false); assert.equal(choice.planRevision, plan.revision);
  assert.deepEqual([...f.memory.files], files); assert.equal(f.provider.sent.length, 0); assert.equal(f.provider.identities, auth);
  assert.equal(f.catalog.resolve(f.goalId)?.kind, 'goal');
});

test('guided evidence stays introduced with zero independent successes and cannot unlock its dependent', async () => {
  const f = await fixture(), advanced = f.node('advanced', [f.target.competency.id]); f.retarget(advanced);
  const guided = await f.add({ assistance: 'guided' });
  const plan = await f.plan(), root = plan.progress.find(row => row.competencyId === f.target.competency.id)!;
  assert.equal(root.mastery?.stage, 'introduced'); assert.equal(root.mastery?.independentSuccesses, 0); assert.equal(root.satisfied, false);
  assert.equal(plan.candidates.find(item => item.competencyId === advanced)?.readiness, 'blocked');
  const practice = plan.candidates.find(item => item.id === plan.recommendedId)!;
  assert.equal(practice.competencyId, f.target.competency.id); assert.equal(practice.activity, 'practice');
  assert.deepEqual(practice.evidenceEventIds, [guided.attemptId]);
});

test('current complete independent evidence unlocks a dependent and retains linked support', async () => {
  const f = await fixture('language'), advanced = f.node('advanced', [f.target.competency.id]); f.retarget(advanced);
  const states = await f.reliable(), plan = await f.plan();
  assert.equal(plan.candidates.length, 1); assert.equal(plan.candidates[0]?.competencyId, advanced);
  assert.equal(plan.candidates[0]?.readiness, 'ready'); assert.equal(plan.candidates[0]?.prerequisites[0]?.satisfied, true);
  const root = plan.progress.find(row => row.competencyId === f.target.competency.id)!;
  assert.deepEqual(root.mastery?.evidence.map(item => item.eventId), states.map(state => state.attemptId));
  assert.equal(plan.candidates[0]?.prerequisites[0]?.projectionRevision, root.mastery?.projectionRevision);
});

test('satisfied goal has no invented due activity and does not change the saved goal status', async () => {
  const f = await fixture(); await f.reliable(); const saved = hash(f.catalog.resolve(f.goalId));
  const plan = await f.plan(); assert.deepEqual(plan.candidates, []); assert.equal(plan.recommendedId, null);
  assert.deepEqual(plan.goals, [{ goalId: f.goalId, satisfied: true }]);
  assert.equal(hash(f.catalog.resolve(f.goalId)), saved);
});

test('a reliable intermediate cannot conceal an unmet transitive prerequisite or acquire an invented practice need', async () => {
  const f = await fixture(), basic = f.node('basic');
  f.put({ ...f.target.competency, prerequisiteIds: [basic] });
  f.policies.set(f.target.competency.id, createMasteryPolicy(f.catalog, f.target.competency.id, f.rules));
  const advanced = f.node('advanced', [f.target.competency.id]); f.retarget(advanced); await f.reliable();
  const plan = await f.plan(), intermediate = plan.progress.find(row => row.competencyId === f.target.competency.id)!;
  assert.equal(intermediate.mastery?.stage, 'reliable_under_tested_conditions'); assert.equal(intermediate.satisfied, false);
  assert.equal(plan.candidates.some(candidate => candidate.competencyId === f.target.competency.id), false);
  assert.equal(plan.candidates.find(candidate => candidate.competencyId === advanced)?.readiness, 'blocked');
  assert.equal(plan.candidates.find(candidate => candidate.id === plan.recommendedId)?.competencyId, basic);
});

test('current general settings and subject overrides recompute readiness without changing v1 or evidence', async () => {
  const f = await fixture(); await f.reliable(); const v1 = await f.query(), files = [...f.memory.files], sends = f.provider.sent.length;
  const first = await f.plan(); assert.equal(first.goals[0]?.satisfied, true);
  f.preferences.defaults.minimumSpacingHours = 24;
  assert.equal(f.planner.isCurrent(first), false);
  const spaced = await f.plan(); assert.equal(spaced.goals[0]?.satisfied, false);
  assert.equal(spaced.progress[0]?.mastery?.independentSuccesses, 1);
  f.preferences.domainOverrides.push({ domainId: f.target.domain.id, rules: { minimumSpacingHours: 0 } });
  assert.equal((await f.plan()).goals[0]?.satisfied, true);
  assert.deepEqual(await f.query(), v1); assert.deepEqual([...f.memory.files], files); assert.equal(f.provider.sent.length, sends);
});

test('incomplete evidence cannot satisfy a prerequisite even with favorable observed work', async () => {
  const f = await fixture(), advanced = f.node('advanced', [f.target.competency.id]); f.retarget(advanced); await f.reliable();
  const plan = await f.plan({ assessmentsPerCompetency: 2 }), root = plan.progress.find(row => row.competencyId === f.target.competency.id)!;
  assert.equal(root.mastery?.coverage.complete, false); assert.equal(root.mastery?.coverage.omittedAssessments, 1);
  assert.equal(root.satisfied, false); assert.equal(root.evidenceKnown, false);
  assert.equal(plan.candidates.find(item => item.competencyId === advanced)?.readiness, 'unknown');
  assert.equal(plan.recommendedId, null);
});

test('conflicting records and refused durable attempts remain unknown with preserved original bytes', async () => {
  const f = await fixture(); const states = await f.reliable(), original = hash(states[0]!.event);
  await f.append([eventSchema.parse({ ...states[0]!.event, confidence: 'high' })]);
  const plan = await f.plan(); assert.equal(plan.progress[0]?.satisfied, false);
  assert.equal(plan.candidates[0]?.activity, 'inspect_evidence'); assert.equal(hash(states[0]!.event), original);
  const g = await fixture(); await g.reliable(); g.store.load = async () => { throw new Error('private record failure'); };
  const refused = await g.plan(); assert.equal(refused.progress[0]?.evidenceKnown, false);
  assert.ok(!JSON.stringify(refused).includes('private record failure')); assert.equal(refused.recommendedId, null);
});

test('append-only invalidation removes prerequisite satisfaction without resending or rewriting assessments', async () => {
  const f = await fixture(), states = await f.reliable();
  const first = await f.plan(), bytes = hash(await f.ledger.getEvent(states[0]!.attemptId)), sends = f.provider.sent.length;
  await f.append([f.invalidate(states[0]!)]); f.changed();
  assert.equal(f.planner.isCurrent(first), false);
  const next = await f.plan(); assert.equal(next.goals[0]?.satisfied, false);
  assert.equal(next.progress[0]?.mastery?.independentSuccesses, 2);
  assert.equal(hash(await f.ledger.getEvent(states[0]!.attemptId)), bytes); assert.equal(f.provider.sent.length, sends);
});

test('contradictions remain explained practice blockers and generated evidence is not backfilled', async () => {
  const f = await fixture(); await f.reliable(); await f.add({ failure: true });
  const plan = await f.plan(); assert.equal(plan.goals[0]?.satisfied, false);
  assert.ok(plan.candidates[0]?.reasons.includes('unresolved_contradictions'));
  const generated = await fixture('language', false); await generated.reliable();
  const untrusted = await generated.plan(); assert.equal(untrusted.progress[0]?.mastery?.independentSuccesses, 0);
  assert.equal(untrusted.candidates[0]?.activity, 'study');
  assert.ok(untrusted.progress[0]?.mastery?.evidence.every(item => item.reasons.includes('generated_evidence')));
});

test('unknown policies and failed reads never imply mastery or leak raw errors', async () => {
  const f = await fixture(); f.policies.clear();
  let plan = await f.plan(); assert.equal(f.calls.length, 0); assert.equal(plan.recommendedId, null);
  assert.ok(plan.progress[0]?.issues.includes('mastery_policy_missing'));
  f.policies.set(f.target.competency.id, f.policy); f.source.querySpaced = async () => { throw new Error('private source text'); };
  plan = await f.plan(); assert.ok(plan.progress[0]?.issues.includes('mastery_read_refused'));
  assert.ok(!JSON.stringify(plan).includes('private source text'));
});

test('changed definitions and wrong or stale projection bindings are refused', async () => {
  const f = await fixture(); await f.reliable(); f.put({ ...f.target.competency, definitionVersion: '2' });
  assert.equal((await f.plan()).progress[0]?.evidenceKnown, false);
  const g = await fixture(), read = g.source.querySpaced;
  for (const field of ['definitionRevision', 'policyHash', 'version', 'competencyId'] as const) {
    g.source.querySpaced = async (...args) => ({ ...await read(...args), [field]: 'wrong' });
    const plan = await g.plan(); assert.equal(plan.recommendedId, null);
    assert.ok(plan.progress[0]?.issues.includes('mastery_read_refused'));
  }
});

test('read and candidate limits are enforced and disclosed; a graph limit prevents evidence reads', async () => {
  const f = await fixture(), other = f.node('other'); f.retarget(f.target.competency.id, other);
  let plan = await f.plan({ masteryReads: 1, candidates: 1 });
  assert.equal(f.calls.length, 1); assert.equal(plan.coverage.masteryReads, 1);
  assert.equal(plan.coverage.unqueriedCompetencies, 1); assert.equal(plan.coverage.omittedCandidates, 1);
  assert.ok(plan.limitations.includes('mastery_reads_truncated')); assert.ok(plan.limitations.includes('candidate_list_truncated'));
  f.calls.length = 0; plan = await f.plan({ competencies: 1 });
  assert.equal(f.calls.length, 0); assert.equal(plan.recommendedId, null); assert.equal(plan.graph.complete, false);
});

test('ranking respects readiness, goal priority, explicit deadline and stable ties, independent of selection order', async () => {
  const f = await fixture(), other = f.node('other'), secondGoal = seedId('second-goal');
  f.put({ ...f.catalog.resolve(f.goalId), id: secondGoal, priority: 90, targetCompetencyIds: [other] });
  const one = await f.planner.plan([f.goalId, secondGoal]), two = await f.planner.plan([secondGoal, f.goalId]);
  assert.deepEqual(one, two); assert.equal(one.candidates[0]?.competencyId, other);
  f.put({ ...f.catalog.resolve(secondGoal), priority: 50, deadline: '2026-12-01T00:00:00.000Z' });
  assert.equal((await f.planner.plan([f.goalId, secondGoal])).candidates[0]?.competencyId, other);
  f.put({ ...f.catalog.resolve(f.goalId), deadline: '2026-11-30T00:00:00.000Z' });
  assert.equal((await f.planner.plan([f.goalId, secondGoal])).candidates[0]?.competencyId, f.target.competency.id);
  f.put({ ...f.catalog.resolve(secondGoal), priority: 100 }); f.calls.length = 0;
  await f.planner.plan([f.goalId, secondGoal], { masteryReads: 1 }); assert.equal(f.calls[0]?.id, other);
});

test('explicit override retains blockers and cannot mutate graph, mastery or prior plan', async () => {
  const f = await fixture(), advanced = f.node('advanced', [f.target.competency.id]); f.retarget(advanced);
  const plan = await f.plan(), candidate = plan.candidates.find(item => item.competencyId === advanced)!, saved = hash(plan);
  assert.throws(() => f.planner.choose(plan, candidate.id), /planner_override_required/);
  const choice = f.planner.choose(plan, candidate.id, true);
  assert.equal(choice.override, true); assert.equal(choice.candidate.readiness, 'blocked');
  assert.ok(choice.candidate.reasons.includes('prerequisites_not_satisfied'));
  choice.candidate.reasons.length = 0;
  assert.equal(hash(plan), saved); assert.equal(f.provider.sent.length, 0);
  assert.throws(() => f.planner.choose(plan, 'absent', true), /planner_candidate_unknown/);
});

test('goal, definition, evidence, source, settings and explicit invalidation all reject stale selections', async () => {
  const changes = [
    (f: Awaited<ReturnType<typeof fixture>>) => { f.put({ ...f.catalog.resolve(f.goalId), priority: 1 }); },
    (f: Awaited<ReturnType<typeof fixture>>) => { f.put({ ...f.target.competency, definitionVersion: '2' }); },
    (f: Awaited<ReturnType<typeof fixture>>) => { f.changed(); },
    (f: Awaited<ReturnType<typeof fixture>>) => { f.preferences.defaults.minimumSuccesses = 4; },
    (f: Awaited<ReturnType<typeof fixture>>) => { f.planner.invalidate(); },
  ];
  for (const change of changes) {
    const f = await fixture(), plan = await f.plan(); change(f);
    assert.equal(f.planner.isCurrent(plan), false);
    assert.throws(() => f.planner.choose(plan, plan.candidates[0]!.id, true), /planner_selection_stale/);
  }
});

test('changes while a projection is pending discard the whole plan, including previously read evidence', async () => {
  for (const change of ['source', 'settings', 'catalog', 'invalidate']) {
    const f = await fixture(), wait = deferred(), started = deferred(), read = f.source.querySpaced;
    f.retarget(f.target.competency.id, f.node('second'));
    f.source.querySpaced = async (...args) => {
      const result = await read(...args);
      if (f.calls.length === 2) { started.resolve(); await wait.promise; }
      return result;
    };
    const pending = f.plan(); await started.promise;
    if (change === 'source') f.changed();
    if (change === 'settings') f.preferences.defaults.minimumSuccesses = 4;
    if (change === 'catalog') f.put({ ...f.catalog.resolve(f.goalId), name: 'Edited goal' });
    if (change === 'invalidate') f.planner.invalidate();
    wait.resolve(); await assert.rejects(pending, /planner_inputs_changed/); assert.equal(f.calls.length, 2);
  }
});

test('planning targets its indexed closure without enumerating unrelated catalog definitions', async () => {
  const f = await fixture();
  for (let i = 0; i < 40; i++) f.node(`unrelated-${i}`);
  f.catalog.entities = () => { throw new Error('Whole-catalog query forbidden'); };
  const plan = await f.plan(); assert.equal(plan.graph.nodes.length, 1);
  assert.deepEqual(f.calls.map(call => call.id), [f.target.competency.id]);
});

test('forged, copied or edited plans cannot be selected even with an override', async () => {
  const f = await fixture(), plan = await f.plan();
  assert.throws(() => f.planner.choose(structuredClone(plan), plan.recommendedId!, true), /planner_selection_stale/);
  plan.candidates[0]!.readiness = 'blocked';
  assert.equal(f.planner.isCurrent(plan), false);
  assert.throws(() => f.planner.choose(plan, plan.recommendedId!, true), /planner_selection_stale/);
});
