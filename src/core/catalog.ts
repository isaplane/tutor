import { isMap, parseDocument, stringify } from 'yaml';
import { bytes, hash } from './canonical';
import { catalogSchema, LIMITS, diagnose } from './schemas';
import type { CatalogEntity, Diagnostic } from './schemas';

export interface NoteIO {
  list(): Promise<string[]>;
  read(path: string): Promise<string>;
  create(path: string, text: string): Promise<void>;
  process(path: string, mutate: (text: string) => string): Promise<void>;
}
function frontmatter(text: string) {
  if (bytes(text) > LIMITS.noteBytes) throw new Error('Catalog note exceeds 256 KiB; read-only');
  const opening = /^(?:\uFEFF)?---\r?\n/.exec(text);
  if (!opening) return undefined;
  const rest = text.slice(opening[0].length);
  const closing = /^---(?:\r?\n|$)/m.exec(rest);
  if (!closing) throw new Error('Unclosed YAML frontmatter');
  const start = opening[0].length;
  const yaml = rest.slice(0, closing.index);
  const doc = parseDocument(yaml, { uniqueKeys: true, strict: true });
  if (doc.errors.length || !isMap(doc.contents)) throw new Error('Malformed YAML frontmatter');
  return { doc, map: doc.contents, start, yaml };
}
export function entityFromNote(text: string): CatalogEntity | undefined {
  const fm = frontmatter(text);
  const value: unknown = fm?.doc.toJS({ maxAliasCount: 50 })?.tutor;
  return value === undefined ? undefined : catalogSchema.parse(value);
}
export function createNote(entity: CatalogEntity, body: string): string {
  return `---\n${stringify({ tutor: catalogSchema.parse(entity) })}---\n\n${body}`;
}
/** Replace only the application-owned YAML subtree; all other bytes stay intact. */
export function updateOwned(text: string, entity: CatalogEntity): string {
  const parsed = catalogSchema.parse(entity);
  const fm = frontmatter(text);
  if (!fm) throw new Error('Missing catalog frontmatter; refusing to claim an authored note');
  const current = entityFromNote(text);
  if (!current || current.id !== parsed.id || current.kind !== parsed.kind)
    throw new Error('Stable identity mismatch; update refused');
  const pair = fm.map.items.find(p => String(p.key) === 'tutor');
  if (!pair?.key || typeof pair.key !== 'object' || !('range' in pair.key) || !pair.key.range ||
      !pair.value || typeof pair.value !== 'object' || !('range' in pair.value) || !pair.value.range)
    throw new Error('Owned property has no safe range');
  const start = fm.start + pair.key.range[0];
  const end = fm.start + pair.value.range[2];
  const newline = text.includes('\r\n') ? '\r\n' : '\n';
  const replacement = stringify({ tutor: parsed }).replace(/\n/g, newline);
  const result = text.slice(0, start) + replacement + text.slice(end);
  entityFromNote(result); // Fail before writing if YAML anchors/aliases make replacement unsafe.
  return result;
}

function references(e: CatalogEntity): { id: string; kind: CatalogEntity['kind'] }[] {
  const refs: { id: string; kind: CatalogEntity['kind'] }[] = [];
  const add = (values: string[], kind: CatalogEntity['kind']) => refs.push(...values.map(id => ({ id, kind })));
  if ('domainId' in e) add([e.domainId], 'domain');
  switch (e.kind) {
    case 'domain': add(e.goalIds, 'goal'); break;
    case 'concept': add(e.relatedConceptIds, 'concept'); add(e.competencyIds, 'competency'); break;
    case 'competency': add(e.conceptIds, 'concept'); add(e.prerequisiteIds, 'competency'); break;
    case 'goal': add(e.targetCompetencyIds, 'competency'); break;
    case 'session': add(e.targetCompetencyIds, 'competency'); if (e.goalId) add([e.goalId], 'goal'); break;
    case 'edge': refs.push(e.from, e.to); break;
    case 'study_area': if (e.primaryDomainId) add([e.primaryDomainId], 'domain'); break;
  }
  if ('sources' in e && e.kind !== 'study_area') for (const source of e.sources) if (source.entityId) add([source.entityId], 'concept');
  return refs;
}

export interface CatalogPrerequisite { competencyId: string; edgeId: string | null }

