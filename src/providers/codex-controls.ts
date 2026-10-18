import { z } from 'zod';
import { ProviderFailure } from './codex-rpc';

/** Candidate configuration checks, not an attestation of the runtime tool set.
 * A future safe launcher must establish these before startup and prove their
 * effective behavior. Merely supplying CLI overrides is insufficient. */
export const DISABLED_FEATURES = ['shell_tool', 'view_image', 'stable_environment_tools', 'code_mode', 'js_repl',
  'multi_agent', 'multi_agent_v2', 'apps', 'plugins', 'recommended_plugins', 'image_generation', 'hooks', 'browser_use', 'computer_use', 'external_agent_memory_import'] as const;
export function verifyCandidateConfig(value: unknown): void {
  const record = z.record(z.string(), z.unknown());
  const config = z.object({ config: record }).parse(value).config;
  const features = record.parse(config.features), provider = record.parse(config.model_providers ?? {});
  const openai = record.parse(provider.openai ?? {}), mcp = record.parse(config.mcp_servers ?? {});
  if (config.model_provider !== 'openai' || config.forced_login_method !== 'chatgpt' ||
    config.project_doc_max_bytes !== 0 || config.web_search !== 'disabled' ||
    (config.chatgpt_base_url !== undefined && config.chatgpt_base_url !== 'https://chatgpt.com/backend-api') ||
    Object.keys(openai).some(k => !['name', 'requires_openai_auth', 'wire_api'].includes(k)) ||
    (openai.requires_openai_auth !== undefined && openai.requires_openai_auth !== true) ||
    (openai.wire_api !== undefined && openai.wire_api !== 'responses') ||
    !Array.isArray(config.notify) || config.notify.length !== 0 || DISABLED_FEATURES.some(key => features[key] !== false) ||
    Object.values(mcp).some(server => record.parse(server).enabled !== false))
    throw new ProviderFailure('isolation_configuration_refused');
}
