import assert from 'node:assert/strict';
import { test } from 'node:test';
import FoundationPlugin from '../src/main';
import { hash, newId } from '../src/core/canonical';
import { runtimeAtLeast } from '../src/core/runtime-version';
import { verifyPlanningCheckpoint } from '../src/core/planning-checkpoint';
import { preparePlanningRequest } from '../src/core/planning-request';
import type { PlanningContext } from '../src/core/planning-context';
import { SubscriptionPlanning } from '../src/providers/subscription-planning';
import { SubscriptionResponseClient } from '../src/providers/subscription-responses';
import { VAULT_MARKER, VAULT_MARKER_TEXT } from '../src/obsidian/disposable';
import { AppStub, Plugin as PluginStub } from './support/obsidian';
import { nativeAssessmentFixture } from './support/native-assessment';
import { outlineOutput, studyPlanningFixture } from './support/study-planning';
import { responseEvents, responseSse, streamResponse, FIXTURE_SUBSCRIPTION_POLICY } from './support/subscription-responses';

async function fixture() {
  const native = await nativeAssessmentFixture(true), f = await studyPlanningFixture();
  native.response(init => {
    const context = JSON.parse(JSON.parse(String(init.body)).input[0].content).context as PlanningContext;
    return streamResponse(responseSse(responseEvents(JSON.stringify(outlineOutput(context)))), 113);
  });
  const provider = new SubscriptionPlanning(() => ({ sessions: native.sessions, ...native.selected }), native.scope, native.admission);
  const admitted = native.admission.wrapPlanning(provider, (...args) => verifyPlanningCheckpoint(f.attempts, f.contexts, f.writer, f.owner, ...args));
  return { ...f, native, provider, admitted, service: f.create(admitted), async remove() {
    provider.invalidate(); await provider.settled(); await native.remove();
  } };
}

test('selected native planning sends the exact durable request once and releases protected ownership before publication', async () => {
  const f = await fixture();
  try {
    const id = newId(), authCalls = f.native.http.calls.length;
    f.native.beforeHttp(async init => {
      const saved = (await f.attempts.load(id))!.state;
      assert.equal(init.body, saved.request.body); assert.equal(saved.status, 'dispatching');
      assert.equal(saved.provider.origin, 'native'); assert.equal(saved.draft, '');
    });
    const result = await f.service.start(id, f.context);
    assert.equal(result.attempt.state.status, 'validated'); assert.equal(result.published, true);
    assert.equal(f.native.requests.length, 1); assert.equal(f.native.http.calls.length, authCalls);
    await f.service.recover(id); assert.equal(f.native.requests.length, 1);
    assert.notEqual(f.native.sessions.assessmentBinding(f.native.registration.id, f.native.scope, f.areaId, 'fixture-model'),
      f.provider.identity(f.areaId).binding);
    // A second independent explicit operation can acquire the released owner.
    f.native.beforeHttp(async () => {});
    assert.equal((await f.service.start(newId(), f.context)).attempt.state.status, 'validated');
  } finally { await f.remove(); }
});

test('teaching and assessment admission do not implicitly enable planning HTTP', async () => {
  const f = await studyPlanningFixture(); let calls = 0;
  const client = new SubscriptionResponseClient(async () => { calls++; throw new Error(); }, FIXTURE_SUBSCRIPTION_POLICY,
    undefined, undefined, FIXTURE_SUBSCRIPTION_POLICY);
  await assert.rejects(client.plan(newId(), preparePlanningRequest('fixture-model', f.context), f.context, 'generated-token', new AbortController().signal), /inference_blocked/);
  assert.equal(calls, 0);
  const native = await nativeAssessmentFixture();
  try {
    const provider = new SubscriptionPlanning(() => ({ sessions: native.sessions, ...native.selected }), native.scope);
    assert.throws(() => provider.identity(f.areaId), /inference_blocked/);
  } finally { await native.remove(); }
});

test('native planning cannot dispatch without an exact fresh checkpoint or reuse its one-shot run', async () => {
  const f = await fixture();
  try {
    const identity = f.admitted.identity(f.areaId), id = newId(), run = f.admitted.open(id, identity, new AbortController().signal);
    const request = preparePlanningRequest('fixture-model', f.context);
    await assert.rejects(run.respond(request, f.context, async () => {}), /checkpoint_refused/);
    await assert.rejects(run.respond(request, f.context, async () => {})); run.close();
    assert.equal(f.native.requests.length, 0);
  } finally { await f.remove(); }
});

test('native purposes share one operation owner and selection changes refuse before any HTTP', async () => {
  const f = await fixture();
  try {
    const run = f.admitted.open(newId(), f.admitted.identity(f.areaId), new AbortController().signal);
    assert.throws(() => f.native.admitted.open(newId(), f.native.admitted.identity(f.native.session.id), new AbortController().signal), /in_progress/);
    run.close(); f.native.selected.reviewed = false;
    await assert.rejects(f.service.start(newId(), f.context), /preparation_refused/); assert.equal(f.native.requests.length, 0);
  } finally { await f.remove(); }
});

test('planning binding is scoped to selected registration, model, vault and study area without authentication', async () => {
  const f = await fixture();
  try {
    const first = f.provider.identity(f.areaId), calls = f.native.http.calls.length;
    assert.notEqual(first.binding, f.provider.identity(newId()).binding);
    const other = new SubscriptionPlanning(() => ({ sessions: f.native.sessions, ...f.native.selected }), hash('another-vault'), f.native.admission);
    assert.notEqual(first.binding, other.identity(f.areaId).binding); assert.equal(f.native.http.calls.length, calls);
    f.native.selected.model = 'unknown-model'; assert.throws(() => f.provider.identity(f.areaId));
  } finally { await f.remove(); }
});

test('assessment introduction floor remains available after phase-number version bumps in actual plugin commands', async () => {
  for (const version of ['0.3.18', '0.3.19', '0.3.25', '0.5.0', '0.5.1', '1.0.0']) {
    const app = new AppStub(); app.io.files.set(VAULT_MARKER, VAULT_MARKER_TEXT);
    const plugin = new FoundationPlugin(app.asApp(), { id: 'adaptive-learning-foundation', name: 'tutor', version,
      minAppVersion: '1.11.4', author: 'test', description: 'generated', isDesktopOnly: true });
    await plugin.onload(); const stub = plugin as unknown as PluginStub;
    assert.equal(stub.commands.some(c => c.id === 'assessment-results'), version !== '0.3.18');
    stub.unload(); await plugin.settled();
  }
  for (const version of ['bad', '0.5', '0.5.1-beta', '0.2.999']) assert.equal(runtimeAtLeast(version, [0, 3, 19]), false);
});
