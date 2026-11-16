import assert from 'node:assert/strict';
import { test } from 'node:test';
import FoundationPlugin from '../src/main';
import { createNote, entityFromNote } from '../src/core/catalog';
import { hash } from '../src/core/canonical';
import { seedId } from '../src/domain-packs/examples';
import { VAULT_MARKER, VAULT_MARKER_TEXT } from '../src/obsidian/disposable';
import { PlannerModal } from '../src/obsidian/planner-modal';
import { GoalModal } from '../src/obsidian/goal-modal';
import { SubscriptionControls } from '../src/providers/subscription-controls';
import { AppStub, EditorStub, ElementStub, MarkdownView, Modal, Plugin as PluginStub, TFile } from './support/obsidian';
import { planningFixture } from './support/planning';
import { deferred } from './support/assessment-attempt';
import { nativeAssessmentFixture } from './support/native-assessment';

const manifest = { id: 'adaptive-learning-foundation', name: 'tutor', version: '0.3.25', minAppVersion: '1.11.4', author: 'test', description: 'fixture', isDesktopOnly: true };
async function fixture(evidence = false, native?: Awaited<ReturnType<typeof nativeAssessmentFixture>>) {
  const app = new AppStub(); let authentication = 0;
  const data = evidence ? await planningFixture() : undefined;
  const assessment = await data?.add({ assistance: 'guided' });
  if (data) for (const [path, text] of data.io.files) app.io.files.set(path, text);
  app.io.files.set(VAULT_MARKER, VAULT_MARKER_TEXT); app.io.files.set('Learning/Original.md', '# Authored original\n');
  const plugin = new FoundationPlugin(app.asApp(), manifest);
  const subscription = new SubscriptionControls(async () => {
    authentication++; if (native) return native.sessions; throw new Error('Authentication forbidden in planner test');
  }, async () => { authentication++; }, native?.admission, native?.admission);
  if (native) {
    Object.defineProperty(native.admission, 'selection', { value: () => {
      const status = subscription.status(), selected = status.registrations.find(row => row.id === status.selected);
      return { registration: status.selected, model: status.model, reviewed: status.includedUseReviewed,
        ready: plugin.settings?.provider === 'subscription' && status.connected && !status.busy && !status.error && !status.cleanupFailed && selected?.status === 'ready' && selected.accessReady };
    } });
    Object.defineProperty(plugin, 'nativeAdmission', { value: native.admission });
  }
  Object.defineProperty(plugin, 'subscription', { value: subscription });
  await plugin.onload(); const stub = plugin as unknown as PluginStub;
  const settle = async () => { await plugin.settled(); await new Promise(resolve => setImmediate(resolve)); };
  const command = async (id: string) => { const command = stub.commands.find(command => command.id === id); assert.ok(command?.callback, id); command.callback(); await settle(); };
  if (!data) await command('initialize-examples');
  const goalId = seedId('statistics:goal');
  const modal = () => [...Modal.shown].reverse().find(modal => modal instanceof PlannerModal || modal instanceof GoalModal)! as unknown as PlannerModal | GoalModal;
  const root = () => modal().contentEl as unknown as ElementStub;
  const body = () => root().children.find(child => child.tag === 'div')!;
  const row = (name: string) => body().settings.find(row => row.name === name)!;
  const button = (name: string, label: string) => row(name).buttons.find(button => button.text === label)!;
  const text = () => [...root().children, ...body().children].map(child => child.text).join('\n');
  const plan = async () => { await command('plan-goals'); row('Goal').dropdowns[0]!.change(goalId); button('Activities', 'Refresh plan').click(); await settle(); };
  const choose = async () => { button('Choice', 'Choose activity').click(); await settle(); };
  const progress = () => {
    button('Details', 'Progress and details').click(); const details = Modal.shown.at(-1)!;
    const text = details.contentEl.children.find(child => child.tag === 'div')!.children.map(child => child.text).join('\n');
    details.close(); return text;
  };
  return { app, plugin, stub, settle, command, modal, root, body, row, button, text, goalId, plan, choose, progress, data, assessment,
    authentication: () => authentication, close: async () => { stub.unload(); await settle(); await native?.remove(); } };
}

test('native planner opens without authentication or automatic work and binds an explicitly started mock lesson to its goal', async () => {
  const f = await fixture();
  try {
    const files = new Map(f.app.io.files), settings = hash(f.app.saved);
    await f.plan(); assert.doesNotMatch(f.text(), /independent successes/); assert.match(f.progress(), /0 of 3 independent successes/);
    await f.choose(); assert.deepEqual(f.app.io.files, files); assert.equal(hash(f.app.saved), settings);
    const start = f.button('Chosen activity', 'Start chosen lesson'); start.click(); start.click(); await f.settle();
    const sessions = f.plugin.catalog.entities().filter(entity => entity.kind === 'session'); assert.equal(sessions.length, 1);
    const session = sessions[0]!; assert.equal(session.kind === 'session' && session.goalId, f.goalId);
    assert.deepEqual(session.kind === 'session' && session.targetCompetencyIds, [seedId('statistics:competency')]);
    assert.equal((await f.plugin.lessons.store.load(session.id))?.state.attemptCount, 0);
    assert.equal(f.authentication(), 0); assert.equal(f.plugin.subscription.lifecycleSnapshot().modelRequests, 0);
    for (const [path, text] of files) assert.equal(f.app.io.files.get(path), text);
  } finally { await f.close(); }
});

