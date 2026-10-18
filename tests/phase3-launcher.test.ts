import assert from 'node:assert/strict';
import { test } from 'node:test';
import { writeFile, readFile, stat, unlink, symlink } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { tmpdir } from 'node:os';
import { resolveCodexInstallation } from '../src/providers/codex-installation';
import { codexEnvironment, codexStartupArgs, createCodexScratch, launchCodex, preflightCodex, runCodexUtility } from '../src/providers/codex-process';
import { verifyProtocolSchema } from '../src/providers/codex-protocol';
import { MetadataRpc } from '../src/providers/metadata-rpc';
import { CodexProvider } from '../src/providers/codex';
import { FixtureRpc, FIXTURE_READINESS } from './support/codex';
import { syntheticInstallation, syntheticSchema } from './support/codex-installation';
import { diagnoseCodex } from '../tools/phase3/diagnose-run';

test('production startup gate precedes package resolution, scratch creation and subprocesses', async () => {
  await assert.rejects(launchCodex('/does/not/exist/bin/codex.js'), /GPT connection is blocked/);
  let factories = 0;
  const provider = new CodexProvider(async () => { factories++; throw new Error('must not run'); });
  await assert.rejects(provider.connect(), /GPT connection is blocked/); assert.equal(factories, 0);
});

test('metadata connection policy cannot grant inference permission', async () => {
  const rpc = new FixtureRpc(), provider = new CodexProvider(async () => ({ rpc, cliVersion: '0.162.1', scratch: '/synthetic-only' }), {
    connection() {}, inference() { throw new Error('inference remains blocked'); },
  });
  await provider.connect(); provider.selectModel('fixture-model');
  assert.throws(() => provider.assertReady('fixture-model'), /inference remains blocked/);
  assert.ok(!rpc.calls.some(c => c.method.startsWith('thread/') || c.method.startsWith('turn/'))); await provider.disconnect();
});

test('diagnostic RPC has an independent metadata-only allowlist and rejects unsolicited inference', async () => {
  const fixture = new FixtureRpc(), rpc = new MetadataRpc(fixture);
  await rpc.request('account/read');
  for (const method of ['thread/start', 'turn/start', 'exec', 'account/login/start', 'account/logout', 'config/value/write', 'future/method'])
    await assert.rejects(rpc.request(method), /metadata_method_refused/);
  assert.equal(fixture.calls.length, 1);
  fixture.notices.push({ method: 'turn/started' }); await assert.rejects(rpc.next(), /unexpected_inference_activity/); assert.ok(fixture.stopped);
});

test('production RPC checks inference policy even with authentication controls present', async () => {
  const fixture = new FixtureRpc(), policy = { connection() {}, inference() { throw new Error('gated'); } };
  const rpc = new MetadataRpc(fixture, true, policy);
  await assert.rejects(rpc.request('turn/start'), /gated/);
  await assert.rejects(rpc.request('account/login/start', { type: 'apiKey' }), /subscription_authentication_required/);
  assert.equal(fixture.calls.length, 0);
});

test('launcher preserves authentication homes, proxies and runtime guards while excluding API/custom routing and Node injection', () => {
  const env = codexEnvironment({ HOME: '/fixture-home', CODEX_HOME: '/fixture-auth', HTTPS_PROXY: 'fixture-proxy',
    CODEX_SANDBOX_NETWORK_DISABLED: '1', OPENAI_API_KEY: 'fixture-only', OPENAI_BASE_URL: 'fixture-route', Node_Options: '--require=fixture' });
  assert.deepEqual(env, { HOME: '/fixture-home', CODEX_HOME: '/fixture-auth', HTTPS_PROXY: 'fixture-proxy', CODEX_SANDBOX_NETWORK_DISABLED: '1' });
  const args = codexStartupArgs('C:\\fixture space\\scratch');
  assert.deepEqual(args.slice(-3), ['app-server', '--stdio', '--strict-config']);
  assert.ok(args.includes('forced_login_method="chatgpt"')); assert.ok(args.includes('features.hooks=false'));
  assert.ok(!args.some(arg => /remote.control|--remote|test-config/.test(arg)));
});

test('scratch refuses a temp directory located inside the selected vault before allocation', async () => {
  await assert.rejects(createCodexScratch(tmpdir()), /scratch_inside_vault_refused/);
});

