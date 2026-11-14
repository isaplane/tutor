import assert from 'node:assert/strict';
import { test } from 'node:test';
import FoundationPlugin from '../src/main';
import { newId } from '../src/core/canonical';
import { createNote } from '../src/core/catalog';
import { defaultLearningPreferences } from '../src/core/learning-preferences';
import { examples, seedId } from '../src/domain-packs/examples';
import { VAULT_MARKER, VAULT_MARKER_TEXT } from '../src/obsidian/disposable';
import { SubscriptionControls } from '../src/providers/subscription-controls';
import { AppStub, ElementStub, Plugin as PluginStub } from './support/obsidian';
import { deferred } from './support/assessment-attempt';

type Tab = { display(): void; hide(): void; containerEl: ElementStub };
const tick = () => new Promise<void>(resolve => setImmediate(resolve));
const manifest = { id: 'adaptive-learning-foundation', name: 'tutor', version: '0.3.18',
  minAppVersion: '1.11.4', author: 'test', description: 'fixture', isDesktopOnly: true };
async function setup(saved: unknown = null) {
  const app = new AppStub(); app.saved = saved; app.io.files.set(VAULT_MARKER, VAULT_MARKER_TEXT);
  for (const note of examples()) app.io.files.set(`Learning/${note.entity.id}.md`, createNote(note.entity, note.body));
  const plugin = new FoundationPlugin(app.asApp(), manifest); let opens = 0;
  Object.defineProperty(plugin, 'subscription', { value: new SubscriptionControls(async () => { opens++; throw new Error('No authentication permitted'); }, async () => {}) });
  await plugin.onload(); const stub = plugin as unknown as PluginStub, tab = stub.settingsTabs[0] as Tab | undefined;
  tab?.display();
  const body = () => tab!.containerEl.children.find(el => el.tag === 'div')!;
  const status = () => tab!.containerEl.children.find(el => el.attributes.role === 'status')!.text;
  const row = (name: string) => body().settings.find(setting => setting.name === name)!;
  const input = (name: string, value: string) => row(name).inputs[0]!.change(value);
  const button = (label: string) => row('Save learning rules').buttons.find(b => b.text === label)!;
  const select = (id: string) => row('Apply learning rules to').dropdowns[0]!.change(id);
  const save = async () => { button('Save rules').click(); await tick(); };
  return { app, plugin, stub, tab, body, status, row, input, button, select, save, opens: () => opens,
    close: async () => { stub.unload(); await plugin.settled(); } };
}

test('old plugin settings gain learning defaults while preserving writer, provider, folder and context', async () => {
  const old = { schemaVersion: 1, writerId: newId(), learningRoot: 'Learning', provider: 'subscription', modelId: '',
    codexEntry: '', contextSelection: { definitionIds: [seedId('statistics:domain')], excerpts: [] } };
  const f = await setup(old);
  try {
    assert.deepEqual(f.app.saved, { ...old, learning: defaultLearningPreferences() }); assert.equal(f.opens(), 0);
    assert.equal(f.row('Minimum gap (hours)').inputs[0]?.value, '0');
    const g = await setup(f.app.saved);
    try { assert.deepEqual(g.plugin.settings, f.plugin.settings); assert.equal(g.opens(), 0); } finally { await g.close(); }
  } finally { await f.close(); }
});

test('invalid or future saved learning settings are refused without resetting or overwriting the file', async () => {
  for (const learning of [{ ...defaultLearningPreferences(), version: 'learning-preferences.future' },
    { ...defaultLearningPreferences(), defaults: { ...defaultLearningPreferences().defaults, minimumSpacingHours: -1 } }]) {
    const original = { schemaVersion: 1, writerId: newId(), learningRoot: 'Learning', learning }, f = await setup(original);
    try {
      assert.deepEqual(f.app.saved, original); assert.equal(f.stub.settingsTabs.length, 0); assert.equal(f.stub.commands.length, 0);
      assert.equal(f.app.io.writes.length, 0); assert.equal(f.opens(), 0);
    } finally { await f.close(); }
  }
});

test('native learning controls save defaults and partial subject overrides without provider or evidence activity', async () => {
  const f = await setup(), before = [...f.app.io.files];
  try {
    f.input('Successful answers', '5'); f.input('Minimum gap (hours)', '48'); await f.save();
    assert.equal(f.plugin.settings.learning.defaults.minimumSuccesses, 5);
    assert.equal(f.plugin.settings.learning.defaults.minimumSpacingHours, 48);
    f.select(seedId('language:domain')); f.input('Minimum gap (hours)', '168'); await f.save();
    assert.deepEqual(f.plugin.settings.learning.domainOverrides, [{ domainId: seedId('language:domain'), rules: { minimumSpacingHours: 168 } }]);
    assert.equal(f.row('Successful answers').inputs[0]?.value, '');
    assert.ok(f.row('Successful answers').description.includes('General default: 5'));
    f.select(''); f.input('Successful answers', '6'); await f.save();
    f.select(seedId('language:domain')); assert.ok(f.row('Successful answers').description.includes('General default: 6'));
    f.tab!.hide(); f.tab!.display(); assert.equal(f.row('Minimum gap (hours)').inputs[0]?.value, '168');
    const g = await setup(f.app.saved);
    try { assert.deepEqual(g.plugin.settings.learning, f.plugin.settings.learning); } finally { await g.close(); }
    assert.equal(f.opens(), 0); assert.deepEqual([...f.app.io.files], before);
    f.button('Use general defaults').click(); assert.equal(f.plugin.settings.learning.domainOverrides.length, 1);
    await f.save(); assert.deepEqual(f.plugin.settings.learning.domainOverrides, []);
  } finally { await f.close(); }
});