test('unconfigured ChatGPT lesson creation refuses before writes without fallback or authentication', async () => {
  const f = await fixture();
  try {
    await f.plugin.updateProviderSettings({ provider: 'subscription' }); await f.plan(); await f.choose();
    const files = new Map(f.app.io.files);
    f.button('Chosen activity', 'Start chosen lesson').click(); await f.settle();
    assert.match(f.text(), /Connect your personal ChatGPT sign-in/); assert.deepEqual(f.app.io.files, files);
    assert.equal(f.authentication(), 0); assert.equal(f.plugin.settings.provider, 'subscription');
  } finally { await f.close(); }
});

test('explicit planned ChatGPT creation keeps the selected native binding and sends no inference or automatic auth request', async () => {
  const native = await nativeAssessmentFixture(), f = await fixture(false, native);
  try {
    await f.plugin.updateProviderSettings({ provider: 'subscription' }); await f.plugin.subscriptionControl('load');
    await f.plugin.subscriptionControl('select', native.registration.id); await f.plugin.subscriptionControl('connect');
    await f.plugin.subscriptionControl('model', 'fixture-model'); await f.plugin.subscriptionControl('review_included');
    const auth = f.authentication(), calls = native.http.calls.length;
    await f.plan(); await f.choose(); f.button('Chosen activity', 'Start chosen lesson').click(); await f.settle();
    const session = f.plugin.catalog.entities().find(entity => entity.kind === 'session'); assert.ok(session);
    assert.equal(session.kind === 'session' && session.goalId, f.goalId);
    const lesson = (await f.plugin.lessons.store.load(session.id))!.state;
    assert.equal(lesson.schemaVersion, 3); assert.equal(lesson.attemptCount, 0);
    assert.equal(lesson.schemaVersion === 3 && lesson.provider.modelId, 'fixture-model');
    assert.equal(f.authentication(), auth); assert.equal(native.http.calls.length, calls); assert.equal(native.requests.length, 0);
  } finally { await f.close(); }
});

test('native goal editor creates and safely edits a renamed open goal while preserving authored bytes', async () => {
  const f = await fixture();
  try {
    await f.command('new-goal'); f.row('Subject').dropdowns[0]!.change(seedId('statistics:domain'));
    f.row('Name').inputs[0]!.change('A new goal'); f.row('Add target').dropdowns[0]!.change(seedId('statistics:competency'));
    f.button('Add target', 'Add target').click(); f.button('Save goal', 'Save goal').click(); await f.settle();
    const goal = f.plugin.catalog.entities().find(entity => entity.kind === 'goal' && entity.name === 'A new goal')!;
    assert.ok(goal); const old = f.plugin.catalog.path(goal.id)!, path = 'Learning/Goals/My own goal.md';
    const text = (await f.app.io.read(old)).replace('tutor:', 'custom: keep\ntutor:') + '\nAuthored prose.\n';
    f.app.io.files.delete(old); f.app.io.files.set(path, text);
    const file = new TFile(path); f.app.vault.emit('rename', file, old); await f.settle();
    const editor = new EditorStub(text + 'Unsaved note.\n'); f.app.workspace.active = file;
    f.app.workspace.view = new MarkdownView(file, editor); f.app.workspace.leaves = [{ view: f.app.workspace.view }];
    await f.command('edit-goal'); f.row('Name').inputs[0]!.change('Edited goal'); f.button('Save goal', 'Save goal').click(); await f.settle();
    assert.ok(editor.text.includes('custom: keep\n')); assert.ok(editor.text.endsWith('Authored prose.\nUnsaved note.\n'));
    assert.equal((entityFromNote(editor.text) as { name: string }).name, 'Edited goal');
    assert.equal(f.plugin.catalog.path(goal.id), path); assert.equal(f.authentication(), 0);
  } finally { await f.close(); }
});

test('actual native composition reads guided receipts offline and refuses an unnotified unsaved answer edit without evidence writes', async () => {
  const f = await fixture(true);
  try {
    await f.plan(); assert.match(f.progress(), /Introduced: 0 of 3/); await f.choose();
    const path = f.assessment!.path, original = await f.app.io.read(path), editor = new EditorStub(original.replace('Generated answer 1.', 'Unsaved changed answer.'));
    const file = new TFile(path); f.app.workspace.view = new MarkdownView(file, editor); f.app.workspace.leaves = [{ view: f.app.workspace.view }];
    const files = new Map(f.app.io.files);
    f.button('Chosen activity', 'Start chosen lesson').click(); await f.settle();
    assert.match(f.text(), /out of date/); assert.deepEqual(f.app.io.files, files); assert.equal(f.authentication(), 0);
    assert.equal((await f.plugin.assessmentWorkflow.store.change(f.assessment!.action.id, 'Invalidation')), undefined);
  } finally { await f.close(); }
});

