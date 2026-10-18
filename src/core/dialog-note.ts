import { bytes, textHash } from './canonical';
import { LIMITS } from './schemas';
import type { LessonIdentity } from './lesson-note';

const notesHeading = '## Your notes';
export const tutorHeading = (turn: number): string => `### Tutor ${turn}`;
export const answerHeading = (turn: number): string => `### You ${turn}`;
const replyHeading = (turn: number): string => `### Tutor reply ${turn}`;

/** Recognize structural headings outside code fences and display-math blocks. */
function headings(text: string): { value: string; start: number; end: number }[] {
  const result = [];
  let offset = 0, fence: { char: string; length: number } | undefined, math = false;
  for (const raw of text.split(/(?<=\n)/)) {
    const line = raw.replace(/\r?\n$/, '');
    const delimiter = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line);
    if (fence) {
      if (delimiter && delimiter[1]![0] === fence.char && delimiter[1]!.length >= fence.length && !delimiter[2]!.trim()) fence = undefined;
    } else if (math) { if (line.trim() === '$$') math = false; }
    else if (delimiter) fence = { char: delimiter[1]![0]!, length: delimiter[1]!.length };
    else if (line.trim() === '$$') math = true;
    else if (/^#{2,3} /.test(line)) result.push({ value: line, start: offset, end: offset + raw.length });
    offset += raw.length;
  }
  return result;
}
function layout(text: string, turn: number) {
  const all = headings(text);
  const find = (value: string, optional = false) => {
    const matches = all.filter(h => h.value === value);
    if (matches.length !== 1 && !(optional && !matches.length)) throw new Error(`Missing or duplicated ${value.slice(3)} heading; draft retained`);
    return matches[0];
  };
  const question = find(tutorHeading(turn))!, answer = find(answerHeading(turn))!, notes = find(notesHeading)!;
  const reply = find(replyHeading(turn), true);
  if (!(question.end < answer.start && answer.end <= (reply?.start ?? notes.start) && (!reply || reply.end <= notes.start)))
    throw new Error('Dialog headings were reordered; draft retained');
  return { question, answer, notes, reply, all };
}
export function readDialog(text: string, s: LessonIdentity) {
  const { question, answer, notes, reply } = layout(text, s.dialog!.turn);
  const exerciseText = text.slice(question.end, answer.start), responseText = text.slice(answer.end, reply?.start ?? notes.start);
  return { exerciseText, responseText, inputHash: textHash(JSON.stringify([exerciseText, responseText])) };
}
export function hasDialogReply(text: string, turn: number): boolean {
  return headings(text).some(h => h.value === replyHeading(turn));
}
export function dialogBody(s: LessonIdentity, exercise: string): string {
  return `# Mock lesson\n\nLocal scripted practice; no grading or mastery. Write below **You**, then run **Submit mock lesson answer**.\n\n## Conversation\n\n${tutorHeading(s.dialog!.turn)}\n${exercise}\n\n${answerHeading(s.dialog!.turn)}\n\n${notesHeading}\n\nYour own notes can go here.\n`;
}
export function insertDialogContinuation(text: string, s: LessonIdentity, draft: string): string {
  const turn = s.dialog!.turn, { notes, reply, all } = layout(text, turn);
  const next = s.dialog!.next, newline = text.includes('\r\n') ? '\r\n' : '\n';
  const block = `${replyHeading(turn)}\nIn reply to **You ${turn}**.\n\n${draft}\n\n`.replace(/\n/g, newline);
  if (reply) {
    const end = next ? all.find(h => h.value === tutorHeading(next.turn))?.start : notes.start;
    if (end === undefined || text.slice(reply.start, end) !== block) throw new Error('Previously inserted tutor reply was edited; preserved');
    // Following answers may already contain unsaved work after a post-insertion crash.
    if (next) readDialog(text, { ...s, ...next, dialog: { turn: next.turn } });
    return text;
  }
  if (next && all.some(h => h.value === tutorHeading(next.turn) || h.value === answerHeading(next.turn)))
    throw new Error('Unexpected next dialog turn; draft retained');
  const followup = next ? `${tutorHeading(next.turn)}\n${next.exerciseText}\n\n${answerHeading(next.turn)}\n\n`.replace(/\n/g, newline) : '';
  const result = text.slice(0, notes.start) + block + followup + text.slice(notes.start);
  if (bytes(result) > LIMITS.noteBytes) throw new Error('Continuation would exceed 256 KiB; draft retained');
  readDialog(result, s);
  if (next) readDialog(result, { ...s, ...next, dialog: { turn: next.turn } });
  return result;
}
