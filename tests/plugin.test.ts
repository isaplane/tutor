import assert from 'node:assert/strict';
import { test } from 'node:test';
import FoundationPlugin from '../src/main';
import { ObsidianNoteIO } from '../src/obsidian/adapters';
import { VAULT_MARKER, VAULT_MARKER_TEXT } from '../src/obsidian/disposable';
import { examples, seedId } from '../src/domain-packs/examples';
import { createNote, entityFromNote, updateOwned } from '../src/core/catalog';
import { AppStub, EditorStub, ElementStub, MarkdownView, Modal, Notice, Plugin as PluginStub, TFile } from './support/obsidian';
import { LessonService } from '../src/core/lessons';
import { MockProvider } from '../src/providers/mock';
import { readLesson } from '../src/core/lesson-note';

const manifest = { id: 'adaptive-learning-foundation', name: 'Foundation', version: '0.1.0', minAppVersion: '1.11.4', author: 'isaplane', description: 'test', isDesktopOnly: true };

test('storage status copies its exact displayed report without writes and retains selectable text when clipboard access fails', async () => {
  const app = new AppStub(); app.io.files.set(VAULT_MARKER, VAULT_MARKER_TEXT);
  app.io.files.set('Learning/Records/Commits/generated-malformed.json', '{');
  const plugin = new FoundationPlugin(app.asApp(), { ...manifest, version: '0.3.23' });
  const originalNavigator = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  try {
    await plugin.onload();
    const before = new Map(app.io.files), writes = app.io.writes.length, saved = JSON.stringify(app.saved);
    const stub = plugin as unknown as PluginStub;
    stub.commands.find(command => command.id === 'storage-status')!.callback!(); await plugin.settled();
    const root = Modal.shown.at(-1)!.contentEl as unknown as ElementStub;
    const report = root.children.find(child => child.tag === 'pre')!;
    const copy = root.settings.flatMap(row => row.buttons).find(button => button.text === 'Copy report');
    assert.ok(copy, 'Storage status must offer Copy report without requiring text selection');
    assert.equal(report.attributes.class, 'tutor-report-text'); assert.equal(report.attributes.tabindex, '0');
    assert.equal(JSON.parse(report.text).totalRecordIssues, 1);
    let copied = '';
    Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { clipboard: { writeText: async (text: string) => { copied = text; } } } });
    await copy.callback(); assert.equal(copied, report.text); assert.equal(Notice.messages.at(-1), 'Report copied.');
    for (const clipboard of [undefined, { writeText: () => { throw new Error('PRIVATE clipboard failure'); } },
      { writeText: async () => { throw new Error('PRIVATE clipboard rejection'); } }]) {
      Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { clipboard } });
      await copy.callback(); assert.equal(Notice.messages.at(-1), 'Copy unavailable; select the report text.');
      assert.equal(report.text, copied);
    }
    assert.deepEqual(app.io.files, before); assert.equal(app.io.writes.length, writes); assert.equal(JSON.stringify(app.saved), saved);
    assert.equal(plugin.subscription.diagnostic().modelRequests, 0);
  } finally {
    if (originalNavigator) Object.defineProperty(globalThis, 'navigator', originalNavigator);
    else Reflect.deleteProperty(globalThis, 'navigator');
    (plugin as unknown as PluginStub).unload(); await plugin.settled();
  }
});

