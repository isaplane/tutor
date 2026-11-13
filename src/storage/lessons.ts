import { bytes, canonical, hash } from '../core/canonical';
import { LESSON_LIMITS, lessonStateSchema } from '../core/lesson-state';
import type { LessonState, LoadedLesson } from '../core/lesson-state';
import { idSchema } from '../core/schemas';
import type { RecordIO } from './io';
import { safeRoot } from './io';

function transition(state: LessonState, old?: LessonState): void {
  if (!old) {
    if (state.attemptCount || state.status !== 'active') throw new Error('Invalid initial lesson');
    return;
  }
  const advancing = !!old.dialog?.next && state.turnId === old.dialog.next.turnId && state.exerciseId === old.dialog.next.exerciseId &&
    state.dialog?.turn === old.dialog.next.turn && state.attemptCount === old.attemptCount + 1 && old.attempt?.status === 'inserted';
  if (state.schemaVersion !== old.schemaVersion || state.kind !== old.kind ||
    (state.schemaVersion !== 1 && old.schemaVersion !== 1 && (hash(state.provider) !== hash(old.provider) || hash(state.selection) !== hash(old.selection))) ||
    state.domainId !== old.domainId || state.pack !== old.pack || (!!state.dialog !== !!old.dialog) ||
    (!advancing && (state.turnId !== old.turnId || state.exerciseId !== old.exerciseId || state.dialog?.turn !== old.dialog?.turn)))
    throw new Error('Lesson identity changed');
  const replacingUnusedDirect = state.schemaVersion === 3 && old.schemaVersion === 3 && !advancing &&
    state.attemptCount === old.attemptCount + 1 && old.attempt?.status !== 'inserted' && !state.dialog?.next;
  if (!advancing && !replacingUnusedDirect && old.dialog?.next && hash(state.dialog?.next ?? null) !== hash(old.dialog.next)) throw new Error('Pending dialog identity changed');
  if ((old.invalidations ?? []).some((e, i) => hash(e) !== hash(state.invalidations?.[i] ?? null))) throw new Error('Invalidation history changed');
  if (state.attemptCount < old.attemptCount || state.attemptCount > old.attemptCount + 1 ||
    (old.status === 'completed' && state.status !== 'completed')) throw new Error('Invalid lesson lifecycle/attempt transition');
  if (state.attemptCount === old.attemptCount && old.attempt) {
    if (state.schemaVersion !== 1 && old.schemaVersion !== 1 && hash(state.request ?? null) !== hash(old.request ?? null))
      throw new Error('Immutable context changed');
    if (state.schemaVersion !== 1 && old.schemaVersion !== 1 && old.output && hash(state.output ?? null) !== hash(old.output))
      throw new Error('Validated tutor output changed');
    if (!state.attempt || hash(state.attempt.snapshot) !== hash(old.attempt.snapshot) ||
      hash(state.attempt.submittedEvent) !== hash(old.attempt.submittedEvent) ||
      (old.attempt.invalidationEvent && hash(state.attempt.invalidationEvent ?? null) !== hash(old.attempt.invalidationEvent)))
      throw new Error('Immutable submission/invalidation changed');
  } else if (state.attemptCount > old.attemptCount &&
    (state.attempt?.snapshot.previousSnapshotId !== (advancing ? undefined : old.attempt?.snapshot.id) ||
      state.attempt?.snapshot.submissionId === old.attempt?.snapshot.submissionId)) throw new Error('Invalid new attempt lineage');
}

/** Immutable content-addressed revisions, with a durable intent before each final copy.
 * A valid intent is recovery authority; malformed/unknown/forked input fails closed.
 * Neither copy is ever overwritten or deleted, including a known torn final copy. */
export class LessonStore {
  readonly folder: string;
  constructor(readonly io: RecordIO, root: string) { this.folder = `${safeRoot(root)}/Records/Lessons`; }
  async load(sessionId: string): Promise<LoadedLesson | undefined> {
    return (await this.history(sessionId)).at(-1);
  }
  async history(sessionId: string): Promise<LoadedLesson[]> {
    const folder = `${this.folder}/${idSchema.parse(sessionId)}`;
    const paths = await this.io.list(folder).catch((error: unknown) => {
      if ((error as { code?: string }).code === 'ENOENT') return [];
      throw error;
    });
    if (paths.length > LESSON_LIMITS.revisions * 2) throw new Error('Lesson revision limit exceeded; read-only');
    const revisions = new Map<string, LessonState>(), invalid = new Set<string>();
    for (const path of paths) {
      const name = path.slice(folder.length + 1);
      if (!/^(?:Intent|State)\/[0-9a-f]{64}\.json$/.test(name)) throw new Error('Unknown lesson file retained; read-only');
      const digest = name.slice(name.indexOf('/') + 1, -5);
      try {
        const size = (await this.io.stat(path))?.size;
        if (size === undefined || size > LESSON_LIMITS.recordBytes) throw new Error('Lesson record size limit');
        const raw = await this.io.read(path);
        if (bytes(raw) > LESSON_LIMITS.recordBytes) throw new Error('Lesson record size limit');
        const state = lessonStateSchema.parse(JSON.parse(raw));
        if (state.sessionId !== sessionId || hash(state) !== digest) throw new Error('Lesson record identity/hash mismatch');
        revisions.set(digest, state);
      } catch { invalid.add(digest); }
    }
    for (const digest of invalid) if (!revisions.has(digest)) throw new Error('Invalid/unknown lesson record retained; read-only');
    const ordered = [...revisions].sort(([, a], [, b]) => a.revision - b.revision);
    let last: LoadedLesson | undefined;
    const history: LoadedLesson[] = [];
    for (const [digest, state] of ordered) {
      if (state.revision !== (last ? last.state.revision + 1 : 0) || state.previous !== (last?.digest ?? null))
        throw new Error('Lesson fork or missing revision; retained without selecting a winner');
      transition(state, last?.state);
      last = { state, digest };
      history.push(last);
    }
    return history;
  }
  async append(state: LessonState, expected?: LoadedLesson, beforeWrite: () => void = () => {}): Promise<LoadedLesson> {
    const parsed = lessonStateSchema.parse(state), text = canonical(parsed), digest = hash(parsed);
    if (bytes(text) > LESSON_LIMITS.recordBytes || bytes(parsed.attempt?.draft ?? '') > LESSON_LIMITS.draftBytes)
      throw new Error('Lesson record/draft limit; no truncation');
    const current = await this.load(parsed.sessionId);
    if (current?.digest !== expected?.digest || parsed.previous !== (expected?.digest ?? null) ||
      parsed.revision !== (expected ? expected.state.revision + 1 : 0)) throw new Error('Lesson changed; retry after inspection');
    transition(parsed, current?.state);
    const folder = `${this.folder}/${parsed.sessionId}`;
    beforeWrite();
    await this.io.write(`${folder}/Intent/${digest}.json`, text);
    beforeWrite();
    await this.io.write(`${folder}/State/${digest}.json`, text);
    return { state: parsed, digest };
  }
}