test('durable attempt, action and change notifications invalidate plans even outside ledger-indexed folders', async () => {
  const f = await fixture(true);
  try {
    await f.plan();
    for (const path of [
      [...f.app.io.files.keys()].find(path => path.includes('/Assessments/') && path.endsWith('/Start.json'))!,
      [...f.app.io.files.keys()].find(path => path.includes('/AssessmentActions/'))!,
      `Learning/Records/AssessmentChanges/${f.assessment!.action.id}/Correction.json`,
    ]) {
      f.app.vault.emit('modify', new TFile(path)); assert.equal(f.row('Candidate'), undefined);
      f.button('Activities', 'Refresh plan').click(); await f.settle(); assert.ok(f.row('Candidate'));
    }
    assert.equal(f.authentication(), 0);
  } finally { await f.close(); }
});

test('folder creation and derived cache changes leave a current native plan intact', async () => {
  const f = await fixture();
  try {
    await f.plan(); await f.choose(); const before = f.text();
    f.app.vault.emit('create', { path: 'Learning/Records/Events/new-writer', children: [] });
    f.app.vault.emit('modify', new TFile('Learning/Records/Cache/generated.json')); await f.settle();
    f.app.vault.emit('rename', new TFile('Learning/Records/Cache/renamed.json'), 'Learning/Records/Cache/generated.json'); await f.settle();
    assert.equal(f.text(), before); assert.equal(f.button('Chosen activity', 'Start chosen lesson').disabled, false);
    assert.deepEqual(f.plugin.ledger.diagnostics(), []);
  } finally { await f.close(); }
});

test('pending catalog refresh is drained before a native plan can use a changed goal', async () => {
  const f = await fixture();
  try {
    await f.plan(); const path = f.plugin.catalog.path(f.goalId)!, goal = f.plugin.catalog.resolve(f.goalId)!;
    f.app.io.files.set(path, createNote({ ...goal, status: 'paused' } as typeof goal, 'Preserve this goal'));
    const read = f.app.io.read.bind(f.app.io), wait = deferred(), reached = deferred(); let blocked = true;
    f.app.io.read = async target => { if (target === path && blocked) { reached.resolve(); await wait.promise; } return read(target); };
    f.app.vault.emit('modify', new TFile(path)); await reached.promise;
    f.button('Activities', 'Refresh plan').click(); assert.equal(f.row('Candidate'), undefined);
    blocked = false; wait.resolve(); await f.settle();
    assert.match(f.text(), /paused, completed or archived/); assert.equal(f.row('Candidate'), undefined);
  } finally { await f.close(); }
});

test('current rule changes clear choices without requiring authentication or grading', async () => {
  const f = await fixture(true);
  try {
    await f.plan(); await f.choose(); const files = new Map(f.app.io.files);
    await f.plugin.updateLearningSettings({ ...f.plugin.settings.learning, defaults: { ...f.plugin.settings.learning.defaults, minimumSuccesses: 4 } });
    assert.equal(f.row('Candidate'), undefined);
    f.button('Activities', 'Refresh plan').click(); await f.settle(); assert.match(f.progress(), /0 of 4 independent successes/);
    assert.deepEqual(f.app.io.files, files); assert.equal(f.authentication(), 0);
  } finally { await f.close(); }
});

test('closing a queued lesson start refuses before its first durable write and prevents a duplicate create', async () => {
  const f = await fixture();
  try {
    await f.plan(); await f.choose(); const files = new Map(f.app.io.files), load = f.plugin.lessons.store.load.bind(f.plugin.lessons.store);
    const wait = deferred(), reached = deferred();
    f.plugin.lessons.store.load = async id => { reached.resolve(); await wait.promise; return load(id); };
    const button = f.button('Chosen activity', 'Start chosen lesson'); button.click(); button.click(); await reached.promise;
    f.modal().close(); wait.resolve(); await f.settle();
    assert.deepEqual(f.app.io.files, files); assert.equal(f.plugin.catalog.entities().some(entity => entity.kind === 'session'), false);
  } finally { await f.close(); }
});

test('unload closes a pending planner read and leaves all original authority intact', async () => {
  const f = await fixture(true), wait = deferred(), reached = deferred();
  try {
    await f.plan(); const files = new Map(f.app.io.files), load = f.plugin.assessments.store.load.bind(f.plugin.assessments.store);
    f.plugin.assessments.store.load = async id => { reached.resolve(); await wait.promise; return load(id); };
    f.button('Activities', 'Refresh plan').click(); await reached.promise; f.stub.unload(); wait.resolve(); await f.settle();
    assert.equal(f.root().children.length, 0); assert.deepEqual(f.app.io.files, files); assert.equal(f.authentication(), 0);
  } finally { wait.resolve(); await f.plugin.settled(); }
});
