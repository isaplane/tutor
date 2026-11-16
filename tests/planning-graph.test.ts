import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CatalogIndex, createNote } from '../src/core/catalog';
import { buildPlanningGraph, plannerLimits } from '../src/core/planning-graph';
import { catalogSchema } from '../src/core/schemas';
import type { CatalogEntity, Competency } from '../src/core/schemas';
import { examples, seedId } from '../src/domain-packs/examples';

function fixture() {
  const catalog = new CatalogIndex();
  const put = (entity: CatalogEntity, path = `Learning/${entity.id}.md`, body = 'Generated definition') => catalog.update(path, createNote(entity, body));
  for (const { entity } of examples()) put(entity);
  const root = catalog.resolve(seedId('statistics:competency')) as Competency;
  const goalId = seedId('statistics:goal');
  const competency = (key: string, prerequisiteIds: string[] = []) => {
    const value = { ...root, id: seedId(key), name: key, prerequisiteIds }; put(value); return value;
  };
  const edge = (key: string, from: string, to: string, type = 'prerequisite_of') => {
    const value = catalogSchema.parse({ schemaVersion: 1, kind: 'edge', id: seedId(key), createdAt: root.createdAt,
      updatedAt: root.updatedAt, from: { kind: 'competency', id: from }, to: { kind: 'competency', id: to }, type });
    put(value); return value;
  };
  const graph = (options: Parameters<typeof buildPlanningGraph>[2] = {}) => buildPlanningGraph(catalog, [goalId], options);
  return { catalog, put, root, goalId, competency, edge, graph };
}

test('goal closure combines inline and typed prerequisites, deduplicates declarations and ignores ordinary links', () => {
  const f = fixture(), basic = f.competency('basic'), unrelated = f.competency('unrelated');
  f.put({ ...f.root, prerequisiteIds: [basic.id] }, undefined, `[[${unrelated.id}]]`);
  f.edge('explicit', basic.id, f.root.id); f.edge('ordinary', unrelated.id, f.root.id, 'related_to');
  const graph = f.graph();
  assert.deepEqual(graph.issues, []); assert.equal(graph.nodes.length, 2);
  const root = graph.nodes.find(node => node.id === f.root.id)!;
  assert.deepEqual(root.prerequisiteIds, [basic.id]); assert.equal(root.declarations.length, 2);
  assert.deepEqual(graph.dependencyOrder, [basic.id, f.root.id]);
  assert.ok(graph.nodes.every(node => node.goalIds.includes(f.goalId)));
});

test('missing references and wrong kinds withhold graph validation', () => {
  for (const id of [seedId('missing'), seedId('statistics:concept')]) {
    const f = fixture(); f.put({ ...f.root, prerequisiteIds: [id] });
    const graph = f.graph(); assert.ok(graph.issues.includes('graph_invalid'));
    assert.ok(graph.nodes.some(node => node.issues.includes('competency_unresolved')));
  }
});

test('duplicate competency and edge identities never become an arbitrary graph winner', () => {
  const f = fixture(), basic = f.competency('basic'), edge = f.edge('edge', basic.id, f.root.id);
  f.put(basic, 'Learning/copied.md');
  let graph = f.graph(); assert.ok(graph.nodes.some(node => node.issues.includes('catalog_id_conflict')));
  f.catalog.update('Learning/copied.md'); f.put(edge, 'Learning/copied-edge.md');
  graph = f.graph();
  assert.ok(graph.nodes.some(node => node.issues.includes('prerequisite_edge_unresolved')));
  assert.ok(graph.issues.includes('graph_invalid'));
});

test('both inline and typed cross-domain prerequisites are refused at their actual identities', () => {
  const f = fixture(), other = seedId('language:competency');
  const edge = f.edge('cross-domain', other, f.root.id);
  assert.ok(f.catalog.problemsFor(edge.id).some(problem => problem.code === 'cross_domain_reference'));
  assert.ok(f.graph().nodes.some(node => node.issues.includes('cross_domain_reference')));
  f.catalog.update(f.catalog.path(edge.id)!); f.put({ ...f.root, prerequisiteIds: [other] });
  assert.ok(f.catalog.problemCodesFor(f.root.id).includes('cross_domain_reference'));
});

test('self, typed and mixed prerequisite cycles are rejected without recursive traversal', () => {
  const self = fixture(); self.put({ ...self.root, prerequisiteIds: [self.root.id] });
  assert.ok(self.graph().nodes[0]?.issues.includes('cyclic_prerequisite_closure'));
  const f = fixture(), basic = f.competency('basic', [f.root.id]); f.edge('cycle', basic.id, f.root.id);
  const graph = f.graph(); assert.equal(graph.dependencyOrder.length, 0);
  assert.ok(graph.nodes.every(node => node.issues.includes('cyclic_prerequisite_closure')));
});

