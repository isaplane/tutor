import { bytes, canonical } from '../core/canonical';
import { nativeAssessmentActionSchema, nativeAssessmentChangeSchema, NATIVE_ASSESSMENT_LIMITS } from '../core/native-assessment';
import type { NativeAssessmentAction, NativeAssessmentChange } from '../core/native-assessment';
import { idSchema } from '../core/schemas';
import type { AssessmentRecordIO } from './assessments';
import { safeRoot } from './io';

/** Immutable app-owned capture receipts and local correction/invalidation intents.
 * A receipt never grants model dispatch. The existing exclusive attempt Start
 * remains required. Lists are scoped to one session and explicitly bounded. */
export class NativeAssessmentStore {
  private readonly folder: string;
  constructor(readonly io: AssessmentRecordIO, root: string) { this.folder = `${safeRoot(root)}/Records`; }
  private actionPath(sessionId: string, id: string) { return `${this.folder}/AssessmentActions/${idSchema.parse(sessionId)}/${idSchema.parse(id)}.json`; }
  private changePath(id: string, kind: 'Invalidation' | 'Correction') { return `${this.folder}/AssessmentChanges/${idSchema.parse(id)}/${kind}.json`; }
  private async raw(path: string): Promise<unknown | undefined> {
    const stat = await this.io.stat(path);
    if (!stat) return undefined;
    if (stat.size > NATIVE_ASSESSMENT_LIMITS.metadataBytes) throw new Error('assessment_metadata_refused');
    const text = await this.io.read(path);
    if (bytes(text) > NATIVE_ASSESSMENT_LIMITS.metadataBytes) throw new Error('assessment_metadata_refused');
    const value: unknown = JSON.parse(text);
    if (canonical(value) !== text) throw new Error('assessment_metadata_refused');
    return value;
  }
  async action(sessionId: string, id: string): Promise<NativeAssessmentAction | undefined> {
    const value = await this.raw(this.actionPath(sessionId, id)); if (value === undefined) return undefined;
    const action = nativeAssessmentActionSchema.parse(value);
    if (action.id !== id || action.source.sessionId !== sessionId) throw new Error('assessment_metadata_refused');
    return action;
  }
  async list(sessionId: string): Promise<NativeAssessmentAction[]> {
    const folder = `${this.folder}/AssessmentActions/${idSchema.parse(sessionId)}`;
    const paths = await this.io.list(folder);
    if (paths.length > NATIVE_ASSESSMENT_LIMITS.sessionActions) throw new Error('assessment_session_history_bounds');
    const result: NativeAssessmentAction[] = [];
    for (const path of paths) {
      const id = path.slice(folder.length + 1, -5);
      if (path !== this.actionPath(sessionId, id)) throw new Error('assessment_metadata_refused');
      const action = await this.action(sessionId, id); if (!action) throw new Error('assessment_metadata_refused'); result.push(action);
    }
    return result.sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id));
  }
  async claim(actionValue: NativeAssessmentAction, beforeWrite: () => void): Promise<void> {
    const action = nativeAssessmentActionSchema.parse(actionValue), text = canonical(action);
    if (bytes(text) > NATIVE_ASSESSMENT_LIMITS.metadataBytes ||
        (await this.list(action.source.sessionId)).length >= NATIVE_ASSESSMENT_LIMITS.sessionActions) throw new Error('assessment_session_history_bounds');
    beforeWrite(); await this.io.create(this.actionPath(action.source.sessionId, action.id), text);
    if (canonical(await this.action(action.source.sessionId, action.id)) !== text) throw new Error('assessment_metadata_refused');
  }
  async change(id: string, kind: 'Invalidation' | 'Correction'): Promise<NativeAssessmentChange | undefined> {
    const value = await this.raw(this.changePath(id, kind)); if (value === undefined) return undefined;
    const change = nativeAssessmentChangeSchema.parse(value);
    if (change.actionId !== id || change.event.kind !== (kind === 'Invalidation' ? 'response.invalidated' : 'assessment.superseded') ||
        (change.event.kind === 'assessment.superseded' && change.event.originalEventId !== id)) throw new Error('assessment_metadata_refused');
    return change;
  }
  async claimChange(value: NativeAssessmentChange, beforeWrite: () => void): Promise<NativeAssessmentChange> {
    const change = nativeAssessmentChangeSchema.parse(value), kind = change.event.kind === 'response.invalidated' ? 'Invalidation' : 'Correction';
    const existing = await this.change(change.actionId, kind); if (existing) return existing;
    const text = canonical(change);
    if (bytes(text) > NATIVE_ASSESSMENT_LIMITS.metadataBytes) throw new Error('assessment_metadata_refused');
    beforeWrite(); await this.io.create(this.changePath(change.actionId, kind), text);
    const saved = await this.change(change.actionId, kind);
    if (!saved || canonical(saved) !== text) throw new Error('assessment_metadata_refused'); return saved;
  }
}