test('invalid learning edits stay visible, including an invalidated inherited subject combination', async () => {
  const f = await setup(), saved = structuredClone(f.app.saved);
  try {
    for (const invalid of ['2.5', '1e2', '-1', '', '8761']) {
      f.input('Minimum gap (hours)', invalid); await f.save();
      assert.deepEqual(f.app.saved, saved); assert.equal(f.row('Minimum gap (hours)').inputs[0]?.value, invalid);
      assert.ok(f.body().children.some(el => el.attributes.role === 'alert'));
    }
    f.input('Minimum gap (hours)', '24'); f.select(seedId('statistics:domain'));
    f.input('Successful answers', '2'); await f.save(); f.select('');
    assert.equal(f.row('Minimum gap (hours)').inputs[0]?.value, '24');
    f.input('Sessions', '3'); await f.save();
    assert.equal(f.plugin.settings.learning.defaults.minimumSessions, 2);
    assert.ok(f.body().children.some(el => el.attributes.role === 'alert'));
    assert.equal(f.row('Sessions').inputs[0]?.value, '3');
  } finally { await f.close(); }
});

test('pending and failed learning saves give feedback, suppress duplicates and preserve the editable draft', async () => {
  const f = await setup(), pause = deferred(), saveData = f.plugin.saveData.bind(f.plugin), before = structuredClone(f.app.saved);
  let calls = 0;
  f.plugin.saveData = async () => { calls++; await pause.promise; throw new Error('PRIVATE storage error'); };
  try {
    f.input('Successful answers', '7'); const button = f.button('Save rules'); button.click();
    assert.equal(f.status(), 'Saving learning rules…'); assert.equal(f.button('Save rules').disabled, true);
    void button.callback(); await tick(); assert.equal(calls, 1);
    f.tab!.hide(); pause.resolve(); await tick(); f.tab!.display();
    assert.ok(f.status().includes('Previous rules are still active')); assert.ok(!f.status().includes('PRIVATE'));
    assert.equal(f.row('Successful answers').inputs[0]?.value, '7'); assert.deepEqual(f.app.saved, before);
    assert.equal(f.plugin.settings.learning.defaults.minimumSuccesses, 3);
    f.plugin.saveData = saveData; await f.save(); assert.equal(f.plugin.settings.learning.defaults.minimumSuccesses, 7);
  } finally { pause.resolve(); await f.close(); }
});

test('queued folder, learning and provider saves preserve each other and keep the current ledger root until reload', async () => {
  const f = await setup(), rules = defaultLearningPreferences(); rules.defaults.minimumSpacingHours = 72;
  try {
    const before = [...f.app.io.files], writer = f.plugin.settings.writerId;
    await Promise.all([f.plugin.changeRoot('OtherLearning'), f.plugin.updateLearningSettings(rules),
      f.plugin.updateProviderSettings({ provider: 'subscription' })]);
    const saved = f.app.saved as typeof f.plugin.settings;
    assert.equal(saved.learningRoot, 'OtherLearning'); assert.equal(saved.provider, 'subscription');
    assert.equal(saved.learning.defaults.minimumSpacingHours, 72); assert.equal(saved.writerId, writer);
    assert.equal(f.plugin.settings.learningRoot, 'Learning'); assert.equal(f.plugin.ledger.root, 'Learning');
    assert.deepEqual([...f.app.io.files], before); assert.equal(f.opens(), 0);
  } finally { await f.close(); }
});

test('learning saves recheck the exact marker and unload refuses work still waiting at that boundary', async () => {
  const f = await setup(), before = structuredClone(f.app.saved), rules = defaultLearningPreferences(); rules.defaults.minimumSuccesses = 4;
  const pause = deferred(), read = f.app.io.read.bind(f.app.io);
  try {
    f.app.io.files.set(VAULT_MARKER, 'wrong marker');
    await assert.rejects(f.plugin.updateLearningSettings(rules)); assert.deepEqual(f.app.saved, before);
    f.app.io.files.set(VAULT_MARKER, VAULT_MARKER_TEXT);
    f.app.io.read = async path => { if (path === VAULT_MARKER) await pause.promise; return read(path); };
    const save = f.plugin.updateLearningSettings(rules), rejected = assert.rejects(save, /settings_unavailable/);
    await tick(); f.stub.unload(); pause.resolve(); await rejected; await f.plugin.settled();
    assert.deepEqual(f.app.saved, before); assert.equal(f.opens(), 0);
  } finally { pause.resolve(); await f.close(); }
});
