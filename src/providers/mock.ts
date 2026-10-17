import type { ModelProvider, TutorRequest, TutorStreamEvent } from './interface';
import { bytes, hash } from '../core/canonical';
import { LESSON_LIMITS } from '../core/lesson-state';

export const MOCK_EXERCISES = {
  statistics: 'Two random samples of the same size from one population have different means. Explain why, using an example.',
  language: 'In “The room was cold, so Ana closed the window,” what does “so” connect? Explain in your own words.',
};
const continuations = {
  statistics: 'Random sampling can select different observations, so sample means can vary. Imagine drawing two handfuls from the same bag. Next, consider how a larger sample might change that variability. This scripted continuation does not evaluate your answer.',
  language: 'Here “so” connects a situation with a resulting action. Try replacing it with “therefore” and read the sentence again. This scripted continuation does not evaluate your answer.',
};
export class MockProvider implements ModelProvider {
  readonly id = 'mock' as const;
  readonly processing = 'mock' as const;
  constructor(private options: { delayMs?: number; failAfterChunks?: number } = {}) {}
  async *stream(request: TutorRequest, signal: AbortSignal): AsyncIterable<TutorStreamEvent> {
    if (request.modelId !== 'scripted.v1' || request.context.characterBudget !== LESSON_LIMITS.requestBytes ||
      request.context.inputHash !== hash(request.messages) || bytes(JSON.stringify(request.messages)) > LESSON_LIMITS.requestBytes)
      throw new Error('Invalid bounded mock request');
    const pack = request.messages[0]?.content;
    if (pack !== 'statistics' && pack !== 'language') throw new Error('Unknown mock script');
    const chunks = continuations[pack].match(/.{1,48}/gs)!;
    for (let i = 0; i < chunks.length; i++) {
      if (signal.aborted) return;
      if (this.options.delayMs) await new Promise<void>(resolve => {
        const done = () => { clearTimeout(timer); signal.removeEventListener('abort', done); resolve(); };
        const timer = setTimeout(done, this.options.delayMs); signal.addEventListener('abort', done, { once: true });
      });
      if (signal.aborted) return;
      if (i === this.options.failAfterChunks) { yield { type: 'error', code: 'provider_unavailable', retryable: true }; return; }
      yield { type: 'text_delta', text: chunks[i]! };
    }
    if (!signal.aborted) yield { type: 'complete', reason: 'stop' };
  }
}
