import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { bytes, textHash } from '../src/core/canonical';
import { prepareSubscriptionRequest, validateSubscriptionRequest, SUBSCRIPTION_PROMPTS, SUBSCRIPTION_PROMPT_VERSION } from '../src/core/subscription-request';
import { CONTEXT_LIMITS } from '../src/core/tutor-context';
import { SubscriptionResponseClient, SubscriptionResponseFailure, SUBSCRIPTION_RESPONSES_ENDPOINT } from '../src/providers/subscription-responses';
import type { SubscriptionResponseReceipt } from '../src/providers/subscription-responses';
import { diagnosticEventFingerprint, streamDiagnosticSchema } from '../src/providers/subscription-stream-diagnostic';
import { SubscriptionResponseStream, SubscriptionSseDecoder, SUBSCRIPTION_RESPONSE_LIMITS } from '../src/providers/subscription-response-stream';
import { FIXTURE_SUBSCRIPTION_POLICY, RESPONSE_MODEL, RESPONSE_TEXT, responseEvents, responseMetadata, responseSse, streamResponse } from './support/subscription-responses';

const signal = () => new AbortController().signal;
const prepared = () => prepareSubscriptionRequest(RESPONSE_MODEL, JSON.stringify({ question: 'Explain α.', answer: 'Exact unsaved answer.\n' }));
const client = (fetcher: typeof fetch) => new SubscriptionResponseClient(fetcher, FIXTURE_SUBSCRIPTION_POLICY);
const isFailure = (code: string, draft?: string, remoteCode?: string | null) => (error: unknown) => {
  assert.ok(error instanceof SubscriptionResponseFailure); assert.equal(error.code, code);
  if (draft !== undefined) assert.equal(error.draft, draft);
  if (remoteCode !== undefined) assert.equal(error.remoteCode, remoteCode);
  return true;
};

test('direct request freezes the exact bounded supported wire bytes without translating a legacy bundle', () => {
  const request = prepared(), body = JSON.parse(request.body);
  assert.equal(Object.isFrozen(request), true); assert.equal(request.requestHash, textHash(request.body));
  assert.equal(request.requestBytes, bytes(request.body));
  assert.deepEqual(body, { model: RESPONSE_MODEL, instructions: SUBSCRIPTION_PROMPTS[SUBSCRIPTION_PROMPT_VERSION],
    input: [{ role: 'user', content: JSON.stringify({ question: 'Explain α.', answer: 'Exact unsaved answer.\n' }) }],
    store: false, stream: true, tools: [], tool_choice: 'none', parallel_tool_calls: false });
  assert.deepEqual(validateSubscriptionRequest(JSON.parse(JSON.stringify(request))), request);
  for (const change of [{ body: request.body + ' ' }, { requestHash: '0'.repeat(64) }, { model: 'other' }, { requestBytes: 1 },
    { version: 'codex.0.162.1' }, { body: JSON.stringify({ ...body, tools: [{ type: 'web_search' }] }) },
    { body: JSON.stringify({ ...body, previous_response_id: 'resp_other' }) }, { body: JSON.stringify({ ...body, max_output_tokens: 100 }) }]) {
    assert.throws(() => validateSubscriptionRequest({ ...request, ...change } as typeof request), /subscription_request_refused/);
  }
  assert.throws(() => prepareSubscriptionRequest('https://other.invalid', 'x'), /request_refused/);
  assert.throws(() => prepareSubscriptionRequest(RESPONSE_MODEL, '🙂'.repeat(CONTEXT_LIMITS.requestBytes / 4)), /request_refused/);
  assert.throws(() => validateSubscriptionRequest({ messages: body.input, manifest: { version: 1 } } as never), /request_refused/);
});

test('production readiness, cancellation, body integrity and credential validation refuse before any HTTP', async () => {
  let calls = 0;
  const fetcher: typeof fetch = async () => { calls++; return streamResponse(); };
  const blocked = new SubscriptionResponseClient(fetcher);
  await assert.rejects(blocked.respond(prepared(), 'generated-bearer', signal()), isFailure('subscription_inference_blocked', ''));
  const open = client(fetcher), controller = new AbortController(); controller.abort();
  await assert.rejects(open.respond(prepared(), 'generated-bearer', controller.signal), isFailure('subscription_cancelled', ''));
  await assert.rejects(open.respond({ ...prepared(), requestHash: 'wrong' }, 'generated-bearer', signal()), isFailure('subscription_request_refused', ''));
  await assert.rejects(open.respond(prepared(), 'not a bearer', signal()), isFailure('subscription_credential_refused', ''));
  let readyChecks = 0;
  const changed = new SubscriptionResponseClient(fetcher, { assertReady() { if (++readyChecks > 1) throw new Error('PRIVATE'); } });
  await assert.rejects(changed.respond(prepared(), 'generated-bearer', signal()), isFailure('subscription_inference_blocked', ''));
  assert.equal(calls, 0);
});

