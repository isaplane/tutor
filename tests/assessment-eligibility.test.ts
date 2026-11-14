import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hash } from '../src/core/canonical';
import { createNote } from '../src/core/catalog';
import { assessEducationalEligibility } from '../src/core/assessment-eligibility';
import type { AssessmentEligibilityPolicy } from '../src/core/assessment-eligibility';
import { replay } from '../src/core/replay';
import type { EvidenceStatus } from '../src/core/replay';
import { assessmentSchema, eventSchema, snapshotHash, snapshotSchema } from '../src/core/schemas';
import { exampleFixture, seedId } from '../src/domain-packs/examples';
import { assessmentFixture } from './support/assessment';

/** Exercise a hypothetical trusted application's native assertion with generated
 * data. No native capture/transport is implemented or attested by this helper. */
function nativeConditions() {
  const f = assessmentFixture();
  f.capture.origin = 'native';
  return f;
}

test('single-observation eligibility is explained and deterministic; an unsuccessful criterion is still evidence, never mastery', () => {
  const f = nativeConditions(), before = hash([f.event, f.observation, f.admission]);
  const result = assessEducationalEligibility(f.input);
  assert.deepEqual(result, { policyVersion: 'assessment-eligibility.v1', policyHash: result.policyHash,
    scope: 'single_observation_only', eligibleForIndependentMastery: true, reasons: [] });
  assert.equal(f.event.result[1]?.level, 'needs_work');
  assert.equal('mastery' in result, false);
  assert.equal(hash([f.event, f.observation, f.admission]), before);
  assert.deepEqual(assessEducationalEligibility({ ...f.input, event: { ...f.event, result: [...f.event.result].reverse() } }), result);
  assert.deepEqual(assessEducationalEligibility(f.input, { version: 'assessment-eligibility.v1', acceptedConfidence: ['high', 'moderate'] }), result);
});

test('generated, manual and legacy native-text evidence never gains eligibility from favorable grades or renamed evaluators', () => {
  const f = assessmentFixture();
  assert.equal(f.observation.status, 'effective');
  assert.deepEqual(assessEducationalEligibility(f.input).reasons, ['generated_evidence']);
  assert.equal(assessEducationalEligibility({ ...f.input, event: { ...f.event, evaluatorVersion: 'native.v99' } }).eligibleForIndependentMastery, false);
  const historical = exampleFixture('statistics', f.session, f.event.writerId);
  const oldEvent = assessmentSchema.parse({ ...historical.events[0], confidence: 'high', evaluatorVersion: 'native.v99',
    rubricSnapshot: f.event.rubricSnapshot, result: f.event.result.map(r => ({ ...r, evidenceExcerpt: historical.snapshots[0]!.responseText })) });
  const observation = replay({ catalog: f.catalog, snapshots: historical.snapshots, events: [oldEvent] }).observations[0]!;
  assert.equal(observation.status, 'effective');
  assert.deepEqual(assessEducationalEligibility({ event: oldEvent, observation, catalog: f.catalog }).reasons, ['missing_explicit_capture']);
  const manual = assessmentSchema.parse({ ...f.event, provenance: { kind: 'manual', reason: 'External report', sourceHash: hash('manual') } });
  const manualObservation = replay({ catalog: f.catalog, snapshots: [], events: [manual] }).observations[0]!;
  assert.equal(manualObservation.status, 'effective');
  const result = assessEducationalEligibility({ ...f.input, event: manual, observation: manualObservation });
  assert.ok(result.reasons.includes('manual_provenance'));
  assert.equal(result.eligibleForIndependentMastery, false);
});

