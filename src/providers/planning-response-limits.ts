/** Planning permits 64 KiB of structured output. Its transport also carries
 * small deltas, framing, reasoning and repeated terminal text. Keep finite,
 * purpose-specific headroom; these are provisional app budgets, not API limits.
 * Output/schema, error-body, item and time limits remain separately enforced. */
export const PLANNING_RESPONSE_LIMITS = Object.freeze({
  streamBytes: 8 * 1024 * 1024, eventBytes: 256 * 1024, events: 32768,
});
