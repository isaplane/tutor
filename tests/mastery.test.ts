import assert from 'node:assert/strict';
import { test } from 'node:test';
import { canonical, hash, newId } from '../src/core/canonical';
import { createNote } from '../src/core/catalog';
import { createMasteryPolicy, normalizeMasteryPolicy } from '../src/core/mastery-policy';
import { projectMastery } from '../src/core/mastery';
import { MasteryService } from '../src/core/mastery-service';
import { replay } from '../src/core/replay';
import { catalogSchema, eventSchema } from '../src/core/schemas';
import { exampleMasteryPolicy } from '../src/domain-packs/mastery-policies';
import { examples } from '../src/domain-packs/examples';
import { EvidenceLedger } from '../src/storage/ledger';
import { AssessmentStore } from '../src/storage/assessments';
import { masteryFixture } from './support/mastery';
import { setup } from './support/memory';

test('mastery policy is strict, explicitly maps every criterion and normalizes only set order', async () => {
  const f = await masteryFixture(), original = canonical(f.policy);
  const reordered = { ...f.policy, acceptedConfidence: [...f.policy.acceptedConfidence].reverse(),
    criteria: [...f.policy.criteria].reverse(), conditions: [...f.policy.conditions].reverse() };
  assert.equal(hash(normalizeMasteryPolicy(reordered)), hash(f.policy));
  for (const patch of [{ version: 'future' }, { provisional: false }, { modelAuthority: true }, { minimumSuccesses: 1 },
    { minimumSessions: 1 }, { minimumSessions: 10 }, { contradictionRecoverySuccesses: 1 }, { acceptedConfidence: ['high', 'high'] },
    { criteria: [...f.policy.criteria, f.policy.criteria[0]] }, { conditions: [] }])
    assert.throws(() => normalizeMasteryPolicy({ ...f.policy, ...patch }), /mastery_policy_refused/);
  for (const criteria of [[], [{ criterionId: 'reason', acceptedLevels: ['supported'] }],
    f.policy.criteria.map(c => ({ ...c, acceptedLevels: ['unrecognized'] }))])
    assert.throws(() => createMasteryPolicy(f.catalog, f.target.competency.id, { ...f.rules, criteria }));
  assert.equal(canonical(f.policy), original);
});

test('statistics and language examples have explicit provisional domain conditions without changing pack definitions', async () => {
  const before = hash(examples());
  for (const pack of ['statistics', 'language'] as const) {
    const f = await setup(pack), policy = exampleMasteryPolicy(f.catalog, pack);
    assert.equal(policy.minimumSuccesses, 3); assert.equal(policy.minimumSessions, 2);
    assert.deepEqual(policy.criteria[0]?.acceptedLevels, ['supported']);
    assert.ok(policy.conditions.every(c => c.contextKey.startsWith(`${pack}.`)));
    assert.equal(policy.domainHash, hash(f.catalog.resolve(f.session.domainId, 'domain')));
  }
  assert.equal(hash(examples()), before);
});

test('empty and generated histories do not establish introduction or independent mastery', async () => {
  const f = await masteryFixture('statistics', false);
  const empty = await f.query(); assert.equal(empty.stage, 'not_introduced'); assert.equal(empty.coverage.complete, true);
  await f.reliable();
  const result = await f.query(); assert.equal(result.stage, 'not_introduced');
  assert.equal(result.independentSuccesses, 0);
  assert.ok(result.evidence.every(e => e.reasons.includes('generated_evidence')));
  assert.ok(result.limitations.includes('currently_indexed_records_only'));
});

test('assisted, unverified and low-confidence native-condition evidence shows introduction only', async () => {
  const f = await masteryFixture();
  for (const assistance of ['hinted', 'guided', 'solution_shown'] as const) await f.add({ assistance });
  await f.add({ assistanceBasis: 'unverified' }); await f.add({ confidence: 'low' });
  const result = await f.query(); assert.equal(result.stage, 'introduced'); assert.equal(result.independentSuccesses, 0);
  assert.ok(result.evidence.every(e => e.disposition === 'introduction'));
  await f.add({ failure: true });
  const developing = await f.query(); assert.equal(developing.stage, 'developing'); assert.equal(developing.contradictions.length, 1);
});

