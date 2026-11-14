import { hash } from '../../src/core/canonical';
import { CatalogIndex, createNote } from '../../src/core/catalog';
import { pinAssessmentTarget } from '../../src/core/assessment-proposal';
import type { AssessmentProposal } from '../../src/core/assessment-proposal';
import type { AssessmentAdmission, AssessmentCapture } from '../../src/core/assessment-eligibility';
import { replay } from '../../src/core/replay';
import { assessmentSchema, catalogSchema, snapshotHash, snapshotSchema } from '../../src/core/schemas';
import { examples, exampleSession, seedId } from '../../src/domain-packs/examples';

/** Generated in-memory data only. Even positive native-condition unit cases
 * below do not produce, persist or attest a real learner assessment. */
export function assessmentFixture(pack: 'statistics' | 'language' = 'statistics') {
  const now = '2026-11-14T16:00:00.000Z', catalog = new CatalogIndex();
  const session = exampleSession(pack, now);
  for (const { entity } of examples()) {
    const value = entity.kind === 'competency' && entity.id === seedId(`${pack}:competency`) ?
      catalogSchema.parse({ ...entity, rubric: { ...entity.rubric, criteria: [...entity.rubric.criteria, {
        id: 'application', dimensionId: 'explanation', description: 'Apply the explanation in context',
        // Intentionally not an ordinal low-to-high scale.
        performanceLevels: ['demonstrated', 'needs_work'],
      }] } }) : entity;
    catalog.update(`Learning/${value.id}.md`, createNote(value, 'Generated definition'));
  }
  catalog.update(`Learning/${session.id}.md`, createNote(session, 'Generated session'));
  const responseText = pack === 'statistics' ? 'Samples vary by chance.\r\nLarger samples reduce variability 🔎.' :
    '«Bonjour» is a greeting.\r\nIts meaning depends on context 🔎.';
  const content = { schemaVersion: 1, kind: 'snapshot', id: seedId(`${pack}:assessment-snapshot`), createdAt: now, updatedAt: now,
    sessionId: session.id, turnId: seedId(`${pack}:assessment-turn`), exerciseId: seedId(`${pack}:assessment-exercise`),
    submissionId: seedId(`${pack}:assessment-submission`), submittedAt: now, exerciseText: 'Explain with an application.',
    responseText, assistance: 'independent', contextKey: `${pack}.assessment.fixture` };
  const snapshot = snapshotSchema.parse({ ...content, contentHash: snapshotHash(content) });
  const target = pinAssessmentTarget(catalog, { sessionId: session.id, competencyId: seedId(`${pack}:competency`), exerciseType: 'explanation' });
  const boundary = responseText.indexOf('\r\n');
  const proposal: AssessmentProposal = { version: 'assessment.proposal.v1', snapshotId: snapshot.id, snapshotHash: snapshot.contentHash,
    targetHash: target.targetHash, assistance: snapshot.assistance, confidence: 'moderate', results: [
      { criterionId: 'reason', dimensionId: 'explanation', level: 'supported', evidence: { start: 0, end: boundary, excerpt: responseText.slice(0, boundary) },
        rationale: 'The exact answer connects its claim to the requested explanation.' },
      { criterionId: 'application', dimensionId: 'explanation', level: 'needs_work', evidence: { start: boundary + 2, end: responseText.length,
        excerpt: responseText.slice(boundary + 2) }, rationale: 'This application still needs a concrete example.' },
    ] };
  const capture: AssessmentCapture = { version: 'assessment.capture.v1', purpose: 'explicit_assessment', origin: 'generated',
    snapshotId: snapshot.id, snapshotHash: snapshot.contentHash, targetHash: target.targetHash,
    contextKey: snapshot.contextKey, assistance: snapshot.assistance, assistanceBasis: 'learner_declared' };
  const event = assessmentSchema.parse({ schemaVersion: 1, kind: 'assessment.recorded', id: seedId(`${pack}:assessment-event`),
    writerId: seedId('assessment-writer'), recordedAt: now, domainId: target.domain.id, sessionId: session.id,
    transactionId: seedId(`${pack}:assessment-transaction`), assessedAt: now, competencyId: target.competency.id,
    exerciseId: snapshot.exerciseId, exerciseType: target.exerciseType, contextKey: snapshot.contextKey,
    provenance: { kind: 'native_text', snapshotId: snapshot.id }, rubricSnapshot: target.competency.rubric,
    result: proposal.results.map(r => ({ criterionId: r.criterionId, dimensionId: r.dimensionId, level: r.level,
      evidenceExcerpt: r.evidence.excerpt, rationale: r.rationale })),
    assistance: snapshot.assistance, confidence: proposal.confidence, evaluatorVersion: 'fixture.phase4.v1' });
  const admission: AssessmentAdmission = { capture, snapshot, target, rawProposal: JSON.stringify(proposal) };
  const observation = replay({ catalog, events: [event], snapshots: [snapshot] }).observations[0]!;
  return { catalog, session, snapshot, target, proposal, capture, event, observation, admission,
    input: { event, observation, catalog, admission }, definitionHash: hash(target.competency) };
}
