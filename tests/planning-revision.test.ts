import assert from 'node:assert/strict';
import { test } from 'node:test';
import { canonical, hash, newId, textHash } from '../src/core/canonical';
import { planningAttemptSchema, proposalFromPlanningAttempt } from '../src/core/planning-attempt';
import { verifyPlanningCheckpoint } from '../src/core/planning-checkpoint';
import type { PlanningContext } from '../src/core/planning-context';
import { inspectPlanningOutput, parsePlanningOutput } from '../src/core/planning-output';
import { OUTLINE_PLANNING_INSTRUCTIONS, OUTLINE_PLANNING_INSTRUCTIONS_V2, LESSON_PLANNING_INSTRUCTIONS,
  preparePlanningRequest, validatePlanningRequest } from '../src/core/planning-request';
import { planningDiagnosticReport, planningResultMessage } from '../src/obsidian/study-modal';
import { PlanningResponseStream, takePlanningCompletion } from '../src/providers/planning-response-stream';
import { SubscriptionPlanning } from '../src/providers/subscription-planning';
import { nativeAssessmentFixture } from './support/native-assessment';
import { outlineOutput, studyPlanningFixture } from './support/study-planning';
import { responseEvents, responseSse, streamResponse } from './support/subscription-responses';

test('new outline requests use the explicit draft revision contract while exact v1 requests remain valid', async () => {
  const f = await studyPlanningFixture(), previous = (await f.service.start(newId(), f.context)).proposal!;
  const context = await f.contexts.capture(f.areaId, 'outline', 'revision', 'Compare two sites.', previous);
  assert.equal(textHash(OUTLINE_PLANNING_INSTRUCTIONS), '02539a716ca221c7d07ba94888b61b329447401603969bd046c3affb268f5789');
  const old = preparePlanningRequest('fixture-model', context, 'study.outline.v1'), oldBytes = canonical(old);
  const next = preparePlanningRequest('fixture-model', context), body = JSON.parse(next.body);
  assert.equal(next.promptVersion, 'study.outline.v2'); assert.equal(body.instructions, OUTLINE_PLANNING_INSTRUCTIONS_V2);
  assert.match(body.instructions, /context\.previous is a review draft, not an approved catalog/);
  assert.match(body.instructions, /every competency and every goal MUST have kind:"new"/);
  assert.match(body.instructions, /complete replacement outline, never a patch/);
  assert.deepEqual(JSON.parse(body.input[0].content).context, context); assert.equal(next.contextHash, old.contextHash);
  assert.notEqual(next.requestHash, old.requestHash); assert.deepEqual(body.tools, []); assert.equal(body.store, false);
  assert.equal(canonical(validatePlanningRequest(old, context)), oldBytes);
  for (const altered of [{ ...old, promptVersion: 'study.outline.v2' as const }, { ...next, promptVersion: 'study.outline.v1' as const }])
    assert.throws(() => validatePlanningRequest(altered, context), /planning_request_refused/);
  const forgedBody = canonical({ ...body, instructions: OUTLINE_PLANNING_INSTRUCTIONS });
  assert.throws(() => validatePlanningRequest({ ...next, body: forgedBody, requestHash: textHash(forgedBody), requestBytes: Buffer.byteLength(forgedBody) }, context));
  assert.throws(() => preparePlanningRequest('fixture-model', context, 'study.lesson.v1'));
  await f.workflow.approve({ id: previous.id, hash: hash(previous) });
  const lesson = await f.contexts.capture(f.areaId, 'lesson', 'initial'), request = preparePlanningRequest('fixture-model', lesson);
  assert.equal(request.promptVersion, 'study.lesson.v1'); assert.equal(JSON.parse(request.body).instructions, LESSON_PLANNING_INSTRUCTIONS);
  assert.throws(() => preparePlanningRequest('fixture-model', lesson, 'study.outline.v2'));
});