test('official POST is exact and completes only after matching terminal text, with UTF-8 and all SSE line endings', async () => {
  for (const ending of ['\n', '\r\n', '\r']) for (const width of [1, 7, 65536]) {
    let calls = 0, deltas = '';
    const request = prepared();
    const instance = client(async (url, init) => {
      calls++; assert.equal(url, SUBSCRIPTION_RESPONSES_ENDPOINT); assert.equal(init?.method, 'POST');
      assert.equal(init?.redirect, 'error'); assert.equal(init?.credentials, 'omit'); assert.equal(init?.cache, 'no-store');
      assert.equal(init?.body, request.body); assert.equal((init?.headers as Record<string, string>).authorization, 'Bearer generated-bearer');
      return streamResponse(responseSse(responseEvents(RESPONSE_TEXT, true), ending), width);
    });
    const result = await instance.respond(request, 'generated-bearer', signal(), (delta, current) => { assert.equal(current.aborted, false); deltas += delta; });
    assert.equal(deltas, RESPONSE_TEXT); assert.equal(result.text, RESPONSE_TEXT); assert.deepEqual(result.output, JSON.parse(RESPONSE_TEXT));
    assert.equal(result.requestHash, request.requestHash); assert.equal(result.diagnostic.requestId, 'req_fixture');
    assert.equal(result.diagnostic.responseId, 'resp_fixture'); assert.equal(result.diagnostic.httpStatus, 200);
    assert.ok(!JSON.stringify(result).includes('PRIVATE-REASONING')); assert.equal(calls, 1);
  }
});

test('partial text, done events and premature EOF never count as completed inference', async () => {
  for (const cut of [6, 7, 8, 9]) {
    const instance = client(async () => streamResponse(responseSse(responseEvents().slice(0, cut))));
    await assert.rejects(instance.respond(prepared(), 'generated', signal()), isFailure('subscription_stream_interrupted', RESPONSE_TEXT));
  }
  const altered = responseEvents();
  (altered.at(-1)!.response as { output: unknown[] }).output = [];
  await assert.rejects(client(async () => streamResponse(responseSse(altered))).respond(prepared(), 'generated', signal()), isFailure('subscription_stream_protocol', RESPONSE_TEXT));
});

test('stream:true decodes validated SSE with varied or absent media headers and reports only a fixed category', async () => {
  for (const [header, category] of [
    ['text/event-stream; charset=utf-8', 'event_stream'], ['TEXT/EVENT-STREAM ; charset=UTF-8', 'event_stream'],
    ['application/json', 'json'], ['application/problem+json; private=PRIVATE', 'json'],
    ['application/octet-stream', 'other'], ['text/html; private=PRIVATE', 'html'], ['PRIVATE', 'other'], [null, 'missing'],
  ] as const) {
    const receipts: SubscriptionResponseReceipt[] = []; let calls = 0;
    const instance = new SubscriptionResponseClient(async () => {
      calls++; const response = streamResponse(undefined, 7);
      if (header === null) response.headers.delete('content-type'); else response.headers.set('content-type', header);
      return response;
    }, FIXTURE_SUBSCRIPTION_POLICY, undefined, receipt => receipts.push(receipt));
    const result = await instance.respond(prepared(), 'generated-bearer', signal());
    assert.deepEqual(result.output, JSON.parse(RESPONSE_TEXT)); assert.equal(result.diagnostic.contentType, category);
    assert.equal(calls, 1); assert.equal(receipts.length, 1); assert.equal(receipts[0]!.completed, true);
    assert.equal(receipts[0]!.contentType, category); assert.equal(receipts[0]!.httpStatus, 200);
    assert.ok(!JSON.stringify(receipts).includes('PRIVATE'));
  }
});

