import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PlannerModal } from '../src/obsidian/planner-modal';
import { GoalModal } from '../src/obsidian/goal-modal';
import { GoalEditor } from '../src/core/goals';
import { seedId } from '../src/domain-packs/examples';
import { AppStub, ElementStub, Modal } from './support/obsidian';
import { planningFixture } from './support/planning';
import { deferred } from './support/assessment-attempt';

function tasks() {
  const pending = new Set<Promise<unknown>>();
  const task = <T>(operation: () => Promise<T>) => {
    const result = Promise.resolve().then(operation); pending.add(result);
    void result.finally(() => pending.delete(result)).catch(() => {}); return result;
  };
  return { task, settle: async () => { while (pending.size) await Promise.allSettled([...pending]); await new Promise(resolve => setImmediate(resolve)); } };
}
function controls(modal: { contentEl: unknown }) {
  const root = () => modal.contentEl as unknown as ElementStub;
  const body = () => root().children.find(child => child.tag === 'div')!;
  const row = (name: string) => body().settings.find(row => row.name === name)!;
  const button = (name: string, text: string) => row(name).buttons.find(button => button.text === text)!;
  const text = () => [...root().children, ...body().children].map(child => child.text).join('\n');
  return { root, body, row, button, text };
}
async function plannerFixture() {
  const f = await planningFixture(), queue = tasks(); let starts = 0, plans = 0;
  const modal = new PlannerModal(new AppStub().asApp(), {
    catalog: f.catalog, plan: async ids => { plans++; return f.planner.plan(ids); },
    choose: (...args) => f.planner.choose(...args), current: plan => f.planner.isCurrent(plan),
    start: async () => { starts++; }, open: async () => {}, edit: async () => {}, task: queue.task,
    closed: () => f.planner.invalidate(),
  });
  modal.open(); const ui = controls(modal);
  const plan = async () => { ui.row('Goal').dropdowns[0]!.change(f.goalId); ui.button('Activities', 'Refresh plan').click(); await queue.settle(); };
  return { ...f, ...queue, ...ui, modal, plan, starts: () => starts, plans: () => plans };
}

test('planner modal keeps progress in an optional read-only window and separates choice from lesson start', async () => {
  const f = await plannerFixture();
  assert.equal(f.plans(), 0); await f.plan(); assert.equal(f.plans(), 1);
  const files = new Map(f.io.files);
  assert.doesNotMatch(f.text(), /independent successes|Coverage:|Minimum gap:|Priority/);
  assert.match(f.text(), /Planning sends nothing|Recommendation ready/);
  f.button('Details', 'Progress and details').click(); const details = Modal.shown.at(-1)!;
  assert.match(controls(details).text(), /0 of 3 independent successes/);
  assert.equal(controls(details).row('Choice'), undefined);
  assert.equal(f.plans(), 1); assert.deepEqual(f.io.files, files); details.close();
  assert.equal(f.button('Chosen activity', 'Start chosen lesson').disabled, true);
  f.button('Choice', 'Choose activity').click(); await f.settle(); assert.equal(f.starts(), 0);
  assert.equal(f.button('Chosen activity', 'Start chosen lesson').disabled, false);
  const start = f.button('Chosen activity', 'Start chosen lesson'); start.click(); start.click(); await f.settle();
  assert.equal(f.starts(), 1); assert.equal(f.provider.sent.length, 0);
});

test('planner details close on invalidation and parent close so stale progress cannot remain visible', async () => {
  const f = await plannerFixture(); await f.plan();
  f.button('Details', 'Progress and details').click(); const first = Modal.shown.at(-1)!;
  f.planner.invalidate(); f.modal.invalidate();
  assert.equal(first.contentEl.children.length, 0); assert.equal(f.row('Details'), undefined);
  await f.plan(); f.button('Details', 'Progress and details').click(); const second = Modal.shown.at(-1)!;
  f.modal.close(); assert.equal(second.contentEl.children.length, 0); assert.equal(f.starts(), 0);
  assert.equal(f.provider.sent.length, 0);
});

test('a nonrecommended activity needs an explicit override and unsupported starters stay disabled', async () => {
  const f = await plannerFixture(), competency = f.catalog.resolve(f.competencyId)!;
  const other = { ...competency, id: seedId('other'), name: '<img src=x onerror=alert(1)>' } as typeof competency;
  await f.notes.create(other, 'Generated definition');
  const goal = f.catalog.resolve(f.goalId)!;
  await f.notes.update({ ...goal, targetCompetencyIds: [f.competencyId, other.id] } as typeof goal);
  const actual = await f.planner.plan([f.goalId]); await f.plan();
  const candidate = actual.candidates.find(row => row.competencyId === other.id)!;
  f.row('Candidate').dropdowns[0]!.change(candidate.id); f.button('Choice', 'Choose activity').click(); await f.settle();
  assert.match(f.text(), /explicit override/); assert.equal(f.starts(), 0);
  f.row('Choice').dropdowns[0]!.change('override'); f.button('Choice', 'Choose activity').click(); await f.settle();
  assert.match(f.text(), /Activity chosen/); assert.equal(f.button('Chosen activity', 'Start chosen lesson').disabled, true);
  assert.ok(f.body().children.some(child => child.tag === 'h3' && child.text === '<img src=x onerror=alert(1)>'));
  assert.equal(f.body().children.some(child => child.tag === 'img'), false); f.modal.close();
});

