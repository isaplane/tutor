import assert from 'node:assert/strict';
import { test } from 'node:test';
import FoundationPlugin from '../src/main';
import { hash } from '../src/core/canonical';
import type { PlanningContext } from '../src/core/planning-context';
import { planningProgress } from '../src/core/planning-context';
import { SubscriptionControls } from '../src/providers/subscription-controls';
import { StudyAreasModal } from '../src/obsidian/study-modal';
import { VAULT_MARKER, VAULT_MARKER_TEXT } from '../src/obsidian/disposable';
import { AppStub, ElementStub, Modal, Notice, Plugin as PluginStub, TFile } from './support/obsidian';
import { nativeAssessmentFixture } from './support/native-assessment';
import { outlineOutput } from './support/study-planning';
import { responseEvents, responseSse, streamResponse } from './support/subscription-responses';
import { deferred } from './support/assessment-attempt';
import { planningFixture } from './support/planning';

const manifest = { id: 'adaptive-learning-foundation', name: 'tutor', version: '0.5.2', minAppVersion: '1.11.4', author: 'test', description: 'fixture', isDesktopOnly: true };

test('failed outline review explains incomplete delivery and copies a private-text-free diagnostic without another request', async () => {
  const f = await fixture(), navigator = Object.getOwnPropertyDescriptor(globalThis, 'navigator'); let copied = '';
  try {
    await f.connect(); await f.create();
    f.native.response(init => {
      const context = JSON.parse(JSON.parse(String(init.body)).input[0].content).context as PlanningContext;
      return streamResponse(responseSse(responseEvents(JSON.stringify(outlineOutput(context))).slice(0, -1)), 131);
    });
    await f.suggest(); assert.match(f.text(), /response ended before Tutor could verify completion/);
    assert.doesNotMatch(f.text(), /No outline was accepted/);
    f.button('More', 'Details and saved work').click();
    Modal.shown.at(-1)!.contentEl.settings.find(s => s.name.startsWith('Planning request'))!.buttons[0]!.click(); await f.settle();
    const body = Modal.shown.at(-1)!.contentEl, report = body.children.find(c => c.attributes['aria-label'] === 'Planning diagnostic')!;
    assert.ok(report); assert.equal(report.attributes.tabindex, '0');
    assert.ok(body.children.some(c => c.text.includes('Received text alone cannot establish completion')));
    const copy = body.settings.flatMap(s => s.buttons).find(b => b.text === 'Copy diagnostic')!;
    assert.ok(copy); const before = new Map(f.app.io.files);
    Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { clipboard: { writeText: async (text: string) => { copied = text; } } } });
    await copy.callback(); assert.equal(copied, report.text); assert.equal(Notice.messages.at(-1), 'Diagnostic copied.');
    const parsed = JSON.parse(copied); assert.equal(parsed.diagnostic.code, 'subscription_stream_interrupted');
    assert.ok(!copied.includes('Trees for my street')); assert.ok(!copied.includes('generated-access-token'));
    assert.equal(parsed.request, undefined); assert.equal(parsed.draft, undefined);
    Object.defineProperty(globalThis, 'navigator', { configurable: true, value: {} });
    await copy.callback(); assert.equal(Notice.messages.at(-1), 'Copy unavailable; select the planning diagnostic text.');
    assert.deepEqual(f.app.io.files, before); assert.equal(f.native.requests.length, 1);
  } finally {
    if (navigator) Object.defineProperty(globalThis, 'navigator', navigator); else Reflect.deleteProperty(globalThis, 'navigator');
    await f.close();
  }
});
async function fixture(existing?: AppStub) {
  const app = existing ?? new AppStub(), native = await nativeAssessmentFixture(true); let authentication = 0;
  app.io.files.set(VAULT_MARKER, VAULT_MARKER_TEXT); app.io.files.set('Learning/Original.md', 'Authored original.\n');
  const plugin = new FoundationPlugin(app.asApp(), manifest);
  const subscription = new SubscriptionControls(async () => { authentication++; return native.sessions; }, async () => { authentication++; },
    native.admission, native.admission, native.admission);
  Object.defineProperty(plugin, 'subscription', { value: subscription });
  Object.defineProperty(native.admission, 'selection', { value: () => {
    const status = subscription.status(), row = status.registrations.find(r => r.id === status.selected);
    return { registration: status.selected, model: status.model, reviewed: status.includedUseReviewed,
      ready: plugin.settings?.provider === 'subscription' && status.connected && !status.busy && !status.error && !!row?.accessReady };
  } });
  Object.defineProperty(plugin, 'nativeAdmission', { value: native.admission });
  Object.defineProperty(plugin, 'studyRecordIO', { value: () => ({ read: (p: string) => app.io.read(p), stat: (p: string) => app.io.stat(p),
    list: (p: string) => app.io.list(p), create: async (p: string, text: string) => { await app.io.create(p, text); app.vault.emit('create', new TFile(p)); } }) });
  Object.defineProperty(plugin, 'studySourceIO', { value: () => app.io });
  native.response(init => {
    const context = JSON.parse(JSON.parse(String(init.body)).input[0].content).context as PlanningContext;
    const output = outlineOutput(context); if (context.operation === 'revision') output.units[0]!.title = 'A practical comparison';
    return streamResponse(responseSse(responseEvents(JSON.stringify(output))), 131);
  });
  await plugin.onload(); assert.ok(plugin.study); const stub = plugin as unknown as PluginStub;
  const settle = async () => { await plugin.settled(); await new Promise(resolve => setImmediate(resolve)); await plugin.settled(); };
  const command = async (id: string) => { const c = stub.commands.find(c => c.id === id); assert.ok(c?.callback); c.callback(); await settle(); };
  const modal = () => [...Modal.shown].reverse().find(m => m instanceof StudyAreasModal)! as unknown as StudyAreasModal;
  const root = () => modal().contentEl as unknown as ElementStub;
  const body = () => root().children.find(c => c.tag === 'div')!;
  const row = (name: string) => { const found = body().settings.find(r => r.name === name); assert.ok(found, name); return found; };
  const button = (name: string, label: string) => { const found = row(name).buttons.find(b => b.text === label); assert.ok(found, label); return found; };
  const text = () => [root(), ...root().children, ...body().children].map(c => c.text).join('\n');
  const connect = async () => {
    await plugin.updateProviderSettings({ provider: 'subscription' }); await plugin.subscriptionControl('load');
    await plugin.subscriptionControl('select', native.registration.id); await plugin.subscriptionControl('connect');
    await plugin.subscriptionControl('model', 'fixture-model'); await plugin.subscriptionControl('review_included');
  };
  const area = () => plugin.catalog.entities().find(e => e.kind === 'study_area')!;
  const create = async () => {
    await command('new-study-area'); row('Name').inputs[0]!.change('Trees for my street');
    row('What would you like to learn?').inputs[0]!.change('Help me choose practical street trees and explain the constraints.');
    button('Save', 'Save study area').click(); await settle(); return area().id;
  };
  const suggest = async () => { button('AI planning', 'Suggest outline').click(); await settle(); };
  const open = async () => { await command('study-areas'); button('Trees for my street', 'Open area').click(); await settle(); };
  return { app, plugin, native, stub, subscription, settle, command, modal, root, body, row, button, text, create, connect, suggest, area, open,
    authentication: () => authentication, async close() { stub.unload(); await settle(); await native.remove(); } };
}

