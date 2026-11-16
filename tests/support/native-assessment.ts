import { mkdtemp, mkdir, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { hash } from '../../src/core/canonical';
import { AssessmentService } from '../../src/core/assessments';
import { verifyAssessmentCheckpoint } from '../../src/core/assessment-checkpoint';
import { LocalCredentialStore } from '../../src/providers/credential-store';
import { SubscriptionSessions } from '../../src/providers/subscription-session';
import { SubscriptionResponseClient } from '../../src/providers/subscription-responses';
import { SubscriptionAssessments } from '../../src/providers/subscription-assessments';
import { NativeSubscriptionAdmission } from '../../src/providers/subscription-native-admission';
import { attemptFixture } from './assessment-attempt';
import { FIXTURE_FILE_ACCESS, fixtureProtector } from './local-protection';
import { jsonResponse, testAuthHttp, testTokens, TEST_AUTH_NOW } from './subscription-auth';
import { responseEvents, responseSse, streamResponse } from './subscription-responses';

/** All auth, identity and model output is generated. The separate protected-store
 * fixture does not access actual credentials, DPAPI, HTTP or an existing vault. */
export async function nativeAssessmentFixture(planningEnabled = false) {
  const f = await attemptFixture(), local = await mkdtemp(join(tmpdir(), 'tutor-assessment-auth-'));
  const root = join(local, 'Tutor/SubscriptionAuth'); await mkdir(root, { recursive: true });
  const store = await LocalCredentialStore.open({ root, localAppData: local, scope: hash('fixture-auth'), excludedRoots: [] },
    fixtureProtector(), FIXTURE_FILE_ACCESS, true);
  let now = TEST_AUTH_NOW, nonce = '', callback!: (url: string) => void;
  const http = testAuthHttp(async route => route === 'token' ? jsonResponse(await testTokens({ nonce })) : undefined, () => now);
  const selected = { registration: '', model: 'fixture-model', ready: true, reviewed: true };
  const admission = new NativeSubscriptionAdmission(() => selected, () => true);
  const requests: RequestInit[] = [];
  let response = (init: RequestInit): Response => {
    const input = JSON.parse(JSON.parse(String(init.body)).input[0].content);
    const output = { version: 'assessment.proposal.v1', snapshotId: input.snapshotId, snapshotHash: input.snapshotHash,
      targetHash: input.targetHash, assistance: input.assistance, confidence: 'moderate',
      results: input.competency.rubric.criteria.map((c: { id: string; dimensionId: string; performanceLevels: string[] }) => ({
        criterionId: c.id, dimensionId: c.dimensionId, level: c.performanceLevels[0],
        evidence: { start: 0, end: input.answer.length, excerpt: input.answer }, rationale: 'Generated native-boundary fixture.' })) };
    return streamResponse(responseSse(responseEvents(JSON.stringify(output))), 127);
  };
  let beforeHttp: (init: RequestInit) => Promise<void> = async () => {};
  const responses = new SubscriptionResponseClient(admission.fetch(async (_url, init) => {
    requests.push(init!); await beforeHttp(init!); return response(init!);
  }), admission, undefined, undefined, admission, planningEnabled ? admission : undefined);
  const sessions = new SubscriptionSessions(store, http.client, () => now, async () => ({
    redirectUri: 'http://127.0.0.1:54321/auth/callback', callback: new Promise<string>(resolve => { callback = resolve; }), async close() {},
  }), responses);
  const registration = await sessions.signIn(async raw => {
    const url = new URL(raw); nonce = url.searchParams.get('nonce')!;
    const redirect = new URL(url.searchParams.get('redirect_uri')!);
    redirect.search = new URLSearchParams({ code: 'generated-code', state: url.searchParams.get('state')!, client_id: 'oaiapp_test' }).toString();
    callback(redirect.href);
  });
  selected.registration = registration.id; await sessions.models(registration.id);
  const scope = hash('generated-vault'), provider = new SubscriptionAssessments(() => ({ sessions, ...selected }), scope, admission);
  let beforeCheckpoint: () => Promise<void> = async () => {};
  const admitted = admission.wrapAssessment(provider, async (...args) => {
    await beforeCheckpoint(); await verifyAssessmentCheckpoint(f.store, f.ledger, f.catalog, ...args);
  });
  const service = new AssessmentService(f.store, f.ledger, f.catalog, admitted, f.clock);
  return { ...f, local, protectedStore: store, registration, sessions, http, responses, selected, admission, provider, admitted, service, requests, scope,
    setNow: (value: number) => { now = value; }, response: (next: typeof response) => { response = next; },
    beforeHttp: (next: typeof beforeHttp) => { beforeHttp = next; }, beforeCheckpoint: (next: typeof beforeCheckpoint) => { beforeCheckpoint = next; },
    async remove() { admission.close(); provider.invalidate(); await sessions.disconnect().catch(() => {}); await rm(local, { recursive: true, force: true }); } };
}
