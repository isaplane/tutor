import { bytes, canonical, hash, newId } from './canonical';
import { CatalogIndex, createNote, entityFromNote } from './catalog';
import type { StudyAreaRepository, StudyAreaRead } from './study-areas';
import { LIMITS, studyAreaSchema } from './schemas';
import type { CatalogEntity, StudyArea } from './schemas';
import { buildPlanningGraph } from './planning-graph';
import { DEFAULT_LEARNING_RULES, parseLearningPreferences } from './learning-preferences';
import { createMasteryPolicy } from './mastery-policy';
import { configuredMasteryPolicy } from './mastery-policy-v2';
import { approvalRef, approvalSlot, studyApprovalSchema, studyInputSchema, studyPolicySchema, studyProposalSchema,
  studyRef, studyRunSchema } from './study-records';
import type { ApprovalRef, LessonProposal, OutlineProposal, StudyApproval, StudyInput, StudyPolicy, StudyProposal } from './study-records';
import type { StudyStore } from '../storage/study';

type Ref = { id: string; hash: string };
type Outline = OutlineProposal['outline'];
type Lesson = LessonProposal['lesson'];
const areaBrief = (area: StudyArea) => ({ name: area.name, brief: area.brief, sources: area.sources });
const definitionFolder = { domain: 'Domains', competency: 'Competencies', goal: 'Goals' };

/** Local configuration workflow only. It has no provider, authentication,
 * assessment ledger or lesson-execution capability. */
