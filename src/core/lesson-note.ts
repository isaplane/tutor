import { entityFromNote } from './catalog';
import { bytes, textHash } from './canonical';
import { LIMITS } from './schemas';
import { dialogBody, insertDialogContinuation, readDialog } from './dialog-note';
import type { LessonState } from './lesson-state';

export interface LessonIdentity { sessionId: string; turnId: string; exerciseId: string; domainId?: string; dialog?: LessonState['dialog'] }
export const lessonMark = (s: LessonIdentity): string => `<!-- tutor:lesson:${s.sessionId}:${s.exerciseId} -->`;
export const slotMark = (s: LessonIdentity): string => `<!-- tutor:continuation:${s.turnId}:slot -->`;
const regionMark = (s: LessonIdentity, region: string, end: string): string => `<!-- tutor:${region}:${s.turnId}:${end} -->`;
function once(text: string, marker: string): number {
  const offset = text.indexOf(marker);
  if (offset < 0 || text.indexOf(marker, offset + marker.length) >= 0) throw new Error('Missing or duplicated lesson marker; draft retained');
  // Markers must occupy whole lines, not appear inside learner prose.
  if ((offset && text[offset - 1] !== '\n') || !/^(?:\r?\n|$)/.test(text.slice(offset + marker.length)))
    throw new Error('Lesson marker must occupy its own line');
  return offset;
}
export function readLesson(text: string, s: LessonIdentity): { exerciseText: string; responseText: string; inputHash: string } {
  if (bytes(text) > LIMITS.noteBytes) throw new Error('Lesson exceeds 256 KiB; preserved without truncation');
  const entity = entityFromNote(text);
  if (entity?.kind !== 'session' || entity.id !== s.sessionId || (s.domainId && entity.domainId !== s.domainId))
    throw new Error('Lesson session identity changed');
  if (s.dialog) return readDialog(text, s);
  once(text, lessonMark(s));
  const region = (name: string) => {
    const startMark = regionMark(s, name, 'start'), endMark = regionMark(s, name, 'end');
    const start = once(text, startMark) + startMark.length, end = once(text, endMark);
    const newline = text.slice(start).startsWith('\r\n') ? '\r\n' : '\n';
    if (end < start + newline.length || text.slice(start, start + newline.length) !== newline)
      throw new Error('Malformed editable region');
    return { start, end, value: text.slice(start + newline.length, end) };
  };
  const exercise = region('exercise'), answer = region('answer');
  if (exercise.end >= answer.start) throw new Error('Overlapping or reordered lesson regions');
  const exerciseText = exercise.value, responseText = answer.value;
  return { exerciseText, responseText, inputHash: textHash(JSON.stringify([exerciseText, responseText])) };
}
export function lessonBody(s: LessonIdentity, exercise: string): string {
  if (s.dialog) return dialogBody(s, exercise);
  return `# Mock lesson (local development content)\n\nNo grading or mastery is performed. Edit the answer between the markers, then run **Submit mock lesson answer**.\n\n${lessonMark(s)}\n${regionMark(s, 'exercise', 'start')}\n${exercise}\n${regionMark(s, 'exercise', 'end')}\n\n## Your answer\n${regionMark(s, 'answer', 'start')}\n\n${regionMark(s, 'answer', 'end')}\n\n${slotMark(s)}\n\nYour own notes can go here.\n`;
}
export function insertContinuation(text: string, s: LessonIdentity, inputHash: string, attemptId: string, draft: string): string {
  const current = readLesson(text, s);
  if (current.inputHash !== inputHash) throw new Error('Exercise or answer edited after submission; draft retained');
  if (s.dialog) return insertDialogContinuation(text, s, draft);
  const start = `<!-- tutor:output:${attemptId}:start -->`, end = `<!-- tutor:output:${attemptId}:end -->`;
  const newline = text.includes('\r\n') ? '\r\n' : '\n';
  const block = `${start}${newline}## Mock tutor continuation (development only)${newline}${draft.replace(/\n/g, newline)}${newline}${end}${newline}`;
  if (text.includes(start) || text.includes(end)) {
    const at = once(text, start); once(text, end);
    if (text.slice(at, at + block.length) !== block) throw new Error('Previously inserted output was edited; preserved');
    return text;
  }
  const offset = once(text, slotMark(s));
  const result = text.slice(0, offset) + block + newline + text.slice(offset);
  if (bytes(result) > LIMITS.noteBytes) throw new Error('Continuation would exceed 256 KiB; draft retained');
  return result;
}