test('all assistance levels remain distinct; explicit confidence configuration does not create probabilities', () => {
  for (const assistance of ['independent', 'hinted', 'guided', 'solution_shown'] as const) {
    const f = nativeConditions(), content = { ...f.snapshot, assistance };
    const snapshot = snapshotSchema.parse({ ...content, contentHash: snapshotHash(content) });
    const proposal = { ...f.proposal, assistance, snapshotHash: snapshot.contentHash };
    const admission = { ...f.admission, snapshot, rawProposal: JSON.stringify(proposal),
      capture: { ...f.capture, assistance, snapshotHash: snapshot.contentHash } };
    const event = { ...f.event, assistance }, observation = replay({ catalog: f.catalog, snapshots: [snapshot], events: [event] }).observations[0]!;
    assert.equal(observation.status, 'effective');
    assert.deepEqual(assessEducationalEligibility({ ...f.input, event, observation, admission }).reasons,
      assistance === 'independent' ? [] : ['assisted_performance']);
  }
  const f = nativeConditions(), event = { ...f.event, confidence: 'low' as const };
  const observation = { ...f.observation, confidence: event.confidence };
  const admission = { ...f.admission, rawProposal: JSON.stringify({ ...f.proposal, confidence: 'low' }) };
  const input = { ...f.input, event, observation, admission };
  assert.deepEqual(assessEducationalEligibility(input).reasons, ['confidence_not_accepted']);
  const customized = assessEducationalEligibility(input, { version: 'assessment-eligibility.v1', acceptedConfidence: ['low'] });
  assert.equal(customized.eligibleForIndependentMastery, true);
  assert.notEqual(customized.policyHash, assessEducationalEligibility(input).policyHash);
  for (const invalid of [{ version: 'unknown', acceptedConfidence: ['high'] }, { version: 'assessment-eligibility.v1', acceptedConfidence: [] },
    { version: 'assessment-eligibility.v1', acceptedConfidence: ['high', 'high'] },
    { version: 'assessment-eligibility.v1', acceptedConfidence: ['high'], threshold: 0.9 }])
    assert.throws(() => assessEducationalEligibility(input, invalid as AssessmentEligibilityPolicy), /assessment_eligibility_policy_refused/);
});

test('missing/unverified captures and wrong purpose/source/hash/context/assistance fail closed', () => {
  const f = nativeConditions();
  const missing = assessEducationalEligibility({ event: f.event, observation: f.observation, catalog: f.catalog });
  assert.deepEqual(missing.reasons, ['missing_explicit_capture']);
  const unverified = { ...f.admission, capture: { ...f.capture, assistanceBasis: 'unverified' as const } };
  assert.deepEqual(assessEducationalEligibility({ ...f.input, admission: unverified }).reasons, ['assistance_unverified']);
  for (const patch of [{ purpose: 'teaching' }, { origin: 'manual' }, { version: 'assessment.capture.v2' }, { eligible: true },
    { snapshotId: seedId('other') }, { snapshotHash: hash('other') }, { targetHash: hash('other') }, { contextKey: 'other' }, { assistance: 'hinted' }]) {
    const admission = { ...f.admission, capture: { ...f.capture, ...patch } };
    const result = assessEducationalEligibility({ ...f.input, admission: admission as typeof f.admission });
    assert.equal(result.eligibleForIndependentMastery, false);
    assert.ok(result.reasons.includes('invalid_capture_or_proposal') || result.reasons.includes('capture_binding_mismatch'));
  }
  assert.deepEqual(assessEducationalEligibility({ ...f.input, admission: { ...f.admission, rawProposal: 'PRIVATE_DRAFT' } }).reasons,
    ['invalid_capture_or_proposal']);
});

test('technical replay statuses and mismatched observations cannot be promoted by a valid proposal', () => {
  const f = nativeConditions();
  for (const status of ['superseded', 'invalidated', 'unresolved', 'conflict'] satisfies EvidenceStatus[])
    assert.ok(assessEducationalEligibility({ ...f.input, observation: { ...f.observation, status } }).reasons.includes('technical_evidence_not_effective'));
  assert.ok(assessEducationalEligibility({ ...f.input, observation: undefined }).reasons.includes('technical_evidence_not_effective'));
  for (const patch of [{ eventId: seedId('different') }, { competencyId: seedId('different') }, { sessionId: seedId('different') },
    { confidence: 'high' as const }, { assistance: 'guided' as const }, { rubricVersion: 'other' }])
    assert.ok(assessEducationalEligibility({ ...f.input, observation: { ...f.observation, ...patch } }).reasons.includes('observation_mismatch'));
});