test('study area creation needs only a brief and name, with no provider or manual target setup', async () => {
  const f = await fixture();
  try {
    await f.command('new-study-area'); assert.deepEqual(f.body().settings.map(r => r.name), ['Name', 'What would you like to learn?', 'Optional', 'Save', 'Navigation']);
    f.modal().close(); await f.create(); assert.equal(f.authentication(), 0); assert.equal(f.native.requests.length, 0);
    assert.equal(f.plugin.catalog.entities().filter(e => e.kind === 'goal' || e.kind === 'competency' || e.kind === 'session').length, 0);
    assert.doesNotMatch(f.text(), /successes|mastery|coverage|schemaVersion/);
    await f.suggest(); assert.match(f.text(), /Choose ChatGPT/); assert.equal(f.native.requests.length, 0);
  } finally { await f.close(); }
});

test('actual native study window requests, revises and locally approves a new generic outline without automatic activity execution', async () => {
  const f = await fixture();
  try {
    await f.connect(); const id = await f.create(), initial = new Map(f.app.io.files);
    const button = f.button('AI planning', 'Suggest outline'); button.click(); button.click(); await f.settle();
    assert.equal(f.native.requests.length, 1); assert.match(f.text(), /Reading a site/); assert.doesNotMatch(f.text(), /successes|schemaVersion|independent/);
    assert.equal((await f.plugin.study!.areas.read(id)).area.outline, undefined);
    f.row('Changes you would like').inputs[0]!.change('Make the first unit a practical comparison.');
    f.button('AI planning', 'Ask for changes').click(); await f.settle();
    assert.equal(f.native.requests.length, 2); assert.match(f.text(), /A practical comparison/);
    f.button('Decision', 'Approve outline').click(); await f.settle();
    assert.match(f.text(), /Agreed outline/); assert.ok((await f.plugin.study!.areas.read(id)).area.outline);
    assert.equal(f.native.requests.length, 2); assert.equal(f.plugin.catalog.entities().filter(e => e.kind === 'session').length, 0);
    assert.equal(f.plugin.catalog.entities().filter(e => e.kind === 'competency').length, 1);
    for (const [path, text] of initial) if (path !== f.plugin.catalog.path(id)) assert.equal(f.app.io.files.get(path), text);
  } finally { await f.close(); }
});

