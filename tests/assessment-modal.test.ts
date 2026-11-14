import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AssessmentModal } from '../src/obsidian/assessment-modal';
import { nativeAssessmentChoices, prepareNativeAssessment } from '../src/core/native-assessment';
import { AppStub, ElementStub } from './support/obsidian';
import { workflowFixture } from './support/assessment-workflow';
import { deferred } from './support/assessment-attempt';

async function fixture() {
  const f = await workflowFixture(), tasks = new Set<Promise<unknown>>(); let beforeTask = async () => {};
  const modal = new AssessmentModal(new AppStub(f.io).asApp(), f.session.id, {
    workflow: f.workflow, choices: () => nativeAssessmentChoices(f.catalog, f.session.id), capture: async () => f.capture(),
    prepare: (capture, selection) => prepareNativeAssessment(f.catalog, capture, selection, f.writer, f.owner),
    submit: draft => f.workflow.submit(draft),
    task: operation => { const task = Promise.resolve().then(async () => { await beforeTask(); return operation(); }); tasks.add(task); void task.finally(() => tasks.delete(task)).catch(() => {}); return task; },
    cancel: async () => { f.workflow.cancel(); await f.workflow.settled(); }, closed: () => {},
  }, f.capture());
  const root = modal.contentEl as unknown as ElementStub;
  const body = () => root.children.find(child => child.tag === 'div')!;
  const status = () => root.children.find(child => child.attributes.role === 'status')!;
  const row = (name: string) => body().settings.find(row => row.name === name)!;
  const button = (name: string, label: string) => row(name).buttons.find(button => button.text === label)!;
  const select = (name: string, value: string) => row(name).dropdowns[0]!.change(value);
  const choose = () => { select('Competency', f.competencyId); select('Context', 'statistics.sample_size'); select('Assistance', 'independent'); };
  const settle = async () => { while (tasks.size) await Promise.allSettled([...tasks]); await new Promise(resolve => setImmediate(resolve)); };
  modal.open(); await settle();
  return { ...f, modal, body, status, row, button, select, choose, settle, beforeTask: (value: typeof beforeTask) => { beforeTask = value; } };
}

test('native review controls send nothing until all conditions are chosen; busy feedback and duplicate suppression persist', async () => {
  const f = await fixture(), entered = deferred(), release = deferred();
  try {
    assert.equal(f.provider.sent.length, 0); assert.deepEqual(await f.receipts.list(f.session.id), []);
    assert.ok(f.body().children.some(child => child.tag === 'pre' && child.text === f.capture().responseText));
    f.button('Assess answer', 'Assess').click(); assert.match(f.status().text, /Choose competency, context and assistance/);
    assert.equal(f.provider.sent.length, 0); f.choose();
    f.provider.beforeSend = async () => { entered.resolve(); await release.promise; };
    const status = f.status(), button = f.button('Assess answer', 'Assess'); button.click();
    assert.equal(status.text, 'Assessing…'); assert.equal(f.button('Assess answer', 'Assess').disabled, true);
    void button.callback(); await entered.promise; assert.equal(f.provider.opens, 1);
    release.resolve(); await f.settle(); assert.equal(f.status(), status); assert.equal(status.text, 'Assessment saved.');
    assert.equal(f.provider.sent.length, 1);
    assert.ok(f.body().children.some(child => child.text.includes('1 of 3 independent successes')));
    f.button('Saved evidence', 'Refresh result').click(); await f.settle(); assert.equal(f.provider.sent.length, 1);
  } finally { release.resolve(); f.modal.close(); await f.workflow.settled(); }
});

test('native results expose exact source/rubric evidence, invalidate stale progress and record an explicit correction', async () => {
  const f = await fixture();
  try {
    f.choose(); f.button('Assess answer', 'Assess').click(); await f.settle();
    const first = (await f.receipts.list(f.session.id))[0]!;
    assert.ok(f.body().children.some(child => child.tag === 'blockquote' && child.text === f.capture().responseText));
    f.preferences.defaults.minimumSuccesses = 6; f.modal.invalidate();
    assert.ok(!f.body().children.some(child => child.text.includes('of 3 independent successes')));
    f.button('Saved evidence', 'Refresh result').click(); await f.settle();
    assert.ok(f.body().children.some(child => child.text.includes('1 of 6 independent successes'))); assert.equal(f.provider.sent.length, 1);
    f.edit(f.text().replace('Generated independent answer.', 'My corrected answer.')); f.modal.invalidate();
    f.button('Current answer', 'Review current answer').click(); await f.settle();
    assert.equal(f.row('Assistance').dropdowns[0]?.value, ''); f.choose();
    f.button('Assess answer', 'Assess').click(); await f.settle();
    f.select('Use this result as a correction', first.id);
    f.row('Use this result as a correction').inputs[0]!.change('Corrected my earlier answer');
    f.button('Use this result as a correction', 'Record correction').click(); await f.settle();
    assert.match(f.status().text, /Both assessments retained/); assert.equal(f.provider.sent.length, 2);
    f.select('Saved assessments', first.id); await f.settle();
    assert.ok(f.body().children.some(child => child.text.includes('supersedes this assessment')));
    f.button('Saved evidence', 'Recover saved evidence').click(); await f.settle(); assert.equal(f.provider.sent.length, 2);
  } finally { f.modal.close(); await f.workflow.settled(); }
});

test('closing the assessment modal cancels owned work and late output never reopens its UI or becomes evidence', async () => {
  const f = await fixture(), entered = deferred(), release = deferred();
  try {
    f.provider.beforeSend = async () => { entered.resolve(); await release.promise; };
    f.choose(); f.button('Assess answer', 'Assess').click(); await entered.promise;
    f.modal.close(); release.resolve(); await f.settle(); await f.workflow.settled();
    assert.equal((f.modal.contentEl as unknown as ElementStub).children.length, 0);
    const action = (await f.receipts.list(f.session.id))[0]!;
    const view = await f.workflow.inspect(action); assert.equal(view.view?.attempt.state.status, 'cancelled');
    assert.equal(view.view?.evidenceCommitted, false); assert.equal(f.provider.sent.length, 0);
  } finally { release.resolve(); }
});

test('cancel or close before queued capture work begins cannot start an assessment later', async () => {
  for (const close of [true, false]) {
    const f = await fixture(), entered = deferred(), release = deferred();
    try {
      f.beforeTask(async () => { entered.resolve(); await release.promise; });
      f.choose(); f.button('Assess answer', 'Assess').click(); await entered.promise;
      if (close) f.modal.close(); else f.button('In progress', 'Cancel assessment').click();
      release.resolve(); await f.settle();
      assert.equal(f.provider.sent.length, 0); assert.deepEqual(await f.receipts.list(f.session.id), []);
    } finally { release.resolve(); f.modal.close(); await f.workflow.settled(); }
  }
});

test('a lesson identity removed during capture leaves no active assessment controls', async () => {
  const f = await fixture();
  try {
    f.choose(); f.catalog.update(f.sessionPath); assert.doesNotThrow(() => f.modal.invalidate());
    assert.ok(f.body().children.some(child => child.text.includes('lesson identity is missing')));
    assert.ok(!f.row('Assess answer')); assert.equal(f.provider.sent.length, 0);
  } finally { f.modal.close(); await f.workflow.settled(); }
});
