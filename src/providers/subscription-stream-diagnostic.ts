import { z } from 'zod';
import { textHash } from '../core/canonical';
import { PLANNING_RESPONSE_LIMITS } from './planning-response-limits';

// Diagnostic names only, reviewed against the official Responses SDK event
// union on 2026-11-14. Membership NEVER admits an event or enables a tool.
// https://github.com/openai/openai-node/blob/a0719fc6c835756cdf76f6c38f19a2240f0f0426/src/resources/responses/responses.ts
// Additional server names are defined outside that union and in official Codex:
// https://github.com/openai/codex/blob/336b19ab26e0d4e36b16d8a21d668632cd800207/codex-rs/codex-api/src/sse/responses.rs
export const STREAM_EVENT_NAMES = [
  'response.audio.delta',
  'response.audio.done',
  'response.audio.transcript.delta',
  'response.audio.transcript.done',
  'response.code_interpreter_call_code.delta',
  'response.code_interpreter_call_code.done',
  'response.code_interpreter_call.completed',
  'response.code_interpreter_call.in_progress',
  'response.code_interpreter_call.interpreting',
  'response.compaction.compacting',
  'response.completed',
  'response.content_part.added',
  'response.content_part.done',
  'response.created',
  'error',
  'response.file_search_call.completed',
  'response.file_search_call.in_progress',
  'response.file_search_call.searching',
  'response.function_call_arguments.delta',
  'response.function_call_arguments.done',
  'response.shell_call_command.added',
  'response.shell_call_command.delta',
  'response.shell_call_command.done',
  'response.shell_call_output_content.delta',
  'response.shell_call_output_content.done',
  'response.in_progress',
  'response.failed',
  'response.incomplete',
  'response.output_item.added',
  'response.output_item.done',
  'response.reasoning_summary_part.added',
  'response.reasoning_summary_part.done',
  'response.reasoning_summary_text.delta',
  'response.reasoning_summary_text.done',
  'response.reasoning_text.delta',
  'response.reasoning_text.done',
  'response.refusal.delta',
  'response.refusal.done',
  'response.output_text.delta',
  'response.output_text.done',
  'response.web_search_call.completed',
  'response.web_search_call.in_progress',
  'response.web_search_call.searching',
  'response.image_generation_call.completed',
  'response.image_generation_call.generating',
  'response.image_generation_call.in_progress',
  'response.image_generation_call.partial_image',
  'response.mcp_call_arguments.delta',
  'response.mcp_call_arguments.done',
  'response.mcp_call.completed',
  'response.mcp_call.failed',
  'response.mcp_call.in_progress',
  'response.mcp_list_tools.completed',
  'response.mcp_list_tools.failed',
  'response.mcp_list_tools.in_progress',
  'response.output_text.annotation.added',
  'response.queued',
  'response.custom_tool_call_input.delta',
  'response.custom_tool_call_input.done',
  'response.steer.accepted',
  'response.steer.failed',
  'response.steer.pending',
  'response.metadata',
  'codex.response.metadata',
  'responsesapi.websocket_timing',
] as const;
export const STREAM_ITEM_TYPES = [
  'message', 'reasoning', 'file_search_call', 'function_call', 'function_call_output',
  'web_search_call', 'computer_call', 'computer_call_output', 'program', 'program_output',
  'tool_search_call', 'tool_search_output', 'additional_tools', 'compaction',
  'image_generation_call', 'code_interpreter_call', 'local_shell_call', 'local_shell_call_output',
  'shell_call', 'shell_call_output', 'apply_patch_call', 'apply_patch_call_output',
  'mcp_call', 'mcp_list_tools', 'mcp_approval_request', 'mcp_approval_response',
  'custom_tool_call', 'custom_tool_call_output',
] as const;
const eventNameSchema = z.enum([...STREAM_EVENT_NAMES, 'unknown']);
const itemTypeSchema = z.enum([...STREAM_ITEM_TYPES, 'unknown']);
export const streamDiagnosticSchema = z.strictObject({
  eventsSeen: z.number().int().min(0).max(4096), eventsAccepted: z.number().int().min(0).max(4096),
  lastAcceptedEvent: eventNameSchema.nullable(), rejectedEvent: eventNameSchema.nullable(),
  // Absent in archived 0.3.12 receipts. Only the bounded unknown type is hashed,
  // never the event payload. Public candidate names can be matched offline later.
  rejectedEventTypeSha256: z.string().regex(/^[a-f0-9]{64}$/).nullable().optional(),
  metadataEventsSeen: z.number().int().min(0).max(4096).optional(),
  metadataEventsAccepted: z.number().int().min(0).max(4096).optional(),
  rejectedItemType: itemTypeSchema.nullable(),
  rejectionStage: z.enum(['event_type', 'output_item', 'event_validation', 'tutor_output', 'assessment_output', 'planning_output']).nullable(),
}).superRefine((value, context) => {
  if (value.eventsSeen !== value.eventsAccepted + (value.rejectedEvent === null ? 0 : 1) ||
    (value.eventsAccepted === 0) !== (value.lastAcceptedEvent === null) ||
    (value.rejectedEvent === null) !== (value.rejectionStage === null) ||
    (value.rejectedItemType !== null) !== (value.rejectionStage === 'output_item') ||
    (value.rejectionStage === 'output_item' && value.rejectedEvent !== 'response.output_item.added') ||
    (value.rejectedEventTypeSha256 != null && value.rejectedEvent !== 'unknown') ||
    (value.rejectedEventTypeSha256 === null && value.rejectedEvent === 'unknown' && value.rejectionStage === 'event_type'))
    context.addIssue({ code: 'custom', message: 'Invalid stream diagnostic' });
  if (value.metadataEventsSeen !== undefined || value.metadataEventsAccepted !== undefined) {
    const seen = value.metadataEventsSeen, accepted = value.metadataEventsAccepted;
    if (seen === undefined || accepted === undefined || seen > value.eventsSeen || accepted > value.eventsAccepted ||
      seen !== accepted + (value.rejectedEvent === 'response.metadata' ? 1 : 0))
      context.addIssue({ code: 'custom', message: 'Invalid metadata event counts' });
  }
});
export type StreamDiagnostic = z.infer<typeof streamDiagnosticSchema>;
/** Preserve the original 4096-event receipt schema for teaching/assessment and
 * archived reports. Only planning failure diagnostics use the larger counters. */
