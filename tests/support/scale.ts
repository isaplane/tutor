import { CatalogIndex, createNote } from '../../src/core/catalog';
import { bytes, canonical, hash } from '../../src/core/canonical';
import { eventSchema, LIMITS } from '../../src/core/schemas';
import type { LearningEvent, Session } from '../../src/core/schemas';
import type { NoteIO } from '../../src/core/catalog';
import type { RecordIO } from '../../src/storage/io';
import { examples, seedId } from '../../src/domain-packs/examples';

/** Controlled synthetic history: 100 records per target; no learning quality claims. */
export async function generateScale(io: RecordIO & NoteIO, root: string, count: number) {
  if (!Number.isInteger(count) || count < 100 || count > 100000 || count % 100) throw new Error('Scale count must be 100..100000 in steps of 100');
  const writerId = seedId(`${root}:scale-writer`), runId = seedId(`${root}:scale-run`);
  const competencyIds: string[] = [];
  let firstEvent: LearningEvent | undefined;
  const template = examples().find(n => n.entity.id === seedId('statistics:competency'))!.entity;
  if (template.kind !== 'competency') throw new Error('Template');
  for (const note of examples()) await io.write(`${root}/Catalog/${note.entity.id}.md`, createNote(note.entity, note.body));
  for (let group = 0; group < count / 100; group++) {
    const competencyId = seedId(`${root}:competency:${group}`), sessionId = seedId(`${root}:session:${group}`);
    competencyIds.push(competencyId);
    const competency = { ...template, id: competencyId, conceptIds: [], name: `Scale ability ${group}` };
    const now = '2026-10-11T00:00:00.000Z';
    const session: Session = { schemaVersion: 1, kind: 'session', id: sessionId, createdAt: now, updatedAt: now,
      domainId: template.domainId, name: `Scale session ${group}`, mode: 'assessment', targetCompetencyIds: [competencyId],
      startedAt: now, status: 'completed', sources: [] };
    await io.write(`${root}/Catalog/${competencyId}.md`, createNote(competency, '# Synthetic ability'));
    await io.write(`${root}/Catalog/${sessionId}.md`, createNote(session, '# Synthetic record'));
    const transactionId = seedId(`${root}:transaction:${group}`), segmentId = seedId(`${root}:segment:${group}`);
    const events = Array.from({ length: 100 }, (_, offset) => eventSchema.parse({
      schemaVersion: 1, kind: 'assessment.recorded', id: seedId(`${root}:event:${group * 100 + offset}`),
      writerId, recordedAt: now, domainId: template.domainId, sessionId, transactionId, assessedAt: now,
      competencyId, exerciseId: seedId(`${root}:exercise:${group}:${offset}`), exerciseType: 'explanation', contextKey: 'scale.fixture',
      provenance: { kind: 'manual', reason: 'Synthetic scale fixture', sourceHash: hash('synthetic source') },
      rubricSnapshot: template.rubric,
      result: [{ criterionId: 'reason', dimensionId: 'explanation', level: 'supported', evidenceExcerpt: '', rationale: 'Synthetic fixture; no grading.' }],
      assistance: 'independent', confidence: 'low', evaluatorVersion: 'scale.fixture.v1',
    }));
    firstEvent ??= events[0];
    const segment = [canonical({ schemaVersion: 1, kind: 'segment.header', writerId, runId, segmentId }), ...events.map(canonical)].join('\n') + '\n';
    if (bytes(segment) > LIMITS.segmentBytes) throw new Error('Scale segment limit');
    await io.write(`${root}/Records/Events/${writerId}/${segmentId}.jsonl`, segment);
    await io.write(`${root}/Records/Commits/${transactionId}.json`, canonical({ schemaVersion: 1, kind: 'transaction.commit', id: transactionId,
      writerId, events: events.map(e => ({ id: e.id, contentHash: hash(e) })), snapshots: [] }));
  }
  const catalog = new CatalogIndex(); await catalog.rebuild(io);
  return { catalog, competencyIds, firstEvent: firstEvent!, writerId };
}