test('saved v1 completed planning proof remains readable and approvable offline after the prompt upgrade', async () => {
  const f = await studyPlanningFixture(), current = await f.service.start(newId(), f.context);
  const id = newId(), proposalId = newId(), request = preparePlanningRequest('fixture-model', f.context, 'study.outline.v1');
  const originalStart = (await f.attempts.history(current.attempt.state.id))[0]!.state;
  const prepared = planningAttemptSchema.parse({ ...originalStart, id, operationId: id, proposalId, request, actionHash: hash({ id, context: f.context }) });
  let saved = await f.attempts.claim(prepared, () => {});
  saved = await f.attempts.append({ ...saved.state, status: 'dispatching', revision: 1, previous: saved.digest }, saved);
  const stream = new PlanningResponseStream(id, request, f.context);
  for (const event of responseEvents(current.attempt.state.draft)) stream.accept(event);
  const completed = takePlanningCompletion(stream.completion, id, request);
  const validated = planningAttemptSchema.parse({ ...current.attempt.state, id, operationId: id, proposalId, request,
    actionHash: prepared.actionHash, revision: 2, previous: saved.digest,
    completion: { ...current.attempt.state.completion, operationId: id, requestHash: request.requestHash,
      outputHash: textHash(completed.text), responseId: completed.responseId } });
  await f.attempts.append(validated, saved);
  const proposal = proposalFromPlanningAttempt(validated); await f.workflow.importModelProposal(proposal);
  const before = new Map(f.io.files), calls = f.provider.calls;
  const offline = f.create({ identity() { throw new Error('no provider'); }, open() { throw new Error('no provider'); } });
  assert.equal((await offline.recover(id)).published, true); assert.deepEqual(f.io.files, before);
  assert.equal(canonical(planningAttemptSchema.parse(JSON.parse(canonical(validated)))), canonical(validated));
  await f.workflow.approve({ id: proposal.id, hash: hash(proposal) });
  assert.ok((await f.areas.read(f.areaId)).area.outline); assert.equal(f.provider.calls, calls);
  for (const [path, text] of before) if (path !== f.catalog.path(f.areaId)) assert.equal(f.io.files.get(path), text);
});

test('unapproved draft identities remain rejected with fixed role-specific explanations', async () => {
  const f = await studyPlanningFixture(), previous = (await f.service.start(newId(), f.context)).proposal!;
  assert.equal(previous.kind, 'study.outline-proposal'); if (previous.kind !== 'study.outline-proposal') return;
  const context = await f.contexts.capture(f.areaId, 'outline', 'revision', 'Shorten the outline.', previous);
  for (const role of ['domain', 'competency', 'goal', 'unit'] as const) {
    const output = outlineOutput(context);
    if (role === 'domain') output.domain = { kind: 'reuse', id: previous.outline.primaryDomainId };
    if (role === 'competency') output.competencies = [{ kind: 'reuse', key: 'site', id: previous.outline.policies[0]!.competencyId, policy: 'preserve' }];
    if (role === 'goal') output.goals = [{ kind: 'reuse', key: 'choice', id: previous.outline.units[0]!.goalIds[0]! }];
    if (role === 'unit') output.units[0]!.reuseId = previous.outline.units[0]!.id;
    assert.throws(() => parsePlanningOutput(JSON.stringify(output), context), /planning_output_refused/);
    assert.deepEqual(inspectPlanningOutput(JSON.stringify(output), context), {
      version: 'study.planning-output-diagnostic.v1', code: `unapproved_${role}_reference`,
    });
  }
  const output = outlineOutput(context); output.inputHash = hash('wrong');
  assert.equal(inspectPlanningOutput(JSON.stringify(output), context).code, 'input_hash_mismatch');
  const invalid = JSON.stringify({ ...outlineOutput(context), private_field: 'PRIVATE error or token' });
  assert.deepEqual(inspectPlanningOutput(invalid, context), { version: 'study.planning-output-diagnostic.v1', code: 'output_invalid' });
  assert.equal(inspectPlanningOutput('{PRIVATE invalid JSON', context).code, 'output_invalid');
  assert.equal(inspectPlanningOutput(JSON.stringify(outlineOutput(context)), context).code, 'no_failure_reproduced');
});

