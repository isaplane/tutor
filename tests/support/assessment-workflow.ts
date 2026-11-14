import { hash, newId } from '../../src/core/canonical';
import { createNote } from '../../src/core/catalog';
import { dialogBody } from '../../src/core/dialog-note';
import { lessonStateSchema } from '../../src/core/lesson-state';
import { captureAssessmentSource, prepareNativeAssessment } from '../../src/core/native-assessment';
import { AssessmentService } from '../../src/core/assessments';
import { AssessmentWorkflow } from '../../src/core/assessment-workflow';
import { MasteryService } from '../../src/core/mastery-service';
import { verifyAssessmentCheckpoint } from '../../src/core/assessment-checkpoint';
import { defaultLearningPreferences } from '../../src/core/learning-preferences';
import { AssessmentStore } from '../../src/storage/assessments';
import { NativeAssessmentStore } from '../../src/storage/native-assessments';
import { NativeSubscriptionAdmission } from '../../src/providers/subscription-native-admission';
import { FixtureAssessments, proposalFor } from './assessment-attempt';
import { setup } from './memory';
import { responseEvents, responseSse, streamResponse } from './subscription-responses';

/** Generated native assertions, in-memory source/records, fake provider output.
 * No native account, real learner or actual Windows UI is attested. */
export async function workflowFixture(pack: 'statistics' | 'language' = 'statistics') {
  const f = await setup(pack), preferences = defaultLearningPreferences(), provider = new FixtureAssessments();
  const identity = provider.identity.bind(provider); provider.identity = id => ({ ...identity(id), origin: 'native' });
  provider.response = (snapshot, target) => {
    const proposal = proposalFor(snapshot, target); proposal.results.forEach(result => { result.level = 'supported'; });
    return streamResponse(responseSse(responseEvents(JSON.stringify(proposal))), 127);
  };
  const state = lessonStateSchema.parse({ schemaVersion: 3, kind: 'tutor.lesson', sessionId: f.session.id, domainId: f.session.domainId,
    turnId: newId(), exerciseId: newId(), pack, recordedAt: f.session.startedAt, revision: 0, previous: null,
    status: 'active', attemptCount: 0, dialog: { turn: 1 }, provider: { id: 'subscription', modelId: 'fixture-model',
      transport: 'subscription.responses.v1', binding: hash('generated-teaching') }, selection: { definitionIds: [], excerpts: [] } });
  let text = createNote(f.session, dialogBody(state, 'Explain this generated question.'))
    .replace('### You 1\n\n', '### You 1\nGenerated independent answer.\n\n');
  const originalText = text; f.io.files.set(f.sessionPath, text);
  const store = new AssessmentStore(f.io, 'Learning'), receipts = new NativeAssessmentStore(f.io, 'Learning');
  const selected = { registration: newId(), model: 'fixture-model', reviewed: true, ready: true };
  const admission = new NativeSubscriptionAdmission(() => selected, () => true);
  let checkpoint = async () => {}, writable = async () => {}, drain = async () => {};
  const admitted = admission.wrapAssessment(provider, async (...args) => {
    await checkpoint(); await verifyAssessmentCheckpoint(store, f.ledger, f.catalog, ...args); await workflow.checkpoint(args[3]);
  });
  const service = new AssessmentService(store, f.ledger, f.catalog, admitted), mastery = new MasteryService(f.ledger, store, f.catalog);
  const createWorkflow = (assessmentService = service) => new AssessmentWorkflow(receipts, assessmentService, mastery, f.catalog,
    () => preferences, async action => action.source.sessionId === f.session.id ? text : undefined, () => writable(), () => drain());
  const workflow = createWorkflow();
  const capture = () => captureAssessmentSource(state, text);
  const prepare = (assistance: unknown = 'independent', contextKey = `${pack}.${pack === 'statistics' ? 'sample_size' : 'literal_meaning'}`) =>
    prepareNativeAssessment(f.catalog, capture(), { competencyId: f.competencyId, contextKey, assistance }, f.writer, f.owner);
  return { ...f, preferences, provider, state, store, receipts, service, mastery, selected, admission, workflow, capture, prepare,
    createWorkflow, originalText, text: () => text,
    edit: (value: string, notify = true) => { text = value; if (notify) workflow.sourceChanged(f.session.id, text); },
    beforeCheckpoint: (value: typeof checkpoint) => { checkpoint = value; },
    beforeWrite: (value: typeof writable) => { writable = value; },
    drain: (value: typeof drain) => { drain = value; },
  };
}
