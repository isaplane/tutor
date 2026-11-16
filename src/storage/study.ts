import { bytes, canonical, hash } from '../core/canonical';
import { approvalRef, approvalSlot, STUDY_LIMITS, studyApprovalSchema, studyCommit, studyCommitSchema,
  studyPolicySchema, studyProposalSchema, studyProposalTransition, studyRef, studyRunSchema, studyRunTransition } from '../core/study-records';
import type { ApprovalRef, StudyApproval, StudyCommit, StudyPolicy, StudyProposal, StudyRun } from '../core/study-records';
import { idSchema, studyApprovalRefSchema, studyRecordRefSchema } from '../core/schemas';
import type { FileStat } from './io';
import { safeRoot } from './io';

/** Narrow capability: no overwrite, delete, append, provider or dispatch methods.
 * create must exclusively refuse every existing path, including torn files. */
export interface StudyIO {
  create(path: string, text: string): Promise<void>;
  read(path: string): Promise<string>;
  stat(path: string): Promise<FileStat | undefined>;
  list(folder: string, limit?: number): Promise<string[]>;
}
type Ref = { id: string; hash: string };
type HistoryRecord = StudyProposal | StudyRun;

export class StudyStore {
  readonly root: string;
  constructor(readonly io: StudyIO, root: string) { this.root = safeRoot(root); }
  private folder(family: string, id: string): string { return `${this.root}/Records/${family}/${idSchema.parse(id)}`; }
  async raw(path: string): Promise<unknown | undefined> {
    const stat = await this.io.stat(path);
    if (!stat) return undefined;
    if (stat.size > STUDY_LIMITS.recordBytes) throw new Error('study_record_bounds');
    const text = await this.io.read(path);
    if (bytes(text) > STUDY_LIMITS.recordBytes) throw new Error('study_record_bounds');
    const value: unknown = JSON.parse(text);
    if (canonical(value) !== text) throw new Error('study_noncanonical_record');
    return value;
  }
  private async paths(folder: string, maximum: number): Promise<string[]> {
    const paths = await this.io.list(folder, maximum);
    if (paths.length > maximum || new Set(paths).size !== paths.length || paths.some(path => !path.startsWith(`${folder}/`)))
      throw new Error('study_history_bounds');
    return paths.sort();
  }
  private async history(family: 'StudyPlanning' | 'StudyLessons', id: string): Promise<HistoryRecord[]> {
    const folder = this.folder(family, id), paths = await this.paths(folder,
      family === 'StudyPlanning' ? STUDY_LIMITS.revisions : STUDY_LIMITS.runRevisions);
    if (!paths.length) return [];
    if (!paths.includes(`${folder}/Start.json`)) throw new Error('study_history_incomplete');
    const schema = family === 'StudyPlanning' ? studyProposalSchema : studyRunSchema;
    const states: HistoryRecord[] = [];
    for (const path of paths) {
      const name = path.slice(folder.length + 1);
      if (!/^(Start\.json|State\/[0-9a-f]{64}\.json)$/.test(name)) throw new Error('study_history_path');
      const state = schema.parse(await this.raw(path));
      if (state.id !== id || (name === 'Start.json' ? state.revision !== 0 : name !== `State/${hash(state)}.json`))
        throw new Error('study_history_hash');
      states.push(state);
    }
    states.sort((a, b) => a.revision - b.revision);
    for (let i = 0; i < states.length; i++) {
      const next = states[i]!, previous = states[i - 1];
      if (next.kind === 'study.lesson-run') studyRunTransition(next, previous as StudyRun | undefined);
      else studyProposalTransition(next, previous as StudyProposal | undefined);
    }
    return states;
  }
  async proposal(id: string, expectedHash?: string): Promise<StudyProposal | undefined> {
    const history = await this.history('StudyPlanning', id) as StudyProposal[];
    // Referenced historical drafts remain inspectable; approval requires the head.
    return expectedHash ? history.find(state => hash(state) === expectedHash) : history.at(-1);
  }
  async run(id: string): Promise<StudyRun | undefined> { return (await this.history('StudyLessons', id)).at(-1) as StudyRun | undefined; }
  async saveProposal(value: StudyProposal): Promise<Ref> {
    const state = studyProposalSchema.parse(value), previous = await this.proposal(state.id);
    studyProposalTransition(state, previous);
    return this.saveHistory('StudyPlanning', state);
  }
  /** Storage is not activation. Consumers must verify selected committed approval
   * and parent session before treating a run as executable. */
  async saveRun(value: StudyRun): Promise<Ref> {
    const state = studyRunSchema.parse(value), previous = await this.run(state.id);
    studyRunTransition(state, previous);
    return this.saveHistory('StudyLessons', state);
  }
  private async saveHistory(family: 'StudyPlanning' | 'StudyLessons', state: HistoryRecord): Promise<Ref> {
    const path = `${this.folder(family, state.id)}/${state.revision === 0 ? 'Start.json' : `State/${hash(state)}.json`}`;
    await this.io.create(path, canonical(state));
    const head = (await this.history(family, state.id)).at(-1);
    if (hash(head ?? null) !== hash(state)) throw new Error('study_history_conflict');
    return studyRef(state);
  }
  approvalFolder(areaId: string, ref: Pick<ApprovalRef, 'slot'>): string {
    const slot = studyApprovalRefSchema.shape.slot.parse(ref.slot);
    return `${this.folder('StudyApprovals', areaId)}/${slot}`;
  }
  /** Bounded siblings, not the area's lifetime history. Every arrival is checked;
   * torn/unknown files and competing approvals make the slot read-only. */
  async approvals(areaId: string, slot: string): Promise<StudyApproval[]> {
    const folder = this.approvalFolder(areaId, { slot }), paths = await this.paths(folder, STUDY_LIMITS.page * 2);
    const intents = new Map<string, StudyApproval>(), commits = new Map<string, StudyCommit>();
    for (const path of paths) {
      const parts = path.slice(folder.length + 1).split('/');
      if (parts.length !== 2 || !idSchema.safeParse(parts[0]).success || !['Intent.json', 'Commit.json'].includes(parts[1]!))
        throw new Error('study_approval_path');
      const value = await this.raw(path);
      if (parts[1] === 'Intent.json') {
        const intent = studyApprovalSchema.parse(value);
        if (intent.id !== parts[0] || intent.areaId !== areaId || intent.slot !== slot) throw new Error('study_approval_reference');
        intents.set(intent.id, intent);
      } else {
        const commit = studyCommitSchema.parse(value);
        if (commit.id !== parts[0] || commit.areaId !== areaId) throw new Error('study_commit_reference');
        commits.set(commit.id, commit);
      }
    }
    for (const [id, commit] of commits) {
      const intent = intents.get(id);
      if (!intent || hash(commit) !== hash(studyCommit(intent))) throw new Error('study_commit_reference');
    }
    return [...intents.values()];
  }
  async accept(value: StudyApproval, beforeWrite: () => void = () => {}): Promise<ApprovalRef> {
    const intent = studyApprovalSchema.parse(value);
    if ((await this.approvals(intent.areaId, intent.slot)).length) throw new Error('study_approval_conflict');
    const path = `${this.approvalFolder(intent.areaId, intent)}/${intent.id}/Intent.json`;
    // On uncertain create, propagate failure. Only explicit local recovery may
    // inspect a later matching intent; this invocation acquires no capability.
    beforeWrite(); await this.io.create(path, canonical(intent));
    const ref = approvalRef(intent); await this.approval(intent.areaId, ref); return ref;
  }
  async approval(areaId: string, value: ApprovalRef): Promise<{ intent: StudyApproval; committed: boolean }> {
    const ref = studyApprovalRefSchema.parse(value), intents = await this.approvals(areaId, ref.slot);
    if (intents.length !== 1) throw new Error('study_approval_conflict');
    const intent = intents[0]!;
    if (intent.id !== ref.id || hash(intent) !== ref.hash) throw new Error('study_approval_reference');
    const commit = await this.raw(`${this.approvalFolder(areaId, ref)}/${ref.id}/Commit.json`);
    if (commit !== undefined && hash(studyCommitSchema.parse(commit)) !== hash(studyCommit(intent))) throw new Error('study_commit_reference');
    return { intent, committed: commit !== undefined };
  }
  async commit(intent: StudyApproval): Promise<void> {
    await this.approval(intent.areaId, approvalRef(intent));
    await this.putExact(`${this.approvalFolder(intent.areaId, intent)}/${intent.id}/Commit.json`, canonical(studyCommit(intent)));
    await this.approval(intent.areaId, approvalRef(intent));
  }
  async putExact(path: string, text: string): Promise<void> {
    const stat = await this.io.stat(path);
    if (stat) {
      if (stat.size > STUDY_LIMITS.recordBytes || await this.io.read(path) !== text) throw new Error('study_write_conflict');
      return;
    }
    await this.io.create(path, text);
    if (await this.io.read(path) !== text) throw new Error('study_write_conflict');
  }
  policyPath(id: string): string { return `${this.folder('StudyPolicies', id)}/Binding.json`; }
  async policy(value: Ref): Promise<StudyPolicy> {
    const ref = studyRecordRefSchema.parse(value), policy = studyPolicySchema.parse(await this.raw(this.policyPath(ref.id)));
    if (policy.id !== ref.id || hash(policy) !== ref.hash) throw new Error('study_policy_reference');
    return policy;
  }
  async proposalIsUnclaimed(proposal: StudyProposal): Promise<void> {
    if ((await this.approvals(proposal.areaId, approvalSlot(proposal))).length) throw new Error('study_proposal_already_accepted');
  }
}