test('media headers never promote JSON, HTML, malformed events, tools or incomplete SSE into a completed reply', async () => {
  const tools = responseEvents(); tools[2]!.item = { id: 'tool', type: 'function_call', name: 'PRIVATE', arguments: '{}' };
  for (const header of ['application/json', 'text/html', null]) for (const text of [
    '{"error":{"message":"PRIVATE"}}\n\n', '<html>PRIVATE</html>\n\n', 'data: {PRIVATE}\n\n',
    responseSse(tools), responseSse(responseEvents().slice(0, 6)),
  ]) {
    const receipts: SubscriptionResponseReceipt[] = []; let calls = 0;
    const instance = new SubscriptionResponseClient(async () => {
      calls++; const response = streamResponse(text);
      if (header === null) response.headers.delete('content-type'); else response.headers.set('content-type', header);
      return response;
    }, FIXTURE_SUBSCRIPTION_POLICY, undefined, receipt => receipts.push(receipt));
    await assert.rejects(instance.respond(prepared(), 'generated-bearer', signal()), error =>
      error instanceof SubscriptionResponseFailure && !JSON.stringify(error).includes('PRIVATE'));
    assert.equal(calls, 1); assert.equal(receipts.length, 1); assert.equal(receipts[0]!.completed, false);
    assert.ok(receipts[0]!.receivedBytes > 0); assert.ok(!JSON.stringify(receipts).includes('PRIVATE'));
  }
});

test('quota/usage/terminal failures retain a private bounded draft without another request', async () => {
  for (const remote of ['subscription_sharing_usage_limit_exceeded', 'subscription_sharing_usage_unavailable', 'subscription_sharing_user_not_eligible']) {
    let calls = 0;
    const events = responseEvents().slice(0, 6), partial = RESPONSE_TEXT;
    events.push({ type: 'response.failed', sequence_number: 6,
      response: { ...responseMetadata('failed'), error: { code: remote, message: 'PRIVATE-REMOTE-TEXT' } } });
    try { await client(async () => { calls++; return streamResponse(responseSse(events)); }).respond(prepared(), 'generated', signal()); assert.fail(); }
    catch (error) {
      assert.ok(error instanceof SubscriptionResponseFailure); assert.equal(error.code, 'subscription_remote_error');
      assert.equal(error.remoteCode, remote); assert.equal(error.draft, partial);
      assert.ok(!JSON.stringify(error).includes('PRIVATE')); assert.ok(!JSON.stringify(error).includes('Feedback'));
    }
    assert.equal(calls, 1);
  }
  const early = [{ type: 'response.failed', sequence_number: 0,
    response: { ...responseMetadata('failed'), error: { code: 'subscription_sharing_usage_unavailable' } } }];
  await assert.rejects(client(async () => streamResponse(responseSse(early))).respond(prepared(), 'generated', signal()), isFailure('subscription_remote_error', '', 'subscription_sharing_usage_unavailable'));
  const incomplete = responseEvents().slice(0, 6); incomplete.push({ type: 'response.incomplete', sequence_number: 6, response: responseMetadata('incomplete') });
  await assert.rejects(client(async () => streamResponse(responseSse(incomplete))).respond(prepared(), 'generated', signal()), isFailure('subscription_response_incomplete', RESPONSE_TEXT));
});

test('unknown capabilities, changed identities, replayed sequence and inconsistent completed text refuse', async () => {
  for (const change of [
    (events: Record<string, unknown>[]) => { events[2]!.item = { id: 'tool', type: 'function_call', name: 'read_vault', arguments: '{}' }; },
    (events: Record<string, unknown>[]) => { events[4]!.type = 'response.web_search_call.in_progress'; },
    (events: Record<string, unknown>[]) => { events[4]!.item_id = 'foreign_message'; },
    (events: Record<string, unknown>[]) => { events[4]!.sequence_number = 3; },
    (events: Record<string, unknown>[]) => { events[6]!.text = 'substituted'; },
    (events: Record<string, unknown>[]) => { (events.at(-1)!.response as { id: string }).id = 'other_response'; },
    (events: Record<string, unknown>[]) => { (events.at(-1)!.response as { model: string }).model = 'other_model'; },
    (events: Record<string, unknown>[]) => { (events[0]!.response as { store: boolean }).store = true; },
  ]) {
    const events = responseEvents(); change(events);
    await assert.rejects(client(async () => streamResponse(responseSse(events))).respond(prepared(), 'generated', signal()), error =>
      error instanceof SubscriptionResponseFailure && /^subscription_(stream_protocol|unexpected_capability|model_mismatch|storage_refused)$/.test(error.code));
  }
});