test('saved draft survives plugin reload and can be approved offline without another request', async () => {
  const f = await fixture(); let restored: Awaited<ReturnType<typeof fixture>> | undefined;
  try {
    await f.connect(); const id = await f.create(); await f.suggest(); assert.equal(f.native.requests.length, 1);
    f.stub.unload(); await f.settle(); restored = await fixture(f.app); await restored.open();
    assert.match(restored.text(), /Reading a site/); assert.equal(restored.authentication(), 0);
    restored.button('Decision', 'Approve outline').click(); await restored.settle();
    assert.ok((await restored.plugin.study!.areas.read(id)).area.outline); assert.equal(restored.native.requests.length, 0);
  } finally { await restored?.close(); await f.close(); }
});

test('optional selected Markdown outside Learning is bound to planning and source changes disable stale approval', async () => {
  const f = await fixture();
  try {
    await f.connect(); f.app.io.files.set('Sources/Street.md', 'A dry narrow pavement.\nDo not damage the sidewalk.\n');
    await f.create(); f.button('Brief', 'Edit brief').click(); f.button('Optional', 'Add sources').click();
    f.row('Markdown note path').inputs[0]!.change('Sources/Street.md'); f.row('Selected passage').inputs[0]!.change('A dry narrow pavement.');
    f.button('Source selection', 'Add passage').click(); await f.settle(); f.button('Save', 'Save study area').click(); await f.settle();
    await f.suggest(); const sent = JSON.parse(JSON.parse(String(f.native.requests[0]!.body)).input[0].content).context;
    assert.equal(sent.sources[0].excerpt, 'A dry narrow pavement.'); assert.ok(!String(f.native.requests[0]!.body).includes('Do not damage'));
    f.app.io.files.set('Sources/Street.md', 'Changed source.'); f.app.vault.emit('modify', new TFile('Sources/Street.md')); await f.settle();
    assert.equal(f.button('Decision', 'Approve outline').disabled, true); assert.match(f.text(), /Refresh before/);
    assert.equal(f.native.requests.length, 1);
  } finally { await f.close(); }
});

test('closing native planning cancels pending work and reload only exposes the saved uncertain request', async () => {
  const f = await fixture(), gate = deferred(), entered = deferred();
  try {
    await f.connect(); const id = await f.create();
    f.native.beforeHttp(async () => { entered.resolve(); await gate.promise; });
    f.button('AI planning', 'Suggest outline').click(); await entered.promise; f.modal().close(); gate.resolve(); await f.settle();
    const row = f.plugin.study!.history.page(id, 0, 'attempt').items[0]!;
    const view = (await f.plugin.study!.planning.inspect(row.id))!;
    assert.equal(view.attempt.state.status, 'cancelled'); assert.equal(view.proposal, null); assert.equal(view.delivery, 'uncertain');
    await f.open(); assert.equal(f.native.requests.length, 1); assert.equal((await f.plugin.study!.areas.read(id)).area.outline, undefined);
    f.button('More', 'Details and saved work').click();
    assert.ok(Modal.shown.at(-1)!.contentEl.settings.some(s => s.name.startsWith('Planning request')));
  } finally { gate.resolve(); await f.close(); }
});