export class CatalogIndex {
  private notes = new Map<string, CatalogEntity>();
  private errors = new Map<string, Diagnostic>();
  private identities = new Map<string, string[]>();
  private validation: Diagnostic[] = [];
  private byIdentityProblems = new Map<string, Diagnostic[]>();
  private byIdentityProblemCodes = new Map<string, string[]>();
  private incomingPrerequisites = new Map<string, CatalogPrerequisite[]>();
  private pages = new Map<string, CatalogEntity[]>();
  revision = hash([]);
  update(path: string, text?: string): void {
    this.notes.delete(path); this.errors.delete(path);
    if (text !== undefined) {
      try {
        const entity = entityFromNote(text);
        if (entity) this.notes.set(path, entity);
      } catch (error) { this.errors.set(path, diagnose(error, path)); }
    }
    this.reindex();
  }
  async rebuild(io: NoteIO): Promise<void> {
    this.notes.clear(); this.errors.clear();
    for (const path of (await io.list()).sort()) {
      try { const entity = entityFromNote(await io.read(path)); if (entity) this.notes.set(path, entity); }
      catch (error) { this.errors.set(path, diagnose(error, path)); }
    }
    this.reindex();
  }
  resolve(id: string, kind?: CatalogEntity['kind']): CatalogEntity | undefined {
    const paths = this.identities.get(id);
    if (paths?.length !== 1) return undefined;
    const entity = this.notes.get(paths[0]!);
    return entity && (!kind || entity.kind === kind) ? entity : undefined;
  }
  path(id: string): string | undefined {
    const paths = this.identities.get(id);
    return paths?.length === 1 ? paths[0] : undefined;
  }
  entities(): CatalogEntity[] { return [...this.notes.values()]; }
  atPath(path: string): CatalogEntity | undefined {
    const entity = this.notes.get(path); return entity ? structuredClone(entity) : undefined;
  }
  page(kind: CatalogEntity['kind'], offset = 0, limit = 32, domainId?: string) {
    if (!Number.isInteger(offset) || offset < 0 || !Number.isInteger(limit) || limit < 1 || limit > 64)
      throw new Error('catalog_page_bounds');
    const values = this.pages.get(`${kind}:${domainId ?? ''}`) ?? [];
    return { items: structuredClone(values.slice(offset, offset + limit)), total: values.length, offset,
      remaining: Math.max(0, values.length - offset - limit) };
  }
  diagnostics(): Diagnostic[] {
    return [...this.errors.values(), ...this.validation].sort((a, b) =>
      `${a.path}:${a.id}:${a.code}:${a.detail}`.localeCompare(`${b.path}:${b.id}:${b.code}:${b.detail}`));
  }
  problemsFor(id: string): Diagnostic[] { return [...(this.byIdentityProblems.get(id) ?? [])]; }
  /** Rebuildable adjacency, not a second authority. Queries never scan all notes. */
  prerequisitesFor(id: string, limit: number): { items: CatalogPrerequisite[]; total: number; omitted: number } {
    if (!Number.isInteger(limit) || limit < 0 || limit > 128) throw new Error('prerequisite_query_bounds');
    const items = this.incomingPrerequisites.get(id) ?? [];
    return { items: items.slice(0, limit).map(item => ({ ...item })), total: items.length, omitted: Math.max(0, items.length - limit) };
  }
  problemCodesFor(id: string): string[] {
    return [...(this.byIdentityProblemCodes.get(id) ?? [])];
  }
  /** An unparsed note may contain a prerequisite; absence cannot establish readiness. */
  get invalidNoteCount(): number { return this.errors.size; }
  private reindex(): void {
    this.identities.clear(); this.validation = []; this.incomingPrerequisites.clear();
    const addPrerequisite = (id: string, prerequisite: CatalogPrerequisite) => {
      const items = this.incomingPrerequisites.get(id) ?? [];
      items.push(prerequisite); this.incomingPrerequisites.set(id, items);
    };
    for (const [path, e] of this.notes) {
      const paths = this.identities.get(e.id) ?? [];
      paths.push(path); this.identities.set(e.id, paths);
    }
    for (const [id, paths] of this.identities) if (paths.length > 1)
      this.validation.push({ code: 'catalog_id_conflict', id, detail: paths.sort().join(', ') });
    const prerequisites = new Map<string, string[]>();
    for (const e of this.notes.values()) {
      for (const ref of references(e)) {
        const target = this.resolve(ref.id, ref.kind);
        if (!target) this.validation.push({ code: 'unresolved_reference', id: e.id, detail: `${ref.kind}:${ref.id}` });
        else if ('domainId' in e && 'domainId' in target && e.domainId !== target.domainId)
          this.validation.push({ code: 'cross_domain_reference', id: e.id, detail: ref.id });
        else if (e.kind === 'domain' && target.kind === 'goal' && target.domainId !== e.id)
          this.validation.push({ code: 'cross_domain_reference', id: e.id, detail: ref.id });
      }
      if (e.kind === 'competency') {
        prerequisites.set(e.id, [...e.prerequisiteIds]);
        for (const id of e.prerequisiteIds) addPrerequisite(e.id, { competencyId: id, edgeId: null });
        const domain = this.resolve(e.domainId, 'domain');
        if (domain?.kind === 'domain' && e.rubric.criteria.some(c => !domain.dimensions.some(d => d.id === c.dimensionId)))
          this.validation.push({ code: 'unknown_dimension', id: e.id, detail: 'Rubric dimension is absent from domain' });
      }
      if (e.kind === 'edge' && e.type === 'prerequisite_of') {
        const from = this.resolve(e.from.id, e.from.kind), to = this.resolve(e.to.id, e.to.kind);
        const domain = (entity: CatalogEntity) => entity.kind === 'domain' ? entity.id : 'domainId' in entity ? entity.domainId : undefined;
        if (from && to && domain(from) !== domain(to))
          this.validation.push({ code: 'cross_domain_reference', id: e.id, detail: `${e.from.id}:${e.to.id}` });
      }
    }
    for (const e of this.notes.values()) if (e.kind === 'edge' && e.type === 'prerequisite_of') {
      addPrerequisite(e.to.id, { competencyId: e.from.id, edgeId: e.id });
      const deps = prerequisites.get(e.to.id) ?? [];
      deps.push(e.from.id); prerequisites.set(e.to.id, deps);
    }
    // Iterative traversal avoids stack overflow on large or adversarial graphs.
    const completed = new Set<string>();
    for (const root of prerequisites.keys()) {
      const stack: { id: string; exit: boolean }[] = [{ id: root, exit: false }];
      const active = new Set<string>();
      while (stack.length) {
        const entry = stack.pop()!;
        if (entry.exit) { active.delete(entry.id); completed.add(entry.id); continue; }
        if (active.has(entry.id)) {
          for (const id of active) this.validation.push({ code: 'prerequisite_cycle', id, detail: entry.id });
          continue;
        }
        if (completed.has(entry.id)) continue;
        active.add(entry.id); stack.push({ id: entry.id, exit: true });
        for (const id of prerequisites.get(entry.id) ?? []) stack.push({ id, exit: false });
      }
    }
    this.validation.sort((a, b) => `${a.id}:${a.code}:${a.detail}`.localeCompare(`${b.id}:${b.code}:${b.detail}`));
    this.byIdentityProblems.clear();
    for (const problem of this.diagnostics()) if (problem.id) {
      const items = this.byIdentityProblems.get(problem.id) ?? [];
      items.push(problem); this.byIdentityProblems.set(problem.id, items);
    }
    this.byIdentityProblemCodes.clear();
    for (const [id, problems] of this.byIdentityProblems)
      this.byIdentityProblemCodes.set(id, [...new Set(problems.map(problem => problem.code))].sort());
    this.pages.clear();
    for (const entity of this.notes.values()) {
      for (const key of [`${entity.kind}:`, ...('domainId' in entity ? [`${entity.kind}:${entity.domainId}`] : [])]) {
        const values = this.pages.get(key) ?? []; values.push(entity); this.pages.set(key, values);
      }
    }
    for (const values of this.pages.values()) values.sort((a, b) =>
      ('name' in a ? a.name : a.id).localeCompare('name' in b ? b.name : b.id) || a.id.localeCompare(b.id));
    for (const items of this.incomingPrerequisites.values()) items.sort((a, b) =>
      a.competencyId.localeCompare(b.competencyId) || (a.edgeId ?? '').localeCompare(b.edgeId ?? ''));
    this.revision = hash({ notes: [...this.notes].sort(([a], [b]) => a.localeCompare(b)), errors: this.diagnostics() });
  }
}

