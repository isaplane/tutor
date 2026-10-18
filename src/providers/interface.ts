/** Provider seam. The live Codex factory remains gated by the readiness record. */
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
  /** Must refuse before any durable submission when required live gates are open. */
  assertReady?(modelId: string): void;
  stream(request: TutorRequest, signal: AbortSignal): AsyncIterable<TutorStreamEvent>;
}
