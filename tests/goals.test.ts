import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CatalogRepository, createNote, entityFromNote } from '../src/core/catalog';
import { GoalEditor } from '../src/core/goals';
import { catalogSchema } from '../src/core/schemas';
import { seedId } from '../src/domain-packs/examples';
import { setup } from './support/memory';
import { deferred } from './support/assessment-attempt';

async function fixture() {
  const f = await setup(), notes = new CatalogRepository(f.io, f.catalog, 'Learning');
  const editor = new GoalEditor(notes, async () => {}, () => '2026-11-15T12:00:00.000Z');
  const draft = editor.create(seedId('statistics:domain'));
  Object.assign(draft.fields, { name: 'Explain sampling', performanceStandard: 'Explain uncertainty with an example', targetCompetencyIds: [f.competencyId] });
  return { ...f, notes, editor, draft, goalId: seedId('statistics:goal') };
}

test('explicit goal creation validates existing targets and writes only one authored definition', async () => {
  const f = await fixture(), files = new Map(f.io.files);
  const path = await f.editor.save(f.draft), goal = entityFromNote(await f.io.read(path));
  assert.equal(goal?.kind, 'goal'); assert.ok(goal && 'targetCompetencyIds' in goal && goal.targetCompetencyIds.includes(f.competencyId));
  assert.equal(f.io.files.size, files.size + 1); for (const [path, text] of files) assert.equal(f.io.files.get(path), text);
});

test('goal edits preserve renamed paths, unrelated YAML/body bytes, identity, domain and deadline', async () => {
  const f = await fixture(), original = f.catalog.resolve(f.goalId)!;
  const old = f.catalog.path(f.goalId)!, path = 'Learning/Goals/My renamed goal.md';
  f.io.files.delete(old); f.catalog.update(old);
  const note = createNote({ ...original, deadline: '2027-01-01T17:23:42.000Z' } as typeof original, '# My authored body\n[[Keep this link]]\n')
    .replace('tutor:', 'custom: "keep" # comment\ntutor:').replaceAll('\n', '\r\n');
  f.io.files.set(path, note); f.catalog.update(path, note);
  const draft = await f.editor.edit(f.goalId); draft.fields.name = 'New visible name'; draft.fields.status = 'paused';
  assert.equal(await f.editor.save(draft), path);
  const text = await f.io.read(path), goal = entityFromNote(text);
  assert.ok(text.includes('custom: "keep" # comment\r\n')); assert.ok(text.endsWith('# My authored body\r\n[[Keep this link]]\r\n'));
  assert.equal(goal?.kind === 'goal' && goal.deadline, '2027-01-01T17:23:42.000Z'); assert.equal(goal?.id, f.goalId);
});

test('stale on-disk and unsaved-process goal changes refuse without overwriting either version', async () => {
  const f = await fixture(), draft = await f.editor.edit(f.goalId), path = f.catalog.path(f.goalId)!;
  draft.fields.name = 'My draft'; const edited = createNote({ ...f.catalog.resolve(f.goalId)!, name: 'Concurrent edit' } as ReturnType<typeof entityFromNote> & {}, 'Keep newer prose');
  f.io.files.set(path, edited);
  await assert.rejects(f.editor.save(draft), /catalog_edit_conflict/);
  assert.equal(await f.io.read(path), edited); assert.equal(draft.fields.name, 'My draft');
});

test('missing, duplicate, cross-domain and malformed goal targets refuse before any write', async () => {
  const f = await fixture(), before = new Map(f.io.files);
  for (const targets of [[], [seedId('missing')], [seedId('language:competency')], [f.competencyId, f.competencyId]]) {
    const draft = structuredClone(f.draft); draft.fields.targetCompetencyIds = targets;
    await assert.rejects(f.editor.save(draft), /goal_(fields|targets)_refused/);
  }
  f.catalog.update('Learning/copied.md', createNote(f.catalog.resolve(f.competencyId)!, 'Copied identity'));
  await assert.rejects(f.editor.save(f.draft), /goal_targets_refused/); assert.deepEqual(f.io.files, before);
});

test('changed domain or newer catalog facts cannot be silently accepted by an open editor', async () => {
  const f = await fixture(), draft = await f.editor.edit(f.goalId);
  draft.fields.domainId = seedId('language:domain'); draft.fields.targetCompetencyIds = [seedId('language:competency')];
  await assert.rejects(f.editor.save(draft), /catalog_edit_conflict/);
  const initial = f.io.process.bind(f.io);
  f.io.process = async (path, mutate) => {
    f.catalog.update('Learning/new.md', createNote({ ...f.catalog.resolve(f.competencyId)!, id: seedId('new') }, 'New definition'));
    return initial(path, mutate);
  };
  await assert.rejects(f.editor.save(await f.editor.edit(f.goalId)), /catalog_edit_conflict/);
});

test('queued close and failed writes retain draft and source bytes', async () => {
  const f = await fixture(), wait = deferred(); let active = true;
  const editor = new GoalEditor(f.notes, async () => wait.promise);
  const saved = new Map(f.io.files), task = editor.save(f.draft, () => { if (!active) throw new Error('closed'); });
  active = false; wait.resolve(); await assert.rejects(task, /closed/); assert.deepEqual(f.io.files, saved);
  f.io.failure = op => op === 'write'; await assert.rejects(f.editor.save(f.draft));
  assert.deepEqual(f.io.files, saved); assert.equal(f.draft.fields.name, 'Explain sampling');
});

test('catalog pages bound navigation, retain all targets and return defensive copies', async () => {
  const f = await fixture();
  for (let i = 0; i < 70; i++) f.catalog.update(`Learning/generated-${i}.md`, createNote(catalogSchema.parse({ ...f.catalog.resolve(f.competencyId)!, id: seedId(`generated-${i}`), name: `Generated ${String(i).padStart(2, '0')}` }), 'Definition'));
  const page = f.catalog.page('competency', 32, 32, seedId('statistics:domain'));
  assert.equal(page.items.length, 32); assert.equal(page.total, 71); assert.equal(page.remaining, 7);
  page.items[0]!.id = seedId('mutated'); assert.notDeepEqual(f.catalog.page('competency', 32, 32, seedId('statistics:domain')).items, page.items);
  assert.throws(() => f.catalog.page('goal', -1), /catalog_page_bounds/);
  assert.throws(() => f.catalog.page('goal', 0, 65), /catalog_page_bounds/);
});