test('stream rejection diagnostics identify documented events/items without admitting capabilities or echoing unknown metadata', async () => {
  for (const [type, itemType, event, stage, item] of [
    ['response.output_text.annotation.added', null, 'response.output_text.annotation.added', 'event_type', null],
    ['response.web_search_call.in_progress', null, 'response.web_search_call.in_progress', 'event_type', null],
    ['codex.response.metadata', null, 'codex.response.metadata', 'event_type', null],
    ['responsesapi.websocket_timing', null, 'responsesapi.websocket_timing', 'event_type', null],
    ['response.steer.accepted', null, 'response.steer.accepted', 'event_type', null],
    ['response.steer.failed', null, 'response.steer.failed', 'event_type', null],
    ['response.steer.pending', null, 'response.steer.pending', 'event_type', null],
    ['response.private_learner_text', null, 'unknown', 'event_type', null],
    ['response.output_item.added', 'function_call', 'response.output_item.added', 'output_item', 'function_call'],
    ['response.output_item.added', 'private_learner_type', 'response.output_item.added', 'output_item', 'unknown'],
  ] as const) {
    const events = responseEvents().slice(0, 6);
    events.push({ type, sequence_number: 6, output_index: 1,
      item: { id: 'PRIVATE_ID', type: itemType, name: 'PRIVATE_NAME', arguments: 'PRIVATE_ARGS' }, annotation: { url: 'PRIVATE_URL' } });
    const receipts: SubscriptionResponseReceipt[] = [];
    const instance = new SubscriptionResponseClient(async () => streamResponse(responseSse(events)), FIXTURE_SUBSCRIPTION_POLICY,
      undefined, receipt => receipts.push(receipt));
    await assert.rejects(instance.respond(prepared(), 'generated', signal()), isFailure('subscription_unexpected_capability', RESPONSE_TEXT));
    assert.equal(instance.requestCount, 1); assert.equal(receipts[0]!.completed, false);
    const trace = streamDiagnosticSchema.parse(receipts[0]!.stream);
    assert.deepEqual(trace, { eventsSeen: 7, eventsAccepted: 6, lastAcceptedEvent: 'response.output_text.delta',
      rejectedEvent: event, rejectedEventTypeSha256: event === 'unknown' ?
        createHash('sha256').update('tutor.stream-event-name.v1\0' + type, 'utf8').digest('hex') : null,
      rejectedItemType: item, rejectionStage: stage, metadataEventsSeen: 0, metadataEventsAccepted: 0 });
    assert.ok(!JSON.stringify(receipts).toLowerCase().includes('private'));
    assert.equal(streamDiagnosticSchema.safeParse({ ...trace, rejectedEvent: 'response.private_learner_text' }).success, false);
    assert.equal(streamDiagnosticSchema.safeParse({ ...trace, text: 'PRIVATE' }).success, false);
    assert.equal(streamDiagnosticSchema.safeParse({ ...trace, eventsAccepted: 8 }).success, false);
  }
});

test('response.metadata accepts only bounded ancillary shapes and never supplies text or completion', async () => {
  for (const fields of [{}, { metadata: null }, { headers: { 'OpenAI-Model': RESPONSE_MODEL, 'x-codex-turn-state': 'PRIVATE_AFFINITY' } },
    { response: { id: 'resp_fixture', model: RESPONSE_MODEL, headers: { 'X-OpenAI-Model': [RESPONSE_MODEL] } } },
    { metadata: { openai_chatgpt_moderation_metadata: { presentation: 'inline', opaque: 'PRIVATE_PRESENTATION' } } },
    { response_id: 'resp_fixture', metadata: { guardian: { item_id: 'msg_fixture', requires_review: false } } },
    { metadata: { type: 'safety_buffering', use_cases: ['PRIVATE_USE'], reasons: ['PRIVATE_REASON'], retry_model: 'PRIVATE_OTHER_MODEL' } },
    { safety_buffering: { use_cases: [], reasons: [] } },
    { safety_buffering: false, metadata: { type: 'safety_buffering' } },
    { safety_buffering: null, metadata: { type: 'safety_buffering' } },
  ]) {
    const events = responseEvents(); events.splice(6, 0, { type: 'response.metadata', ...fields });
    const numbered = events.map((event, sequence_number) => ({ ...event, sequence_number }));
    const stream = new SubscriptionResponseStream(RESPONSE_MODEL);
    for (const event of numbered.slice(0, -1)) { stream.accept(event); assert.equal(stream.complete, false); assert.equal(stream.output, undefined); }
    stream.accept(numbered.at(-1)); assert.equal(stream.complete, true); assert.equal(stream.draft, RESPONSE_TEXT);
    const receipts: SubscriptionResponseReceipt[] = []; let calls = 0;
    const instance = new SubscriptionResponseClient(async () => { calls++; return streamResponse(responseSse(numbered), 7); },
      FIXTURE_SUBSCRIPTION_POLICY, undefined, receipt => receipts.push(receipt));
    const result = await instance.respond(prepared(), 'generated', signal());
    assert.equal(calls, 1); assert.deepEqual(result.output, JSON.parse(RESPONSE_TEXT));
    assert.equal(receipts[0]!.stream.metadataEventsSeen, 1); assert.equal(receipts[0]!.stream.metadataEventsAccepted, 1);
    assert.equal(receipts[0]!.stream.rejectedEvent, null); assert.ok(!JSON.stringify([receipts, result]).includes('PRIVATE'));
    streamDiagnosticSchema.parse(receipts[0]!.stream);
  }
});

