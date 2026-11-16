import { FileSystemAdapter } from 'obsidian';
import { resolve } from 'node:path';
import { ObsidianRecordIO } from './adapters';
import { exclusiveMarkedCreate } from './exclusive-create';
import { safeRoot } from '../storage/io';
import type { AssessmentRecordIO } from '../storage/assessments';
import { ASSESSMENT_ATTEMPT_LIMITS } from '../core/assessment-attempt';
import { NATIVE_ASSESSMENT_LIMITS } from '../core/native-assessment';
import { bytes } from '../core/canonical';

/** Desktop-only additive adapter. Native fs exclusive creation is necessary:
 * Obsidian's exists()+write() cannot grant one fresh dispatch across processes.
 * Existing records, teaching IO and arbitrary paths are never overwritten here. */
export class ObsidianAssessmentIO extends ObsidianRecordIO implements AssessmentRecordIO {
  private readonly base: string;
  private readonly prefix: string;
  constructor(adapter: FileSystemAdapter, learningRoot: string) {
    super(adapter);
    if (!(adapter instanceof FileSystemAdapter)) throw new Error('assessment_desktop_adapter_required');
    this.base = resolve(adapter.getBasePath()); this.prefix = `${safeRoot(learningRoot)}/Records/`;
  }
  async create(path: string, text: string): Promise<void> {
    const uuid = '[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}';
    const allowed = new RegExp(`^(?:Assessments/${uuid}/(?:Start\\.json|(?:Intent|State)/[0-9a-f]{64}\\.json)|AssessmentActions/${uuid}/${uuid}\\.json|AssessmentChanges/${uuid}/(?:Invalidation|Correction)\\.json)$`);
    if (!path.startsWith(this.prefix) || !allowed.test(path.slice(this.prefix.length)) ||
        bytes(text) > (path.slice(this.prefix.length).startsWith('Assessments/') ?
          ASSESSMENT_ATTEMPT_LIMITS.recordBytes : NATIVE_ASSESSMENT_LIMITS.metadataBytes)) throw new Error('assessment_create_path_refused');
    await exclusiveMarkedCreate(this.base, path, text, 'assessment');
  }
}
