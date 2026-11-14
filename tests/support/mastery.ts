import { newId } from '../../src/core/canonical';
import { createNote } from '../../src/core/catalog';
import { AssessmentService } from '../../src/core/assessments';
import type { AssessmentSubmission } from '../../src/core/assessments';
import type { AssessmentAttempt } from '../../src/core/assessment-attempt';
import { createMasteryPolicy } from '../../src/core/mastery-policy';
import { MasteryService } from '../../src/core/mastery-service';
import { eventSchema, sessionSchema } from '../../src/core/schemas';
import type { LearningEvent } from '../../src/core/schemas';
import { attemptFixture, proposalFor } from './assessment-attempt';
import { responseEvents, responseSse, streamResponse } from './subscription-responses';

/** Entirely generated, memory-only native-condition assertions for the policy.
 * This does NOT attest native transport/capture or actual learner mastery. */
export async function masteryFixture(pack: 'statistics' | 'language' = 'statistics', nativeConditions = true) {
  const f = await attemptFixture(pack), identity = f.provider.identity.bind(f.provider);
  if (nativeConditions) f.provider.identity = sessionId => ({ ...identity(sessionId), origin: 'native' });
  const secondSession = sessionSchema.parse({ ...f.session, id: newId() });
  f.catalog.update(`Learning/${secondSession.id}.md`, createNote(secondSession, 'Generated second session'));
  const rules = { id: `${pack}.test.mastery`, revision: 'provisional.1', acceptedConfidence: ['moderate', 'high'] as ('moderate' | 'high')[],
    criteria: [{ criterionId: 'reason', acceptedLevels: ['supported'] }, { criterionId: 'application', acceptedLevels: ['demonstrated'] }],
    minimumSuccesses: 3, minimumSessions: 2, contradictionRecoverySuccesses: 2,
    conditions: ['a', 'b'].map(contextKey => ({ contextKey, exerciseType: 'explanation', minimumSuccesses: 1 })) };
  const policy = createMasteryPolicy(f.catalog, f.target.competency.id, rules);
  const mastery = new MasteryService(f.ledger, f.store, f.catalog);
  let sequence = 0;
  const add = async (options: Partial<AssessmentSubmission> & { failure?: boolean; confidence?: 'low' | 'moderate' | 'high'; time?: string; gradedAt?: string } = {}) => {
    const { failure = false, confidence = 'moderate', time, gradedAt, ...overrides } = options;
    const index = ++sequence;
    const now = time ?? new Date(Date.parse('2026-11-14T18:00:00.000Z') + index * 60000).toISOString();
    f.provider.response = (snapshot, target) => {
      const proposal = proposalFor(snapshot, target); proposal.confidence = confidence;
      proposal.results = proposal.results.map(r => ({ ...r,
        level: r.criterionId === 'reason' ? (failure ? 'unsupported' : 'supported') : 'demonstrated' }));
      return streamResponse(responseSse(responseEvents(JSON.stringify(proposal))), 200);
    };
    let clock = now;
    f.provider.afterTerminal = async () => { clock = gradedAt ?? now; };
    const service = new AssessmentService(f.store, f.ledger, f.catalog, f.provider, () => clock);
    return (await service.start({ ...f.input, actionId: newId(), turnId: newId(), exerciseId: newId(),
      exerciseText: `Generated distinct question ${index}`, contextKey: 'a', ...overrides })).attempt.state;
  };
  const append = async (values: LearningEvent[]) => f.ledger.importFixture({ schemaVersion: 1, kind: 'evidence.fixture', snapshots: [], events: values });
  const invalidate = (state: AssessmentAttempt) => eventSchema.parse({ ...state.submittedEvent, id: newId(), transactionId: newId(),
    kind: 'response.invalidated', reason: 'edited_after_submission' });
  const supersede = (original: AssessmentAttempt, replacementId: string) => {
    const { snapshotId: _snapshot, ...envelope } = original.submittedEvent as Extract<LearningEvent, { kind: 'response.submitted' }>;
    void _snapshot;
    return eventSchema.parse({ ...envelope, id: newId(), transactionId: newId(), kind: 'assessment.superseded',
      originalEventId: original.attemptId, replacementEventId: replacementId, reason: 'Generated correction' });
  };
  const reliable = async () => [await add(), await add({ contextKey: 'b' }), await add({ sessionId: secondSession.id })];
  const query = (limit = 32) => mastery.query(f.target.competency.id, policy, limit);
  return { ...f, secondSession, policy, rules, mastery, add, append, invalidate, supersede, reliable, query };
}
