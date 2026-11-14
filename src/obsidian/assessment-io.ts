import { FileSystemAdapter } from 'obsidian';
import { lstat, mkdir, open, readFile, realpath } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { ObsidianRecordIO } from './adapters';
import { VAULT_MARKER, VAULT_MARKER_TEXT } from './disposable';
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
    const directory = async (folder: string) => {
      const stat = await lstat(folder);
      if (!stat.isDirectory() || stat.isSymbolicLink() || await realpath(folder) !== folder) throw new Error('assessment_create_path_refused');
    };
    await directory(this.base);
    const marker = join(this.base, VAULT_MARKER), markerStat = await lstat(marker);
    if (!markerStat.isFile() || markerStat.isSymbolicLink() || markerStat.size !== bytes(VAULT_MARKER_TEXT) ||
        await readFile(marker, 'utf8') !== VAULT_MARKER_TEXT) throw new Error('assessment_test_vault_required');
    const parts = path.split('/'); let parent = this.base;
    for (const part of parts.slice(0, -1)) {
      parent = join(parent, part);
      try { await mkdir(parent); } catch (error) { if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error; }
      await directory(parent);
    }
    // wx atomically refuses every pre-existing target, including a torn file or
    // symlink. A failed write/flush/close retains its path and never grants send.
    const handle = await open(join(parent, parts.at(-1)!), 'wx', 0o600);
    try { await handle.writeFile(text, 'utf8'); await handle.sync(); }
    finally { await handle.close(); }
  }
}