test('both domain fixtures require whole-rubric successes across explicit sessions and conditions', async () => {
  for (const pack of ['statistics', 'language'] as const) {
    const f = await masteryFixture(pack); await f.reliable();
    const result = await f.query(); assert.equal(result.stage, 'reliable_under_tested_conditions');
    assert.equal(result.independentSuccesses, 3); assert.equal(result.independentSessionIds.length, 2);
    assert.deepEqual(result.reliabilityBlockers, []); assert.ok(result.conditions.every(c => c.satisfied));
    // "demonstrated" is first and "supported" last in their respective label arrays.
    assert.ok(result.evidence.every(e => e.criteria.every(c => c.accepted)));
    assert.equal(result.policyHash, hash(f.policy)); assert.equal(result.definitionRevision, f.catalog.revision);
  }
});

test('one favorable result, missing contexts and a single session cannot assert reliability', async () => {
  const f = await masteryFixture(); await f.add();
  assert.equal((await f.query()).stage, 'developing');
  await f.add(); await f.add();
  const result = await f.query(); assert.equal(result.independentSuccesses, 3);
  assert.ok(result.reliabilityBlockers.includes('insufficient_sessions'));
  assert.ok(result.reliabilityBlockers.includes('missing_condition_coverage'));
  await f.add({ contextKey: 'unconfigured', sessionId: f.secondSession.id });
  assert.ok((await f.query()).evidence.at(-1)?.reasons.includes('condition_not_configured'));
});

test('duplicate prompt, exercise or turn identities cannot inflate independent successes, including prior assistance', async () => {
  const f = await masteryFixture(), first = await f.add();
  await f.add({ exerciseText: first.snapshot.exerciseText, contextKey: 'b', sessionId: f.secondSession.id });
  await f.add({ exerciseId: first.snapshot.exerciseId }); await f.add({ turnId: first.snapshot.turnId });
  await f.add({ exerciseText: 'Previously hinted prompt', assistance: 'hinted' });
  await f.add({ exerciseText: 'Previously hinted prompt' });
  const result = await f.query(); assert.equal(result.independentSuccesses, 1);
  assert.equal(result.evidence.filter(e => e.disposition === 'duplicate').length, 4);
  assert.equal(result.stage, 'developing');
});

test('contradictions preserve earlier successes and need two strictly later same-condition successes', async () => {
  const f = await masteryFixture(); await f.reliable(); const failed = await f.add({ failure: true });
  let result = await f.query(); assert.equal(result.stage, 'developing'); assert.equal(result.independentSuccesses, 3);
  assert.equal(result.contradictions[0]?.eventId, failed.attemptId);
  await f.add({ contextKey: 'b' }); await f.add();
  assert.equal((await f.query()).contradictions[0]?.resolved, false);
  await f.add(); result = await f.query();
  assert.equal(result.stage, 'reliable_under_tested_conditions'); assert.equal(result.contradictions[0]?.resolved, true);
  assert.equal(result.contradictions[0]?.laterSuccessEventIds.length, 2);
  assert.ok(result.evidence.some(e => e.eventId === failed.attemptId && e.disposition === 'contradiction'));
});

test('equal-time successes and repeated-question successes do not repair a contradiction', async () => {
  const f = await masteryFixture(); await f.reliable();
  const time = '2026-11-14T19:00:00.000Z', failure = await f.add({ failure: true, time });
  await f.add({ time }); await f.add({ time });
  await f.add({ time: '2026-11-14T19:01:00.000Z', exerciseText: failure.snapshot.exerciseText });
  const result = await f.query(); assert.equal(result.stage, 'developing');
  assert.equal(result.contradictions[0]?.laterSuccessEventIds.length, 0);
});

