import { hash, newId } from './canonical';
import type { CatalogRepository } from './catalog';
import { StudyAreaRepository } from './study-areas';
import type { StudyAreaFields, StudyAreaRead } from './study-areas';
import { StudyWorkflow } from './study-workflow';
import { PlanningContextBuilder, readSelectedSource, selectStudySource } from './planning-context';
import type { PlanningProgress, SelectedSourceIO } from './planning-context';
import type { PlanningProvider } from './planning-provider';
import type { StudyProposal, ApprovalRef } from './study-records';
import { StudyPlanningService, verifyPlanningProposal } from './study-planning';
import { verifyPlanningCheckpoint } from './planning-checkpoint';
import type { PlanningCheckpoint } from './planning-checkpoint';
import { PlanningAttemptStore } from '../storage/planning-attempts';
import { StudyStore } from '../storage/study';
import type { StudyIO } from '../storage/study';
import { StudyHistoryIndex } from '../storage/study-history';

export class NativeStudyAreas {
  readonly areas: StudyAreaRepository; readonly workflow: StudyWorkflow; readonly contexts: PlanningContextBuilder;
  readonly store: StudyStore; readonly attempts: PlanningAttemptStore; readonly planning: StudyPlanningService;
  readonly history: StudyHistoryIndex;
  private mutating = false;
  private stopped = false;
  private generation = 0;
  private sources = new Set<string>();
  constructor(notes: CatalogRepository, io: StudyIO, readonly sourceIO: SelectedSourceIO,
    readonly writer: string, readonly owner: string, preferences: () => unknown, provider: PlanningProvider,
    progress: (goals: string[]) => Promise<PlanningProgress>, private ready: () => void,
    private providerSettled: () => Promise<void> = async () => {}) {
    this.history = new StudyHistoryIndex(notes.root);
    this.areas = new StudyAreaRepository(notes);
    const indexed: StudyIO = { read: path => io.read(path), stat: path => io.stat(path), list: (path, limit) => io.list(path, limit),
      create: async (path, text) => { await io.create(path, text); this.history.update(path, text); } };
    this.store = new StudyStore(indexed, notes.root); this.attempts = new PlanningAttemptStore(indexed, notes.root);
    this.workflow = new StudyWorkflow(this.areas, this.store, preferences, undefined,
      (proposal, current) => verifyPlanningProposal(this.attempts, this.store, proposal, current ? context => this.contexts.assertCurrent(context) : undefined),
      path => readSelectedSource(sourceIO, path));
    this.contexts = new PlanningContextBuilder(this.areas, this.workflow, sourceIO, preferences, progress, () => this.guard());
    this.planning = new StudyPlanningService(this.attempts, this.workflow, this.contexts, writer, owner, provider);
    for (const area of notes.index.entities()) if (area.kind === 'study_area') for (const source of area.sources) this.sources.add(source.path);
  }
  private guard(): void { if (this.stopped) throw new Error('study_closed'); this.ready(); }
  async initialize(paths: string[]): Promise<void> {
    const files = paths.filter(path => this.history.accepts(path));
    for (let i = 0; i < files.length; i += 32) await Promise.all(files.slice(i, i + 32).map(path => this.refresh(path)));
  }
  async refresh(path: string, deleted = false): Promise<void> {
    if (!this.history.accepts(path)) return;
    if (deleted) { this.history.update(path); return; }
    try { this.history.update(path, await this.store.io.read(path)); } catch { this.history.update(path, 'unavailable'); }
  }
  selectedSource(path: string): boolean { return this.sources.has(path); }
  invalidate(): void {
    if (this.mutating) return; // Application rereads exact inputs at each write boundary.
    this.cancel();
  }
  cancel(): void { this.generation++; this.workflow.invalidate(); this.planning.cancel(); }
  stop(): void { this.stopped = true; this.cancel(); this.planning.stop(); }
  async settled(): Promise<void> { await this.planning.settled(); await this.providerSettled(); }
  async checkpoint(...args: Parameters<PlanningCheckpoint>) {
    this.guard(); await verifyPlanningCheckpoint(this.attempts, this.contexts, this.writer, this.owner, ...args);
  }
  async save(fields: StudyAreaFields, expected?: StudyAreaRead, active: () => void = () => {}): Promise<string> {
    this.guard(); active(); this.cancel(); this.mutating = true;
    try {
      const id = expected ? (await this.areas.edit(expected, fields, active), expected.area.id) : await this.areas.create(fields, '', active);
      for (const source of fields.sources) this.sources.add(source.path); return id;
    } finally { this.mutating = false; }
  }
  async source(path: string, excerpt: string) {
    this.guard(); if (!excerpt.trim()) throw new Error('planning_source_range');
    const text = await readSelectedSource(this.sourceIO, path), start = text.indexOf(excerpt);
    if (start < 0 || text.indexOf(excerpt, start + 1) !== -1) throw new Error('planning_source_range');
    const selected = await selectStudySource(this.sourceIO, path, start, start + excerpt.length);
    if (selected.excerpt !== excerpt) throw new Error('study_source_stale'); return selected;
  }
  async suggest(areaId: string, changes = '', previous: StudyProposal | null = null) {
    this.guard(); const generation = this.generation;
    const context = await this.contexts.capture(areaId, 'outline', previous ? 'revision' : 'initial', changes, previous);
    this.guard(); if (generation !== this.generation) throw new Error('planning_cancelled');
    try { return await this.planning.start(newId(), context); }
    finally { await this.providerSettled(); }
  }
  async approve(proposal: StudyProposal) {
    this.guard(); this.mutating = true;
    try { return await this.workflow.approve({ id: proposal.id, hash: hash(proposal) }); }
    finally { this.mutating = false; }
  }
  async recoverApproval(areaId: string, ref: ApprovalRef, reviewedTextHash: string) {
    this.guard(); this.mutating = true;
    try { await this.workflow.recover(areaId, ref, reviewedTextHash); }
    finally { this.mutating = false; }
  }
}
