import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtemp, mkdir, realpath, rm, symlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { ObsidianStudySourceIO } from '../src/obsidian/study-source-io';
import { selectStudySource } from '../src/core/planning-context';
import { LIMITS } from '../src/core/schemas';
import { VAULT_MARKER, VAULT_MARKER_TEXT } from '../src/obsidian/disposable';
import { AppStub, EditorStub, MarkdownView, TFile } from './support/obsidian';

async function fixture() {
  const base = await realpath(await mkdtemp(join(tmpdir(), 'tutor-study-source-'))), app = new AppStub();
  app.vault.adapter.getBasePath = () => base;
  await writeFile(join(base, VAULT_MARKER), VAULT_MARKER_TEXT); await mkdir(join(base, 'Sources'));
  const path = 'Sources/Street.md', text = '\uFEFFUser-authored trees 🌳.\r\nA practical note.\r\n'; await writeFile(join(base, path), text);
  return { app, base, path, text, io: new ObsidianStudySourceIO(app.asApp()), remove: () => rm(base, { recursive: true, force: true }) };
}
test('native selected-source reads preserve exact CRLF and Unicode in marked Markdown outside Learning', async () => {
  const f = await fixture();
  try { assert.equal(await f.io.read(f.path), f.text); assert.equal((await selectStudySource(f.io, f.path, 0, f.text.length)).excerpt, f.text); }
  finally { await f.remove(); }
});
test('native selected-source reads reject unsaved or duplicate editor buffers without modifying either', async () => {
  const f = await fixture();
  try {
    const editor = new EditorStub(f.text + 'Unsaved.'), view = new MarkdownView(new TFile(f.path), editor);
    f.app.workspace.view = view; await assert.rejects(f.io.read(f.path), /source_unsaved/); assert.equal(editor.text, f.text + 'Unsaved.');
    editor.text = f.text; assert.equal(await f.io.read(f.path), f.text);
    f.app.workspace.leaves = [{ view }, { view: new MarkdownView(new TFile(f.path), new EditorStub(f.text)) }];
    await assert.rejects(f.io.read(f.path), /source_unsaved/);
  } finally { await f.remove(); }
});
test('native source boundary rejects oversize, invalid UTF-8, hidden paths, links and exchanged markers', async () => {
  const f = await fixture();
  try {
    await writeFile(join(f.base, f.path), 'x'.repeat(LIMITS.noteBytes + 1)); await assert.rejects(f.io.read(f.path), /bounds/);
    await writeFile(join(f.base, f.path), Buffer.from([0xff])); await assert.rejects(f.io.read(f.path));
    await assert.rejects(f.io.read('.obsidian/private.md')); await assert.rejects(f.io.read('../outside.md'));
    await writeFile(join(f.base, f.path), f.text); await symlink(join(f.base, f.path), join(f.base, 'Sources/Link.md'));
    await assert.rejects(f.io.read('Sources/Link.md'), /path_refused/);
    await writeFile(join(f.base, VAULT_MARKER), 'changed'); await assert.rejects(f.io.read(f.path));
  } finally { await f.remove(); }
});
