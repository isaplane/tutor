import assert from 'node:assert/strict';
import { test } from 'node:test';
import { canonical, hash, newId } from '../src/core/canonical';
import { planningAttemptSchema } from '../src/core/planning-attempt';
import { planningFailureDiagnostic } from '../src/providers/planning-diagnostic';
import { SubscriptionResponseFailure } from '../src/providers/subscription-responses';
import { planningDiagnosticReport, planningResultMessage } from '../src/obsidian/study-modal';
import { outlineOutput, studyPlanningFixture } from './support/study-planning';

test('local normalization and graph failures retain their stage instead of implying a transport failure', async () => {
  for (const mode of ['normalization', 'graph'] as const) {
    const f = await studyPlanningFixture();
    if (mode === 'normalization') f.provider.output = context => {
      const output = outlineOutput(context), skill = output.competencies[0]!;
      assert.equal(skill.kind, 'new'); if (skill.kind === 'new') skill.contexts.pop(); return output;
    };
    else f.workflow.planningInput = async () => { throw new Error('study_catalog_incomplete'); };
    const result = await f.service.start(newId(), f.context);
    assert.equal(result.attempt.state.status, 'failed'); assert.equal(result.published, false);
    assert.equal(result.attempt.state.diagnostic?.stage, mode);
    assert.equal(result.attempt.state.diagnostic?.code, mode === 'normalization' ? 'planning_context_count' : 'study_catalog_incomplete');
    assert.equal(result.attempt.state.diagnostic?.transport, undefined);
  }
});

test('old failed attempts retain their canonical bytes and remain inspectable without invented diagnostics or resend', async () => {
  const f = await studyPlanningFixture(), id = newId();
  f.provider.before = async () => { throw new Error('PRIVATE unknown failure'); };
  const result = await f.service.start(id, f.context), state = structuredClone(result.attempt.state);
  delete state.diagnostic; const legacyText = canonical(state), legacyDigest = hash(state);
  // Generated legacy fixture only: emulate the exact diagnostic-free v1 terminal files.
  for (const path of [...f.io.files.keys()]) if (path.endsWith(`/${result.attempt.digest}.json`)) {
    f.io.files.delete(path); f.io.files.set(path.replace(result.attempt.digest, legacyDigest), legacyText);
  }
  assert.equal(canonical(planningAttemptSchema.parse(JSON.parse(legacyText))), legacyText);
  const before = new Map(f.io.files), fresh = f.create(), inspected = (await fresh.inspect(id))!;
  assert.equal(inspected.attempt.state.diagnostic, undefined); assert.equal(inspected.proposal, null);
  await fresh.recover(id); assert.deepEqual(f.io.files, before); assert.equal(f.provider.calls, 1);
  assert.equal(JSON.parse(planningDiagnosticReport(inspected)).diagnostic, null);
  assert.doesNotMatch(planningResultMessage(inspected), /accepted/);
});

test('diagnostics cannot attach to a prepared or validated attempt or authorize failed output', async () => {
  const f = await studyPlanningFixture(), id = newId(), result = await f.service.start(id, f.context);
  const diagnostic = planningFailureDiagnostic(new Error('subscription_http_timeout'), 'provider');
  const prepared = (await f.attempts.history(id))[0]!.state;
  for (const state of [prepared, result.attempt.state]) assert.equal(planningAttemptSchema.safeParse({ ...state, diagnostic }).success, false);
  assert.equal(result.published, true); assert.equal(result.attempt.state.diagnostic, undefined);
  assert.match(planningResultMessage({ ...result, published: false }), /validated but could not be opened/);
});

test('failure diagnostics retain only fixed codes and bounded transport fields, excluding private errors and IDs', () => {
  const privateText = 'PRIVATE token, path, source and account';
  const diagnostic = planningFailureDiagnostic(new SubscriptionResponseFailure('subscription_http_rejected', {
    httpStatus: 403, contentType: 'json', receivedBytes: 17, bodyShape: 'error', requestId: privateText, responseId: privateText,
  }, privateText, privateText), 'provider');
  assert.equal(diagnostic.code, 'subscription_http_rejected'); assert.equal(diagnostic.transport?.remoteCode, null);
  assert.ok(!JSON.stringify(diagnostic).includes('PRIVATE'));
  assert.deepEqual(planningFailureDiagnostic(new Error(privateText), 'graph'), {
    version: 'study.planning-diagnostic.v1', stage: 'graph', code: 'unknown',
  });
  for (const code of ['credential_lock_cleanup_failed', 'credential_revision_changed', 'oauth_model_catalog_expired'])
    assert.equal(planningFailureDiagnostic(new Error(code), 'provider').code, code);
});