test('append-only invalidation recomputes a fresh projection without deleting the prior observation', async () => {
  const f = await masteryFixture(), states = await f.reliable(), before = await f.query();
  await f.append([f.invalidate(states[2]!)]);
  const after = await f.query(); assert.equal(after.stage, 'developing'); assert.equal(after.independentSuccesses, 2);
  assert.notEqual(after.revision, before.revision);
  assert.equal(after.evidence.find(e => e.eventId === states[2]!.attemptId)?.technicalStatus, 'invalidated');
  assert.equal(hash(await f.ledger.getEvent(states[2]!.attemptId)), hash(states[2]!.event));
});

test('a valid correction replaces only its original; unresolved and branching corrections stay excluded', async () => {
  const f = await masteryFixture(); await f.reliable(); const failed = await f.add({ failure: true });
  const replacementId = newId(), correction = f.supersede(failed, replacementId);
  await f.append([correction]);
  let result = await f.query(); assert.ok(result.reliabilityBlockers.includes('unresolved_evidence'));
  const replacement = await f.add({ actionId: replacementId, exerciseText: failed.snapshot.exerciseText });
  result = await f.query(); assert.equal(result.stage, 'reliable_under_tested_conditions');
  assert.equal(result.evidence.find(e => e.eventId === failed.attemptId)?.technicalStatus, 'superseded');
  assert.equal(result.evidence.find(e => e.eventId === replacement.attemptId)?.disposition, 'success');
  const other = await f.add(); await f.append([f.supersede(failed, other.attemptId)]);
  result = await f.query(); assert.equal(result.stage, 'developing');
  for (const state of [failed, replacement, other]) assert.equal(result.evidence.find(e => e.eventId === state.attemptId)?.technicalStatus, 'unresolved');
});

test('replay and mastery are deterministic across evidence, snapshot and attempt arrival order', async () => {
  const f = await masteryFixture(), states = await f.reliable(); await f.append([f.invalidate(states[0]!)]);
  const window = await f.ledger.assessmentWindow(f.target.competency.id, f.catalog);
  const attempts = new Map(states.map(s => [s.attemptId, s]));
  const first = projectMastery({ catalog: f.catalog, window, policy: f.policy, attempts });
  const events = [...window.events].reverse(), snapshots = [...window.snapshots].reverse();
  const second = projectMastery({ catalog: f.catalog, window: { ...window, events, snapshots,
    projection: replay({ catalog: f.catalog, events, snapshots }) }, policy: f.policy, attempts: new Map([...attempts].reverse()) });
  assert.deepEqual(first, second);
});

test('conflicting event identity blocks reliability and preserves the raw variants', async () => {
  const f = await masteryFixture(), states = await f.reliable(), state = states[0]!;
  const conflict = eventSchema.parse({ ...state.event, confidence: 'high' });
  const outcome = await f.append([conflict]); assert.ok(outcome.conflicts.includes(state.attemptId));
  const result = await f.query(); assert.equal(result.stage, 'developing'); assert.equal(result.coverage.complete, false);
  assert.ok(result.evidence.some(e => e.technicalStatus === 'conflict'));
  assert.ok([...f.memory.files.keys()].some(p => p.includes('/Conflicts/')));
});

test('policy revisions and confidence requirements recompute without rewriting observations', async () => {
  const f = await masteryFixture(); await f.reliable(); const before = await f.query(), files = [...f.memory.files];
  const stricter = { ...f.policy, revision: 'provisional.2', minimumSuccesses: 4, acceptedConfidence: ['high'] };
  const after = await f.mastery.query(f.target.competency.id, stricter);
  assert.equal(after.stage, 'introduced'); assert.notEqual(before.policyHash, after.policyHash);
  assert.notEqual(before.revision, after.revision); assert.deepEqual([...f.memory.files], files);
});