test('mock lifecycle registers and cleans owned listeners; real Windows load/unload remains separate', async () => {
  const app = new AppStub(); app.io.files.set(VAULT_MARKER, VAULT_MARKER_TEXT);
  const plugin = new FoundationPlugin(app.asApp(), manifest);
  await plugin.onload();
  assert.equal(app.vault.listenerCount(), 4); assert.equal(app.workspace.listenerCount(), 1);
  const stub = plugin as unknown as PluginStub;
  assert.equal(new Set(stub.commands.map(c => c.id)).size, stub.commands.length);
  for (const id of ['start-mock-statistics', 'submit-mock-answer', 'start-statistics', 'submit-answer', 'provider-status', 'inspect-submitted-context'])
    assert.ok(stub.commands.some(c => c.id === id), `Command ${id} is registered`);
  const initialize = stub.commands.find(c => c.id === 'initialize-examples')!;
  initialize.callback!(); await plugin.settled();
  assert.equal(plugin.catalog.entities().length, 12);
  const authored = [...app.io.files].filter(([p]) => p.endsWith('.md'));
  initialize.callback!(); await plugin.settled();
  for (const [p, text] of authored) assert.equal(app.io.files.get(p), text);
  app.workspace.active = new TFile(plugin.catalog.path(seedId('statistics:competency'))!);
  stub.commands.find(c => c.id === 'create-session')!.callback!(); await plugin.settled();
  assert.equal(plugin.catalog.entities().filter(e => e.kind === 'session').length, 1);
  const count = app.io.files.size;
  stub.unload(); await plugin.settled();
  assert.equal(app.vault.listenerCount(), 0); assert.equal(app.workspace.listenerCount(), 0);
  app.vault.emit('modify', new TFile('Learning/should-not-be-read.md'));
  await plugin.settled(); assert.equal(app.io.files.size, count);
  const restart = new FoundationPlugin(app.asApp(), manifest); await restart.onload();
  assert.equal(restart.catalog.entities().filter(e => e.kind === 'session').length, 1);
  (restart as unknown as PluginStub).unload();
});

test('unmarked vault and unsupported settings cause no writes or command/listener registration', async () => {
  const app = new AppStub(); app.io.files.set('Personal.md', '# Primary data');
  const plugin = new FoundationPlugin(app.asApp(), manifest); await plugin.onload();
  assert.equal(app.io.writes.length, 0); assert.equal(app.saved, null);
  assert.equal((plugin as unknown as PluginStub).commands.length, 0); assert.equal(app.vault.listenerCount(), 0);
  assert.ok(Notice.messages.some(m => m.includes('marked disposable')));
  app.io.files.set(VAULT_MARKER, VAULT_MARKER_TEXT); app.saved = { schemaVersion: 2 };
  const unknown = new FoundationPlugin(app.asApp(), manifest); await unknown.onload();
  assert.equal(app.io.writes.length, 0); assert.equal((unknown as unknown as PluginStub).commands.length, 0);
});

test('GPT selection and native connection controls stay gated without mutating lesson files', async () => {
  const app = new AppStub(); app.io.files.set(VAULT_MARKER, VAULT_MARKER_TEXT);
  const plugin = new FoundationPlugin(app.asApp(), manifest); await plugin.onload();
  const before = new Map(app.io.files);
  await plugin.updateProviderSettings({ provider: 'codex' });
  await assert.rejects(plugin.providerControl('connect'), /GPT connection is blocked/);
  const stub = plugin as unknown as PluginStub;
  stub.commands.find(c => c.id === 'start-statistics')!.callback!(); await plugin.settled();
  assert.deepEqual(app.io.files, before); assert.equal(plugin.gpt.status().connection, 'disconnected');
  await plugin.providerControl('disconnect'); stub.unload();
});

test('active editor updates preserve unsaved authored content; closed notes use vault.process', async () => {
  const app = new AppStub(), example = examples()[0]!;
  const path = `Learning/Domains/${example.entity.id}.md`, disk = createNote(example.entity, '# Original disk text\n');
  app.io.files.set(path, disk);
  const unsaved = disk + '\nUNSAVED learner content\n';
  const editor = new EditorStub(unsaved); app.workspace.view = new MarkdownView(new TFile(path), editor);
  const io = new ObsidianNoteIO(app.asApp(), 'Learning', () => true);
  const changed = { ...example.entity, updatedAt: '2026-10-12T00:00:00.000Z' };
  await io.process(path, text => updateOwned(text, changed));
  assert.equal(app.io.files.get(path), disk); assert.equal(editor.edits, 1);
  assert.ok(editor.getValue().endsWith('UNSAVED learner content\n'));
  assert.equal(entityFromNote(editor.getValue())?.updatedAt, changed.updatedAt);
  assert.equal(await io.read(path), editor.getValue());
  app.workspace.view = undefined;
  await io.process(path, text => updateOwned(text, changed));
  assert.equal(entityFromNote(app.io.files.get(path)!)?.updatedAt, changed.updatedAt);
  assert.ok(app.io.files.get(path)!.endsWith('# Original disk text\n'));
});