test('official package resolution validates alias metadata and native binary containment without using Electron or PATH', async () => {
  const install = await syntheticInstallation();
  try {
    assert.equal((await resolveCodexInstallation(install.entry)).executable, install.executable);
    await writeFile(join(install.native, 'package.json'), JSON.stringify({ name: '@openai/codex', version: '0.999.0-linux-x64' }));
    await assert.rejects(resolveCodexInstallation(install.entry), /unsupported_cli_package/);
    await assert.rejects(resolveCodexInstallation('codex'), /official_cli_entry_required/);
  } finally { await install.remove(); }
});

test('Windows native package resolution selects codex.exe; execution remains a Windows acceptance gate', async () => {
  const install = await syntheticInstallation('win32', 'x64');
  try { assert.equal((await resolveCodexInstallation(install.entry, 'win32', 'x64')).executable, install.executable); }
  finally { await install.remove(); }
});

test('native executable symlink escaping its official package is refused', { skip: process.platform === 'win32' }, async () => {
  const install = await syntheticInstallation();
  try {
    await unlink(install.executable); await symlink(process.execPath, install.executable);
    await assert.rejects(resolveCodexInstallation(install.entry), /cli_path_escape/);
  } finally { await install.remove(); }
});

test('experimental schema compatibility refuses missing controls and malformed references', () => {
  const schema = syntheticSchema(), allowance = { properties: { ordinaryUsageAllowed: {}, accountId: {} } };
  assert.ok(verifyProtocolSchema(schema, allowance).methods.includes('thread/start'));
  const missing = structuredClone(schema); delete (missing.oneOf[5]!.properties.params.properties as Record<string, unknown>).environments;
  assert.throws(() => verifyProtocolSchema(missing, allowance), /protocol_schema_incompatible/);
  assert.throws(() => verifyProtocolSchema(schema, {}), /protocol_schema_incompatible/);
  assert.throws(() => verifyProtocolSchema({ oneOf: [{ properties: { method: { const: 'initialize' }, params: { $ref: 'file:///private' } } }] }, allowance), /protocol_schema_incompatible/);
});

test('synthetic installed CLI exercises version/schema preflight, direct native launch, EOF exit and owned scratch cleanup', { skip: process.platform === 'win32' }, async () => {
  const install = await syntheticInstallation();
  try {
    const preflight = await preflightCodex(install.entry); assert.equal(preflight.modelRequests, 0); assert.equal(preflight.authenticationAttempted, false);
    const diagnostic = await diagnoseCodex(install.entry, install.folder);
    assert.ok(diagnostic.passed); assert.equal(diagnostic.connection, 'not_requested'); assert.equal(diagnostic.officialRefreshRequested, false);
    const blocked = await diagnoseCodex(install.entry, install.folder, true);
    assert.equal(blocked.passed, false); assert.equal(blocked.connection, 'blocked'); assert.equal(blocked.modelRequests, 0);
    await assert.rejects(stat(join(dirname(install.executable), 'started.json')), { code: 'ENOENT' });
    const launched = await launchCodex(install.entry, FIXTURE_READINESS, install.folder);
    await launched.rpc.request('initialize');
    const started = JSON.parse(await readFile(join(dirname(install.executable), 'started.json'), 'utf8')) as { pid: number; cwd: string; args: string[] };
    assert.equal(started.cwd, launched.scratch); assert.deepEqual(started.args, codexStartupArgs(launched.scratch));
    await launched.rpc.stop(); await launched.rpc.stop();
    await assert.rejects(stat(launched.scratch), { code: 'ENOENT' }); assert.throws(() => process.kill(started.pid, 0), { code: 'ESRCH' });
  } finally { await install.remove(); }
});

test('version/schema mismatches and bounded utility timeout/overflow expose only fixed error codes', { skip: process.platform === 'win32' }, async () => {
  const install = await syntheticInstallation();
  try {
    await writeFile(install.scenarioPath, JSON.stringify({ ...install.scenario, version: '0.999.0' }));
    await assert.rejects(preflightCodex(install.entry), /unsupported_cli_version/);
    await writeFile(install.scenarioPath, JSON.stringify({ ...install.scenario, schema: {} }));
    await assert.rejects(preflightCodex(install.entry), /protocol_schema_incompatible/);
    await writeFile(install.scenarioPath, JSON.stringify({ ...install.scenario, stall: true }));
    await assert.rejects(runCodexUtility(install.executable, ['--version'], install.folder, { timeoutMs: 100 }), /^Error: cli_utility_timeout$/);
    await writeFile(install.scenarioPath, JSON.stringify({ ...install.scenario, overflow: true }));
    await assert.rejects(runCodexUtility(install.executable, ['--version'], install.folder), /^Error: cli_utility_overflow$/);
  } finally { await install.remove(); }
});
