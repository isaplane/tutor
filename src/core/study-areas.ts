import { z } from 'zod';
import { hash, newId } from './canonical';
import { entityFromNote } from './catalog';
import type { CatalogRepository } from './catalog';
import { studyAreaSchema } from './schemas';
import type { StudyArea } from './schemas';

const { name, brief, sources, status } = studyAreaSchema.shape;
const fieldsSchema = z.strictObject({ name, brief, sources, status });
export type StudyAreaFields = z.infer<typeof fieldsSchema>;
export interface StudyAreaRead { area: StudyArea; path: string; textHash: string }

/** Only the learner-owned area fields. Approval pointers are never accepted from
 * an editor form. Full text checks preserve edits outside the owned YAML too. */
export class StudyAreaRepository {
  constructor(readonly notes: CatalogRepository, private readonly clock = () => new Date().toISOString()) {}
  page(offset = 0) { return this.notes.index.page('study_area', offset, 32); }
  async create(fields: StudyAreaFields, body = '', guard: () => void = () => {}): Promise<string> {
    const now = this.clock(), parsed = fieldsSchema.parse(fields);
    const area = studyAreaSchema.parse({ ...parsed, schemaVersion: 1, kind: 'study_area', id: newId(), createdAt: now, updatedAt: now });
    await this.notes.create(area, body, guard); return area.id;
  }
  async read(id: string): Promise<StudyAreaRead> {
    const path = this.notes.index.path(id);
    if (!path) throw new Error('study_area_unavailable');
    const text = await this.notes.io.read(path), area = entityFromNote(text);
    if (area?.kind !== 'study_area' || area.id !== id) throw new Error('study_area_unavailable');
    this.notes.index.update(path, text);
    if (this.notes.index.path(id) !== path) throw new Error('study_area_unavailable');
    return { area, path, textHash: hash(text) };
  }
  async edit(expected: StudyAreaRead, fields: StudyAreaFields, guard: () => void = () => {}): Promise<void> {
    const parsed = fieldsSchema.parse(fields);
    const area = studyAreaSchema.parse({ ...expected.area, ...parsed, updatedAt: this.clock() });
    await this.notes.update(area, { expectedHash: hash(expected.area), expectedTextHash: expected.textHash, beforeWrite: guard });
  }
}
