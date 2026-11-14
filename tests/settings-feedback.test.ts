import assert from 'node:assert/strict';
import { test } from 'node:test';
import FoundationPlugin from '../src/main';
import { SubscriptionControls } from '../src/providers/subscription-controls';
import { SubscriptionAuthFailure } from '../src/providers/subscription-oauth';
import { VAULT_MARKER, VAULT_MARKER_TEXT } from '../src/obsidian/disposable';
import { AppStub, ElementStub, Plugin as PluginStub } from './support/obsidian';

type Tab = { display(): void; hide(): void; containerEl: ElementStub };
const tick = () => new Promise<void>(resolve => setImmediate(resolve));
function deferred() {
  let resolve!: () => void, reject!: (error: unknown) => void;
  const promise = new Promise<void>((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}
async function setup() {
  const app = new AppStub(); app.io.files.set(VAULT_MARKER, VAULT_MARKER_TEXT);
  const plugin = new FoundationPlugin(app.asApp(), { id: 'adaptive-learning-foundation', name: 'Tutor', version: '0.3.6',
    minAppVersion: '1.11.4', author: 'test', description: 'fixture', isDesktopOnly: true });
  let opens = 0;
  Object.defineProperty(plugin, 'subscription', { value: new SubscriptionControls(async () => { opens++; throw new Error('Must not open real authentication'); }, async () => {}) });
  await plugin.onload(); const stub = plugin as unknown as PluginStub, tab = stub.settingsTabs[0] as Tab;
  tab.display();
  const status = () => tab.containerEl.children.find(el => el.attributes.role === 'status')!;
  const setting = (name: string) => tab.containerEl.children.find(el => el.tag === 'div')!.settings.find(row => row.name === name)!;
  const button = (name: string, label: string) => setting(name).buttons.find(row => row.text === label)!;
  return { app, plugin, stub, tab, status, setting, button, opens: () => opens,
    close: async () => { stub.unload(); await plugin.settled(); } };
}

test('settings acknowledge clicks immediately, suppress duplicates and retain completion or fixed failure messages', async () => {
  const f = await setup(); let operation = deferred(), calls = 0;
  f.plugin.subscriptionControl = async () => { calls++; await operation.promise; };
  try {
    assert.equal(f.opens(), 0);
    const status = f.status(), firstButton = f.button('ChatGPT', 'Load saved sign-ins');
    firstButton.click(); assert.equal(status.text, 'Loading saved sign-ins…');
    assert.equal(status.attributes['aria-live'], 'polite'); assert.equal(f.button('ChatGPT', 'Load saved sign-ins').disabled, true);
    assert.equal(f.button('ChatGPT', 'Disconnect').disabled, false);
    void firstButton.callback(); await tick(); assert.equal(calls, 1);
    operation.resolve(); await tick(); assert.equal(f.status(), status);
    assert.equal(status.text, 'Saved sign-ins loaded.');
    assert.equal(f.button('ChatGPT', 'Load saved sign-ins').disabled, false);

    const snapshot = f.plugin.subscription.status();
    f.plugin.subscription.status = () => ({ ...snapshot, selected: 'fixture-registration', registrations: [{ id: 'fixture-registration', revision: 1,
      status: 'ready', remoteRevocation: 'not_attempted', accessReady: false, refreshDue: true, renewAt: 0,
      hasValidatedIdentity: true, label: 'Fixture sign-in' }] });
    f.tab.display(); operation = deferred(); f.button('Session', 'Renew if due').click();
    assert.equal(f.status().text, 'Renewing sign-in…'); await tick();
    operation.resolve(); await tick(); assert.equal(f.status().text, 'Sign-in renewed. Model list loaded.');

    operation = deferred(); f.button('ChatGPT', 'Load saved sign-ins').click(); await tick();
    operation.reject(new Error('PRIVATE callback URL or token')); await tick();
    assert.equal(f.status().text, 'Action failed (oauth_operation_failed).');
    assert.ok(!f.status().text.includes('PRIVATE'));
    operation = deferred(); f.button('ChatGPT', 'Load saved sign-ins').click(); await tick();
    operation.reject(new SubscriptionAuthFailure('oauth_cancelled')); await tick();
    assert.equal(f.status().text, 'Action cancelled.'); assert.equal(f.opens(), 0);
  } finally { operation.resolve(); await f.close(); }
});

test('settings Disconnect cancels a click still waiting for the vault marker and cannot be overwritten by its late result', async () => {
  const f = await setup(), marker = deferred(); let entered = false;
  const read = f.app.io.read.bind(f.app.io);
  f.app.io.read = async path => { if (path === VAULT_MARKER) { entered = true; await marker.promise; } return read(path); };
  try {
    f.button('ChatGPT', 'Load saved sign-ins').click(); await tick(); assert.equal(entered, true);
    f.button('ChatGPT', 'Disconnect').click(); assert.equal(f.status().text, 'Disconnecting…');
    assert.equal(f.button('ChatGPT', 'Disconnect').disabled, true);
    await tick(); assert.equal(f.status().text, 'Disconnecting…');
    marker.resolve(); await tick(); await f.plugin.settled(); await tick();
    assert.equal(f.opens(), 0); assert.equal(f.status().text, 'Disconnected. Saved sign-ins were kept.');
    assert.equal(f.button('ChatGPT', 'Load saved sign-ins').disabled, false);
  } finally { marker.resolve(); await f.close(); }
});

test('settings results survive hiding the pane, but unload prevents late UI updates; local save buttons also show progress', async () => {
  const f = await setup(); let operation = deferred();
  f.plugin.changeRoot = async () => { await operation.promise; };
  try {
    f.button('Learning folder', 'Save').click(); const hidden = f.status();
    assert.equal(hidden.text, 'Saving learning folder…');
    assert.equal(f.button('ChatGPT', 'Disconnect').disabled, true);
    f.tab.hide(); operation.resolve(); await tick(); assert.equal(hidden.text, 'Saving learning folder…');
    f.tab.display(); assert.equal(f.status().text, 'Learning folder saved. Reload the plugin to use it.');
    operation = deferred(); f.button('Learning folder', 'Save').click(); const removed = f.status();
    await tick(); await f.close(); operation.resolve(); await tick();
    assert.equal(removed.text, 'Saving learning folder…'); f.tab.display(); assert.equal(f.status(), removed);
  } finally { operation.resolve(); await f.close(); }
});
