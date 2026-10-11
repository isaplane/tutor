// Synthetic protocol process for safety/transport tests. Makes no network requests.
import { appendFileSync } from "node:fs";
import { createInterface } from "node:readline";

const scenario = process.env.TUTOR_PROBE_SCENARIO ?? "happy";
const trace = value => appendFileSync(process.env.TUTOR_PROBE_TRACE, JSON.stringify(value) + "\n");
const args = process.argv.slice(2);
const canary = "PRIVATE_CANARY_email_token_url";
if (args.includes("--version")) {
  console.log(`codex-cli ${scenario === "version" ? "0.1.0" : "0.162.1"}`);
} else if (args[0] === "login") {
  trace({ command: "login_status" });
  console.error(scenario === "api_login" ? `Logged in using an API key - ${canary}` : "Logged in using ChatGPT");
} else {
  trace({ command: "app_server", cwd: process.cwd(), apiKeysPresent: !!(process.env.OPENAI_API_KEY || process.env.CODEX_API_KEY || process.env.OPENAI_BASE_URL) });
  if (scenario === "readonly") { console.error(`Read-only file system ${canary}`); process.exit(1); }
  let turns = 0; let active; let accountReads = 0;
  const send = value => process.stdout.write(JSON.stringify(value) + "\n");
  const notice = (method, params) => send({ method, params });
  const reply = (id, result) => send({ id, result });
  const complete = (turnId, status, text, error) => notice("turn/completed", { threadId: "private_thread", turn: { id: turnId, status, items: text ? [{ type: "agentMessage", text }] : [], error } });
  createInterface({ input: process.stdin }).on("line", line => {
    const { id, method, params } = JSON.parse(line);
    trace({ method: method ?? "client_denial", ...(method === "thread/start" ? { controls: params } : {}), ...(method === "turn/start" ? { schemaRequested: !!params.outputSchema, tier: params.serviceTierForTurn } : {}) });
    if (method === "initialize") {
      if (scenario === "timeout") return;
      if (scenario === "server_request") { send({ id: "private_request", method: "item/commandExecution/requestApproval", params: { command: canary } }); return; }
      reply(id, { codexHome: canary, userAgent: canary });
    } else if (method === "account/read") {
      accountReads++;
      reply(id, { account: { type: scenario === "api_account" || (scenario === "account_changed" && accountReads > 1) ? "apiKey" : "chatgpt", email: canary, planType: "plus", accountId: canary } });
    } else if (method === "account/rateLimits/read") {
      reply(id, { ordinaryUsageAllowed: scenario === "quota_unknown" ? null : scenario === "quota_exhausted" ? false : scenario === "quota_changed" && accountReads > 1 ? false : true, accountId: canary, rateLimits: { credits: canary } });
    } else if (method === "model/list") {
      reply(id, { data: [{ model: "gpt-fixture", isDefault: true, hidden: false }, { model: "gpt-alternative", isDefault: false, hidden: false }] });
    } else if (method === "config/read") {
      reply(id, { config: { chatgpt_base_url: scenario === "chatgpt_route" ? canary : "https://chatgpt.com/backend-api/", mcp_servers: { "private.fixture": { command: canary } }, ...(scenario === "custom_route" ? { model_providers: { openai: { base_url: canary } } } : {}) } });
    } else if (method === "thread/start") {
      reply(id, { thread: { id: "private_thread", ephemeral: true }, model: scenario === "wrong_model" ? "gpt-unrequested" : params.model, modelProvider: scenario === "wrong_provider" ? "other" : "openai", serviceTier: scenario === "premium_tier" ? "fast" : "default", sandbox: { type: "readOnly" }, approvalPolicy: "never", instructionSources: scenario === "instructions" ? [canary] : [] });
    } else if (method === "turn/start") {
      turns++; active = `private_turn_${turns}`;
      const text = turns === 1 ? "The arithmetic mean is the sum divided by the count. What is the mean of 2 and 4?" : JSON.stringify({ competencyId: "stats.arithmetic_mean", outcome: scenario === "wrong_assessment" ? "incorrect" : "correct", assistance: "independent", confidence: "high" });
      if (scenario === "rpc_error") { send({ id, error: { code: -32000, message: `rate limit ${canary}` } }); return; }
      if (scenario === "reroute") notice("model/rerouted", { fromModel: canary, toModel: "other" });
      if (scenario === "user_message") {
        for (const method of ["item/started", "item/completed"]) notice(method, { threadId: "private_thread", turnId: active, item: { type: "userMessage", content: [{ type: "text", text: canary }] } });
      }
      if (scenario === "unknown_item") notice("item/started", { threadId: "private_thread", turnId: active, item: { type: canary, text: canary } });
      if (scenario === "tool") notice("item/started", { threadId: "private_thread", turnId: active, item: { type: "commandExecution", command: canary } });
      if (scenario === "auth_notice") notice("account/updated", { authMode: "apiKey", email: canary });
      if (scenario === "error_notice") notice("error", { error: { message: `unauthorized ${canary}` } });
      // Notifications intentionally arrive BEFORE the turn/start response.
      if (scenario !== "no_stream") notice("item/agentMessage/delta", { threadId: "private_thread", turnId: active, itemId: canary, delta: scenario === "oversize" ? "x".repeat(100_001) : text });
      reply(id, { turn: { id: active, status: "inProgress" } });
      if (scenario === "stream_never_ends") { setInterval(() => notice("item/agentMessage/delta", { threadId: "private_thread", turnId: active, itemId: canary, delta: "still streaming" }), 100); return; }
      if (scenario === "failed_turn") { complete(active, "failed", null, { message: canary, codexErrorInfo: "usageLimitExceeded" }); return; }
      if (turns < 3 || scenario === "cancel_race") complete(active, "completed", scenario === "delta_only" ? null : text);
    } else if (method === "turn/interrupt") {
      reply(id, {});
      if (scenario !== "cancel_race") complete(active, "interrupted");
    }
  }).on("close", () => trace({ command: "stdin_eof" }));
}
