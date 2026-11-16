import { hash, newId } from './canonical';
import { entityFromNote } from './catalog';
import type { CatalogRepository } from './catalog';
import { goalSchema } from './schemas';
import type { CatalogEntity } from './schemas';

const fieldsSchema = goalSchema.pick({ domainId: true, name: true, description: true, targetCompetencyIds: true,
  performanceStandard: true, priority: true, status: true }).refine(value => value.name.trim().length > 0 && value.targetCompetencyIds.length > 0);
export type GoalFields = ReturnType<typeof fieldsSchema.parse>;
export interface GoalEdit { id: string | null; expectedHash: string | null; fields: GoalFields }
type Goal = Extract<CatalogEntity, { kind: 'goal' }>;

/** Explicit authored-definition edits only. No mastery/event/provider capability. */
export class GoalEditor {
  constructor(private readonly notes: CatalogRepository, private readonly writable: () => Promise<void>,
    private readonly clock: () => string = () => new Date().toISOString()) {}
  create(domainId = ''): GoalEdit {
    return { id: null, expectedHash: null, fields: { domainId, name: '', description: '', targetCompetencyIds: [],
      performanceStandard: '', priority: 50, status: 'active' } };
  }
  async edit(id: string): Promise<GoalEdit> {
    const goal = this.notes.index.resolve(id, 'goal'), path = this.notes.index.path(id);
    if (goal?.kind !== 'goal' || !path) throw new Error('goal_unavailable');
    const current = entityFromNote(await this.notes.io.read(path));
    if (current?.kind !== 'goal' || current.id !== id) throw new Error('goal_unavailable');
    this.notes.index.update(path, await this.notes.io.read(path));
    if (hash(this.notes.index.resolve(id) ?? null) !== hash(current)) throw new Error('catalog_edit_conflict');
    const { domainId, name, description, targetCompetencyIds, performanceStandard, priority, status } = current;
    return { id, expectedHash: hash(current), fields: structuredClone({ domainId, name, description, targetCompetencyIds, performanceStandard, priority, status }) };
  }
  async save(edit: GoalEdit, active: () => void = () => {}): Promise<string> {
    const draft = structuredClone(edit), parsed = fieldsSchema.safeParse(draft.fields);
    if (!parsed.success) throw new Error('goal_fields_refused');
    const fields = parsed.data, index = this.notes.index;
    const validate = () => {
      active();
      if (!index.resolve(fields.domainId, 'domain')) throw new Error('goal_domain_required');
      for (const id of fields.targetCompetencyIds) {
        const target = index.resolve(id, 'competency');
        if (target?.kind !== 'competency' || target.domainId !== fields.domainId) throw new Error('goal_targets_refused');
      }
    };
    validate(); await this.writable(); validate();
    const revision = index.revision;
    const guard = () => { validate(); if (index.revision !== revision) throw new Error('catalog_edit_conflict'); };
    const now = this.clock();
    if (!draft.id) {
      if (draft.expectedHash !== null) throw new Error('catalog_edit_conflict');
      const goal = goalSchema.parse({ ...fields, schemaVersion: 1, kind: 'goal', id: newId(), createdAt: now, updatedAt: now });
      return this.notes.create(goal, `# ${fields.name}\n\n`, guard);
    }
    const current = index.resolve(draft.id, 'goal');
    if (current?.kind !== 'goal' || hash(current) !== draft.expectedHash || current.domainId !== fields.domainId)
      throw new Error('catalog_edit_conflict');
    const goal: Goal = goalSchema.parse({ ...current, ...fields, updatedAt: now });
    await this.notes.update(goal, { expectedHash: draft.expectedHash!, beforeWrite: guard });
    return index.path(goal.id)!;
  }
}