test('approved definitions and unchanged units still support exact reuse', async () => {
  const f = await studyPlanningFixture(), previous = (await f.service.start(newId(), f.context)).proposal!;
  await f.workflow.approve({ id: previous.id, hash: hash(previous) });
  const context = await f.contexts.capture(f.areaId, 'outline', 'revision', 'Keep the plan and explain its sequence.', previous);
  const outline = context.approved!.outline, unit = outline.units[0]!;
  f.provider.output = () => ({ version: 'study.outline-output.v1', inputHash: hash(context),
    domain: { kind: 'reuse', id: outline.primaryDomainId },
    competencies: [{ kind: 'reuse', key: 'site', id: outline.policies[0]!.competencyId, policy: 'preserve' }],
    goals: [{ kind: 'reuse', key: 'choice', id: unit.goalIds[0]! }],
    units: [{ key: 'first', title: unit.title, objective: unit.objective, goalKeys: ['choice'], reuseId: unit.id }],
    citations: [], rationale: 'Start with site constraints to make the comparison understandable.' });
  const result = await f.service.start(newId(), context); assert.equal(result.published, true);
  assert.equal(result.proposal?.kind, 'study.outline-proposal'); if (result.proposal?.kind !== 'study.outline-proposal') return;
  assert.deepEqual(result.proposal.outline.policies, outline.policies);
  assert.ok(result.proposal.outline.definitions.every(d => d.mode === 'reuse'));
  assert.deepEqual(result.proposal.outline.units, outline.units);
  await f.workflow.approve({ id: result.proposal.id, hash: hash(result.proposal) });
});