const planningEventCount = z.number().int().min(0).max(PLANNING_RESPONSE_LIMITS.events);
export const planningStreamDiagnosticSchema = streamDiagnosticSchema.safeExtend({
  eventsSeen: planningEventCount, eventsAccepted: planningEventCount,
  metadataEventsSeen: planningEventCount.optional(), metadataEventsAccepted: planningEventCount.optional(),
});
export const emptyStreamDiagnostic = (): StreamDiagnostic => ({ eventsSeen: 0, eventsAccepted: 0,
  lastAcceptedEvent: null, rejectedEvent: null, rejectedEventTypeSha256: null, rejectedItemType: null, rejectionStage: null,
  metadataEventsSeen: 0, metadataEventsAccepted: 0 });
/** A comparison fingerprint, not a name or evidence that an event is safe.
 * Keep the domain separator stable so new public candidates need no live replay. */
export function diagnosticEventFingerprint(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 && value.length <= 100 ?
    textHash('tutor.stream-event-name.v1\0' + value) : null;
}
export function diagnosticEventName(value: unknown): z.infer<typeof eventNameSchema> {
  return eventNameSchema.safeParse(value).data ?? 'unknown';
}
export function diagnosticItemType(value: unknown): z.infer<typeof itemTypeSchema> {
  return itemTypeSchema.safeParse(value).data ?? 'unknown';
}