test('native progress fingerprints ignore lifecycle generations but change when audited evidence changes', async () => {
  const f = await planningFixture(), first = planningProgress(await f.plan());
  f.planner.invalidate(); assert.deepEqual(planningProgress(await f.plan()), first);
  await f.add({ assistance: 'guided' }); assert.notEqual(planningProgress(await f.plan()).revision, first.revision);
  assert.equal(first.skills[0]!.satisfied, false); assert.notEqual(hash(first), hash(planningProgress(await f.plan())));
});

test('closing during pre-request context capture cannot start a late native request', async () => {
  const f = await fixture(), gate = deferred(), entered = deferred();
  try {
    await f.connect(); await f.create(); const contexts = f.plugin.study!.contexts, capture = contexts.capture.bind(contexts);
    contexts.capture = async (...args) => { const result = await capture(...args); entered.resolve(); await gate.promise; return result; };
    f.button('AI planning', 'Suggest outline').click(); await entered.promise; f.modal().close(); gate.resolve(); await f.settle();
    assert.equal(f.native.requests.length, 0); assert.equal(f.plugin.study!.history.page(f.area().id).total, 0);
  } finally { gate.resolve(); await f.close(); }
});

test('native saved-work review finishes an interrupted local approval without another model request', async () => {
  const f = await fixture();
  try {
    await f.connect(); const id = await f.create(); await f.suggest();
    f.app.io.failure = (op, path) => op === 'write' && path.includes('/Goals/');
    f.button('Decision', 'Approve outline').click(); await f.settle();
    assert.equal((await f.plugin.study!.areas.read(id)).area.outline, undefined); assert.equal(f.native.requests.length, 1);
    f.app.io.failure = undefined; f.button('More', 'Details and saved work').click();
    const details = Modal.shown.at(-1)!.contentEl;
    const row = details.settings.find(s => s.name.startsWith('Local approval')); assert.ok(row); row.buttons[0]!.click(); await f.settle();
    assert.match(f.text(), /finish it locally/); f.button('Local approval', 'Finish local approval').click(); await f.settle();
    assert.ok((await f.plugin.study!.areas.read(id)).area.outline); assert.match(f.text(), /Agreed outline/);
    assert.equal(f.native.requests.length, 1);
  } finally { f.app.io.failure = undefined; await f.close(); }
});

test('native learning-rule changes withhold stale draft approval without grading or another request', async () => {
  const f = await fixture();
  try {
    await f.connect(); const id = await f.create(); await f.suggest();
    const rules = structuredClone(f.plugin.settings.learning); rules.defaults.minimumConditions++;
    await f.plugin.updateLearningSettings(rules); await f.settle();
    assert.equal(f.button('Decision', 'Approve outline').disabled, true);
    assert.equal((await f.plugin.study!.areas.read(id)).area.outline, undefined); assert.equal(f.native.requests.length, 1);
    assert.equal(f.plugin.catalog.entities().filter(e => e.kind === 'session').length, 0);
  } finally { await f.close(); }
});

test('native renamed study areas preserve authored YAML and prose when the reviewed outline is applied', async () => {
  const f = await fixture();
  try {
    await f.connect(); const id = await f.create(), old = f.plugin.catalog.path(id)!, path = 'Learning/Study Areas/My trees.md';
    const text = (await f.app.io.read(old)).replace('tutor:', 'custom: keep\ntutor:') + '\nMy own observations.\n';
    f.app.io.files.delete(old); f.app.io.files.set(path, text); f.app.vault.emit('rename', new TFile(path), old); await f.settle();
    f.button('Saved work', 'Refresh area').click(); await f.settle(); await f.suggest();
    f.button('Decision', 'Approve outline').click(); await f.settle();
    const saved = await f.app.io.read(path); assert.ok(saved.includes('custom: keep\n')); assert.ok(saved.endsWith('\nMy own observations.\n'));
    assert.equal(f.plugin.catalog.path(id), path); assert.ok((await f.plugin.study!.areas.read(id)).area.outline);
  } finally { await f.close(); }
});