test('actual invalidation, conflicts and corrections remain authoritative for the new eligibility layer across event order', () => {
  const f = nativeConditions(), envelope = { schemaVersion: 1, writerId: f.event.writerId, recordedAt: f.event.recordedAt,
    domainId: f.event.domainId, sessionId: f.event.sessionId, transactionId: f.event.transactionId };
  const invalidation = eventSchema.parse({ ...envelope, id: seedId('invalidation'), kind: 'response.invalidated',
    snapshotId: f.snapshot.id, reason: 'edited_after_submission' });
  const replacement = assessmentSchema.parse({ ...f.event, id: seedId('replacement') });
  const correction = eventSchema.parse({ ...envelope, id: seedId('correction'), kind: 'assessment.superseded',
    originalEventId: f.event.id, replacementEventId: replacement.id, reason: 'Correction' });
  for (const events of [[f.event, invalidation], [f.event, { ...f.event, confidence: 'high' as const }],
    [f.event, replacement, correction], [f.event, correction]]) {
    const project = (reverse: boolean) => replay({ catalog: f.catalog, snapshots: [f.snapshot], events: reverse ? [...events].reverse() : events });
    const first = project(false), second = project(true);
    assert.deepEqual(first, second);
    const observation = first.observations.find(o => o.eventId === f.event.id)!;
    assert.equal(assessEducationalEligibility({ ...f.input, observation }).eligibleForIndependentMastery, false);
  }
});

test('assessment must match the admitted result and exact snapshot/rubric, independent of v1 technical applicability', () => {
  const f = nativeConditions();
  for (const patch of [{ confidence: 'high' as const }, { contextKey: 'other' }, { exerciseId: seedId('other') },
    { assessedAt: '2026-11-13T00:00:00.000Z' }, { recordedAt: '2026-11-13T00:00:00.000Z' },
    { result: f.event.result.map(r => ({ ...r, rationale: 'Changed after validation' })) },
    { rubricSnapshot: { ...f.event.rubricSnapshot, version: 'different' } }]) {
    const event = assessmentSchema.parse({ ...f.event, ...patch });
    const observation = replay({ catalog: f.catalog, events: [event], snapshots: [f.snapshot] }).observations[0]!;
    const result = assessEducationalEligibility({ ...f.input, event, observation });
    assert.ok(result.reasons.includes('assessment_proposal_mismatch'));
    assert.equal(result.eligibleForIndependentMastery, false);
  }
  assert.deepEqual(assessEducationalEligibility({ ...f.input, event: { ...f.event, confidence: 'unknown' } }).reasons,
    ['invalid_assessment']);
});

test('changed, missing and conflicting selected definitions exclude old evidence without altering old hashes or replay policy', () => {
  for (const change of ['version', 'content', 'missing', 'conflict', 'domain'] as const) {
    const f = nativeConditions(), before = hash([f.event, f.snapshot, f.target]);
    const competency = structuredClone(f.target.competency), path = f.catalog.path(competency.id)!;
    if (change === 'version') { competency.definitionVersion = '2'; competency.rubric.version = '2'; f.catalog.update(path, createNote(competency, 'Revision')); }
    else if (change === 'content') { competency.rubric.criteria[0]!.description += ' Changed'; f.catalog.update(path, createNote(competency, 'Revision')); }
    else if (change === 'missing') f.catalog.update(path);
    else if (change === 'conflict') f.catalog.update('Learning/conflict.md', createNote(competency, 'Duplicate identity'));
    else f.catalog.update(f.catalog.path(f.target.domain.id)!, createNote({ ...f.target.domain, description: 'Changed context' }, 'Revision'));
    const projection = replay({ catalog: f.catalog, snapshots: [f.snapshot], events: [f.event] });
    assert.equal(projection.policyVersion, 'effective-evidence.v1');
    const result = assessEducationalEligibility({ ...f.input, observation: projection.observations[0] });
    assert.ok(result.reasons.includes('target_unavailable_or_changed'));
    assert.equal(result.eligibleForIndependentMastery, false);
    assert.equal(hash([f.event, f.snapshot, f.target]), before);
  }
});