test('failed native revision preserves the initial draft and allows one separate v2 revision before local approval', async () => {
  const f = await studyPlanningFixture(), native = await nativeAssessmentFixture(true);
  const provider = new SubscriptionPlanning(() => ({ sessions: native.sessions, ...native.selected }), native.scope, native.admission);
  const admitted = native.admission.wrapPlanning(provider, (...args) => verifyPlanningCheckpoint(f.attempts, f.contexts, f.writer, f.owner, ...args));
  const service = f.create(admitted); let invalidReuse = false;
  native.response(init => {
    const body = JSON.parse(String(init.body)), context = JSON.parse(body.input[0].content).context as PlanningContext;
    assert.equal(body.instructions, OUTLINE_PLANNING_INSTRUCTIONS_V2);
    const output = outlineOutput(context);
    if (context.previous?.kind === 'study.outline-proposal') {
      if (invalidReuse) {
        output.competencies = [{ kind: 'reuse', key: 'site', id: context.previous.outline.policies[0]!.competencyId, policy: 'preserve' }];
        output.goals = [{ kind: 'reuse', key: 'choice', id: context.previous.outline.units[0]!.goalIds[0]! }];
      } else output.units[0]!.title = 'Compare two realistic street sites';
    }
    return streamResponse(responseSse(responseEvents(JSON.stringify(output))), 113);
  });
  try {
    const first = (await service.start(newId(), f.context)).proposal!;
    const context = await f.contexts.capture(f.areaId, 'outline', 'revision', 'Compare two realistic sites.', first);
    const initialFiles = new Map(f.io.files); invalidReuse = true;
    const failedId = newId(), failed = await service.start(failedId, context);
    assert.equal(failed.attempt.state.status, 'failed'); assert.equal(failed.proposal, null);
    assert.equal(failed.attempt.state.diagnostic?.code, 'subscription_invalid_output');
    assert.equal(failed.attempt.state.diagnostic?.transport?.stream?.rejectionStage, 'planning_output');
    const beforeInspection = new Map(f.io.files), report = JSON.parse(planningDiagnosticReport(failed));
    assert.equal(report.outputValidation.code, 'unapproved_competency_reference');
    assert.match(planningResultMessage(failed), /not in the agreed outline/);
    assert.ok(!JSON.stringify(report).includes(first.id)); assert.ok(!JSON.stringify(report).includes('generated-access-token'));
    assert.equal(report.request, undefined); assert.equal(report.draft, undefined);
    await service.recover(failedId); assert.deepEqual(f.io.files, beforeInspection); assert.equal(native.requests.length, 2);
    assert.deepEqual(await f.store.proposal(first.id), first);
    assert.equal((await f.areas.read(f.areaId)).area.outline, undefined);
    // Existing session behavior clears readiness on failure. Simulate the next
    // explicit connection/catalog action, never automatic request recovery.
    assert.equal(native.sessions.connected, false);
    await native.sessions.models(native.registration.id);
    assert.equal(native.requests.length, 2);
    invalidReuse = false;
    const revised = await service.start(newId(), context);
    assert.equal(revised.published, true); assert.equal(revised.attempt.state.request.promptVersion, 'study.outline.v2');
    assert.equal(revised.proposal?.kind, 'study.outline-proposal');
    if (revised.proposal?.kind !== 'study.outline-proposal') return;
    assert.equal(revised.proposal.outline.units[0]!.title, 'Compare two realistic street sites');
    assert.ok(revised.proposal.outline.definitions.every(d => d.mode === 'create'));
    assert.equal(native.requests.length, 3); assert.equal((await f.areas.read(f.areaId)).area.outline, undefined);
    await f.workflow.approve({ id: revised.proposal.id, hash: hash(revised.proposal) });
    assert.equal((await f.workflow.selectedOutline(f.areaId)).proposal.id, revised.proposal.id);
    const after = new Map(f.io.files);
    await f.create({ identity() { throw new Error('offline'); }, open() { throw new Error('offline'); } }).recover(failedId);
    assert.deepEqual(f.io.files, after); assert.equal(native.requests.length, 3);
    for (const [path, text] of initialFiles) if (path !== f.catalog.path(f.areaId)) assert.equal(f.io.files.get(path), text);
    for (const [path, text] of beforeInspection) if (path.includes(failedId)) assert.equal(f.io.files.get(path), text);
    assert.equal(f.catalog.entities().filter(e => e.kind === 'session').length, 0);
  } finally { provider.invalidate(); await provider.settled(); await native.remove(); }
});

test('output inspection never overrides terminal failure or invents a reason for interrupted delivery', async () => {
  const f = await studyPlanningFixture(); f.provider.events = text => responseEvents(text).slice(0, -1);
  const failed = await f.service.start(newId(), f.context), before = new Map(f.io.files);
  assert.equal(JSON.parse(planningDiagnosticReport(failed)).outputValidation, undefined);
  const supplied = structuredClone(failed);
  supplied.attempt.state.diagnostic = { version: 'study.planning-diagnostic.v1', stage: 'provider', code: 'subscription_invalid_output',
    transport: { httpStatus: 200, contentType: 'missing', receivedBytes: 10, bodyShape: 'stream', remoteCode: null,
      stream: { eventsSeen: 2, eventsAccepted: 1, lastAcceptedEvent: 'response.output_item.done', rejectedEvent: 'response.completed',
        rejectedEventTypeSha256: null, rejectedItemType: null, rejectionStage: 'planning_output' } } };
  const report = JSON.parse(planningDiagnosticReport(supplied));
  assert.equal(report.outputValidation.code, 'no_failure_reproduced'); assert.equal(report.status, 'failed');
  assert.equal(report.delivery, 'uncertain'); assert.equal(supplied.proposal, null);
  await f.service.recover(failed.attempt.state.id); assert.equal(f.provider.calls, 1); assert.deepEqual(f.io.files, before);
});