test('changed definitions require new policy binding and never reuse old target authority', async () => {
  const f = await masteryFixture(); await f.reliable();
  const competency = catalogSchema.parse({ ...f.target.competency, definitionVersion: '2', description: 'Changed expected performance' });
  f.catalog.update(`Learning/${competency.id}.md`, createNote(competency, 'Changed generated definition'));
  assert.equal((await f.query()).stage, null);
  const rebound = createMasteryPolicy(f.catalog, competency.id, { ...f.rules, revision: 'provisional.2' });
  const result = await f.mastery.query(competency.id, rebound);
  assert.equal(result.stage, 'not_introduced');
  assert.ok(result.evidence.every(e => e.reasons.includes('target_unavailable_or_changed')));
});

test('bounded history and a previously cached full target never masquerade as complete coverage', async () => {
  const f = await masteryFixture(); await f.reliable(); await f.ledger.project(f.target.competency.id, f.catalog);
  assert.equal((await f.ledger.observations(f.target.competency.id, f.catalog, 2)).coverage, 'full_target_cached');
  const result = await f.query(2); assert.equal(result.coverage.complete, false);
  assert.equal(result.coverage.indexedAssessments, 3); assert.equal(result.coverage.omittedAssessments, 1);
  assert.ok(result.reliabilityBlockers.includes('incomplete_evidence_window')); assert.equal(result.stage, 'developing');
  for (const limit of [0, 65, 1.5]) await assert.rejects(f.query(limit), /mastery_query_bounds/);
});

test('dependency expansion retains an older corrected observation without claiming an omitted history', async () => {
  const f = await masteryFixture(), original = await f.add(), unrelated = await f.add(), replacement = await f.add();
  await f.append([f.supersede(original, replacement.attemptId)]);
  const result = await f.query(1); assert.equal(result.evidence.length, 2);
  assert.ok(result.coverage.includedEventIds.includes(original.attemptId));
  assert.ok(!result.coverage.includedEventIds.includes(unrelated.attemptId));
  assert.equal(result.coverage.omittedAssessments, 1); assert.equal(result.coverage.complete, false);
});

test('uncommitted observations are withheld and cannot turn an apparently favorable window into reliability', async () => {
  const f = await masteryFixture(), states = await f.reliable(), state = states[2]!;
  const commit = [...f.memory.files].find(([path, raw]) => path.includes('/Commits/') &&
    (JSON.parse(raw).events as { id: string }[]).some(e => e.id === state.attemptId))!;
  f.memory.files.delete(commit[0]); await f.ledger.refresh([commit[0]]);
  const result = await f.query(); assert.equal(result.coverage.complete, false);
  assert.ok(result.coverage.withheldEventIds.includes(state.attemptId)); assert.equal(result.independentSuccesses, 2);
});

test('missing legacy, corrupt and mismatched durable attempts cannot supply assessment authority', async () => {
  const f = await masteryFixture(), states = await f.reliable();
  const load = f.store.load.bind(f.store);
  f.store.load = async id => { if (id === states[0]!.attemptId) return undefined;
    if (id === states[1]!.attemptId) throw new Error('torn');
    return load(id); };
  let result = await f.query(); assert.equal(result.independentSuccesses, 1);
  assert.ok(result.evidence.some(e => e.reasons.includes('missing_durable_attempt')));
  assert.ok(result.evidence.some(e => e.reasons.includes('durable_attempt_refused')));
  f.store.load = async id => id === states[0]!.attemptId ? load(states[1]!.attemptId) : load(id);
  result = await f.query(); assert.ok(result.evidence.some(e => e.reasons.includes('durable_attempt_mismatch')));
});

test('manual corrections stay visible without granting native mastery or retaining their superseded success', async () => {
  const f = await masteryFixture(), states = await f.reliable(), original = states[0]!;
  const manual = eventSchema.parse({ ...original.event, id: newId(), transactionId: newId(),
    provenance: { kind: 'manual', reason: 'Generated external observation', sourceHash: hash('external fixture') } });
  await f.append([manual, f.supersede(original, manual.id)]);
  const result = await f.query(); assert.equal(result.independentSuccesses, 2); assert.equal(result.stage, 'developing');
  assert.ok(result.evidence.find(e => e.eventId === manual.id)?.reasons.includes('manual_provenance'));
  assert.equal(result.evidence.find(e => e.eventId === original.attemptId)?.technicalStatus, 'superseded');
});

