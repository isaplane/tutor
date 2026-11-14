import { z } from 'zod';

// Diagnostic names only, reviewed against the official Responses SDK event
// union on 2026-11-13. Membership NEVER admits an event or enables a tool.
// https://github.com/openai/openai-node/blob/main/src/resources/responses/responses.ts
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
  rejectedItemType: itemTypeSchema.nullable(),
  rejectionStage: z.enum(['event_type', 'output_item', 'event_validation', 'tutor_output']).nullable(),
}).superRefine((value, context) => {
  if (value.eventsSeen !== value.eventsAccepted + (value.rejectedEvent === null ? 0 : 1) ||
    (value.eventsAccepted === 0) !== (value.lastAcceptedEvent === null) ||
    (value.rejectedEvent === null) !== (value.rejectionStage === null) ||
    (value.rejectedItemType !== null) !== (value.rejectionStage === 'output_item') ||
    (value.rejectionStage === 'output_item' && value.rejectedEvent !== 'response.output_item.added'))
    context.addIssue({ code: 'custom', message: 'Invalid stream diagnostic' });
});
export type StreamDiagnostic = z.infer<typeof streamDiagnosticSchema>;
export const emptyStreamDiagnostic = (): StreamDiagnostic => ({ eventsSeen: 0, eventsAccepted: 0,
  lastAcceptedEvent: null, rejectedEvent: null, rejectedItemType: null, rejectionStage: null });
export function diagnosticEventName(value: unknown): z.infer<typeof eventNameSchema> {
  return eventNameSchema.safeParse(value).data ?? 'unknown';
}
export function diagnosticItemType(value: unknown): z.infer<typeof itemTypeSchema> {
  return itemTypeSchema.safeParse(value).data ?? 'unknown';
}
