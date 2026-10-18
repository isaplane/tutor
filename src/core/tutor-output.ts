import { z } from 'zod';
import { bytes } from './canonical';

export const tutorOutputSchema = z.strictObject({ replyMarkdown: z.string().min(1).max(6144), nextQuestion: z.string().min(1).max(1024).nullable() });
export const TUTOR_OUTPUT_JSON_SCHEMA = { type: 'object', additionalProperties: false, required: ['replyMarkdown', 'nextQuestion'],
  properties: { replyMarkdown: { type: 'string', minLength: 1, maxLength: 6144 }, nextQuestion: { anyOf: [{ type: 'string', minLength: 1, maxLength: 1024 }, { type: 'null' }] } } };

/** Unclosed fences/math would swallow the app's following owned headings. */
function safeMarkdown(text: string): void {
  let fence: string | undefined, math = false;
  for (const line of text.split(/\r?\n/)) {
    const delimiter = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line);
    if (fence) {
      if (delimiter && delimiter[1]![0] === fence[0] && delimiter[1]!.length >= fence.length && !delimiter[2]!.trim()) fence = undefined;
    } else if (math) { if (line.trim() === '$$') math = false; }
    else if (delimiter) fence = delimiter[1]!;
    else if (line.trim() === '$$') math = true;
    else if (/^ {0,3}#{1,3}(?:\s|$)/.test(line) || /<!--\s*tutor:/i.test(line)) throw new Error('invalid_output: owned heading/marker collision');
    else if (/!\[\[|!\[[^\]]*\]\s*\(|<\s*\/?[a-z]|(?:javascript|data|obsidian):/i.test(line))
      throw new Error('invalid_output: active markup or embedded resource');
  }
  if (fence || math || !text.trim() || /\r(?!\n)/.test(text)) throw new Error('invalid_output: unclosed Markdown or empty content');
}
export function parseTutorOutput(raw: string): z.infer<typeof tutorOutputSchema> {
  if (bytes(raw) > 8192) throw new Error('invalid_output: envelope exceeds 8 KiB');
  let output: z.infer<typeof tutorOutputSchema>;
  try { output = tutorOutputSchema.parse(JSON.parse(raw)); } catch { throw new Error('invalid_output: tutor envelope'); }
  safeMarkdown(output.replyMarkdown);
  if (output.nextQuestion !== null) safeMarkdown(output.nextQuestion);
  return { replyMarkdown: output.replyMarkdown.replace(/\r\n/g, '\n'), nextQuestion: output.nextQuestion?.replace(/\r\n/g, '\n') ?? null };
}