test('invalidating contradiction-repair evidence reopens the contradiction while preserving the earlier success history', async () => {
  const f = await masteryFixture(); await f.reliable(); await f.add({ failure: true });
  const repair = await f.add(); await f.add(); assert.equal((await f.query()).stage, 'reliable_under_tested_conditions');
  await f.append([f.invalidate(repair)]);
  const result = await f.query(); assert.equal(result.stage, 'developing'); assert.equal(result.independentSuccesses, 4);
  assert.equal(result.contradictions[0]?.resolved, false);
});

test('even enough favorable results in a sliced window cannot hide an older contradiction', async () => {
  const f = await masteryFixture(); await f.add({ failure: true, contextKey: 'b' }); await f.reliable();
  const result = await f.query(3);
  assert.equal(result.independentSuccesses, 3); assert.ok(result.conditions.every(c => c.satisfied));
  assert.equal(result.contradictions.length, 0); assert.equal(result.stage, 'developing');
  assert.ok(result.reliabilityBlockers.includes('incomplete_evidence_window'));
  assert.equal((await f.query()).contradictions[0]?.resolved, false);
});

test('mastery reads are targeted, write nothing, use no provider, and survive a fresh ledger/service', async () => {
  const f = await masteryFixture(); await f.reliable();
  const files = [...f.memory.files], lists: string[] = [], list = f.memory.list.bind(f.memory);
  f.memory.list = async folder => { lists.push(folder ?? ''); return list(folder); };
  const providerCounts = [f.provider.identities, f.provider.opens, f.provider.sent.length];
  f.memory.reads.length = 0; const first = await f.query();
  assert.deepEqual([...f.memory.files], files);
  assert.ok(lists.every(p => /^Learning\/Records\/Assessments\/[0-9a-f-]+$/.test(p)));
  assert.ok(f.memory.reads.length < 80);
  assert.deepEqual([f.provider.identities, f.provider.opens, f.provider.sent.length], providerCounts);
  const ledger = new EvidenceLedger(f.memory, 'Learning', f.ledger.writerId, f.ledger.ownerKey); await ledger.initialize();
  const second = await new MasteryService(ledger, new AssessmentStore(f.memory, 'Learning'), f.catalog).query(f.target.competency.id, f.policy);
  assert.deepEqual(first, second);
});

test('a correction arriving during attempt reads invalidates the query instead of returning stale reliability', async () => {
  const f = await masteryFixture(), states = await f.reliable(), load = f.store.load.bind(f.store); let changed = false;
  f.store.load = async id => { if (!changed) { changed = true; await f.append([f.invalidate(states[0]!)]); } return load(id); };
  await assert.rejects(f.query(), /mastery_evidence_changed_during_read/);
  assert.equal((await f.query()).stage, 'developing');
});

test('source changes during a fresh read refuse rather than relying on a prior successful projection', async () => {
  const f = await masteryFixture(), states = await f.reliable(); await f.query();
  const path = `Learning/Records/Responses/${states[0]!.snapshot.id}.json`;
  f.memory.files.set(path, '{torn');
  await assert.rejects(f.query());
});

test('bounded dependency traversal refuses an oversized correction component without a whole-ledger scan', async () => {
  const f = await masteryFixture(), state = await f.add(), correctionIds = Array.from({ length: 256 }, () => newId());
  for (let i = 0; i < correctionIds.length; i += 32)
    await f.append(correctionIds.slice(i, i + 32).map(id => ({ ...f.supersede(state, newId()), id })));
  const list = f.memory.list.bind(f.memory); f.memory.list = async folder => {
    assert.ok(folder?.startsWith('Learning/Records/Assessments/')); return list(folder);
  };
  await assert.rejects(f.query(), /mastery_dependency_bounds/);
});