/** Rebuildable list metadata only. It cannot grant approval or execute a run. */
interface StudyIndexEntry { path: string; kind: string; id: string; areaId: string; hash: string; createdAt: string; claim: string }
export class StudyRecordIndex {
  private entries = new Map<string, StudyIndexEntry>();
  private pages = new Map<string, StudyIndexEntry[]>();
  private claims = new Map<string, Set<string>>();
  private conflicts = new Set<string>();
  private errors = new Set<string>();
  update(path: string, raw?: string): void {
    const previous = this.entries.get(path);
    if (previous) {
      const key = `${previous.areaId}:${previous.kind}`, page = this.pages.get(key)!;
      page.splice(page.findIndex(entry => entry.path === path), 1);
      const claims = this.claims.get(previous.claim)!; claims.delete(path);
      if (claims.size < 2) this.conflicts.delete(previous.claim);
      if (!claims.size) this.claims.delete(previous.claim);
      if (!page.length) this.pages.delete(key);
    }
    this.entries.delete(path); this.errors.delete(path);
    if (raw === undefined) return;
    try {
      if (bytes(raw) > STUDY_LIMITS.recordBytes) throw new Error();
      const input: unknown = JSON.parse(raw);
      const value = studyProposalSchema.or(studyApprovalSchema).or(studyRunSchema).parse(input);
      if (raw !== canonical(value)) throw new Error();
      const claim = value.kind === 'study.approval' ? `${value.areaId}:${value.slot}` : `${value.id}:${value.revision}`;
      const entry = { path, kind: value.kind, id: value.id, areaId: value.areaId, hash: hash(value), createdAt: value.createdAt, claim };
      this.entries.set(path, entry);
      const key = `${value.areaId}:${value.kind}`, page = this.pages.get(key) ?? [];
      page.push(entry); page.sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.path.localeCompare(b.path));
      this.pages.set(key, page);
      const claims = this.claims.get(claim) ?? new Set<string>(); claims.add(path); this.claims.set(claim, claims);
      if (claims.size > 1) this.conflicts.add(claim);
    } catch { this.errors.add(path); }
  }
  page(areaId: string, kind: string, offset = 0) {
    idSchema.parse(areaId);
    if (!Number.isInteger(offset) || offset < 0) throw new Error('study_page_bounds');
    const entries = this.pages.get(`${areaId}:${kind}`) ?? [];
    return { items: structuredClone(entries.slice(offset, offset + STUDY_LIMITS.page)), total: entries.length,
      remaining: Math.max(0, entries.length - offset - STUDY_LIMITS.page), invalidFiles: this.errors.size, conflicts: this.conflicts.size };
  }
}
