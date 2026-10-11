import { EventEmitter } from "node:events";
import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import { resolve } from "node:path";

export class ProbeFailure extends Error {
  constructor(category, rpcCode) {
    super(category);
    this.category = category;
    this.rpcCode = Number.isInteger(rpcCode) ? rpcCode : undefined;
  }
}

/** Categorize private diagnostics without copying their text into reports. */
export function classifyDiagnostic(text) {
  if (/read-only file system|readonly filesystem/i.test(text)) return "runtime_read_only";
  if (/permission denied|access is denied/i.test(text)) return "runtime_permission_denied";
  if (/usage.?limit|quota|credits exhausted/i.test(text)) return "subscription_limit";
  if (/rate.?limit|too many requests/i.test(text)) return "rate_limit";
  if (/unauthorized|authentication|not logged in|invalid token/i.test(text)) return "authentication_failed";
  if (/403|forbidden|proxy|connection|network/i.test(text)) return "network_or_access";
  return "provider_error";
}

export function childEnvironment(original) {
  const result = { ...original };
  // Preserve official login bindings and HOME/CODEX_HOME without reassignment.
  for (const key of Object.keys(result)) {
    if (/^(OPENAI_API_KEY|CODEX_API_KEY|OPENAI_BASE_URL|OPENAI_ORG_ID|OPENAI_PROJECT_ID)$/i.test(key)) delete result[key];
  }
  return result;
}

export function cliCommand(cli, args) {
  if (/\.(mjs|cjs|js)$/i.test(cli)) return { command: process.execPath, args: [resolve(cli), ...args] };
  if (/\.(cmd|bat)$/i.test(cli)) throw new ProbeFailure("use_official_js_entry_on_windows");
  return { command: /[/\\]/.test(cli) ? resolve(cli) : cli, args };
}

/** App-server stdio transport. Never prints raw stderr, RPC messages or model text. */
export class CodexRpc extends EventEmitter {
  constructor(cli, args, { cwd, env, timeoutMs = 45_000 }) {
    super();
    this.pending = new Map();
    this.notifications = [];
    this.nextId = 1;
    this.timeoutMs = timeoutMs;
    this.failure = null;
    this.diagnostic = "provider_error";
    this.stopping = false;
    const invocation = cliCommand(cli, args);
    this.child = spawn(invocation.command, invocation.args, { cwd, env, shell: false, windowsHide: true, stdio: ["pipe", "pipe", "pipe"] });
    this.child.stderr.setEncoding("utf8");
    this.child.stderr.on("data", chunk => {
      const category = classifyDiagnostic(chunk);
      if (category !== "provider_error") this.diagnostic = category;
    });
    this.child.stdin.on("error", () => this.fail(new ProbeFailure(this.diagnostic)));
    this.child.on("error", error => this.fail(new ProbeFailure(error.code === "ENOENT" ? "cli_not_found" : "cli_start_failed")));
    this.child.on("close", () => {
      if (!this.stopping) this.fail(new ProbeFailure(this.diagnostic));
    });
    const lines = createInterface({ input: this.child.stdout, crlfDelay: Infinity });
    lines.on("line", line => {
      try {
        if (line.length > 4_000_000) throw new ProbeFailure("protocol_overflow");
        const message = JSON.parse(line);
        if (message.id !== undefined && !message.method) {
          const entry = this.pending.get(message.id);
          if (!entry) return;
          this.pending.delete(message.id); clearTimeout(entry.timer);
          if (message.error) entry.reject(new ProbeFailure(classifyDiagnostic(message.error.message ?? ""), message.error.code));
          else entry.resolve(message.result);
        } else if (message.method) {
          // This diagnostic client never grants tool, filesystem, login or billing requests.
          if (message.id !== undefined) {
            this.child.stdin.write(JSON.stringify({ id: message.id, error: { code: -32601, message: "Diagnostic client denies server requests" } }) + "\n");
            this.fail(new ProbeFailure("unexpected_server_request")); return;
          }
          this.emit("notification", message);
          if (this.failure) return;
          this.notifications.push(message);
          if (this.notifications.length > 4096) throw new ProbeFailure("protocol_overflow");
          this.emit("available");
        }
      } catch (error) { this.fail(error instanceof ProbeFailure ? error : new ProbeFailure("invalid_protocol")); }
    });
  }

  fail(error) {
    if (this.failure) return;
    this.failure = error;
    for (const entry of this.pending.values()) { clearTimeout(entry.timer); entry.reject(error); }
    this.pending.clear(); this.emit("fault", error);
    this.child.kill();
  }

  request(method, params) {
    if (this.failure) return Promise.reject(this.failure);
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => { this.pending.delete(id); reject(new ProbeFailure("timeout")); }, this.timeoutMs);
      this.pending.set(id, { resolve, reject, timer });
      this.child.stdin.write(JSON.stringify({ id, method, params }) + "\n");
    });
  }

  notify(method) { this.child.stdin.write(JSON.stringify({ method }) + "\n"); }

  take(predicate) {
    if (this.failure) return Promise.reject(this.failure);
    const index = this.notifications.findIndex(predicate);
    if (index >= 0) return Promise.resolve(this.notifications.splice(index, 1)[0]);
    return new Promise((resolve, reject) => {
      const cleanup = () => { clearTimeout(timer); this.off("available", check); this.off("fault", failed); };
      const check = () => {
        const found = this.notifications.findIndex(predicate);
        if (found >= 0) { cleanup(); resolve(this.notifications.splice(found, 1)[0]); }
      };
      const failed = error => { cleanup(); reject(error); };
      const timer = setTimeout(() => { cleanup(); reject(new ProbeFailure("timeout")); }, this.timeoutMs);
      this.on("available", check); this.on("fault", failed);
      check();
    });
  }

  async stop() {
    this.stopping = true;
    for (const entry of this.pending.values()) { clearTimeout(entry.timer); entry.reject(new ProbeFailure("stopped")); }
    this.pending.clear();
    if (this.child.exitCode !== null || this.child.signalCode !== null) return;
    await new Promise(resolve => {
      const timer = setTimeout(() => { this.child.kill("SIGKILL"); resolve(); }, 2000);
      this.child.once("close", () => { clearTimeout(timer); resolve(); });
      // Let the official JS launcher/native app-server close files after stdio EOF.
      // A signal remains the bounded fallback if the child does not exit.
      this.child.stdin.end();
    });
  }
}