export class CatalogRepository {
  constructor(readonly io: NoteIO, readonly index: CatalogIndex, readonly root: string) {}
  async create(entity: CatalogEntity, body: string, beforeWrite: () => void = () => {}): Promise<string> {
    const parsed = catalogSchema.parse(entity);
    if (this.index.path(parsed.id) || this.index.entities().some(e => e.id === parsed.id)) throw new Error('Catalog ID already exists');
    const folders = { domain: 'Domains', concept: 'Concepts', competency: 'Competencies', goal: 'Goals', session: 'Sessions', edge: 'Graph', study_area: 'Study Areas' };
    const path = `${this.root}/${folders[parsed.kind]}/${parsed.id}.md`;
    const text = createNote(parsed, body);
    if (bytes(text) > LIMITS.noteBytes) throw new Error('Catalog note exceeds limit');
    beforeWrite(); await this.io.create(path, text); this.index.update(path, text);
    return path;
  }
  async update(entity: CatalogEntity, options: { expectedHash?: string; expectedTextHash?: string; beforeWrite?: () => void } = {}): Promise<void> {
    const path = this.index.path(entity.id);
    if (!path) throw new Error('Missing or conflicting stable ID');
    let result: string | undefined;
    await this.io.process(path, text => {
      if (options.expectedHash && hash(entityFromNote(text) ?? null) !== options.expectedHash) throw new Error('catalog_edit_conflict');
      if (options.expectedTextHash && hash(text) !== options.expectedTextHash) throw new Error('catalog_edit_conflict');
      options.beforeWrite?.(); result = updateOwned(text, entity); return result;
    });
    if (result !== undefined) this.index.update(path, result);
  }
}
