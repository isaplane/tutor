import { readFile, lstat } from 'node:fs/promises';
import { join } from 'node:path';
import { hash } from '../core/canonical';
import { ProviderFailure } from './codex-rpc';

type Json = Record<string, unknown>;
const object = (v: unknown): Json => v !== null && typeof v === 'object' && !Array.isArray(v) ? v as Json : {};
const required: Record<string, string[]> = {
  initialize: ['clientInfo', 'capabilities'], 'config/read': ['includeLayers', 'cwd'],
  'account/read': ['refreshToken'], 'account/rateLimits/read': ['supportsLunaReserve', 'excludeResetCreditDetails'],
  'model/list': ['limit', 'includeHidden'],
  'thread/start': ['model', 'modelProvider', 'allowProviderModelFallback', 'serviceTier', 'cwd', 'ephemeral', 'approvalPolicy', 'sandbox',
    'environments', 'dynamicTools', 'selectedCapabilityRoots', 'baseInstructions', 'developerInstructions'],
  'turn/start': ['threadId', 'input', 'outputSchema', 'serviceTierForTurn'], 'turn/interrupt': ['threadId', 'turnId'],
  'account/login/start': [], 'account/login/cancel': ['loginId'],
};
/** Validate the actual installed binary's generated experimental schema, not a
 * version string or stale repository schema. Unknown reference forms fail closed. */
export function verifyProtocolSchema(schema: unknown, allowance: unknown): { schemaHash: string; methods: string[] } {
  const root = object(schema), definitions = object(root.definitions);
  function resolve(value: unknown, depth = 0): Json {
    if (depth > 12) throw new ProviderFailure('protocol_schema_incompatible');
    const node = object(value);
    if (node.$ref) {
      if (typeof node.$ref !== 'string' || !/^#\/definitions\/[A-Za-z0-9_]+$/.test(node.$ref)) throw new ProviderFailure('protocol_schema_incompatible');
      return resolve(definitions[node.$ref.slice(14)], depth + 1);
    }
    if (!node.properties) for (const branch of [...(Array.isArray(node.anyOf) ? node.anyOf : []), ...(Array.isArray(node.oneOf) ? node.oneOf : [])]) {
      const result = resolve(branch, depth + 1); if (result.properties) return result;
    }
    return node;
  }
  const variants = Array.isArray(root.oneOf) ? root.oneOf.map(object) : [];
  for (const [method, fields] of Object.entries(required)) {
    const variant = variants.find(v => {
      const m = object(object(v.properties).method); return m.const === method || Array.isArray(m.enum) && m.enum.includes(method);
    });
    if (!variant) throw new ProviderFailure('protocol_schema_incompatible');
    const params = resolve(object(variant.properties).params), props = object(params.properties);
    if (fields.some(field => !(field in props))) throw new ProviderFailure('protocol_schema_incompatible');
    if (method === 'initialize') {
      const capabilities = object(resolve(props.capabilities).properties);
      if (!('experimentalApi' in capabilities) || !('requestAttestation' in capabilities)) throw new ProviderFailure('protocol_schema_incompatible');
    }
  }
  const usage = object(object(allowance).properties);
  if (!('ordinaryUsageAllowed' in usage) || !('accountId' in usage)) throw new ProviderFailure('protocol_schema_incompatible');
  return { schemaHash: hash([schema, allowance]), methods: Object.keys(required) };
}
export async function readGeneratedProtocol(folder: string): Promise<{ schemaHash: string; methods: string[] }> {
  const load = async (name: string): Promise<unknown> => {
    const path = join(folder, name), info = await lstat(path);
    if (!info.isFile() || info.isSymbolicLink() || info.size > 4 * 1024 * 1024) throw new ProviderFailure('protocol_schema_limit');
    return JSON.parse(await readFile(path, 'utf8')) as unknown;
  };
  try { return verifyProtocolSchema(await load('ClientRequest.json'), await load('v2/GetAccountRateLimitsResponse.json')); }
  catch (error) { throw error instanceof ProviderFailure ? error : new ProviderFailure('protocol_schema_incompatible'); }
}
