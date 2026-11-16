import { bytes, canonical, hash } from '../core/canonical';
import { PLANNING_ATTEMPT_LIMITS, planningAttemptSchema, planningAttemptTransition } from '../core/planning-attempt';
import type { LoadedPlanningAttempt, PlanningAttempt } from '../core/planning-attempt';
import { idSchema } from '../core/schemas';
import type { StudyIO } from './study';
import { safeRoot } from './io';

/** Exclusive fresh claim plus immutable intent/state checkpoints. Recovery never
 * reconstructs a dispatch permission, even from an intact prepared request. */
export class PlanningAttemptStore {
  readonly folder: string;
  constructor(readonly io: StudyIO, root: string) { this.folder = `${safeRoot(root)}/Records/StudyAttempts`; }
  async history(id: string): Promise<LoadedPlanningAttempt[]> {
    const folder = `${this.folder}/${idSchema.parse(id)}`, paths = await this.io.list(folder, 63);
    if (!paths.length) return [];
    if (paths.length > 63 || new Set(paths).size !== paths.length || !paths.includes(`${folder}/Start.json`)) throw new Error('planning_history_refused');
    let first: LoadedPlanningAttempt | undefined;
    const states = new Map<string, PlanningAttempt>(), invalid = new Set<string>();
    for (const path of paths) {
      if (!path.startsWith(`${folder}/`)) throw new Error('planning_history_refused');
      const name = path.slice(folder.length + 1);
      if (!/^(Start\.json|(?:Intent|State)\/[0-9a-f]{64}\.json)$/.test(name)) throw new Error('planning_history_refused');
      const digest = name === 'Start.json' ? null : name.slice(name.indexOf('/') + 1, -5);
      try {
        const size = (await this.io.stat(path))?.size;
        if (size === undefined || size > PLANNING_ATTEMPT_LIMITS.recordBytes) throw new Error();
        const text = await this.io.read(path);
        if (bytes(text) > PLANNING_ATTEMPT_LIMITS.recordBytes) throw new Error();
        const state = planningAttemptSchema.parse(JSON.parse(text));
        if (state.id !== id || canonical(state) !== text || digest && hash(state) !== digest) throw new Error();
        if (digest) states.set(digest, state); else first = { state, digest: hash(state) };
      } catch {
        if (!digest) throw new Error('planning_history_refused'); invalid.add(digest);
      }
    }
    if (!first || [...invalid].some(digest => !states.has(digest))) throw new Error('planning_history_refused');
    planningAttemptTransition(first.state); const history = [first];
    for (const [digest, state] of [...states].sort(([, a], [, b]) => a.revision - b.revision)) {
      planningAttemptTransition(state, history.at(-1)!.state); history.push({ state, digest });
    }
    return history;
  }
  async load(id: string): Promise<LoadedPlanningAttempt | undefined> { return (await this.history(id)).at(-1); }
  async claim(value: PlanningAttempt, guard: () => void): Promise<LoadedPlanningAttempt> {
    const state = planningAttemptSchema.parse(value); planningAttemptTransition(state);
    if (await this.load(state.id)) throw new Error('planning_attempt_exists');
    guard(); await this.io.create(`${this.folder}/${state.id}/Start.json`, canonical(state));
    const saved = await this.load(state.id);
    if (saved?.digest !== hash(state)) throw new Error('planning_history_refused'); return saved;
  }
  async append(value: PlanningAttempt, expected: LoadedPlanningAttempt, guard: () => void = () => {}): Promise<LoadedPlanningAttempt> {
    const state = planningAttemptSchema.parse(value); planningAttemptTransition(state, expected.state);
    if ((await this.load(state.id))?.digest !== expected.digest) throw new Error('planning_history_refused');
    const folder = `${this.folder}/${state.id}`, digest = hash(state), text = canonical(state);
    guard(); await this.io.create(`${folder}/Intent/${digest}.json`, text);
    guard(); await this.io.create(`${folder}/State/${digest}.json`, text);
    if ((await this.load(state.id))?.digest !== digest) throw new Error('planning_history_refused');
    return { state, digest };
  }
}
