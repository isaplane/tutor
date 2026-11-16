import { hash, newId } from '../../src/core/canonical';
import { CatalogRepository, createNote } from '../../src/core/catalog';
import { captureAssessmentSource, prepareNativeAssessment } from '../../src/core/native-assessment';
import { NativeGoalPlanner } from '../../src/core/native-planner';
import { AssessmentService } from '../../src/core/assessments';
import { MasteryService } from '../../src/core/mastery-service';
import { defaultLearningPreferences } from '../../src/core/learning-preferences';
import { lessonStateSchema } from '../../src/core/lesson-state';
import { AssessmentStore } from '../../src/storage/assessments';
import { NativeAssessmentStore } from '../../src/storage/native-assessments';
import { exampleSession, seedId } from '../../src/domain-packs/examples';
import { FixtureAssessments, proposalFor } from './assessment-attempt';
import { setup } from './memory';
import { responseEvents, responseSse, streamResponse } from './subscription-responses';

/** Generated native assertions and fake model output only; no real account,
 * existing vault or learner mastery. Source notes/receipts are exact linked data. */
export async function planningFixture() {
  const f = await setup(), notes = new CatalogRepository(f.io, f.catalog, 'Learning'), preferences = defaultLearningPreferences();
  const provider = new FixtureAssessments(), identity = provider.identity.bind(provider);
  provider.identity = id => ({ ...identity(id), origin: 'native' });
  provider.response = (snapshot, target) => {
    const proposal = proposalFor(snapshot, target); proposal.results.forEach(result => { result.level = 'supported'; });
    return streamResponse(responseSse(responseEvents(JSON.stringify(proposal))), 127);
  };
  const attempts = new AssessmentStore(f.io, 'Learning'), receipts = new NativeAssessmentStore(f.io, 'Learning');
  let time = f.session.startedAt, sequence = 0;
  const service = new AssessmentService(attempts, f.ledger, f.catalog, provider, () => time);
  const mastery = new MasteryService(f.ledger, attempts, f.catalog), planner = new NativeGoalPlanner(notes, f.ledger, attempts, receipts, mastery, () => preferences);
  const second = exampleSession('statistics', time); await notes.create(second, '# Generated session\n');
  const turns = new Map<string, number>();
  const add = async (options: { assistance?: 'independent' | 'guided'; second?: boolean; context?: string } = {}) => {
    sequence++; time = new Date(Date.parse(f.session.startedAt) + sequence * 3600000).toISOString();
    const session = options.second ? second : f.session, turn = (turns.get(session.id) ?? 0) + 1;
    turns.set(session.id, turn);
    const path = f.catalog.path(session.id)!;
    const before = await f.io.read(path), conversation = turn === 1 ? '# Lesson\n\n## Conversation\n\n' : before.slice(before.indexOf('# Lesson'), before.indexOf('## Your notes'));
    const text = createNote(session, `${conversation}### Tutor ${turn}\nGenerated distinct question ${sequence}.\n\n### You ${turn}\nGenerated answer ${sequence}.\n\n### Tutor reply ${turn}\nGenerated saved reply.\n\n## Your notes\nPreserve these notes.\n`);
    await f.io.write(path, text); f.catalog.update(path, text);
    const state = lessonStateSchema.parse({ schemaVersion: 3, kind: 'tutor.lesson', sessionId: session.id, domainId: session.domainId,
      turnId: newId(), exerciseId: newId(), pack: 'statistics', recordedAt: time, revision: 0, previous: null, status: 'active',
      attemptCount: 0, dialog: { turn }, provider: { id: 'subscription', modelId: 'fixture-model', transport: 'subscription.responses.v1', binding: hash('generated-planning') },
      selection: { definitionIds: [], excerpts: [] } });
    const draft = prepareNativeAssessment(f.catalog, captureAssessmentSource(state, text), { competencyId: f.competencyId,
      contextKey: options.context ?? 'statistics.sample_size', assistance: options.assistance ?? 'independent' }, f.writer, f.owner, time);
    await receipts.claim(draft.action, () => {}); const result = await service.start(draft.input); planner.invalidate();
    return { ...result, action: draft.action, path };
  };
  const reliable = async () => [await add(), await add({ second: true, context: 'statistics.repeated_sampling' }), await add()];
  return { ...f, notes, preferences, provider, attempts, receipts, service, mastery, planner, second, add, reliable,
    goalId: seedId('statistics:goal'), plan: () => planner.plan([seedId('statistics:goal')]) };
}
