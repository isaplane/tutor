import { spawn } from "node:child_process";
import { mkdtemp, rm, open, lstat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve, dirname } from "node:path";
import { pathToFileURL } from "node:url";
import { CodexRpc, ProbeFailure, childEnvironment, cliCommand, classifyDiagnostic } from "./codex-rpc.mjs";

export const SUPPORTED_CLI_VERSION = "0.162.1";
export const PROBE_VERSION = "0.0.3";
const filesystem = { mkdtemp, rm, open, lstat };
const cleanupOptions = { recursive: true, force: true, maxRetries: 5, retryDelay: 200 };
const systemCodes = new Set(["EACCES", "EPERM", "EBUSY", "EEXIST", "ENOENT", "ENOTDIR", "EISDIR", "ENOSPC", "EROFS", "EMFILE", "ENFILE", "EINVAL", "ENOTEMPTY", "EIO"]);

function runtimeMetadata() { return { nodeVersion: process.version, platform: process.platform, arch: process.arch }; }
function filesystemFailure(error, category, stage) {
  const failure = new ProbeFailure(category);
  failure.stage = stage;
  if (systemCodes.has(error?.code)) failure.systemCode = error.code;
  return failure;
}
function failureSummary(error) {
  return { category: error instanceof ProbeFailure ? error.category : "probe_internal_error",
    ...(Number.isInteger(error?.rpcCode) ? { rpcCode: error.rpcCode } : {}),
    ...(error instanceof ProbeFailure && error.stage ? { stage: error.stage } : {}),
    ...(error instanceof ProbeFailure && error.systemCode ? { systemCode: error.systemCode } : {}) };
}
function recordFailure(report, error, secondary) {
  const failure = failureSummary(error);
  if (secondary) report[secondary] = { status: "failed", failure };
  if (!report.failure) report.failure = failure;
  report.status = "blocked";
}

/** Filesystem checks only: never starts Codex, authenticates, or makes model requests. */
export async function diagnoseFilesystem({ outputPath, fs = filesystem } = {}) {
  const report = { reportVersion: 1, probeVersion: PROBE_VERSION, observedAtUtc: new Date().toISOString(),
    mode: "filesystem_diagnostic", runtime: runtimeMetadata(), status: "passed", failure: null,
    checks: {}, safeguards: { codexStarted: false, authenticationAttempted: false, modelRequests: 0, credentialsRead: false } };
  if (outputPath) {
    try {
      const info = await fs.lstat(resolve(outputPath));
      report.checks.report_target = { status: "blocked", exists: true, type: info.isFile() ? "file" : info.isDirectory() ? "directory" : "other" };
      recordFailure(report, filesystemFailure({ code: "EEXIST" }, "report_path_exists", "report_prepare"));
    } catch (error) {
      if (error.code === "ENOENT") report.checks.report_target = { status: "passed", exists: false };
      else recordFailure(report, filesystemFailure(error, "report_path_check_failed", "report_prepare"));
    }
  }
  for (const [name, parent] of [["scratch", tmpdir()], ...(outputPath ? [["report_parent", dirname(resolve(outputPath))]] : [])]) {
    let dir; let handle;
    try {
      dir = await fs.mkdtemp(join(parent, "tutor-gpt-fs-check-"));
      handle = await fs.open(join(dir, "write-check.txt"), "wx", 0o600);
      await handle.writeFile("Filesystem check only. No credentials or model requests.\n");
      await handle.close(); handle = undefined;
      report.checks[`${name}_write`] = { status: "passed" };
    } catch (error) {
      const failure = filesystemFailure(error, "filesystem_diagnostic_failed", `${name}_write`);
      report.checks[`${name}_write`] = { status: "failed", failure: failureSummary(failure) };
      recordFailure(report, failure);
    } finally {
      if (handle) { try { await handle.close(); } catch (error) { recordFailure(report, filesystemFailure(error, "filesystem_diagnostic_failed", `${name}_close`)); } }
      if (dir) {
        try { await fs.rm(dir, cleanupOptions); report.checks[`${name}_cleanup`] = { status: "passed" }; }
        catch (error) {
          const failure = filesystemFailure(error, "scratch_cleanup_failed", `${name}_cleanup`);
          report.checks[`${name}_cleanup`] = { status: "failed", failure: failureSummary(failure) };
          recordFailure(report, failure);
        }
      }
    }
  }
  return report;
}
const planTypes = new Set(["free", "go", "plus", "pro", "team", "business", "enterprise", "edu"]);
const reportedItemTypes = new Set(["commandExecution", "fileChange", "mcpToolCall", "dynamicToolCall", "collabAgentToolCall", "subAgentActivity", "webSearch", "imageView", "sleep", "imageGeneration", "hookPrompt", "functionCallOutput", "plan", "enteredReviewMode", "exitedReviewMode", "contextCompaction"]);
const allowedItemTypes = new Set(["userMessage", "agentMessage", "reasoning"]);
const schema = {
  type: "object", additionalProperties: false,
  properties: {
    competencyId: { type: "string", enum: ["stats.arithmetic_mean"] },
    outcome: { type: "string", enum: ["correct", "incorrect"] },
    assistance: { type: "string", enum: ["independent"] },
    confidence: { type: "string", enum: ["low", "moderate", "high"] },
  },
  required: ["competencyId", "outcome", "assistance", "confidence"],
};

