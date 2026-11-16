import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bytes, newId } from '../src/core/canonical';
import { preparePlanningRequest } from '../src/core/planning-request';
import { PLANNING_OUTPUT_BYTES } from '../src/core/planning-output';
import { prepareAssessmentRequest } from '../src/core/assessment-request';
import { prepareSubscriptionRequest } from '../src/core/subscription-request';
import type { PlanningContext } from '../src/core/planning-context';
import { verifyPlanningCheckpoint } from '../src/core/planning-checkpoint';
import { SubscriptionPlanning } from '../src/providers/subscription-planning';
import { SubscriptionResponseClient, SubscriptionResponseFailure } from '../src/providers/subscription-responses';
import { SubscriptionSseDecoder, SUBSCRIPTION_RESPONSE_LIMITS } from '../src/providers/subscription-response-stream';
import { PLANNING_RESPONSE_LIMITS } from '../src/providers/planning-response-limits';
import { planningStreamDiagnosticSchema, streamDiagnosticSchema } from '../src/providers/subscription-stream-diagnostic';
import { planningResultMessage } from '../src/obsidian/study-modal';
import { outlineOutput, studyPlanningFixture } from './support/study-planning';
import { nativeAssessmentFixture } from './support/native-assessment';
import { assessmentFixture } from './support/assessment';
import { responseEvents, responseSse, streamResponse, FIXTURE_SUBSCRIPTION_POLICY } from './support/subscription-responses';

function outlineText(context: PlanningContext): string {
  const output = outlineOutput(context), skill = output.competencies[0]!, goal = output.goals[0]!;
  assert.equal(skill.kind, 'new'); assert.equal(goal.kind, 'new');
  if (output.domain.kind === 'new') output.domain.description = 'Connect observations to practical decisions. '.repeat(65);
  if (skill.kind === 'new') skill.description = 'Explain the constraints using concrete examples. '.repeat(60);
  if (goal.kind === 'new') goal.performanceStandard = 'Justify a choice and explain its limitations. '.repeat(65);
  return JSON.stringify(output);
}
function fragmentedEvents(text: string): Record<string, unknown>[] {
  let split = false;
  return responseEvents(text).flatMap(event => {
    if (event.type !== 'response.output_text.delta') return [event];
    if (split) return []; split = true;
    return Array.from({ length: Math.ceil(text.length / 2) }, (_, index) => ({ ...event, delta: text.slice(index * 2, index * 2 + 2) }));
  }).map((event, sequence_number) => ({ ...event, sequence_number }));
}

for (const ending of ['completed', 'interrupted', 'unknown_event'] as const) test(`fragmented planning above 512 KiB with ${ending} retains terminal authority and no-resend recovery`, async () => {
  const f = await studyPlanningFixture(), native = await nativeAssessmentFixture(true);
  const provider = new SubscriptionPlanning(() => ({ sessions: native.sessions, ...native.selected }), native.scope, native.admission);
  const admitted = native.admission.wrapPlanning(provider, (...args) => verifyPlanningCheckpoint(f.attempts, f.contexts, f.writer, f.owner, ...args));
  const service = f.create(admitted); let receivedText = '';
  try {
    native.response(init => {
      const context = JSON.parse(JSON.parse(String(init.body)).input[0].content).context as PlanningContext;
      receivedText = outlineText(context); const events = fragmentedEvents(receivedText);
      if (ending === 'interrupted') events.pop();
      if (ending === 'unknown_event') events[events.length - 1] = { type: 'response.private_unknown', sequence_number: events.length - 1 };
      const wire = responseSse(events); assert.ok(bytes(wire) > 512 * 1024); assert.ok(events.length > 4096);
      assert.ok(bytes(receivedText) < 12 * 1024);
      const response = streamResponse(wire, 4096); response.headers.delete('content-type'); return response;
    });
    const result = await service.start(newId(), f.context);
    if (ending === 'completed') {
      assert.equal(result.attempt.state.status, 'validated', JSON.stringify(result.attempt.state.diagnostic));
      assert.equal(result.published, true); assert.ok(result.proposal);
    } else {
      assert.equal(result.attempt.state.status, 'failed'); assert.equal(result.published, false); assert.equal(result.proposal, null);
      const diagnostic = result.attempt.state.diagnostic!, trace = diagnostic.transport!.stream!;
      assert.equal(diagnostic.code, ending === 'interrupted' ? 'subscription_stream_interrupted' : 'subscription_unexpected_capability');
      assert.ok(trace.eventsSeen > 4096); planningStreamDiagnosticSchema.parse(trace);
      assert.equal(streamDiagnosticSchema.safeParse(trace).success, false);
      assert.ok(!JSON.stringify(diagnostic).includes('response.private_unknown'));
    }
    assert.equal(result.attempt.state.draft, receivedText);
    assert.equal((await f.areas.read(f.areaId)).area.outline, undefined);
    const before = new Map(f.io.files); await f.create().recover(result.attempt.state.id);
    assert.deepEqual(f.io.files, before); assert.equal(native.requests.length, 1);
  } finally { provider.invalidate(); await provider.settled(); await native.remove(); }
});

function client(response: () => Response) {
  return new SubscriptionResponseClient(async () => response(), FIXTURE_SUBSCRIPTION_POLICY, undefined, undefined,
    FIXTURE_SUBSCRIPTION_POLICY, FIXTURE_SUBSCRIPTION_POLICY);
}
function isFailure(code: string) {
  return (error: unknown) => error instanceof SubscriptionResponseFailure && error.code === code;
}

