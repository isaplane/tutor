import { bytes, canonical, hash } from '../core/canonical';
import { assessmentAttemptSchema, assessmentAttemptTransition, ASSESSMENT_ATTEMPT_LIMITS } from '../core/assessment-attempt';
import type { AssessmentAttempt, LoadedAssessmentAttempt } from '../core/assessment-attempt';
import { idSchema } from '../core/schemas';
import type { RecordIO } from './io';
import { safeRoot } from './io';

/** create MUST atomically refuse an existing path (including a torn file).
 * No Obsidian implementation is supplied yet; never emulate this with stat/write. */
export interface AssessmentRecordIO extends RecordIO { create(path: string, text: string): Promise<void> }

/** One bounded folder per action ID. Start is exclusive; later revisions are
 * immutable intent/final pairs. Valid intent copies recover torn final copies.
 * Neither recovery nor a persisted status grants a fresh dispatch capability. */
export class AssessmentStore {
  readonly folder: string;
  constructor(readonly io: AssessmentRecordIO, root: string) { this.folder = `${safeRoot(root)}/Records/Assessments`; }
  async load(id: string): Promise<LoadedAssessmentAttempt | undefined> { return (await this.history(id)).at(-1); }
  async history(id: string): Promise<LoadedAssessmentAttempt[]> {
    const folder = `${this.folder}/${idSchema.parse(id)}`;
    const paths = await this.io.list(folder).catch((error: unknown) => {
      if ((error as { code?: string }).code === 'ENOENT') return [] as string[];
      throw error;
    });
    if (!paths.length) return [];
    if (paths.length > ASSESSMENT_ATTEMPT_LIMITS.revisions * 2 - 1 || !paths.includes(`${folder}/Start.json`))
      throw new Error('assessment_history_refused');
    const states = new Map<string, AssessmentAttempt>(), invalid = new Set<string>();
    let initial: LoadedAssessmentAttempt | undefined;
    for (const path of paths) {
      const name = path.slice(folder.length + 1);
      if (path !== `${folder}/${name}` || !/^(?:Start\.json|(?:Intent|State)\/[0-9a-f]{64}\.json)$/.test(name)) throw new Error('assessment_history_refused');
      const digest = name === 'Start.json' ? null : name.slice(name.indexOf('/') + 1, -5);
      try {
        const size = (await this.io.stat(path))?.size;
        if (size === undefined || size > ASSESSMENT_ATTEMPT_LIMITS.recordBytes) throw new Error();
        const raw = await this.io.read(path);
        if (bytes(raw) > ASSESSMENT_ATTEMPT_LIMITS.recordBytes) throw new Error();
        const state = assessmentAttemptSchema.parse(JSON.parse(raw));
        if (state.attemptId !== id || (digest && hash(state) !== digest) || raw !== canonical(state)) throw new Error();
        if (digest) states.set(digest, state);
        else initial = { state, digest: hash(state) };
      } catch {
        if (!digest) throw new Error('assessment_history_refused');
        invalid.add(digest);
      }
    }
    if (!initial) throw new Error('assessment_history_refused');
    for (const digest of invalid) if (!states.has(digest)) throw new Error('assessment_history_refused');
    assessmentAttemptTransition(initial.state);
    const history = [initial];
    for (const [digest, state] of [...states].sort(([, a], [, b]) => a.revision - b.revision)) {
      const last = history.at(-1)!;
      if (state.revision !== last.state.revision + 1 || state.previous !== last.digest) throw new Error('assessment_history_refused');
      assessmentAttemptTransition(state, last.state); history.push({ state, digest });
    }
    return history;
  }
  async claim(value: AssessmentAttempt, beforeWrite: () => void): Promise<LoadedAssessmentAttempt> {
    const state = assessmentAttemptSchema.parse(value);
    assessmentAttemptTransition(state);
    if (await this.load(state.attemptId)) throw new Error('assessment_attempt_exists');
    beforeWrite();
    // Only the invocation whose exclusive create succeeds may dispatch. A write
    // error with uncertain completion never grants ownership, even after readback.
    await this.io.create(`${this.folder}/${state.attemptId}/Start.json`, canonical(state));
    const saved = await this.load(state.attemptId);
    if (saved?.digest !== hash(state)) throw new Error('assessment_history_refused');
    return saved;
  }
  async append(value: AssessmentAttempt, expected: LoadedAssessmentAttempt, beforeWrite: () => void = () => {}): Promise<LoadedAssessmentAttempt> {
    const state = assessmentAttemptSchema.parse(value), digest = hash(state), text = canonical(state);
    if ((await this.load(state.attemptId))?.digest !== expected.digest || state.previous !== expected.digest ||
        state.revision !== expected.state.revision + 1) throw new Error('assessment_history_refused');
    assessmentAttemptTransition(state, expected.state);
    const folder = `${this.folder}/${state.attemptId}`;
    beforeWrite(); await this.io.create(`${folder}/Intent/${digest}.json`, text);
    beforeWrite(); await this.io.create(`${folder}/State/${digest}.json`, text);
    if ((await this.load(state.attemptId))?.digest !== digest) throw new Error('assessment_history_refused');
    return { state, digest };
  }
}
