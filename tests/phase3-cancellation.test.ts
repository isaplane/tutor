import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFile, writeFile, stat } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { setTimeout } from 'node:timers/promises';
import { syntheticInstallation } from './support/codex-installation';
import { preflightCodex, launchCodex } from '../src/providers/codex-process';
import { CodexProvider } from '../src/providers/codex';
import { FIXTURE_READINESS } from './support/codex';
import FoundationPlugin from '../src/main';
import { AppStub, Modal, Plugin as PluginStub } from './support/obsidian';
import { VAULT_MARKER, VAULT_MARKER_TEXT } from '../src/obsidian/disposable';

interface Utility { stage: string; pid: number; cwd: string }
async function utilities(executable: string): Promise<Utility[]> {
  try { return (await readFile(join(dirname(executable), 'utilities.jsonl'), 'utf8')).trim().split('\n').filter(Boolean).map(line => JSON.parse(line) as Utility); }
  catch (error) { if ((error as NodeJS.ErrnoException).code === 'ENOENT') return []; throw error; }
}
async function waitForUtility(executable: string, stage: string): Promise<Utility> {
  for (let i = 0; i < 200; i++) {
    const found = (await utilities(executable)).find(row => row.stage === stage); if (found) return found;
    await setTimeout(10);
  }
  throw new Error('Synthetic utility did not start');
}
async function assertStopped(row: Utility) {
  assert.throws(() => process.kill(row.pid, 0), { code: 'ESRCH' });
  await assert.rejects(stat(row.cwd), { code: 'ENOENT' });
}

test('already-cancelled preflight refuses before package inspection or process launch', async () => {
  await assert.rejects(preflightCodex('/does/not/exist/bin/codex.js', undefined, AbortSignal.abort()), /cancelled/);
});

for (const stage of ['version', 'schema']) test(`cancelling synthetic ${stage} utility confirms exit and scratch removal before returning`, { skip: process.platform === 'win32' }, async () => {
  const install = await syntheticInstallation(), controller = new AbortController();
  try {
    await writeFile(install.scenarioPath, JSON.stringify({ ...install.scenario, logUtilities: true, stallStage: stage }));
    const pending = preflightCodex(install.entry, install.folder, controller.signal), rejected = assert.rejects(pending, /cancelled/);
    const row = await waitForUtility(install.executable, stage); controller.abort(); await rejected; await assertStopped(row);
    assert.deepEqual((await utilities(install.executable)).map(row => row.stage), stage === 'version' ? ['version'] : ['version', 'schema']);
    await assert.rejects(stat(join(dirname(install.executable), 'started.json')), { code: 'ENOENT' });
  } finally { controller.abort(); await install.remove(); }
});

test('Disconnect cancels pending native preflight and awaits cleanup without initializing an RPC', { skip: process.platform === 'win32' }, async () => {
  const install = await syntheticInstallation();
  try {
    await writeFile(install.scenarioPath, JSON.stringify({ ...install.scenario, logUtilities: true, stallStage: 'schema' }));
    const provider = new CodexProvider(signal => launchCodex(install.entry, FIXTURE_READINESS, install.folder, signal), FIXTURE_READINESS);
    const pending = provider.connect(), rejected = assert.rejects(pending, /cancelled|disconnected/);
    const row = await waitForUtility(install.executable, 'schema'); await provider.disconnect(); await rejected; await assertStopped(row);
    assert.equal(provider.status().connection, 'disconnected');
    await assert.rejects(stat(join(dirname(install.executable), 'started.json')), { code: 'ENOENT' });
  } finally { await install.remove(); }
});

for (const action of ['disconnect', 'unload', 'change-path']) test(`native installation Check is owned across ${action}, refuses duplicates and preserves the vault`, { skip: process.platform === 'win32' }, async () => {
  const install = await syntheticInstallation(), app = new AppStub();
  app.io.files.set(VAULT_MARKER, VAULT_MARKER_TEXT); app.vault.adapter.getBasePath = () => install.folder;
  const plugin = new FoundationPlugin(app.asApp(), { id: 'adaptive-learning-foundation', name: 'Tutor', version: '0.3.1', minAppVersion: '1.11.4', author: 'test', description: 'fixture', isDesktopOnly: true });
  try {
    await writeFile(install.scenarioPath, JSON.stringify({ ...install.scenario, logUtilities: true, stallStage: 'version' }));
    await plugin.onload(); await plugin.updateProviderSettings({ codexEntry: install.entry }); const files = new Map(app.io.files), modals = Modal.shown.length;
    const pending = plugin.checkProviderInstallation(), rejected = assert.rejects(pending, /cancelled/);
    const row = await waitForUtility(install.executable, 'version');
    await assert.rejects(plugin.checkProviderInstallation(), /installation_check_in_progress/);
    if (action === 'unload') { (plugin as unknown as PluginStub).unload(); await plugin.settled(); }
    else if (action === 'disconnect') await plugin.providerControl('disconnect');
    else await plugin.updateProviderSettings({ codexEntry: '' });
    await rejected; await assertStopped(row); assert.deepEqual(app.io.files, files); assert.equal(Modal.shown.length, modals);
    assert.deepEqual((await utilities(install.executable)).map(row => row.stage), ['version']);
  } finally { (plugin as unknown as PluginStub).unload(); await plugin.settled(); await install.remove(); }
});