test('mock commands capture the exact unsaved buffer and double clicks reuse one submission across a pane switch', async () => {
  const app = new AppStub(); app.io.files.set(VAULT_MARKER, VAULT_MARKER_TEXT);
  const plugin = new FoundationPlugin(app.asApp(), manifest); await plugin.onload();
  const stub = plugin as unknown as PluginStub;
  let switchPane = () => {};
  plugin.lessons = new LessonService(plugin.lessons.store, plugin.ledger, plugin.notes, new MockProvider(), () => switchPane());
  stub.commands.find(c => c.id === 'start-mock-statistics')!.callback!(); await plugin.settled();
  const session = plugin.catalog.entities().find(e => e.kind === 'session')!;
  const state = (await plugin.lessons.store.load(session.id))!.state, path = plugin.catalog.path(session.id)!;
  const disk = app.io.files.get(path)!;
  const source = disk.replace(`### You 1\n\n`,
    `### You 1\n  UNSAVED α\nwith trailing spaces  \n`) + '\nKeep my unsaved paragraph.\n';
  const editor = new EditorStub(source), view = new MarkdownView(new TFile(path), editor);
  app.workspace.view = view; app.workspace.active = view.file; app.workspace.leaves = [{ view }];
  const other = new MarkdownView(new TFile('Other.md'), new EditorStub('Other unsaved note'));
  switchPane = () => { app.workspace.view = other; app.workspace.active = other.file; };
  const submit = stub.commands.find(c => c.id === 'submit-mock-answer')!;
  submit.callback!(); submit.callback!(); await plugin.settled();
  assert.ok(Notice.messages.includes('Tutor is already replying. No second answer was submitted.'));
  let attempt = (await plugin.lessons.store.load(session.id))!.state.attempt!;
  assert.equal(attempt.snapshot.responseText, readLesson(source, state).responseText);
  assert.equal(attempt.status, 'inserted'); assert.equal(app.io.files.get(path), disk);
  assert.equal(other.editor.getValue(), 'Other unsaved note');
  assert.ok(editor.getValue().endsWith('Keep my unsaved paragraph.\n'));
  const events = (await plugin.ledger.exportSession(session.id)).flatMap(p => p.events);
  assert.equal(events.filter(e => e.kind === 'response.submitted').length, 1);
  app.workspace.view = view; app.workspace.active = view.file;
  editor.text = editor.getValue().replace('### You 2\n\n', '### You 2\nA second response.\n');
  const fresh = stub.commands.find(c => c.id === 'new-mock-attempt')!;
  fresh.callback!(); fresh.callback!(); await plugin.settled();
  attempt = (await plugin.lessons.store.load(session.id))!.state.attempt!;
  assert.equal((await plugin.lessons.store.load(session.id))!.state.attemptCount, 2);
  assert.equal(attempt.status, 'inserted');
  stub.unload(); await plugin.settled();
});

test('an inactive open buffer is preserved; duplicate panes refuse writes and closed notes use the repository', async () => {
  const app = new AppStub(), example = examples()[0]!, path = `Learning/Domains/${example.entity.id}.md`;
  const disk = createNote(example.entity, '# Disk\n'); app.io.files.set(path, disk);
  const view = new MarkdownView(new TFile(path), new EditorStub(disk + '\nInactive UNSAVED\n'));
  app.workspace.leaves = [{ view }];
  app.workspace.view = new MarkdownView(new TFile('Other.md'), new EditorStub('Other'));
  const io = new ObsidianNoteIO(app.asApp(), 'Learning', () => true);
  const mutate = (text: string) => updateOwned(text, { ...example.entity, updatedAt: '2026-10-17T00:00:00.000Z' });
  await io.process(path, mutate); assert.equal(app.io.files.get(path), disk);
  assert.ok(view.editor.getValue().endsWith('Inactive UNSAVED\n'));
  app.workspace.leaves.push({ view: new MarkdownView(view.file, new EditorStub(disk + 'Different')) });
  const original = view.editor.getValue(); await assert.rejects(io.process(path, mutate), /duplicate panes/);
  assert.equal(view.editor.getValue(), original); assert.equal(app.io.files.get(path), disk);
  app.io.files.set(path, original); app.workspace.leaves = [];
  await io.process(path, text => text + '\nClosed-note append\n');
  assert.ok(app.io.files.get(path)!.endsWith('Closed-note append\n'));
});
