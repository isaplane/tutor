import { bytes, canonical, hash } from '../core/canonical';
import { idSchema } from '../core/schemas';
import { planningAttemptSchema } from '../core/planning-attempt';
import { STUDY_LIMITS, studyApprovalSchema, studyProposalSchema } from '../core/study-records';

export interface StudyHistoryEntry { path: string; areaId: string; id: string; hash: string; createdAt: string;
  family: 'attempt' | 'proposal' | 'approval'; slot?: string }
/** Startup/incremental metadata, not authority. Ordinary pages read at most 32
 * summaries. Selecting an item always revalidates its bounded direct history. */
export class StudyHistoryIndex {
  private rows = new Map<string, StudyHistoryEntry>();
  private pages = new Map<string, StudyHistoryEntry[]>();
  private errors = new Set<string>();
  constructor(readonly root: string) {}
  accepts(path: string): boolean {
    return path.startsWith(`${this.root}/Records/`) && /\/(?:StudyAttempts|StudyPlanning)\/[^/]+\/Start\.json$|\/StudyApprovals\/[^/]+\/[^/]+\/[^/]+\/Intent\.json$/.test(path);
  }
  update(path: string, raw?: string): void {
    const old = this.rows.get(path);
    if (old) for (const key of [old.areaId, `${old.areaId}:${old.family}`]) {
      const page = this.pages.get(key)!; page.splice(page.findIndex(row => row.path === path), 1);
    }
    this.rows.delete(path); this.errors.delete(path);
    if (raw === undefined || !this.accepts(path)) return;
    try {
      if (bytes(raw) > STUDY_LIMITS.recordBytes) throw new Error();
      const input: unknown = JSON.parse(raw);
      const value = path.includes('/StudyAttempts/') ? planningAttemptSchema.parse(input) :
        path.includes('/StudyPlanning/') ? studyProposalSchema.parse(input) : studyApprovalSchema.parse(input);
      if (canonical(value) !== raw) throw new Error();
      const attempt = value.kind === 'study.planning-attempt', approval = value.kind === 'study.approval';
      const areaId = attempt ? value.context.area.id : value.areaId;
      const expected = attempt ? `${this.root}/Records/StudyAttempts/${value.id}/Start.json` : approval ?
        `${this.root}/Records/StudyApprovals/${areaId}/${value.slot}/${value.id}/Intent.json` : `${this.root}/Records/StudyPlanning/${value.id}/Start.json`;
      if (path !== expected || !approval && value.revision !== 0) throw new Error();
      const row: StudyHistoryEntry = { path, areaId, id: value.id, hash: hash(value), createdAt: value.createdAt,
        family: attempt ? 'attempt' : approval ? 'approval' : 'proposal', ...(approval ? { slot: value.slot } : {}) };
      this.rows.set(path, row);
      for (const key of [areaId, `${areaId}:${row.family}`]) {
        const page = this.pages.get(key) ?? []; page.push(row);
        page.sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.path.localeCompare(a.path)); this.pages.set(key, page);
      }
    } catch { this.errors.add(path); }
  }
  page(areaId: string, offset = 0, family?: StudyHistoryEntry['family']) {
    idSchema.parse(areaId); if (!Number.isInteger(offset) || offset < 0) throw new Error('study_page_bounds');
    const rows = this.pages.get(family ? `${areaId}:${family}` : areaId) ?? [];
    return { items: structuredClone(rows.slice(offset, offset + 32)), total: rows.length,
      remaining: Math.max(0, rows.length - offset - 32), invalidFiles: this.errors.size };
  }
}
