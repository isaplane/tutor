import type { ModelProvider, TutorRequest, TutorStreamEvent } from './interface';
import { bytes, hash } from '../core/canonical';
import { LESSON_LIMITS } from '../core/lesson-state';

export const MOCK_EXERCISES = {
  statistics: 'Two random samples of the same size from one population have different means. Explain why, using an example.',
  language: 'In “The room was cold, so Ana closed the window,” what does “so” connect? Explain in your own words.',
};
const followups = {
  statistics: ['If the sample size $n$ grows, what might happen to the variability of the sample mean $\\bar{x}$?',
    'Why is one large sample still not a guarantee of an unbiased result?', 'Describe a biased way to sample a population.',
    'How could random selection improve that sampling process?', 'Distinguish a population mean from a sample mean.',
    'What would repeating the sampling process help us observe?', 'Summarize sampling variability in your own words.'],
  language: ['Rewrite Ana’s sentence using “because”. What changes in the order?', 'Write your own sentence using “so” to connect a cause and result.',
    'Replace “so” in your sentence with “therefore”. Does the meaning stay similar?', 'Write a contrasting sentence using “but”.',
    'Explain how “but” differs from “so” in your examples.', 'Give another way to express a result without using “so”.',
    'Summarize how connecting words help explain relationships between ideas.'],
};
export function mockQuestion(pack: 'statistics' | 'language', turn: number): string {
  if (!Number.isInteger(turn) || turn < 1 || turn > LESSON_LIMITS.attempts) throw new Error('Mock lesson turn limit');
  return turn === 1 ? MOCK_EXERCISES[pack] : followups[pack][turn - 2]!;
}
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
    let turn = 1;
    try {
      const input: unknown = JSON.parse(request.messages[1]?.content ?? 'null');
      if (Array.isArray(input) && input[2] !== undefined) turn = Number(input[2]);
    } catch { /* The original seam's plain-text fixture is the first mock step. */ }
    mockQuestion(pack, turn);
    const reply = turn === 1 ? continuations[pack] : pack === 'statistics' ?
      'This scripted practice explores how sampling choices affect what we can infer. Compare your explanation with a concrete sampling example, then try the next question below. Your answer has not been graded.' :
      'This scripted practice explores how connecting words relate ideas. Read your sentence aloud and compare the relationship it expresses, then try the next question below. Your answer has not been graded.';
    const chunks = reply.match(/.{1,48}/gs)!;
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