test('metadata identity, model, verification, review and malformed/control-shaped content refuse without disclosure or retries', async () => {
  for (const [fields, code] of [
    [{ response_id: 'foreign' }, 'subscription_metadata_identity'],
    [{ response: { id: 'foreign' } }, 'subscription_metadata_identity'],
    [{ response: { model: 'other' } }, 'subscription_model_mismatch'],
    [{ headers: { 'openai-model': RESPONSE_MODEL, 'X-OpenAI-Model': 'other' } }, 'subscription_model_mismatch'],
    [{ headers: { 'openai-model': [RESPONSE_MODEL, 'other'] } }, 'subscription_model_mismatch'],
    [{ headers: { 'openai-model': null } }, 'subscription_metadata_refused'],
    [{ metadata: { openai_verification_recommendation: ['trusted_access_for_cyber'] } }, 'subscription_verification_required'],
    [{ response_id: 'resp_fixture', metadata: { guardian: { item_id: 'msg_fixture', requires_review: true } } }, 'subscription_guardian_review_required'],
    [{ metadata: { guardian: { item_id: 'msg_fixture', requires_review: false } } }, 'subscription_metadata_identity'],
    [{ response_id: 'resp_fixture', metadata: { guardian: { item_id: 'foreign', requires_review: false } } }, 'subscription_metadata_identity'],
    [{ metadata: { type: 'PRIVATE_UNKNOWN' } }, 'subscription_metadata_refused'],
    [{ metadata: { PRIVATE_KEY: 'PRIVATE_DATA' } }, 'subscription_metadata_refused'],
    [{ metadata: { type: 'safety_buffering', use_cases: [] } }, 'subscription_metadata_refused'],
    [{ metadata: { retry_model: 'PRIVATE_OTHER_MODEL' } }, 'subscription_metadata_refused'],
    [{ safety_buffering: { use_cases: [], reasons: false } }, 'subscription_metadata_refused'],
    [{ metadata: { openai_chatgpt_moderation_metadata: 'PRIVATE' } }, 'subscription_metadata_refused'],
    [{ error: { code: 'PRIVATE_ERROR' } }, 'subscription_metadata_refused'],
    [{ delta: 'PRIVATE_OUTPUT' }, 'subscription_metadata_refused'],
    [{ item: { type: 'function_call', arguments: 'PRIVATE_ARGS' } }, 'subscription_metadata_refused'],
    [{ response: responseMetadata('completed') }, 'subscription_metadata_refused'],
  ] as const) {
    const events = responseEvents(); events.splice(6, 0, { type: 'response.metadata', ...fields });
    const receipts: SubscriptionResponseReceipt[] = []; let calls = 0;
    const instance = new SubscriptionResponseClient(async () => { calls++; return streamResponse(responseSse(events.map((event, sequence_number) => ({ ...event, sequence_number })))); },
      FIXTURE_SUBSCRIPTION_POLICY, undefined, receipt => receipts.push(receipt));
    await assert.rejects(instance.respond(prepared(), 'generated', signal()), isFailure(code, RESPONSE_TEXT));
    assert.equal(calls, 1); assert.equal(receipts[0]!.completed, false);
    assert.equal(receipts[0]!.stream.metadataEventsSeen, 1); assert.equal(receipts[0]!.stream.metadataEventsAccepted, 0);
    assert.equal(receipts[0]!.stream.rejectionStage, 'event_validation'); assert.ok(!JSON.stringify(receipts).includes('PRIVATE'));
    streamDiagnosticSchema.parse(receipts[0]!.stream);
  }
});