test('source invalidation clears visible readiness and a late pending result cannot restore it', async () => {
  const f = await plannerFixture(); await f.plan(); f.button('Choice', 'Choose activity').click(); await f.settle();
  f.planner.invalidate(); f.modal.invalidate(); assert.equal(f.row('Chosen activity'), undefined); assert.match(f.text(), /Refresh/);
  const wait = deferred(), started = deferred(), read = f.mastery.querySpaced.bind(f.mastery);
  f.mastery.querySpaced = async (...args) => { const result = await read(...args); started.resolve(); await wait.promise; return result; };
  f.button('Activities', 'Refresh plan').click(); await started.promise;
  f.planner.invalidate(); f.modal.invalidate(); wait.resolve(); await f.settle();
  assert.equal(f.row('Candidate'), undefined); assert.equal(f.starts(), 0); f.modal.close();
});

test('closed planner ignores late reads and duplicate refresh clicks start one operation', async () => {
  const f = await plannerFixture(), wait = deferred(), started = deferred(), read = f.mastery.querySpaced.bind(f.mastery);
  f.mastery.querySpaced = async (...args) => { const result = await read(...args); started.resolve(); await wait.promise; return result; };
  f.row('Goal').dropdowns[0]!.change(f.goalId);
  const button = f.button('Activities', 'Refresh plan'); button.click(); button.click(); await started.promise;
  f.modal.close(); wait.resolve(); await f.settle();
  assert.equal(f.root().children.length, 0); assert.equal(f.plans(), 1); assert.equal(f.starts(), 0);
});

test('goal modal saves only on an explicit action and suppresses duplicate save clicks', async () => {
  const f = await planningFixture(), queue = tasks(), editor = new GoalEditor(f.notes, async () => {}), draft = editor.create(); let saves = 0;
  const modal = new GoalModal(new AppStub().asApp(), draft, { catalog: f.catalog, editor, task: queue.task, closed: () => {}, saved: () => { saves++; } });
  modal.open(); const ui = controls(modal), initial = f.catalog.page('goal').total;
  ui.row('Subject').dropdowns[0]!.change(seedId('statistics:domain')); ui.row('Name').inputs[0]!.change('New independent goal');
  ui.row('Add target').dropdowns[0]!.change(f.competencyId); ui.button('Add target', 'Add target').click();
  assert.equal(f.catalog.page('goal').total, initial);
  const save = ui.button('Save goal', 'Save goal'); save.click(); save.click(); await queue.settle();
  assert.equal(saves, 1); assert.equal(f.catalog.page('goal').total, initial + 1); assert.equal(f.provider.sent.length, 0);
});

test('invalid and failed goal saves keep editable values and closing prevents a queued write', async () => {
  const f = await planningFixture(), queue = tasks(), editor = new GoalEditor(f.notes, async () => {});
  const draft = await editor.edit(f.goalId);
  const modal = new GoalModal(new AppStub().asApp(), draft, { catalog: f.catalog, editor, task: queue.task, closed: () => {}, saved: () => {} });
  modal.open(); const ui = controls(modal), before = new Map(f.io.files);
  ui.row('Name').inputs[0]!.change('My retained draft'); ui.row('Priority').inputs[0]!.change('invalid');
  ui.button('Save goal', 'Save goal').click(); await queue.settle(); assert.match(ui.text(), /priority/);
  assert.equal(ui.row('Name').inputs[0]!.value, 'My retained draft'); assert.deepEqual(f.io.files, before);
  ui.row('Priority').inputs[0]!.change('70'); f.io.failure = op => op === 'write';
  ui.button('Save goal', 'Save goal').click(); await queue.settle(); assert.match(ui.text(), /retained/);
  assert.equal(ui.row('Name').inputs[0]!.value, 'My retained draft'); assert.deepEqual(f.io.files, before);
  f.io.failure = undefined;
  const wait = deferred(), queued = deferred();
  const blocked = new GoalEditor(f.notes, async () => { queued.resolve(); await wait.promise; });
  const pendingModal = new GoalModal(new AppStub().asApp(), draft, { catalog: f.catalog, editor: blocked, task: queue.task, closed: () => {}, saved: () => {} });
  pendingModal.open(); controls(pendingModal).button('Save goal', 'Save goal').click(); await queued.promise;
  pendingModal.close(); wait.resolve(); await queue.settle(); assert.deepEqual(f.io.files, before); modal.close();
});