export function assessmentValid(text) {
  try {
    const value = JSON.parse(text);
    return value && Object.keys(value).sort().join(",") === [...schema.required].sort().join(",")
      && value.competencyId === "stats.arithmetic_mean" && value.outcome === "correct"
      && value.assistance === "independent" && ["low", "moderate", "high"].includes(value.confidence);
  } catch { return false; }
}

function inspectCli(cli, args, env, cwd, timeoutMs) {
  const invocation = cliCommand(cli, args);
  return new Promise((resolveResult, reject) => {
    const child = spawn(invocation.command, invocation.args, { env, cwd, shell: false, windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
    let output = ""; let diagnostic = "provider_error";
    const timer = setTimeout(() => { child.kill(); reject(new ProbeFailure("timeout")); }, timeoutMs);
    child.stdout.setEncoding("utf8"); child.stderr.setEncoding("utf8");
    child.stdout.on("data", chunk => { if (output.length < 20_000) output += chunk; });
    child.stderr.on("data", chunk => {
      // login status is printed on stderr by the official CLI.
      if (output.length < 20_000) output += chunk;
      const category = classifyDiagnostic(chunk); if (category !== "provider_error") diagnostic = category;
    });
    child.on("error", error => { clearTimeout(timer); reject(new ProbeFailure(error.code === "ENOENT" ? "cli_not_found" : "cli_start_failed")); });
    child.on("close", code => { clearTimeout(timer); resolveResult({ output, code, diagnostic }); });
  });
}

function startupArgs(scratch) {
  const overrides = {
    sqlite_home: scratch, log_dir: scratch, model_provider: "openai", forced_login_method: "chatgpt",
    approval_policy: "never", sandbox_mode: "read-only", web_search: "disabled",
    project_doc_max_bytes: 0, "history.persistence": "none", notify: [],
    "features.shell_tool": false, "features.view_image": false,
    "features.stable_environment_tools": false, "features.code_mode": false,
    "features.js_repl": false, "features.multi_agent": false, "features.multi_agent_v2": false,
    "features.apps": false, "features.plugins": false, "features.recommended_plugins": false, "features.image_generation": false,
    "features.hooks": false, "features.plugin_hooks": false, "features.browser_use": false, "features.computer_use": false,
    "features.skip_host_skill_discovery": true, "features.external_agent_memory_import": false,
    "tools.update_plan.enabled": false, "tools.experimental_request_user_input.enabled": false,
  };
  return [...Object.entries(overrides).flatMap(([key, value]) => ["-c", `${key}=${JSON.stringify(value)}`]), "app-server", "--stdio"];
}

function matchingTurn(message, threadId, turnId) {
  const params = message.params ?? {};
  return params.threadId === threadId && (params.turnId === turnId || params.turn?.id === turnId);
}

function turnFailure(turn) {
  const info = turn.error?.codexErrorInfo;
  const name = typeof info === "string" ? info : Object.keys(info ?? {})[0];
  const category = { usageLimitExceeded: "subscription_limit", rateLimitExceeded: "rate_limit", unauthorized: "authentication_failed",
    contextWindowExceeded: "context_limit", sessionBudgetExceeded: "context_limit", sandboxError: "sandbox_failure",
    httpConnectionFailed: "network_or_access", responseStreamDisconnected: "stream_disconnected" }[name] ?? "provider_error";
  return new ProbeFailure(category);
}

async function performTurn(rpc, threadId, text, { outputSchema, interrupt = false } = {}) {
  const deadline = setTimeout(() => rpc.fail(new ProbeFailure("timeout")), rpc.timeoutMs);
  try {
    const result = await rpc.request("turn/start", { threadId, serviceTierForTurn: "default", input: [{ type: "text", text, text_elements: [] }], ...(outputSchema ? { outputSchema } : {}) });
    const turnId = result?.turn?.id;
    if (!turnId) throw new ProbeFailure("invalid_protocol");
    let answer = ""; let deltas = ""; let deltaCount = 0; let interrupted = false;
    while (true) {
      const message = await rpc.take(value => matchingTurn(value, threadId, turnId));
      const params = message.params;
      if (message.method === "item/agentMessage/delta") {
        if (typeof params.delta !== "string") throw new ProbeFailure("invalid_protocol");
        deltas += params.delta; deltaCount += 1;
        if (deltas.length > 100_000) throw new ProbeFailure("response_too_large");
        if (interrupt && !interrupted) { await rpc.request("turn/interrupt", { threadId, turnId }); interrupted = true; }
      }
      if (message.method === "item/completed" && params.item?.type === "agentMessage") answer = params.item.text ?? "";
      if (message.method === "turn/completed") {
        const turn = params.turn;
        if (turn.status === "failed") throw turnFailure(turn);
        if (interrupt) {
          if (!interrupted || turn.status !== "interrupted") throw new ProbeFailure("cancellation_raced_or_unverified");
          return { interrupted: true, deltaCount };
        }
        if (turn.status !== "completed") throw new ProbeFailure("turn_not_completed");
        if (!answer) answer = turn.items?.filter(item => item.type === "agentMessage").map(item => item.text).join("\n") || deltas;
        return { answer, deltaCount };
      }
    }
  } finally { clearTimeout(deadline); }
}

export async function runProbe({ cli = "codex", live = false, model, env = process.env, timeoutMs = 45_000, fs = filesystem } = {}) {
  const report = {
    reportVersion: 1, probeVersion: PROBE_VERSION, observedAtUtc: new Date().toISOString(), mode: live ? "live" : "status_only", runtime: runtimeMetadata(),
    cliVersion: null, status: "blocked", failure: null,
    checks: Object.fromEntries(["authentication_metadata", "protocol", "subscription_account", "included_allowance", "model_selection", "tutoring", "streaming", "structured_assessment", "cancellation"].map(key => [key, { status: "unrun" }])),
    safeguards: { paidApiFallback: false, providerFallback: false, purchasesOrResets: false, credentialsCopied: false, vaultAccessRequested: false, toolsObserved: 0, rejectedItemTypes: [] },
    cleanup: { status: "unrun" },
  };
  const safeEnv = childEnvironment(env);
  let scratch; let rpc;
  try {
    try { scratch = await fs.mkdtemp(join(tmpdir(), "tutor-gpt-phase0-")); }
    catch (error) { throw filesystemFailure(error, "scratch_prepare_failed", "scratch_prepare"); }
    const versionResult = await inspectCli(cli, ["--version"], safeEnv, scratch, timeoutMs);
    const version = versionResult.output.match(/codex-cli (\d+\.\d+\.\d+(?:-[\w.]+)?)/)?.[1];
    report.cliVersion = version ?? null;
    if (version !== SUPPORTED_CLI_VERSION) throw new ProbeFailure("unsupported_cli_version");
    const login = await inspectCli(cli, ["login", "status"], safeEnv, scratch, timeoutMs);
    if (login.code !== 0 || !/Logged in using ChatGPT/.test(login.output)) throw new ProbeFailure("needs_chatgpt_login");
    report.checks.authentication_metadata = { status: "passed", type: "chatgpt", authority: "cached_cli_metadata" };
    rpc = new CodexRpc(cli, startupArgs(scratch), { cwd: scratch, env: safeEnv, timeoutMs });
    rpc.on("notification", message => {
      if (["item/started", "item/completed"].includes(message.method) && !allowedItemTypes.has(message.params?.item?.type)) {
        report.safeguards.toolsObserved += 1;
        const type = message.params?.item?.type;
        const safeType = reportedItemTypes.has(type) ? type : "unknown";
        if (!report.safeguards.rejectedItemTypes.includes(safeType)) report.safeguards.rejectedItemTypes.push(safeType);
        rpc.fail(new ProbeFailure("unexpected_tool_attempt"));
      } else if (message.method === "model/rerouted") rpc.fail(new ProbeFailure("model_reroute_refused"));
      else if (message.method === "account/updated" && message.params?.authMode && message.params.authMode !== "chatgpt") rpc.fail(new ProbeFailure("authentication_changed"));
      else if (message.method === "error") rpc.fail(new ProbeFailure(classifyDiagnostic(message.params?.error?.message ?? "")));
    });
    await rpc.request("initialize", { clientInfo: { name: "tutor_phase0_probe", version: PROBE_VERSION }, capabilities: { experimentalApi: true, requestAttestation: false } });
    rpc.notify("initialized"); report.checks.protocol = { status: "passed", experimentalFields: true };
    async function checkAccountAndAllowance() {
      const current = await rpc.request("account/read", { refreshToken: false });
      if (current?.account?.type !== "chatgpt") throw new ProbeFailure("non_subscription_account_refused");
      report.checks.subscription_account = { status: "passed", type: "chatgpt", planType: planTypes.has(current.account.planType) ? current.account.planType : "unknown" };
      const usage = await rpc.request("account/rateLimits/read", { supportsLunaReserve: false, excludeResetCreditDetails: true });
      const allowed = usage?.ordinaryUsageAllowed;
      report.checks.included_allowance = { status: allowed === true ? "passed" : "blocked", ordinaryUsageAllowed: typeof allowed === "boolean" ? allowed : null };
      if (live && allowed !== true) throw new ProbeFailure(allowed === false ? "included_allowance_unavailable" : "included_allowance_unknown");
    }
    await checkAccountAndAllowance();
    const catalog = await rpc.request("model/list", { limit: 100, includeHidden: false });
    const models = catalog?.data ?? [];
    const chosen = model ? models.find(item => item.model === model) : models.find(item => item.isDefault && !item.hidden);
    if (!chosen || !/^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,100}$/.test(chosen.model)) throw new ProbeFailure("model_not_in_catalog");
    report.checks.model_selection = { status: "passed", model: chosen.model, selectedFromAuthenticatedCatalog: true };
    if (!live) { report.status = "metadata_only"; return report; }
    const config = (await rpc.request("config/read", { includeLayers: false, cwd: scratch }))?.config ?? {};
    const provider = config.model_providers?.openai;
    const customChatgptRoute = config.chatgpt_base_url && config.chatgpt_base_url.replace(/\/$/, "") !== "https://chatgpt.com/backend-api";
    if (customChatgptRoute || (provider && (provider.base_url || provider.env_key || provider.experimental_bearer_token || Object.keys(provider.http_headers ?? {}).length || Object.keys(provider.env_http_headers ?? {}).length))) throw new ProbeFailure("custom_provider_route_refused");
    const mcpOverrides = Object.fromEntries(Object.keys(config.mcp_servers ?? {}).map(key => [`mcp_servers.${JSON.stringify(key)}.enabled`, false]));
    const thread = await rpc.request("thread/start", {
      model: chosen.model, modelProvider: "openai", allowProviderModelFallback: false, serviceTier: "default", cwd: scratch, ephemeral: true,
      approvalPolicy: "never", sandbox: "read-only", environments: [], dynamicTools: [], selectedCapabilityRoots: [],
      config: mcpOverrides,
      baseInstructions: "You are a text-only tutor in an isolated feasibility test. Use no tools, do not access files, and answer only the supplied learning task.",
      developerInstructions: "No file reads, shell commands, plugins, network tools, agents or external actions. Follow the requested output format.",
    });
    if (thread.modelProvider !== "openai" || thread.model !== chosen.model || (thread.serviceTier != null && thread.serviceTier !== "default") || thread.sandbox?.type !== "readOnly" || thread.approvalPolicy !== "never" || thread.thread?.ephemeral !== true || thread.instructionSources?.length) {
      throw new ProbeFailure("thread_controls_mismatch");
    }
    const tid = thread.thread.id;
    await checkAccountAndAllowance();
    const lesson = await performTurn(rpc, tid, "Explain how to compute an arithmetic mean in at most two sentences, then ask exactly one short practice question ending in a question mark. Use no tools.");
    if (!lesson.answer.trim() || !/mean|average/i.test(lesson.answer) || (lesson.answer.match(/\?/g) ?? []).length !== 1) throw new ProbeFailure("tutoring_output_invalid");
    report.checks.tutoring = { status: "passed", responseCharacters: lesson.answer.length, practiceQuestions: 1 };
    if (lesson.deltaCount === 0) throw new ProbeFailure("streaming_not_observed");
    report.checks.streaming = { status: "passed", textDeltaEvents: lesson.deltaCount };
    await checkAccountAndAllowance();
    const assessment = await performTurn(rpc, tid, 'Assess only this controlled attempt: competency stats.arithmetic_mean; exercise: find the mean of 4, 6, 8; independent learner answer: 6. Return JSON matching the output schema; no tools.', { outputSchema: schema });
    if (!assessmentValid(assessment.answer)) throw new ProbeFailure("assessment_output_invalid");
    report.checks.structured_assessment = { status: "passed", schemaValid: true, deterministicCorrectnessVerified: true };
    await checkAccountAndAllowance();
    const cancellation = await performTurn(rpc, tid, "Give a detailed thirty-step tutorial on arithmetic means, with one worked example at every step. Use no tools.", { interrupt: true });
    report.checks.cancellation = { status: "passed", acknowledged: true, terminalStatus: "interrupted", textDeltaEvents: cancellation.deltaCount };
    report.status = "passed";
  } catch (error) {
    report.failure = failureSummary(error);
  } finally {
    if (rpc) { try { await rpc.stop(); } catch (error) { recordFailure(report, filesystemFailure(error, "process_stop_failed", "process_stop"), "processStop"); } }
    if (scratch) {
      try { await fs.rm(scratch, cleanupOptions); report.cleanup = { status: "passed" }; }
      catch (error) { recordFailure(report, filesystemFailure(error, "scratch_cleanup_failed", "scratch_cleanup"), "cleanup"); }
    }
  }
  return report;
}

export async function main(argv = process.argv.slice(2), { fs = filesystem, probe = runProbe, emit = text => process.stdout.write(text) } = {}) {
  const flags = new Map();
  for (let i = 0; i < argv.length; i++) {
    const key = argv[i];
    if (["--live", "--diagnose"].includes(key)) flags.set(key, true);
    else if (["--cli", "--model", "--output"].includes(key) && argv[i + 1] && !argv[i + 1].startsWith("--")) flags.set(key, argv[++i]);
    else throw new ProbeFailure("invalid_arguments");
  }
  if (flags.has("--diagnose") && flags.has("--live")) throw new ProbeFailure("invalid_arguments");
  if (flags.has("--diagnose")) {
    const report = await diagnoseFilesystem({ outputPath: flags.get("--output"), fs });
    emit(JSON.stringify(report, null, 2) + "\n"); return report;
  }
  let output; let report;
  try {
    // Reserve the report BEFORE any requests so an existing/unwritable path wastes no usage.
    if (flags.has("--output")) {
      try { output = await fs.open(resolve(flags.get("--output")), "wx", 0o600); }
      catch (error) { throw filesystemFailure(error, error.code === "EEXIST" ? "report_path_exists" : "report_write_failed", "report_prepare"); }
    }
    report = await probe({ cli: flags.get("--cli") ?? "codex", model: flags.get("--model"), live: flags.get("--live") === true, fs });
    if (output) {
      try { await output.writeFile(JSON.stringify(report, null, 2) + "\n"); }
      catch (error) { recordFailure(report, filesystemFailure(error, "report_write_failed", "report_write"), "reportFile"); }
    }
  } finally {
    if (output) {
      try { await output.close(); }
      catch (error) {
        if (!report) throw filesystemFailure(error, "report_write_failed", "report_close");
        recordFailure(report, filesystemFailure(error, "report_write_failed", "report_close"), "reportFile");
      }
    }
  }
  emit(JSON.stringify(report, null, 2) + "\n"); return report;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  main().then(report => { process.exitCode = ["passed", "metadata_only"].includes(report.status) ? 0 : 2; }).catch(error => {
    const { category, ...detail } = failureSummary(error);
    process.stderr.write(JSON.stringify({ failure: category, ...detail, probeVersion: PROBE_VERSION, runtime: runtimeMetadata() }) + "\n"); process.exitCode = 2;
  });
}
