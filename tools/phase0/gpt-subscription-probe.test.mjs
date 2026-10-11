import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, access, writeFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { runProbe } from "./gpt-subscription-probe.mjs";
import { childEnvironment } from "./codex-rpc.mjs";

const fixture = fileURLToPath(new URL("./fixtures/fake-codex.mjs", import.meta.url));
async function probe(scenario, options = {}) {
  const dir = await mkdtemp(join(tmpdir(), "tutor-probe-test-"));
  const tracePath = join(dir, "trace.jsonl");
  try {
    const report = await runProbe({ cli: fixture, live: true, timeoutMs: 1500,
      env: { ...process.env, TUTOR_PROBE_SCENARIO: scenario, TUTOR_PROBE_TRACE: tracePath,
        OPENAI_API_KEY: "PRIVATE_CANARY_key", CODEX_API_KEY: "PRIVATE_CANARY_key", OPENAI_BASE_URL: "PRIVATE_CANARY_url" }, ...options });
    let trace = [];
    try { trace = (await readFile(tracePath, "utf8")).trim().split("\n").map(JSON.parse); } catch {}
    assert.doesNotMatch(JSON.stringify(report), /PRIVATE_CANARY|private_thread|private_turn|private_request/);
    for (const row of trace.filter(row => row.cwd)) await assert.rejects(access(row.cwd));
    assert.ok(trace.filter(row => row.command === "app_server").every(row => !row.apiKeysPresent));
    return { report, trace };
  } finally { await rm(dir, { recursive: true, force: true }); }
}

test("metadata mode never starts a thread or inference", async () => {
  const { report, trace } = await probe("happy", { live: false });
  assert.equal(report.status, "metadata_only");
  assert.equal(report.checks.authentication_metadata.authority, "cached_cli_metadata");
  assert.equal(report.checks.subscription_account.type, "chatgpt");
  assert.ok(!trace.some(row => ["thread/start", "turn/start"].includes(row.method)));
});
test("three live fixture turns validate streaming, schema and terminal cancellation", async () => {
  const { report, trace } = await probe("happy");
  assert.equal(report.status, "passed");
  assert.ok(Object.values(report.checks).every(check => check.status === "passed"));
  assert.equal(trace.filter(row => row.method === "turn/start").length, 3);
  assert.equal(trace.filter(row => row.method === "account/rateLimits/read").length, 4);
  assert.equal(trace.filter(row => row.method === "turn/interrupt").length, 1);
  assert.deepEqual(trace.filter(row => row.method === "turn/start").map(row => row.schemaRequested), [false, true, false]);
  assert.ok(trace.filter(row => row.method === "turn/start").every(row => row.tier === "default"));
  const controls = trace.find(row => row.method === "thread/start").controls;
  assert.deepEqual(controls.environments, []);
  assert.deepEqual(controls.dynamicTools, []);
  assert.deepEqual(controls.selectedCapabilityRoots, []);
  assert.equal(controls.config['mcp_servers."private.fixture".enabled'], false);
  assert.equal(controls.ephemeral, true);
  assert.equal(controls.modelProvider, "openai");
  assert.equal(controls.allowProviderModelFallback, false);
  assert.equal(controls.sandbox, "read-only");
  assert.equal(controls.approvalPolicy, "never");
});
test("relative CLI path resolves before entering disposable scratch", async () => {
  assert.equal((await probe("happy", { cli: relative(process.cwd(), fixture) })).report.status, "passed");
});
test("stream deltas alone are accepted when completion omits final items", async () => {
  assert.equal((await probe("delta_only")).report.status, "passed");
});
test("explicit model is selected only from authenticated catalog", async () => {
  assert.equal((await probe("happy", { model: "gpt-alternative" })).report.checks.model_selection.model, "gpt-alternative");
  const { report, trace } = await probe("happy", { model: "absent-model" });
  assert.equal(report.failure.category, "model_not_in_catalog");
  assert.ok(!trace.some(row => row.method === "turn/start"));
});

for (const [scenario, failure, maxTurns] of [
  ["version", "unsupported_cli_version", 0],
  ["api_login", "needs_chatgpt_login", 0],
  ["api_account", "non_subscription_account_refused", 0],
  ["readonly", "runtime_read_only", 0],
  ["quota_unknown", "included_allowance_unknown", 0],
  ["quota_exhausted", "included_allowance_unavailable", 0],
  ["quota_changed", "included_allowance_unavailable", 0],
  ["account_changed", "non_subscription_account_refused", 0],
  ["custom_route", "custom_provider_route_refused", 0],
  ["chatgpt_route", "custom_provider_route_refused", 0],
  ["wrong_model", "thread_controls_mismatch", 0],
  ["wrong_provider", "thread_controls_mismatch", 0],
  ["premium_tier", "thread_controls_mismatch", 0],
  ["instructions", "thread_controls_mismatch", 0],
  ["server_request", "unexpected_server_request", 0],
  ["timeout", "timeout", 0],
  ["reroute", "model_reroute_refused", 1],
  ["tool", "unexpected_tool_attempt", 1],
  ["auth_notice", "authentication_changed", 1],
  ["error_notice", "authentication_failed", 1],
  ["rpc_error", "rate_limit", 1],
  ["failed_turn", "subscription_limit", 1],
  ["no_stream", "streaming_not_observed", 1],
  ["stream_never_ends", "timeout", 1],
  ["oversize", "response_too_large", 1],
  ["wrong_assessment", "assessment_output_invalid", 2],
  ["cancel_race", "cancellation_raced_or_unverified", 3],
]) {
  test(`stops safely: ${scenario}`, async () => {
    const { report, trace } = await probe(scenario);
    assert.equal(report.status, "blocked");
    assert.equal(report.failure.category, failure);
    assert.equal(trace.filter(row => row.method === "turn/start").length, maxTurns);
    assert.ok(!trace.some(row => /login\/start|logout|credits|reset/.test(row.method ?? "")));
    if (scenario === "api_login" || scenario === "version") assert.ok(!trace.some(row => row.command === "app_server"));
  });
}
test("environment scrub preserves official credential ownership and caller values", () => {
  const original = { HOME: "/normal-home", CODEX_HOME: "/official-home", OPENAI_API_KEY: "key", openai_base_url: "url", CODEX_API_KEY: "key", PATH: "/bin" };
  assert.deepEqual(childEnvironment(original), { HOME: "/normal-home", CODEX_HOME: "/official-home", PATH: "/bin" });
  assert.equal(original.OPENAI_API_KEY, "key");
});
test("existing output file stops before authentication/inference and preserves content", async () => {
  const dir = await mkdtemp(join(tmpdir(), "tutor-report-test-"));
  try {
    const output = join(dir, "existing.json");
    const tracePath = join(dir, "trace.jsonl");
    await writeFile(output, "preserve me");
    const child = spawnSync(process.execPath, [fileURLToPath(new URL("./gpt-subscription-probe.mjs", import.meta.url)), "--live", "--cli", fixture, "--output", output], {
      encoding: "utf8", timeout: 5000, env: { ...process.env, TUTOR_PROBE_TRACE: tracePath },
    });
    assert.equal(child.status, 2);
    assert.equal(JSON.parse(child.stderr).failure, "report_path_exists");
    assert.equal(await readFile(output, "utf8"), "preserve me");
    await assert.rejects(access(tracePath));
  } finally { await rm(dir, { recursive: true, force: true }); }
});
