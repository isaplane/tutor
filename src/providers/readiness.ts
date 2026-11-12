/** Evidence gates are code-owned, never user-configurable switches. Fixtures cannot
 * promote these to verified. See docs/PHASE3_READINESS.md for sources and closure. */
export const CODEX_VERSION = '0.162.1';
export const PROVIDER_GATES = Object.freeze([
  { id: 'startup_isolation', status: 'unverified', requiredForConnection: true, requiredForLive: true, detail: 'The pinned client reads inherited config and agent-role files before RPC; supported startup isolation and Windows behavior are not established.' },
  { id: 'eligibility', status: 'unverified', requiredForLive: true, detail: 'Current terms/eligibility for this non-coding tutor on the pinned Codex login route are not established.' },
  { id: 'isolation', status: 'unverified', requiredForLive: true, detail: 'Effective Windows tool/hook/MCP/plugin/instruction and autonomous file-read isolation has not been demonstrated.' },
  { id: 'authentication', status: 'unverified', requiredForLive: true, detail: 'Shared-cache refresh, external account changes and plugin disconnect have not been exercised on Windows.' },
  { id: 'subscription_failure', status: 'unverified', requiredForLive: false, detail: 'Real subscription-failure handling has not been observed safely; fixture refusal is separate evidence. Never deliberately exhaust an account.' },
] as const);
export function liveBlocker(): string {
  return 'GPT is blocked: ' + PROVIDER_GATES.filter(g => g.requiredForLive && g.status !== ('verified' as string)).map(g => g.detail).join(' ');
}
export function requireLiveReadiness(): void {
  if (PROVIDER_GATES.some(g => g.requiredForLive && (g.status as string) !== 'verified')) throw new Error(liveBlocker());
}
export function connectionBlocker(): string {
  return 'GPT connection is blocked: ' + PROVIDER_GATES.filter(g => 'requiredForConnection' in g && g.requiredForConnection && (g.status as string) !== 'verified').map(g => g.detail).join(' ');
}
export function requireConnectionReadiness(): void {
  if (PROVIDER_GATES.some(g => 'requiredForConnection' in g && g.requiredForConnection && (g.status as string) !== 'verified')) throw new Error(connectionBlocker());
}
export interface ReadinessPolicy { connection(): void; inference(): void }
export const PRODUCTION_READINESS: ReadinessPolicy = Object.freeze({ connection: requireConnectionReadiness, inference: requireLiveReadiness });