test('metadata cannot substitute for terminal success, bypass sequencing or override explicit stream failures', async () => {
  const ancillary = { type: 'response.metadata', sequence_number: 6, metadata: { openai_chatgpt_moderation_metadata: { presentation: 'inline' } } };
  const prefix = [...responseEvents().slice(0, 6), ancillary];
  for (const [tail, code] of [
    [[], 'subscription_stream_interrupted'],
    [[{ type: 'response.failed', sequence_number: 7, response: { ...responseMetadata('failed'), error: { code: 'subscription_sharing_usage_limit_exceeded' } } }], 'subscription_remote_error'],
    [[{ type: 'response.incomplete', sequence_number: 7, response: responseMetadata('incomplete') }], 'subscription_response_incomplete'],
    [[{ type: 'response.refusal.delta', sequence_number: 7 }], 'subscription_refused'],
    [[{ type: 'response.unrecognised', sequence_number: 7 }], 'subscription_unexpected_capability'],
    [[{ ...ancillary, sequence_number: 6 }], 'subscription_stream_protocol'],
  ] as const) await assert.rejects(client(async () => streamResponse(responseSse([...prefix, ...tail]))).respond(prepared(), 'generated', signal()), isFailure(code, RESPONSE_TEXT));
  assert.throws(() => new SubscriptionResponseStream(RESPONSE_MODEL).accept({ ...ancillary, sequence_number: 0 }), /subscription_stream_protocol/);
  const done = new SubscriptionResponseStream(RESPONSE_MODEL);
  for (const event of responseEvents()) done.accept(event);
  assert.throws(() => done.accept({ ...ancillary, sequence_number: 10 }), /subscription_stream_protocol/);
  const itemDone = new SubscriptionResponseStream(RESPONSE_MODEL);
  for (const event of responseEvents().slice(0, -1)) itemDone.accept(event);
  assert.throws(() => itemDone.accept({ type: 'response.metadata', sequence_number: 9, response_id: 'resp_fixture',
    metadata: { guardian: { item_id: 'msg_fixture', requires_review: false } } }), /subscription_metadata_identity/);
});

test('model headers and safety buffering are checked on HTTP and ordinary events without acting on retry suggestions', async () => {
  for (const location of ['http', 'event', 'nested']) {
    const events = responseEvents();
    if (location === 'event') events[4]!.headers = { 'openai-model': 'other' };
    if (location === 'nested') (events[0]!.response as Record<string, unknown>).headers = { 'x-openai-model': 'other' };
    await assert.rejects(client(async () => {
      const response = streamResponse(responseSse(events)); if (location === 'http') response.headers.set('OpenAI-Model', 'other'); return response;
    }).respond(prepared(), 'generated', signal()), isFailure('subscription_model_mismatch'));
  }
  const buffered = responseEvents();
  buffered[4]!.safety_buffering = { use_cases: ['private'], reasons: ['private'], retry_model: 'other' };
  let calls = 0;
  const result = await client(async () => { calls++; return streamResponse(responseSse(buffered)); }).respond(prepared(), 'generated', signal());
  assert.equal(result.text, RESPONSE_TEXT); assert.equal(calls, 1);
  buffered[4]!.safety_buffering = { use_cases: [] };
  await assert.rejects(client(async () => streamResponse(responseSse(buffered))).respond(prepared(), 'generated', signal()), isFailure('subscription_metadata_refused'));
});