test('planning accepts a valid quoted outline whose terminal frames exceed the old 64 KiB event budget', async () => {
  const f = await studyPlanningFixture(), output = outlineOutput(f.context), quoted = '"'.repeat(4000);
  const skill = output.competencies[0]!, goal = output.goals[0]!;
  if (output.domain.kind === 'new') output.domain.description = quoted;
  if (skill.kind === 'new') { skill.description = quoted; skill.criterion = quoted; }
  if (goal.kind === 'new') goal.performanceStandard = quoted;
  output.rationale = quoted; output.units[0]!.objective = quoted;
  const text = JSON.stringify(output), events = responseEvents(text);
  assert.ok(bytes(text) < PLANNING_OUTPUT_BYTES);
  assert.ok(bytes(responseSse([events.at(-1)!])) > SUBSCRIPTION_RESPONSE_LIMITS.eventBytes);
  const instance = client(() => streamResponse(responseSse(events), 4096));
  const result = await instance.plan(newId(), preparePlanningRequest('fixture-model', f.context), f.context, 'generated', new AbortController().signal);
  assert.deepEqual(result.output, output); assert.equal(result.text, text); assert.ok(result.completion); assert.equal(instance.requestCount, 1);
});

test('planning still bounds declared and streamed response sizes, error bodies, individual events and output text', async () => {
  const f = await studyPlanningFixture(), request = preparePlanningRequest('fixture-model', f.context);
  const comment = ':' + 'x'.repeat(1021) + '\n\n'; assert.equal(bytes(comment), 1024);
  const cases = [
    { response: () => new Response('', { headers: { 'content-length': String(PLANNING_RESPONSE_LIMITS.streamBytes + 1) } }), code: 'subscription_http_response_bounds' },
    { response: () => streamResponse(comment.repeat(PLANNING_RESPONSE_LIMITS.streamBytes / 1024 + 1), 4096), code: 'subscription_http_response_bounds' },
    { response: () => new Response('x'.repeat(SUBSCRIPTION_RESPONSE_LIMITS.errorBytes + 1), { status: 429 }), code: 'subscription_http_response_bounds' },
    { response: () => streamResponse(':' + 'x'.repeat(PLANNING_RESPONSE_LIMITS.eventBytes) + '\n\n', 4096), code: 'subscription_event_bounds' },
    { response: () => streamResponse(responseSse(responseEvents('x'.repeat(PLANNING_OUTPUT_BYTES + 1))), 4096), code: 'subscription_output_bounds' },
  ];
  for (const { response, code } of cases) {
    const instance = client(response);
    await assert.rejects(instance.plan(newId(), request, f.context, 'generated', new AbortController().signal), isFailure(code));
    assert.equal(instance.requestCount, 1);
  }
});

test('planning event counts stop at their finite cap and preserve diagnostic cross-field checks', () => {
  const encoded = new TextEncoder().encode('data: {"type":"fixture"}\n\n'.repeat(PLANNING_RESPONSE_LIMITS.events));
  const decoder = new SubscriptionSseDecoder('planning');
  assert.equal([...decoder.push(encoded)].length, PLANNING_RESPONSE_LIMITS.events);
  assert.throws(() => [...decoder.push(new TextEncoder().encode('data: {"type":"fixture"}\n\n'))], /event_bounds/);
  const diagnostic = { eventsSeen: 5000, eventsAccepted: 5000, lastAcceptedEvent: 'response.output_text.delta',
    rejectedEvent: null, rejectedItemType: null, rejectionStage: null };
  planningStreamDiagnosticSchema.parse(diagnostic); assert.equal(streamDiagnosticSchema.safeParse(diagnostic).success, false);
  assert.equal(planningStreamDiagnosticSchema.safeParse({ ...diagnostic, eventsAccepted: 4999 }).success, false);
  assert.equal(planningStreamDiagnosticSchema.safeParse({ ...diagnostic, eventsSeen: PLANNING_RESPONSE_LIMITS.events + 1 }).success, false);
});

test('teaching and assessment keep their original stream and per-event budgets when planning is enabled', async () => {
  const assessment = assessmentFixture(), request = prepareAssessmentRequest('fixture-model', assessment.snapshot, assessment.target);
  for (const purpose of ['teaching', 'assessment'] as const) for (const bound of ['stream', 'event'] as const) {
    const instance = client(() => bound === 'stream' ? new Response('x'.repeat(SUBSCRIPTION_RESPONSE_LIMITS.streamBytes + 1)) :
      streamResponse(':' + 'x'.repeat(SUBSCRIPTION_RESPONSE_LIMITS.eventBytes) + '\n\n'));
    const signal = new AbortController().signal;
    const result = purpose === 'teaching' ? instance.respond(prepareSubscriptionRequest('fixture-model', 'fixture'), 'generated', signal) :
      instance.assess(newId(), request, assessment.snapshot, assessment.target, 'generated', signal);
    await assert.rejects(result, isFailure(bound === 'stream' ? 'subscription_http_response_bounds' : 'subscription_event_bounds'));
    assert.equal(instance.requestCount, 1);
  }
});

test('saved planning size-limit failures explain a local transfer bound without suggesting a retry', async () => {
  const f = await studyPlanningFixture();
  f.provider.before = async () => { throw new Error('subscription_http_response_bounds'); };
  const view = await f.service.start(newId(), f.context);
  assert.match(planningResultMessage(view), /Tutor’s transfer size limit/);
  assert.match(planningResultMessage(view), /No automatic retry/);
});
