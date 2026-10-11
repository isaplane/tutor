import test from "node:test";
import assert from "node:assert/strict";
import * as realFs from "node:fs/promises";
import { mkdtemp, readFile, rm, access, writeFile, readdir } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join, relative, basename } from "node:path";
import { fileURLToPath } from "node:url";
import { runProbe, diagnoseFilesystem, main } from "./gpt-subscription-probe.mjs";
import { childEnvironment } from "./codex-rpc.mjs";

const fixture = fileURLToPath(new URL("./fixtures/fake-codex.mjs", import.meta.url));
async function probe(scenario, options = {}) {
  const dir = await mkdtemp(join(tmpdir(), "tutor-probe-test-"));
  const tracePath = join(dir, "trace.jsonl");
  let scratchPaths = [];
  try {
    const report = await runProbe({ cli: fixture, live: true, timeoutMs: 1500,
      env: { ...process.env, TUTOR_PROBE_SCENARIO: scenario, TUTOR_PROBE_TRACE: tracePath,
        OPENAI_API_KEY: "PRIVATE_CANARY_key", CODEX_API_KEY: "PRIVATE_CANARY_key", OPENAI_BASE_URL: "PRIVATE_CANARY_url" }, ...options });
    let trace = [];
    try { trace = (await readFile(tracePath, "utf8")).trim().split("\n").map(JSON.parse); } catch {}
    assert.doesNotMatch(JSON.stringify(report), /PRIVATE_CANARY|private_thread|private_turn|private_request/);
    scratchPaths = trace.filter(row => row.cwd).map(row => row.cwd);
    for (const path of scratchPaths) {
      assert.ok(basename(path).startsWith("tutor-gpt-phase0-"));
      if (report.cleanup.status === "failed") await access(path);
      else await assert.rejects(access(path));
    }
    assert.ok(trace.filter(row => row.command === "app_server").every(row => !row.apiKeysPresent));
    return { report, trace };
  } finally {
    for (const path of scratchPaths) await rm(path, { recursive: true, force: true });
    await rm(dir, { recursive: true, force: true });
  }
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
  assert.equal(report.cleanup.status, "passed");
  assert.ok(trace.some(row => row.command === "stdin_eof"));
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

function privateFsError(code) { return Object.assign(new Error("PRIVATE_CANARY_path_and_secret"), { code, path: "PRIVATE_CANARY_user_path" }); }

test("scratch creation failure is classified before any CLI or inference", async () => {
  const { report, trace } = await probe("happy", { fs: { ...realFs, mkdtemp: async () => { throw privateFsError("EACCES"); } } });
  assert.deepEqual(report.failure, { category: "scratch_prepare_failed", stage: "scratch_prepare", systemCode: "EACCES" });
  assert.ok(Object.values(report.checks).every(check => check.status === "unrun"));
  assert.equal(trace.length, 0);
});
test("locked scratch cleanup preserves successful checks and retries transient failures", async () => {
  let options;
  const { report } = await probe("happy", { fs: { ...realFs, rm: async (_path, supplied) => { options = supplied; throw privateFsError("EPERM"); } } });
  assert.equal(report.status, "blocked");
  assert.equal(report.failure.category, "scratch_cleanup_failed");
  assert.equal(report.failure.systemCode, "EPERM");
  assert.ok(Object.values(report.checks).every(check => check.status === "passed"));
  assert.equal(report.cleanup.status, "failed");
  assert.equal(options.maxRetries, 5);
  assert.equal(options.retryDelay, 200);
});
test("cleanup failure retains the original subscription blocker", async () => {
  const { report } = await probe("quota_exhausted", { fs: { ...realFs, rm: async () => { throw privateFsError("EBUSY"); } } });
  assert.equal(report.failure.category, "included_allowance_unavailable");
  assert.equal(report.cleanup.failure.category, "scratch_cleanup_failed");
  assert.equal(report.cleanup.failure.systemCode, "EBUSY");
  assert.equal(report.checks.tutoring.status, "unrun");
});
test("filesystem diagnostic preserves an existing target and redacts local paths", async () => {
  const dir = await mkdtemp(join(tmpdir(), "tutor-diagnostic-test-"));
  try {
    const target = join(dir, "PRIVATE_CANARY_existing.json");
    await writeFile(target, "preserve me");
    const report = await diagnoseFilesystem({ outputPath: target });
    assert.equal(report.mode, "filesystem_diagnostic");
    assert.equal(report.failure.category, "report_path_exists");
    assert.equal(report.checks.report_target.exists, true);
    assert.equal(report.checks.scratch_write.status, "passed");
    assert.equal(report.checks.report_parent_write.status, "passed");
    assert.equal(report.safeguards.modelRequests, 0);
    assert.equal(await readFile(target, "utf8"), "preserve me");
    assert.deepEqual(await readdir(dir), ["PRIVATE_CANARY_existing.json"]);
    assert.doesNotMatch(JSON.stringify(report), /PRIVATE_CANARY/);
  } finally { await rm(dir, { recursive: true, force: true }); }
});
test("diagnostic for a new target does not create a report or start Codex", async () => {
  const dir = await mkdtemp(join(tmpdir(), "tutor-diagnostic-cli-"));
  try {
    const target = join(dir, "new-report.json");
    const tracePath = join(dir, "trace.jsonl");
    const child = spawnSync(process.execPath, [fileURLToPath(new URL("./gpt-subscription-probe.mjs", import.meta.url)), "--diagnose", "--cli", fixture, "--output", target], {
      encoding: "utf8", timeout: 5000, env: { ...process.env, TUTOR_PROBE_TRACE: tracePath },
    });
    assert.equal(child.status, 0);
    const report = JSON.parse(child.stdout);
    assert.equal(report.status, "passed");
    assert.equal(report.runtime.platform, process.platform);
    assert.equal(report.safeguards.codexStarted, false);
    assert.equal(report.safeguards.authenticationAttempted, false);
    assert.equal(report.safeguards.modelRequests, 0);
    await assert.rejects(access(target));
    await assert.rejects(access(tracePath));
    assert.deepEqual(await readdir(dir), []);
  } finally { await rm(dir, { recursive: true, force: true }); }
});
test("missing output parent gives a safe code before authentication", async () => {
  const dir = await mkdtemp(join(tmpdir(), "tutor-report-parent-"));
  try {
    const tracePath = join(dir, "trace.jsonl");
    const child = spawnSync(process.execPath, [fileURLToPath(new URL("./gpt-subscription-probe.mjs", import.meta.url)), "--live", "--cli", fixture, "--output", join(dir, "PRIVATE_CANARY_missing", "out.json")], {
      encoding: "utf8", timeout: 5000, env: { ...process.env, TUTOR_PROBE_TRACE: tracePath },
    });
    assert.equal(child.status, 2);
    const error = JSON.parse(child.stderr);
    assert.equal(error.failure, "report_write_failed");
    assert.equal(error.stage, "report_prepare");
    assert.equal(error.systemCode, "ENOENT");
    assert.doesNotMatch(child.stderr, /PRIVATE_CANARY/);
    await assert.rejects(access(tracePath));
  } finally { await rm(dir, { recursive: true, force: true }); }
});
for (const stage of ["report_write", "report_close"]) {
  test(`${stage} failure preserves completed probe results in stdout`, async () => {
    let text;
    const report = await main(["--output", "PRIVATE_CANARY_report.json"], {
      fs: { open: async () => ({
        writeFile: async () => { if (stage === "report_write") throw privateFsError("ENOSPC"); },
        close: async () => { if (stage === "report_close") throw privateFsError("EIO"); },
      }) },
      probe: async () => ({ status: "passed", failure: null, checks: { tutoring: { status: "passed" }, cancellation: { status: "passed" } } }),
      emit: value => { text = value; },
    });
    assert.equal(report.status, "blocked");
    assert.equal(report.failure.category, "report_write_failed");
    assert.equal(report.failure.stage, stage);
    assert.equal(report.checks.tutoring.status, "passed");
    assert.equal(report.checks.cancellation.status, "passed");
    assert.deepEqual(JSON.parse(text), report);
    assert.doesNotMatch(text, /PRIVATE_CANARY/);
  });
}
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

test("normal user-message lifecycle is accepted without counting tools", async () => {
  const { report } = await probe("user_message");
  assert.equal(report.status, "passed");
  assert.equal(report.safeguards.toolsObserved, 0);
  assert.deepEqual(report.safeguards.rejectedItemTypes, []);
});
test("rejected item diagnostics expose only fixed type names", async () => {
  const known = (await probe("tool")).report;
  assert.equal(known.failure.category, "unexpected_tool_attempt");
  assert.deepEqual(known.safeguards.rejectedItemTypes, ["commandExecution"]);
  const unknown = (await probe("unknown_item")).report;
  assert.equal(unknown.failure.category, "unexpected_tool_attempt");
  assert.deepEqual(unknown.safeguards.rejectedItemTypes, ["unknown"]);
});
