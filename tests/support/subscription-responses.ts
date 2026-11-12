import type { SubscriptionInferencePolicy } from '../../src/providers/subscription-responses';

export const FIXTURE_SUBSCRIPTION_POLICY: SubscriptionInferencePolicy = Object.freeze({ assertReady() {} });
export const RESPONSE_MODEL = 'fixture-model';
export const RESPONSE_TEXT = JSON.stringify({ replyMarkdown: 'Feedback α🙂.', nextQuestion: 'Why?' });
export const responseMetadata = (status = 'in_progress', output: unknown[] = []) => ({
  id: 'resp_fixture', model: RESPONSE_MODEL, status, output, store: false, tools: [], error: null,
});
export function responseEvents(text = RESPONSE_TEXT, reasoning = false): Record<string, unknown>[] {
  const outputIndex = reasoning ? 1 : 0;
  const part = { type: 'output_text', text, annotations: [] };
  const item = { id: 'msg_fixture', type: 'message', role: 'assistant', status: 'completed', content: [part] };
  const location = { item_id: 'msg_fixture', output_index: outputIndex, content_index: 0 };
  const reason = { id: 'rs_fixture', type: 'reasoning', summary: [] };
  const events = [{ type: 'response.created', response: responseMetadata() },
    { type: 'response.in_progress', response: responseMetadata() },
    ...(reasoning ? [
      { type: 'response.output_item.added', output_index: 0, item: reason },
      { type: 'response.reasoning_summary_text.delta', output_index: 0, item_id: reason.id, summary_index: 0, delta: 'PRIVATE-REASONING' },
      { type: 'response.output_item.done', output_index: 0, item: reason },
    ] : []),
    { type: 'response.output_item.added', output_index: outputIndex, item: { ...item, status: 'in_progress', content: [] } },
    { type: 'response.content_part.added', ...location, part: { ...part, text: '' } },
    { type: 'response.output_text.delta', ...location, delta: text.slice(0, 9) },
    { type: 'response.output_text.delta', ...location, delta: text.slice(9) },
    { type: 'response.output_text.done', ...location, text },
    { type: 'response.content_part.done', ...location, part },
    { type: 'response.output_item.done', output_index: outputIndex, item },
    { type: 'response.completed', response: responseMetadata('completed', [...(reasoning ? [reason] : []), item]) },
  ];
  return events.map((event, sequence_number) => ({ ...event, sequence_number }));
}
export function responseSse(events = responseEvents(), ending = '\n'): string {
  return events.map(event => `event: ${event.type}${ending}data: ${JSON.stringify(event)}${ending}${ending}`).join('');
}
export function streamResponse(text = responseSse(), width?: number): Response {
  const data = new TextEncoder().encode(text);
  return new Response(width ? new ReadableStream<Uint8Array>({ start(controller) {
    for (let i = 0; i < data.length; i += width) controller.enqueue(data.slice(i, i + width));
    controller.close();
  } }) : data, { headers: { 'content-type': 'text/event-stream; charset=utf-8', 'x-request-id': 'req_fixture' } });
}
