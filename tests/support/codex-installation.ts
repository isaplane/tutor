import { mkdtemp, mkdir, readFile, writeFile, rm } from 'node:fs/promises';
import { join, dirname, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { CODEX_TARGETS } from '../../src/providers/codex-installation';

export function syntheticSchema() {
  const fields: Record<string, string[]> = {
    initialize: ['clientInfo', 'capabilities'], 'config/read': ['cwd', 'includeLayers'], 'account/read': ['refreshToken'],
    'account/rateLimits/read': ['supportsLunaReserve', 'excludeResetCreditDetails'], 'model/list': ['limit', 'includeHidden'],
    'thread/start': ['model', 'modelProvider', 'allowProviderModelFallback', 'serviceTier', 'cwd', 'ephemeral', 'approvalPolicy',
      'sandbox', 'environments', 'dynamicTools', 'selectedCapabilityRoots', 'baseInstructions', 'developerInstructions'],
    'turn/start': ['threadId', 'input', 'outputSchema', 'serviceTierForTurn'], 'turn/interrupt': ['threadId', 'turnId'],
    'account/login/start': ['type'], 'account/login/cancel': ['loginId'],
  };
  return { oneOf: Object.entries(fields).map(([method, names]) => ({ properties: { method: { enum: [method] }, params: {
    properties: { ...Object.fromEntries(names.map(name => [name, {}])), ...(method === 'initialize' ? {
      capabilities: { properties: { experimentalApi: {}, requestAttestation: {} } },
    } : {}) },
  } } })) };
}
export async function syntheticInstallation(platform = process.platform, arch = process.arch) {
  const folder = await mkdtemp(join(tmpdir(), 'tutor-fake-install-')), target = CODEX_TARGETS[`${platform}:${arch}`]!;
  const root = join(folder, 'node_modules/@openai/codex'), native = join(folder, `node_modules/@openai/${target.package}`);
  const entry = join(root, 'bin/codex.js'), executable = join(native, 'vendor', target.triple, 'bin', platform === 'win32' ? 'codex.exe' : 'codex');
  await mkdir(dirname(entry), { recursive: true }); await mkdir(dirname(executable), { recursive: true });
  const metadata = { name: '@openai/codex', version: '0.162.1', optionalDependencies: { [`@openai/${target.package}`]: `npm:@openai/codex@0.162.1-${platform}-${arch}` } };
  await writeFile(join(root, 'package.json'), JSON.stringify(metadata)); await writeFile(entry, '// synthetic package only');
  await writeFile(join(native, 'package.json'), JSON.stringify({ name: '@openai/codex', version: `0.162.1-${platform}-${arch}`, type: 'module' }));
  const script = await readFile(resolve('tools/phase3/fixtures/fake-cli.mjs'), 'utf8');
  await writeFile(executable, script.replace('#!/usr/bin/env node', `#!${process.execPath}`), { mode: 0o700 });
  const scenarioPath = join(dirname(executable), 'scenario.json');
  const scenario = { schema: syntheticSchema(), allowance: { properties: { ordinaryUsageAllowed: {}, accountId: {} } } };
  await writeFile(scenarioPath, JSON.stringify(scenario));
  return { folder, root, native, entry, executable, scenario, scenarioPath, metadata,
    remove: () => rm(folder, { recursive: true, force: true }) };
}
