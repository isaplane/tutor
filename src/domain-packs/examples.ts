import { createHash } from 'node:crypto';
import { catalogSchema, eventSchema, fixtureSchema, snapshotHash, snapshotSchema } from '../core/schemas';
import type { CatalogEntity, EvidenceFixture, Session } from '../core/schemas';
import { newId } from '../core/canonical';

/** Stable seed IDs make repeated initialization idempotent. Packs contain data only. */
export function seedId(key: string): string {
  const hex = createHash('sha256').update(`tutor.foundation.v1:${key}`).digest('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-8${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}
export interface ExampleNote { entity: CatalogEntity; body: string }
export function examples(): ExampleNote[] {
  const notes: ExampleNote[] = [];
  for (const pack of ['generic', 'statistics', 'language'] as const) {
    const domainId = seedId(`${pack}:domain`), conceptId = seedId(`${pack}:concept`);
    const competencyId = seedId(`${pack}:competency`), goalId = seedId(`${pack}:goal`);
    const names = {
      generic: ['Learning methods', 'Evidence and explanation', 'Explain using evidence'],
      statistics: ['Statistics', 'Sampling variability', 'Explain sampling variability'],
      language: ['Language', 'Meaning in context', 'Explain meaning in context'],
    }[pack];
    const base = { schemaVersion: 1, createdAt: '2026-10-11T00:00:00.000Z', updatedAt: '2026-10-11T00:00:00.000Z' };
    const records: unknown[] = [
      { ...base, id: domainId, kind: 'domain', name: names[0], description: 'Declarative Phase 1 example',
        pack: { id: pack, version: '1' }, dimensions: [{ id: 'explanation', label: 'Explanation' }],
        assessmentTypes: ['explanation'], goalIds: [goalId] },
      { ...base, id: conceptId, kind: 'concept', domainId, name: names[1], description: 'Authored concept definition',
        aliases: [], relatedConceptIds: [], competencyIds: [competencyId], sources: [] },
      { ...base, id: competencyId, kind: 'competency', domainId, name: names[2], description: 'An observable explanation',
        definitionVersion: '1', conceptIds: [conceptId], prerequisiteIds: [],
        rubric: { id: `${pack}.explanation`, version: '1', criteria: [{ id: 'reason', dimensionId: 'explanation',
          description: 'Connect the claim to relevant evidence', performanceLevels: ['unsupported', 'supported'] }] } },
      { ...base, id: goalId, kind: 'goal', domainId, name: `Practice ${names[1]}`, description: 'Example learning goal',
        targetCompetencyIds: [competencyId], performanceStandard: 'Explain with an example', priority: 50, status: 'active' },
    ];
    for (const record of records) {
      const entity = catalogSchema.parse(record);
      const related = entity.kind === 'domain' ? [conceptId, competencyId, goalId] :
        entity.kind === 'concept' ? [domainId, competencyId] : entity.kind === 'competency' ? [domainId, conceptId, goalId] : [domainId, competencyId];
      const folders = new Map([[domainId, 'Domains'], [conceptId, 'Concepts'], [competencyId, 'Competencies'], [goalId, 'Goals']]);
      notes.push({ entity, body: `# ${'name' in entity ? entity.name : entity.kind}\n\nWrite your own definition here.\n\n${related.map(id => `[[../${folders.get(id)}/${id}|Related definition]]`).join('\n')}\n` });
    }
  }
  return notes;
}
export function exampleSession(pack: string, now = new Date().toISOString()): Session {
  return catalogSchema.parse({ schemaVersion: 1, kind: 'session', id: newId(), createdAt: now, updatedAt: now,
    name: `${pack} practice record`, domainId: seedId(`${pack}:domain`), mode: 'assessment',
    targetCompetencyIds: [seedId(`${pack}:competency`)], startedAt: now, status: 'active', sources: [] }) as Session;
}
/** Synthetic manual fixture for storage verification; never generated grades or mastery. */
export function exampleFixture(pack: string, session: Session, writerId: string): EvidenceFixture {
  const entity = examples().find(n => n.entity.id === seedId(`${pack}:competency`))!.entity;
  if (entity.kind !== 'competency') throw new Error('Example competency missing');
  const now = session.startedAt;
  const content = { schemaVersion: 1, kind: 'snapshot', id: seedId(`${session.id}:snapshot`), createdAt: now, updatedAt: now,
    sessionId: session.id, turnId: seedId(`${session.id}:turn`), exerciseId: seedId(`${session.id}:exercise`),
    submissionId: seedId(`${session.id}:submission`), submittedAt: now, exerciseText: 'Explain using an example.',
    responseText: 'Synthetic storage fixture response.', assistance: 'independent', contextKey: `${pack}.fixture` };
  const snapshot = snapshotSchema.parse({ ...content, contentHash: snapshotHash(content) });
  const event = eventSchema.parse({ schemaVersion: 1, kind: 'assessment.recorded', id: seedId(`${session.id}:event`),
    writerId, recordedAt: now, domainId: session.domainId, sessionId: session.id, transactionId: seedId(`${session.id}:transaction`),
    assessedAt: now, competencyId: entity.id, exerciseId: snapshot.exerciseId, exerciseType: 'explanation', contextKey: snapshot.contextKey,
    provenance: { kind: 'native_text', snapshotId: snapshot.id }, rubricSnapshot: entity.rubric,
    result: [{ criterionId: 'reason', dimensionId: 'explanation', level: 'supported', evidenceExcerpt: snapshot.responseText,
      rationale: 'Synthetic fixture only; no automatic grading has been performed.' }],
    assistance: snapshot.assistance, confidence: 'low', evaluatorVersion: 'fixture.v1' });
  return fixtureSchema.parse({ schemaVersion: 1, kind: 'evidence.fixture', snapshots: [snapshot], events: [event] });
}