test('unknown-event fingerprints permit offline name comparison without exporting names or hashing payloads', () => {
  const name = 'response.generated_private_event';
  const traces = ['PRIVATE_ONE', 'PRIVATE_TWO'].map(secret => {
    const stream = new SubscriptionResponseStream(RESPONSE_MODEL);
    for (const event of responseEvents().slice(0, 4)) stream.accept(event);
    // Reproduce the observed count/stage, not the unknown owner's event or text.
    for (let n = 4; n < 190; n++) stream.accept({ ...responseEvents()[4], sequence_number: n, delta: 'x' });
    assert.throws(() => stream.accept({ type: name, sequence_number: 190, payload: secret, id: secret }), /subscription_unexpected_capability/);
    const trace = streamDiagnosticSchema.parse(stream.diagnostic);
    assert.equal(trace.eventsSeen, 191); assert.equal(trace.eventsAccepted, 190);
    assert.equal(trace.rejectedEvent, 'unknown'); assert.equal(trace.rejectionStage, 'event_type');
    assert.equal(trace.lastAcceptedEvent, 'response.output_text.delta'); assert.equal(trace.rejectedItemType, null);
    assert.equal(stream.complete, false); assert.equal(stream.draft, 'x'.repeat(186));
    assert.ok(!JSON.stringify(trace).includes(name) && !JSON.stringify(trace).includes(secret));
    return trace;
  });
  assert.deepEqual(traces[0], traces[1]);
  assert.equal(traces[0]!.rejectedEventTypeSha256,
    createHash('sha256').update('tutor.stream-event-name.v1\0' + name, 'utf8').digest('hex'));
  assert.notEqual(traces[0]!.rejectedEventTypeSha256, diagnosticEventFingerprint(name + '_different'));
  for (const invalid of [null, {}, 123, '', 'x'.repeat(101)]) assert.equal(diagnosticEventFingerprint(invalid), null);
  const trace = traces[0]!;
  for (const change of [{ rejectedEvent: 'response.metadata' }, { rejectedEventTypeSha256: null },
    { rejectedEventTypeSha256: name }, { rejectedEventTypeSha256: 'a'.repeat(65) }, { rawType: name }])
    assert.equal(streamDiagnosticSchema.safeParse({ ...trace, ...change }).success, false);
  // Historical evidence stays readable and is never assigned a synthetic digest.
  const historical = { ...trace }; delete historical.rejectedEventTypeSha256;
  assert.deepEqual(streamDiagnosticSchema.parse(historical), historical);
});

test('completion validates the existing tutor envelope and safe Markdown before any accepted output', async () => {
  for (const text of ['not-json', JSON.stringify({ replyMarkdown: '<script>PRIVATE</script>', nextQuestion: null }),
    JSON.stringify({ replyMarkdown: '### Tutor', nextQuestion: null }), JSON.stringify({ replyMarkdown: 'Fine', nextQuestion: null, grading: 100 })]) {
    await assert.rejects(client(async () => streamResponse(responseSse(responseEvents(text)))).respond(prepared(), 'generated', signal()), isFailure('subscription_invalid_output', text));
  }
  const tooLarge = '🙂'.repeat(2200);
  await assert.rejects(client(async () => streamResponse(responseSse(responseEvents(tooLarge)))).respond(prepared(), 'generated', signal()), error =>
    error instanceof SubscriptionResponseFailure && error.code === 'subscription_output_bounds' && bytes(error.draft) <= SUBSCRIPTION_RESPONSE_LIMITS.outputBytes);
});

test('HTTP admission failures preserve only status/body category/known code and never expose provider text', async () => {
  for (const item of [
    { status: 401, body: { detail: 'PRIVATE-IDENTITY' }, shape: 'detail', code: null },
    { status: 429, body: { error: { code: 'subscription_sharing_usage_limit_exceeded', message: 'PRIVATE' } }, shape: 'error', code: 'subscription_sharing_usage_limit_exceeded' },
    { status: 503, body: { error: { code: 'PRIVATE-UNKNOWN-CODE', message: 'PRIVATE' } }, shape: 'error', code: null },
  ]) {
    const instance = client(async () => new Response(JSON.stringify(item.body), { status: item.status,
      headers: { 'content-type': 'application/json', 'x-request-id': 'req_fixture' } }));
    try { await instance.respond(prepared(), 'generated', signal()); assert.fail(); }
    catch (error) {
      assert.ok(error instanceof SubscriptionResponseFailure); assert.equal(error.code, 'subscription_http_rejected');
      assert.equal(error.diagnostic.httpStatus, item.status); assert.equal(error.diagnostic.bodyShape, item.shape); assert.equal(error.remoteCode, item.code);
      assert.ok(!JSON.stringify(error).includes('PRIVATE'));
    }
  }
});

