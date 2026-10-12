/** Phase 1 seam only. No provider implementation or authentication in this phase. */
export type ProviderId = 'codex' | 'claude_code' | 'ollama' | 'mock';
export interface TutorRequest {
  requestId: string;
  modelId: string;
  messages: readonly { role: 'system' | 'user' | 'assistant'; content: string }[];
  context: { inputHash: string; sourceIds: readonly string[]; characterBudget: number };
}
export type TutorStreamEvent =
  | { type: 'text_delta'; text: string }
  | { type: 'complete'; reason: 'stop' | 'length' }
  | { type: 'error'; code: 'quota' | 'network' | 'invalid_output' | 'provider_unavailable'; retryable: boolean };
export interface ModelProvider {
  readonly id: ProviderId;
  readonly processing: 'local' | 'cloud' | 'mock';
  stream(request: TutorRequest, signal: AbortSignal): AsyncIterable<TutorStreamEvent>;
}