test('diamond attribution is deterministic and catalog arrival order does not change the graph', () => {
  const f = fixture(), base = f.competency('base'), left = f.competency('left', [base.id]), right = f.competency('right', [base.id]);
  f.put({ ...f.root, prerequisiteIds: [left.id, right.id] });
  const first = f.graph(), other = new CatalogIndex();
  for (const entity of f.catalog.entities().reverse()) other.update(f.catalog.path(entity.id)!, createNote(entity, 'Different unowned prose'));
  assert.deepEqual(buildPlanningGraph(other, [f.goalId]), first);
  assert.equal(first.nodes.length, 4); assert.ok(first.nodes.every(node => node.goalIds.length === 1));
});

test('bounds disclose omitted nodes/declarations and cannot report complete readiness', () => {
  const f = fixture(), basics = Array.from({ length: 5 }, (_, i) => f.competency(`basic-${i}`));
  for (const basic of basics) f.edge(`edge-${basic.id}`, basic.id, f.root.id);
  let graph = f.graph({ competencies: 2 });
  assert.equal(graph.nodes.length, 2); assert.equal(graph.coverage.knownOmittedCompetencies, 4);
  assert.equal(graph.complete, false); assert.ok(graph.issues.includes('graph_truncated'));
  graph = f.graph({ relations: 2 });
  assert.equal(graph.coverage.declarationsRead, 2); assert.equal(graph.coverage.omittedDeclarations, 3);
  assert.equal(graph.complete, false);
});

test('an invalid catalog note cannot disappear into a satisfied no-prerequisite interpretation', () => {
  const f = fixture(); f.catalog.update('Learning/Graph/broken.md', '---\ntutor: [\n---\n');
  const graph = f.graph(); assert.ok(graph.issues.includes('invalid_catalog_notes'));
  assert.equal(graph.coverage.invalidCatalogNotes, 1);
});

test('inactive, empty, missing, duplicate and cross-domain goals remain explicit refusals', () => {
  const f = fixture(), goal = f.catalog.resolve(f.goalId)!;
  for (const status of ['paused', 'completed', 'archived']) {
    f.put(catalogSchema.parse({ ...goal, status }));
    assert.ok(f.graph().goals[0]?.issues.includes('goal_not_active')); assert.equal(f.graph().nodes.length, 0);
  }
  f.put(catalogSchema.parse({ ...goal, targetCompetencyIds: [] }));
  assert.ok(f.graph().goals[0]?.issues.includes('goal_has_no_targets'));
  f.put(catalogSchema.parse({ ...goal, targetCompetencyIds: [seedId('language:competency')] }));
  assert.ok(f.graph().goals[0]?.issues.includes('cross_domain_reference'));
  f.put(goal); f.put(goal, 'Learning/copied-goal.md');
  assert.ok(f.graph().goals[0]?.issues.includes('catalog_id_conflict'));
  assert.ok(buildPlanningGraph(f.catalog, [seedId('absent-goal')]).goals[0]?.issues.includes('goal_unresolved'));
});

test('graph selection and slice bounds refuse malformed values; empty selection has no activity', () => {
  const f = fixture(); assert.equal(buildPlanningGraph(f.catalog, []).nodes.length, 0);
  for (const selected of [[f.goalId, f.goalId], ['wrong-id'], Array.from({ length: 9 }, (_, i) => seedId(`goal${i}`))])
    assert.throws(() => buildPlanningGraph(f.catalog, selected), /planner_goal_selection_refused/);
  for (const competencies of [0, -1, 33, 1.5, NaN]) assert.throws(() => plannerLimits({ competencies }), /planner_bounds_refused/);
  for (const limit of [-1, 129, Infinity]) assert.throws(() => f.catalog.prerequisitesFor(f.root.id, limit), /prerequisite_query_bounds/);
});

test('renames and prerequisite removals rebuild adjacency without keeping stale facts', () => {
  const f = fixture(), basic = f.competency('basic'), edge = f.edge('edge', basic.id, f.root.id);
  const before = f.graph(); f.catalog.update(f.catalog.path(edge.id)!);
  assert.equal(f.graph().nodes.length, 1); assert.notEqual(f.graph().revision, before.revision);
  f.catalog.update(f.catalog.path(f.root.id)!); f.put(f.root, 'Learning/Renamed.md');
  assert.equal(f.graph().nodes[0]?.path, 'Learning/Renamed.md');
});