test('redirects, non-SSE bodies, oversized headers/bodies, malformed frames and invalid UTF-8 stop owned reads', async () => {
  for (const response of [
    () => { const r = streamResponse(); Object.defineProperty(r, 'url', { value: 'https://untrusted.invalid' }); return r; },
    () => new Response('PRIVATE-HTML', { headers: { 'content-type': 'text/html' } }),
    () => new Response('x', { headers: { 'content-length': String(SUBSCRIPTION_RESPONSE_LIMITS.streamBytes + 1) } }),
    () => new Response('x'.repeat(SUBSCRIPTION_RESPONSE_LIMITS.streamBytes + 1), { headers: { 'content-type': 'text/event-stream' } }),
    () => new Response('x'.repeat(SUBSCRIPTION_RESPONSE_LIMITS.errorBytes + 1), { status: 503 }),
    () => streamResponse('data: {not-json}\n\n'),
    () => streamResponse(`: ${'x'.repeat(SUBSCRIPTION_RESPONSE_LIMITS.eventBytes)}\n\n`),
    () => streamResponse('event: response.completed\ndata: {"type":"response.created"}\n\n'),
    () => new Response(new Uint8Array([0xff]), { headers: { 'content-type': 'text/event-stream' } }),
  ]) await assert.rejects(client(async () => response()).respond(prepared(), 'generated', signal()), error =>
    error instanceof SubscriptionResponseFailure && !JSON.stringify(error).includes('PRIVATE'));
  let cancelled = false;
  await assert.rejects(client(async () => new Response(new ReadableStream({ cancel() { cancelled = true; } }),
    { headers: { 'content-length': String(SUBSCRIPTION_RESPONSE_LIMITS.streamBytes + 1) } })).respond(prepared(), 'generated', signal()), /response_bounds/);
  assert.equal(cancelled, true);
});

test('fetch/body deadlines, late arrivals and cancellation cannot activate a completed response', async () => {
  const timeouts = { headerMs: 15, idleMs: 15, totalMs: 60 };
  let finish!: (value: Response) => void, cancelled = false;
  const delayed = new SubscriptionResponseClient(async () => new Promise<Response>(resolve => { finish = resolve; }), FIXTURE_SUBSCRIPTION_POLICY, timeouts);
  await assert.rejects(delayed.respond(prepared(), 'generated', signal()), isFailure('subscription_http_timeout', ''));
  finish(new Response(new ReadableStream({ cancel() { cancelled = true; } })));
  await new Promise<void>(resolve => setImmediate(resolve)); assert.equal(cancelled, true);
  const body = new SubscriptionResponseClient(async () => new Response(new ReadableStream({
    start(controller) { controller.enqueue(new TextEncoder().encode(responseSse(responseEvents().slice(0, 6)))); },
    cancel() { cancelled = true; },
  }), { headers: { 'content-type': 'text/event-stream' } }), FIXTURE_SUBSCRIPTION_POLICY, timeouts);
  cancelled = false;
  await assert.rejects(body.respond(prepared(), 'generated', signal()), isFailure('subscription_http_timeout', RESPONSE_TEXT));
  assert.equal(cancelled, true);
  let heartbeat: ReturnType<typeof setInterval>;
  const progressing = new SubscriptionResponseClient(async () => new Response(new ReadableStream({
    start(controller) { heartbeat = setInterval(() => controller.enqueue(new TextEncoder().encode(': keepalive\n\n')), 5); },
    cancel() { clearInterval(heartbeat); cancelled = true; },
  }), { headers: { 'content-type': 'text/event-stream' } }), FIXTURE_SUBSCRIPTION_POLICY, { headerMs: 100, idleMs: 100, totalMs: 35 });
  cancelled = false;
  await assert.rejects(progressing.respond(prepared(), 'generated', signal()), isFailure('subscription_http_timeout', ''));
  assert.equal(cancelled, true); // Continued bytes cannot extend the overall deadline.
  const controller = new AbortController();
  await assert.rejects(client(async () => streamResponse()).respond(prepared(), 'generated', controller.signal,
    () => controller.abort()), isFailure('subscription_cancelled', RESPONSE_TEXT.slice(0, 9)));
});

test('draft-write failure and concurrent requests cannot silently resend or complete', async () => {
  let calls = 0;
  const instance = client(async () => { calls++; return streamResponse(); });
  await assert.rejects(instance.respond(prepared(), 'generated', signal(), async () => {
    await assert.rejects(instance.respond(prepared(), 'generated', signal()), isFailure('subscription_request_in_progress', ''));
    throw new Error('PRIVATE-STORAGE-FAILURE');
  }), isFailure('subscription_draft_write_failed', RESPONSE_TEXT.slice(0, 9)));
  assert.equal(calls, 1);
});

test('SSE event count is bounded and parser refuses events after completion', () => {
  const decoder = new SubscriptionSseDecoder();
  const event = 'data: {"type":"x"}\n\n';
  assert.throws(() => [...decoder.push(new TextEncoder().encode(event.repeat(SUBSCRIPTION_RESPONSE_LIMITS.events + 1)))], /event_bounds/);
  const stream = new SubscriptionResponseStream(RESPONSE_MODEL);
  const events = responseEvents(); for (const event of events) stream.accept(event);
  assert.equal(stream.complete, true); assert.throws(() => stream.accept(events.at(-1)), /stream_protocol/);
});