export class StudyWorkflow {
  private generation = 0;
  constructor(readonly areas: StudyAreaRepository, readonly store: StudyStore,
    private readonly preferences: () => unknown, private readonly clock = () => new Date().toISOString(),
    private readonly modelProof: (proposal: StudyProposal, current: boolean) => Promise<void> = async () => { throw new Error('study_model_proof_required'); },
    private readonly sourceRead: (path: string) => Promise<string> = path => areas.notes.io.read(path)) {
    if (areas.notes.root !== store.root) throw new Error('study_root_mismatch');
  }
  private settings() { return parseLearningPreferences(this.preferences()); }
  private async proof(proposal: StudyProposal, current = false): Promise<void> {
    if (proposal.schemaVersion === 2) await this.modelProof(proposal, current && proposal.provenance === 'model');
  }
  /** Native source/settings/catalog listeners will invalidate queued work in 5C. */
  invalidate(): void { this.generation++; }
  private async sources(area: StudyArea): Promise<StudyInput['sources']> {
    const sources: StudyInput['sources'] = [];
    for (const selection of area.sources) {
      const note = await this.sourceRead(selection.path);
      if (bytes(note) > LIMITS.noteBytes || hash(note) !== selection.noteHash || selection.end > note.length)
        throw new Error('study_source_stale');
      const excerpt = note.slice(selection.start, selection.end);
      if (hash(excerpt) !== selection.excerptHash) throw new Error('study_source_stale');
      sources.push({ selection, excerpt });
    }
    return sources;
  }
  private async currentEntity(id: string): Promise<CatalogEntity> {
    const index = this.areas.notes.index, path = index.path(id);
    if (!path) throw new Error('study_definition_unavailable');
    const text = await this.areas.notes.io.read(path), entity = entityFromNote(text);
    if (!entity || entity.id !== id) throw new Error('study_definition_unavailable');
    index.update(path, text);
    if (index.path(id) !== path) throw new Error('study_definition_unavailable');
    return entity;
  }
  /** A bounded overlay of the selected definitions and their catalog dependencies.
   * Typed edges retain their original authority. Ordinary links add none. */
  private async graph(outline: Outline, allowCreated: boolean) {
    const live = this.areas.notes.index, overlay = new CatalogIndex(), definitions = new Map<string, CatalogEntity>();
    if (live.invalidNoteCount) throw new Error('study_catalog_incomplete');
    for (const definition of outline.definitions) {
      const id = definition.entity.id, existing = live.resolve(id);
      if (live.problemCodesFor(id).includes('catalog_id_conflict')) throw new Error('study_definition_conflict');
      if (definition.mode === 'reuse' || existing) {
        if (definition.mode === 'create' && !allowCreated) throw new Error('study_definition_exists');
        if (hash(await this.currentEntity(id)) !== definition.hash) throw new Error('study_definition_stale');
      }
      definitions.set(id, definition.entity);
    }
    const dependencies = new Set<string>(); let declarations = 0;
    for (const { entity } of outline.definitions) {
      if (entity.kind === 'domain') for (const id of entity.goalIds) dependencies.add(id);
      if (entity.kind === 'competency') {
        for (const id of entity.conceptIds) dependencies.add(id);
        const incoming = live.prerequisitesFor(entity.id, 128 - declarations);
        if (incoming.omitted) throw new Error('study_graph_bounds');
        declarations += incoming.items.length;
        for (const edge of incoming.items) {
          if (!definitions.has(edge.competencyId)) throw new Error('study_prerequisite_scope');
          if (edge.edgeId) dependencies.add(edge.edgeId);
        }
        if (entity.prerequisiteIds.some(id => !definitions.has(id))) throw new Error('study_prerequisite_scope');
      }
    }
    if (dependencies.size > 256) throw new Error('study_dependency_bounds');
    for (const id of dependencies) if (!definitions.has(id)) definitions.set(id, await this.currentEntity(id));
    for (const entity of definitions.values()) overlay.update(`${entity.id}.md`, createNote(entity, ''));
    const goalIds = outline.definitions.filter(d => d.entity.kind === 'goal').map(d => d.entity.id);
    const graph = buildPlanningGraph(overlay, goalIds);
    const skills = outline.definitions.filter(d => d.entity.kind === 'competency').map(d => d.entity.id).sort();
    if (!graph.complete || graph.issues.length || hash(skills) !== hash(graph.nodes.map(node => node.id).sort()))
      throw new Error('study_graph_refused');
    // Exclude paths and global revisions: a rename or our own exact application
    // does not change meaning. All selected definitions/typed edges are hashed.
    const graphHash = hash([...definitions.values()].map(entity => ({ id: entity.id, hash: hash(entity) }))
      .sort((a, b) => a.id.localeCompare(b.id)));
    return { index: overlay, hash: graphHash };
  }
  private policy(binding: StudyPolicy, catalog: CatalogIndex) {
    const skill = catalog.resolve(binding.competencyId, 'competency'), domain = catalog.resolve(binding.domainId, 'domain');
    const criterion = skill?.kind === 'competency' ? skill.rubric.criteria[0] : undefined;
    if (skill?.kind !== 'competency' || domain?.kind !== 'domain' || skill.domainId !== domain.id ||
        hash(skill) !== binding.competencyHash || hash(domain) !== binding.domainHash ||
        skill.rubric.criteria.length !== 1 || criterion?.id !== 'reason' || criterion.dimensionId !== 'explanation' ||
        hash([...criterion.performanceLevels].sort()) !== hash(['supported', 'unsupported']))
      throw new Error('study_policy_incompatible');
    return configuredMasteryPolicy(createMasteryPolicy(catalog, skill.id, {
      id: `study.${binding.id}`, revision: '1', acceptedConfidence: [...binding.acceptedConfidence],
      criteria: [{ criterionId: 'reason', acceptedLevels: ['supported'] }],
      minimumSuccesses: DEFAULT_LEARNING_RULES.minimumSuccesses, minimumSessions: DEFAULT_LEARNING_RULES.minimumSessions,
      contradictionRecoverySuccesses: DEFAULT_LEARNING_RULES.contradictionRecoverySuccesses,
      conditions: binding.contexts.map(context => ({ contextKey: context.key, exerciseType: 'explanation', minimumSuccesses: 1 })),
    }), this.settings());
  }
  private bindings(proposal: OutlineProposal, approvalId: string, createdAt: string): StudyPolicy[] {
    return proposal.outline.policies.map(draft => studyPolicySchema.parse({ schemaVersion: 1, kind: 'study.policy',
      id: newId(), areaId: proposal.areaId, createdAt, approvalId, proposal: studyRef(proposal),
      domainId: proposal.outline.primaryDomainId, competencyId: draft.competencyId,
      domainHash: proposal.outline.definitions.find(d => d.entity.id === proposal.outline.primaryDomainId)!.hash,
      competencyHash: proposal.outline.definitions.find(d => d.entity.id === draft.competencyId)!.hash,
      template: draft.template, contexts: draft.contexts, acceptedConfidence: ['moderate', 'high'],
      criterion: { id: 'reason', dimensionId: 'explanation', acceptedLevel: 'supported' } }));
  }
  private async input(read: StudyAreaRead, outline: Outline, allowCreated: boolean): Promise<StudyInput> {
    if (read.area.status !== 'active') throw new Error('study_area_inactive');
    const settingsHash = hash(this.settings()), sources = await this.sources(read.area), graph = await this.graph(outline, allowCreated);
    if (hash(await this.sources(read.area)) !== hash(sources)) throw new Error('study_source_stale');
    const latest = await this.areas.read(read.area.id);
    if (latest.textHash !== read.textHash || hash(this.settings()) !== settingsHash) throw new Error('study_input_stale');
    return studyInputSchema.parse({ area: read.area, areaHash: hash(read.area), areaTextHash: read.textHash,
      settingsHash, graphHash: graph.hash, sources });
  }
  /** Normalized app-owned content only; input must still match the exact AI
   * request context. This method cannot allocate or attest model provenance. */
  async planningInput(areaId: string, outline: Outline, approved = false): Promise<StudyInput> {
    return this.input(await this.areas.read(areaId), outline, approved);
  }
  async importModelProposal(value: StudyProposal): Promise<Ref> {
    const p = studyProposalSchema.parse(value);
    if (p.schemaVersion !== 2 || p.provenance !== 'model' || p.revision !== 0 || p.status !== 'draft') throw new Error('study_model_proof_required');
    await this.proof(p, true); await this.current(p, p.kind === 'study.lesson-proposal');
    if (p.kind === 'study.outline-proposal') {
      await this.contextMeanings(p); const graph = await this.graph(p.outline, false);
      for (const binding of this.bindings(p, newId(), p.createdAt)) this.policy(binding, graph.index);
    }
    await this.store.proposalIsUnclaimed(p);
    const existing = await this.store.proposal(p.id);
    if (existing) {
      if (hash(await this.store.proposal(p.id, hash(p)) ?? null) !== hash(p)) throw new Error('study_proposal_conflict');
      return studyRef(p);
    }
    return this.store.saveProposal(p);
  }
  private async contextMeanings(proposal: OutlineProposal): Promise<void> {
    if (!proposal.parent) return;
    const parent = await this.store.approval(proposal.areaId, proposal.parent);
    if (!parent.committed || parent.intent.proposal.kind !== 'study.outline-proposal') throw new Error('study_outline_parent');
    for (const policy of proposal.outline.policies) for (const context of policy.contexts) {
      for (const previous of parent.intent.policies) {
        const existing = previous.contexts.find(value => value.key === context.key);
        if (existing && (previous.competencyId !== policy.competencyId || existing.description !== context.description))
          throw new Error('study_context_identity_changed');
      }
    }
  }
  async draftOutline(areaId: string, outline: Outline): Promise<Ref> {
    const read = await this.areas.read(areaId), now = this.clock();
    // Parse before following any caller-supplied IDs or sources.
    const provisional = studyProposalSchema.parse({ schemaVersion: 1, kind: 'study.outline-proposal', id: newId(), areaId,
      createdAt: now, revision: 0, previous: null, status: 'draft', provenance: 'generated_fixture',
      parent: read.area.outline ?? null, citations: [], outline,
      input: { area: read.area, areaHash: hash(read.area), areaTextHash: read.textHash,
        settingsHash: hash(this.settings()), graphHash: hash(null), sources: await this.sources(read.area) } }) as OutlineProposal;
    provisional.input = await this.input(read, provisional.outline, false);
    await this.contextMeanings(provisional);
    const graph = await this.graph(provisional.outline, false);
    for (const binding of this.bindings(provisional, newId(), now)) this.policy(binding, graph.index);
    await this.store.proposalIsUnclaimed(provisional);
    return this.store.saveProposal(provisional);
  }
  private lessonScope(lesson: Lesson, approved: StudyApproval, sources: StudyInput['sources']): void {
    const p = approved.proposal;
    if (p.kind !== 'study.outline-proposal' || hash(lesson.outline) !== hash(approvalRef(approved))) throw new Error('study_lesson_outline');
    const units = p.outline.units.filter(unit => lesson.unitIds.includes(unit.id));
    const goals = new Set(units.flatMap(unit => unit.goalIds)), skills = new Set<string>(), queue: string[] = [];
    for (const d of p.outline.definitions) if (d.entity.kind === 'goal' && goals.has(d.entity.id)) queue.push(...d.entity.targetCompetencyIds);
    while (queue.length) {
      const id = queue.pop()!; if (skills.has(id)) continue;
      skills.add(id);
      const definition = p.outline.definitions.find(d => d.entity.id === id)?.entity;
      if (definition?.kind !== 'competency' || skills.size > 32) throw new Error('study_lesson_scope');
      queue.push(...definition.prerequisiteIds, ...this.areas.notes.index.prerequisitesFor(id, 128).items.map(edge => edge.competencyId));
    }
    if (units.length !== lesson.unitIds.length || !units.some(unit => unit.goalIds.includes(lesson.primaryGoalId)) ||
        lesson.competencyIds.some(id => !skills.has(id)) || lesson.activities.some(activity =>
          activity.sourceIds.some(id => !sources.some(source => source.selection.id === id)) ||
          (activity.kind === 'understanding_check' && !approved.policies.some(policy => policy.competencyId === activity.competencyIds[0]))))
      throw new Error('study_lesson_scope');
  }
  async draftLesson(areaId: string, lesson: Lesson): Promise<Ref> {
    const approved = await this.selectedOutline(areaId), read = await this.areas.read(areaId);
    if (approved.proposal.kind !== 'study.outline-proposal') throw new Error('study_lesson_outline');
    const p = studyProposalSchema.parse({ schemaVersion: 1, kind: 'study.lesson-proposal', id: newId(), areaId,
      createdAt: this.clock(), revision: 0, previous: null, status: 'draft', provenance: 'generated_fixture',
      parent: read.area.lesson ?? null, citations: [], lesson,
      input: await this.input(read, approved.proposal.outline, true) }) as LessonProposal;
    this.lessonScope(p.lesson, approved, p.input.sources);
    await this.store.proposalIsUnclaimed(p); return this.store.saveProposal(p);
  }
  private async draft(ref: Ref): Promise<StudyProposal> {
    const p = await this.store.proposal(ref.id);
    if (!p || hash(p) !== ref.hash || p.status !== 'draft') throw new Error('study_draft_stale');
    return p;
  }
  async decline(ref: Ref): Promise<Ref> {
    const p = await this.draft(ref); await this.store.proposalIsUnclaimed(p);
    return this.store.saveProposal(studyProposalSchema.parse({ ...p, revision: p.revision + 1, previous: hash(p),
      createdAt: this.clock(), status: 'declined', provenance: 'learner_edit' }));
  }
  async revise(ref: Ref, content: Outline | Lesson): Promise<Ref> {
    const p = await this.draft(ref); await this.store.proposalIsUnclaimed(p);
    const read = await this.areas.read(p.areaId);
    const next = studyProposalSchema.parse({ ...p, revision: p.revision + 1, previous: hash(p), createdAt: this.clock(),
      input: { ...p.input, area: read.area, areaHash: hash(read.area), areaTextHash: read.textHash, sources: await this.sources(read.area) },
      provenance: 'learner_edit', ...(p.kind === 'study.outline-proposal' ? { outline: content, parent: read.area.outline ?? null } :
        { lesson: content, parent: read.area.lesson ?? null }) });
    if (next.kind === 'study.outline-proposal') {
      next.input = await this.input(read, next.outline, false);
      await this.contextMeanings(next);
      const graph = await this.graph(next.outline, false);
      for (const binding of this.bindings(next, newId(), next.createdAt)) this.policy(binding, graph.index);
    } else {
      const outline = await this.selectedOutline(next.areaId);
      if (outline.proposal.kind !== 'study.outline-proposal') throw new Error('study_lesson_outline');
      next.input = await this.input(read, outline.proposal.outline, true);
      this.lessonScope(next.lesson, outline, next.input.sources);
    }
    await this.store.proposalIsUnclaimed(next); return this.store.saveProposal(next);
  }
  private async current(p: StudyProposal, allowCreated: boolean, reviewedAreaTextHash?: string): Promise<StudyAreaRead> {
    const read = await this.areas.read(p.areaId);
    const parent = p.kind === 'study.outline-proposal' ? read.area.outline : read.area.lesson;
    if (hash(parent ?? null) !== hash(p.parent) || read.textHash !== (reviewedAreaTextHash ?? p.input.areaTextHash) ||
        hash(read.area) !== p.input.areaHash || read.area.currentRun) throw new Error('study_input_stale');
    let outline: Outline;
    if (p.kind === 'study.outline-proposal') outline = p.outline;
    else {
      const approved = await this.selectedOutline(p.areaId);
      if (approved.proposal.kind !== 'study.outline-proposal') throw new Error('study_lesson_outline');
      this.lessonScope(p.lesson, approved, p.input.sources); outline = approved.proposal.outline;
    }
    if (hash(await this.input(read, outline, allowCreated)) !== hash({ ...p.input, areaTextHash: reviewedAreaTextHash ?? p.input.areaTextHash }))
      throw new Error('study_input_stale');
    return read;
  }
  async approve(ref: Ref): Promise<ApprovalRef> {
    const generation = this.generation;
    const p = await this.draft(ref);
    await this.proof(p, true);
    await this.current(p, p.kind === 'study.lesson-proposal');
    const now = this.clock(), id = newId();
    const intent = studyApprovalSchema.parse({ schemaVersion: 1, kind: 'study.approval', id, areaId: p.areaId, createdAt: now,
      slot: approvalSlot(p), proposal: p,
      definitionNotes: p.kind === 'study.outline-proposal' ? p.outline.definitions.filter(d => d.mode === 'create').map(d => {
        const text = createNote(d.entity, `# ${d.entity.name}\n\n`); return { id: d.entity.id, text, hash: hash(text) };
      }) : [], policies: p.kind === 'study.outline-proposal' ? this.bindings(p, id, now) : [] });
    if (p.kind === 'study.outline-proposal') {
      await this.contextMeanings(p);
      const graph = await this.graph(p.outline, false);
      for (const binding of intent.policies) this.policy(binding, graph.index);
    }
    // Async reads are checked again at acceptance, and selection repeats them.
    await this.current(p, p.kind === 'study.lesson-proposal'); await this.draft(ref);
    const revision = this.areas.notes.index.revision;
    const accepted = await this.store.accept(intent, () => {
      if (generation !== this.generation || revision !== this.areas.notes.index.revision || hash(this.settings()) !== p.input.settingsHash)
        throw new Error('study_input_stale');
    });
    await this.recover(p.areaId, accepted); return accepted;
  }
  /** Finish exactly the already accepted local writes. No fresh proposal, request,
   * retry or automatic resolution of a competing approval is available here. */
  async recover(areaId: string, ref: ApprovalRef, reviewedAreaTextHash?: string): Promise<void> {
    const generation = this.generation;
    const { intent } = await this.store.approval(areaId, ref), p = intent.proposal;
    if (hash(await this.store.proposal(p.id, hash(p)) ?? null) !== hash(p)) throw new Error('study_approved_proposal_missing');
    for (const note of intent.definitionNotes) {
      if (p.kind !== 'study.outline-proposal') throw new Error('study_approval_reference');
      const definition = p.outline.definitions.find(d => d.entity.id === note.id)!;
      const indexed = this.areas.notes.index.resolve(note.id), path = this.areas.notes.index.path(note.id);
      if (this.areas.notes.index.problemCodesFor(note.id).includes('catalog_id_conflict')) throw new Error('study_definition_conflict');
      if (indexed && path) {
        if (hash(await this.currentEntity(note.id)) !== definition.hash) throw new Error('study_write_conflict');
      } else {
        const target = `${this.store.root}/${definitionFolder[definition.entity.kind]}/${note.id}.md`;
        await this.store.putExact(target, note.text); this.areas.notes.index.update(target, note.text);
      }
    }
    for (const policy of intent.policies) await this.store.putExact(this.store.policyPath(policy.id), canonical(policy));
    // Full application verification precedes commit and selection. Source/rule/
    // authored edits can leave exact accepted writes recoverable but unselected.
    await this.verifyApplied(intent);
    await this.store.commit(intent);
    const read = await this.areas.read(areaId);
    const selected = p.kind === 'study.outline-proposal' ? read.area.outline : read.area.lesson;
    if (hash(selected ?? null) === hash(ref)) { await this.selected(areaId, p.kind); return; }
    // Explicit review may accept a changed body/unowned YAML, never changed
    // owned fields, sources, definitions or settings under the old approval.
    const before = await this.current(p, true, reviewedAreaTextHash);
    let area: StudyArea;
    if (p.kind === 'study.outline-proposal') {
      const { lesson: _lesson, currentRun: _run, ...rest } = before.area; void _lesson; void _run;
      area = studyAreaSchema.parse({ ...rest, primaryDomainId: p.outline.primaryDomainId, outline: ref, updatedAt: intent.createdAt });
    } else area = studyAreaSchema.parse({ ...before.area, lesson: ref, updatedAt: intent.createdAt });
    await this.store.approval(areaId, ref);
    const revision = this.areas.notes.index.revision, settingsHash = hash(this.settings());
    await this.areas.notes.update(area, { expectedHash: hash(before.area), expectedTextHash: before.textHash,
      beforeWrite: () => {
        if (generation !== this.generation || this.areas.notes.index.revision !== revision || hash(this.settings()) !== settingsHash)
          throw new Error('study_input_stale');
      } });
    await this.selected(areaId, p.kind);
  }
  private async verifyApplied(intent: StudyApproval): Promise<CatalogIndex> {
    const p = intent.proposal;
    await this.proof(p);
    if (p.kind !== 'study.outline-proposal') {
      const approved = await this.selectedOutline(p.areaId);
      this.lessonScope(p.lesson, approved, p.input.sources);
      if (approved.proposal.kind !== 'study.outline-proposal') throw new Error('study_lesson_outline');
      return (await this.graph(approved.proposal.outline, true)).index;
    }
    await this.contextMeanings(p);
    for (const d of p.outline.definitions) if (hash(await this.currentEntity(d.entity.id)) !== d.hash) throw new Error('study_definition_stale');
    const graph = await this.graph(p.outline, true);
    if (graph.hash !== p.input.graphHash) throw new Error('study_graph_stale');
    for (const binding of intent.policies) {
      const stored = await this.store.policy(studyRef(binding)); this.policy(stored, graph.index);
    }
    return graph.index;
  }
  private async selected(areaId: string, kind: StudyProposal['kind']): Promise<StudyApproval> {
    const generation = this.generation, settingsHash = hash(this.settings());
    const read = await this.areas.read(areaId), ref = kind === 'study.outline-proposal' ? read.area.outline : read.area.lesson;
    if (!ref || read.area.status !== 'active') throw new Error('study_approval_not_selected');
    const { intent, committed } = await this.store.approval(areaId, ref), p = intent.proposal;
    if (!committed || p.kind !== kind || hash(areaBrief(read.area)) !== hash(areaBrief(p.input.area)) ||
        hash(await this.sources(read.area)) !== hash(p.input.sources)) throw new Error('study_selected_stale');
    if (kind === 'study.lesson-proposal' && hash(this.settings()) !== p.input.settingsHash) throw new Error('study_settings_stale');
    if (p.kind === 'study.outline-proposal' && read.area.primaryDomainId !== p.outline.primaryDomainId) throw new Error('study_selected_stale');
    if (hash(await this.store.proposal(p.id, hash(p)) ?? null) !== hash(p)) throw new Error('study_approved_proposal_missing');
    await this.verifyApplied(intent);
    if (hash(await this.sources(read.area)) !== hash(p.input.sources)) throw new Error('study_source_stale');
    const after = await this.areas.read(areaId);
    if (after.textHash !== read.textHash) throw new Error('study_selected_stale');
    await this.store.approval(areaId, ref);
    if (generation !== this.generation || settingsHash !== hash(this.settings())) throw new Error('study_input_stale');
    return intent;
  }
  selectedOutline(areaId: string): Promise<StudyApproval> { return this.selected(areaId, 'study.outline-proposal'); }
  selectedLesson(areaId: string): Promise<StudyApproval> { return this.selected(areaId, 'study.lesson-proposal'); }
  async selectedPolicy(areaId: string, competencyId: string) {
    const approved = await this.selectedOutline(areaId), binding = approved.policies.find(policy => policy.competencyId === competencyId);
    if (!binding) throw new Error('study_policy_unconfigured');
    const catalog = await this.verifyApplied(approved);
    return this.policy(binding, catalog);
  }
  /** Reserving a local ready record neither creates a catalog session nor starts
   * an activity. 5D will supply the separate start/session/teaching transaction. */
  async prepareRun(areaId: string): Promise<Ref> {
    const approved = await this.selectedLesson(areaId), read = await this.areas.read(areaId);
    if (read.area.currentRun || approved.proposal.kind !== 'study.lesson-proposal') throw new Error('study_run_conflict');
    const state = studyRunSchema.parse({ schemaVersion: 1, kind: 'study.lesson-run', id: newId(), areaId,
      createdAt: this.clock(), revision: 0, previous: null, lesson: approvalRef(approved), sessionId: newId(), status: 'ready',
      activities: approved.proposal.lesson.activities.map(activity => ({ id: activity.id, status: 'ready', submissions: 0 })) });
    const ref = await this.store.saveRun(state);
    await this.selectedLesson(areaId);
    await this.areas.notes.update({ ...read.area, currentRun: ref, updatedAt: state.createdAt },
      { expectedHash: hash(read.area), expectedTextHash: read.textHash });
    return ref;
  }
  async executableRun(areaId: string) {
    const approved = await this.selectedLesson(areaId), read = await this.areas.read(areaId), ref = read.area.currentRun;
    const run = ref ? await this.store.run(ref.id) : undefined;
    if (!run || run.areaId !== areaId || hash(run) !== ref?.hash || run.status !== 'active' ||
        hash(run.lesson) !== hash(approvalRef(approved)) || approved.proposal.kind !== 'study.lesson-proposal' ||
        hash(run.activities.map(a => a.id)) !== hash(approved.proposal.lesson.activities.map(a => a.id))) throw new Error('study_run_not_executable');
    const session = await this.currentEntity(run.sessionId), lesson = approved.proposal.lesson;
    if (session.kind !== 'session' || session.status !== 'active' || session.domainId !== read.area.primaryDomainId ||
        session.goalId !== lesson.primaryGoalId || hash(session.targetCompetencyIds) !== hash(lesson.competencyIds))
      throw new Error('study_run_session');
    await this.selectedLesson(areaId);
    if ((await this.areas.read(areaId)).textHash !== read.textHash) throw new Error('study_run_conflict');
    return run;
  }
}
