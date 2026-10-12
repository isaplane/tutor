import assert from 'node:assert/strict';
import { test } from 'node:test';
import FoundationPlugin from '../src/main';
import { ObsidianNoteIO } from '../src/obsidian/adapters';
import { VAULT_MARKER, VAULT_MARKER_TEXT } from '../src/obsidian/disposable';
import { examples, seedId } from '../src/domain-packs/examples';
import { createNote, entityFromNote, updateOwned } from '../src/core/catalog';
import { AppStub, EditorStub, MarkdownView, Notice, Plugin as PluginStub, TFile } from './support/obsidian';

const manifest = { id: 'adaptive-learning-foundation', name: 'Foundation', version: '0.1.0', minAppVersion: '1.11.4', author: 'isaplane', description: 'test', isDesktopOnly: true };

test('mock lifecycle registers and cleans owned listeners; real Windows load/unload remains separate', async () => {
  const app = new AppStub(); app.io.files.set(VAULT_MARKER, VAULT_MARKER_TEXT);
  const plugin = new FoundationPlugin(app.asApp(), manifest);
  await plugin.onload();
  assert.equal(app.vault.listenerCount(), 4); assert.equal(app.workspace.listenerCount(), 1);
  const stub = plugin as unknown as PluginStub;
  assert.equal(stub.commands.length, 7);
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
