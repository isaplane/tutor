# Phase 0 GPT subscription feasibility

Current Phase 3 status (October 18, 2026 UTC): bounded implementation is authorized;
[the readiness record](PHASE3_READINESS.md) supersedes earlier current-status/
authorization statements below. The Windows smoke pass is retained and must not
be repeated. Current official docs were retrieved, but product eligibility,
production isolation and real authentication lifecycle remain unverified. The
independent 0.3.1 work supplies a [gated native launcher](PHASE3_LAUNCHER.md), public
version/schema preflight and separate metadata/inference policies. Actual Linux
preflight passed without app-server/auth/model requests. Live enablement is blocked.


Observed October 11, 2026 UTC. GPT through ChatGPT subscription integration stays
primary. This is an isolated research probe, not a plugin or Phase 1 implementation.

## Finding and remaining gate

The official Codex app-server and TypeScript SDK provide documented embedding
interfaces. Both use the official Codex CLI, which supports ChatGPT login.
The app-server is the stronger candidate for this project's account controls,
incremental text streaming, structured output and explicit turn interruption.
It is experimental; this probe pins the public CLI to **0.162.1** and opts into
documented experimental fields for environment/tool controls.

The installed managed CLI (`0.159.0-alpha.3`) and separately installed public CLI
(`0.162.1`) both report cached ChatGPT login. Both fail app-server startup because
the managed Codex home is read-only. Moving SQLite/log state to writable scratch
does not resolve the other home writes. Credential values were not inspected, copied or
relocated, and HOME/CODEX_HOME were not changed.

The [actual sanitized cloud result](gpt-subscription-probe-result.json) has
`status: blocked`, `failure.category: runtime_read_only`, and only cached
authentication metadata passed. Account verification, allowance, model selection
and all inference checks are **unrun**. This does not establish account eligibility
or a functioning subscription tutor. A local test using the user's normal,
writable official-client home remains the next required step.

## Windows live result and probe 0.0.3 correction

The user returned a Windows x64 live result at `2026-10-11T18:31:08.410Z`
with Node v24.20.0, CLI 0.162.1 and probe 0.0.2. Authentication, protocol,
ChatGPT account, included usage permission and catalog model selection passed.
It stopped at `unexpected_tool_attempt` with two item notifications counted;
tutoring/streaming/assessment/cancellation checks remained unrun, and cleanup
passed. See [sanitized result](gpt-subscription-windows-live-result.json).
A live turn may have begun; unrun acceptance checks do not imply zero usage.

Inspection of the pinned official CLI's generated ItemStartedNotification schema
confirmed that `userMessage` is a normal message item, distinct from command or
tool execution. Probe 0.0.2 incorrectly rejected it. This is a confirmed probe
bug and a plausible explanation of the two notifications, not proof of the
actual rejected type: that report omitted item types.

Probe **0.0.3** accepts only `userMessage`, `agentMessage` and `reasoning` as
normal items. Tool and other unexpected items still stop the probe. Safe
`rejectedItemTypes` diagnostics expose only fixed schema type names or `unknown`,
never raw item content, commands, paths or arbitrary type strings. Tests cover
user-message start/completion, command rejection and unknown-type redaction.

Download the updated portable ZIP and use probe 0.0.3 before another explicitly
requested live test. Keep the existing sibling CLI installation and login. A
new run must use an unused output filename; no automatic retry is performed.
That blocked result is superseded for the smoke-test gate by the passing 0.0.3 run below.

## Verified Windows live smoke test

The user-supplied sanitized report observed at `2026-10-11T18:35:05.679Z`
passed with probe 0.0.3, official CLI 0.162.1, Node v24.20.0 and Windows x64.
All nine checks passed: ChatGPT authentication, app-server protocol, subscription
account, included usage permission, authenticated catalog model selection,
tutoring, streaming, structured assessment and cancellation. The selected model
was `gpt-6.1-sol`; plan type remained unknown. The tutoring response had 135
characters and one practice question, with 36 text-delta events. Assessment JSON
passed schema and known arithmetic-answer validation. Interruption was acknowledged
and ended with terminal status `interrupted`. Cleanup passed; zero tools/rejected
items, credential copies, purchases/resets or provider/paid API fallback were
reported. See [the passing sanitized report](gpt-subscription-windows-live-passed.json).

This demonstrates the bounded primary subscription transport on this Windows
account/runtime, not general teaching or grading quality, production isolation,
quota exhaustion behavior, Linux desktop behavior, shared connect/disconnect
semantics or approval under current non-coding product-use terms. No further live
rerun is needed for this smoke-test gate. Architecture/checklist A–H and the
bounded storage-only Phase 1 foundation were subsequently authorized. Provider
terms, shared authentication and production isolation remain unverified.

## Official options compared

| Option | Official evidence | Fit and limitation |
| --- | --- | --- |
| Codex app-server over stdio | Versioned protocol: account/login/read/logout, model catalog, rate-limit reads, thread/turn APIs, text deltas, output schema and interrupt | Proposed primary transport; explicit lifecycle and token-level events. Experimental API/version compatibility must be maintained |
| `@openai/codex-sdk` | Official TypeScript README explicitly describes embedding Codex in workflows/apps; wraps CLI JSONL; `runStreamed`, `outputSchema`, abort signal | Alternative official transport; SDK events are task/item events and offer less direct account lifecycle control. Same CLI home blocker here |
| Official OpenAI API | Separate API account/key and billing route | Does not establish ChatGPT subscription entitlement. No API integration or fallback in this probe |
| Private ChatGPT endpoints/browser token extraction | No supported application interface established | Excluded; no reverse engineered HTTP calls or credential extraction |

Official embedding support establishes a transport candidate. It does **not**
establish a general-purpose ChatGPT OAuth entitlement, every GPT model's
availability, or approval of this non-coding tutoring product under current plan
terms. The official CLI README names Plus, Pro, Business, Edu and Enterprise;
account/workspace permissions and current eligibility still govern access.
Current web-only plan/usage terms could not be verified: direct requests to
`developers.openai.com` and `help.openai.com` received proxy tunnel 403 responses.
The source repository supplied the protocol evidence, not current web-only terms.

## Windows failure: diagnose before another live run

The overseer reported `{"failure":"report_write_failed"}` with Node **v24.20.0**
and PowerShell. These meet the documented prerequisites. Probe 0.0.1 incorrectly
used that category for several unrelated exceptions, including scratch creation
and cleanup. The old message cannot establish where the run stopped or whether
model requests occurred. OneDrive involvement has not been established.

Probe **0.0.2** separates report preparation/write/close, scratch preparation and
cleanup failures. It preserves completed check results, reports only fixed stages
and whitelisted filesystem codes, and attempts graceful stdio shutdown before
bounded cleanup retries. Actual Windows behavior still needs local verification.

Download the updated [portable ZIP](https://github.com/isaplane/tutor/blob/main/docs/artifacts/gpt-subscription-probe.zip)
using **Download raw file**. Replace the two probe modules in the existing bundle
folder, or extract the updated bundle into another folder with the same parent.
Keep the sibling `tutor-gpt-probe-tools` installation; no reinstall or login is
needed for this diagnostic. Run from the updated bundle root in PowerShell:

```powershell
node tools/phase0/gpt-subscription-probe.mjs --diagnose --output ../tutor-gpt-feasibility-check.json
```

This checks creating, writing and removing disposable files in system scratch and
the report's parent directory. It checks whether the requested report path already
exists without reading its contents. It **does not create the named report**, start
Codex, authenticate, read credentials or make model requests. It prints safe JSON
to the terminal. Choose another unused filename if the target already exists;
existing files are preserved.

Expected: `probeVersion: "0.0.2"`, `mode: "filesystem_diagnostic"`,
`runtime.platform: "win32"`, `status: "passed"`, all filesystem checks passed,
and `safeguards.modelRequests: 0`. A blocked result reports a safe `stage` and
`systemCode` where available. **Return the full JSON printed by this command.**
Paths, usernames, credential values and raw error messages are omitted.

If this passes, filesystem access without a running client works; it does not
exclude a later client-related lock. The next narrowing step is status-only:

```powershell
node tools/phase0/gpt-subscription-probe.mjs --cli ../tutor-gpt-probe-tools/node_modules/@openai/codex/bin/codex.js
```

This starts the official client for authentication/account metadata and cleans up
scratch, but starts no tutoring turns and uses no report file. Expected success
is `metadata_only` with cleanup passed. Return its safe JSON before repeating a
live test if the original failure remains unexplained.

## Smallest local test

The [portable probe ZIP on GitHub](https://github.com/isaplane/tutor/blob/main/docs/artifacts/gpt-subscription-probe.zip)
is available through **Download raw file**. Extract it and open a terminal in the
`tutor-phase0-gpt-probe` folder. Alternatively, clone `isaplane/tutor` on `main`.

Use a local checkout containing these files, or extract the provided portable
probe bundle, with Node 24 and npm and an ordinary writable user profile. The
bundle contains the two probe modules and these instructions, with the same
relative paths. Run from the checkout/bundle root in a terminal. No Obsidian
installation or vault is needed. The commands work in Linux shells and Windows
PowerShell; the official JavaScript entry avoids Windows `.cmd` shell handling.

1. Install the pinned official CLI in a sibling folder outside the repo/vault:

   ```sh
   npm install --prefix ../tutor-gpt-probe-tools --no-save --package-lock=false --ignore-scripts --no-audit --no-fund @openai/codex@0.162.1
   ```

2. If the official CLI is not already signed into your ChatGPT account, sign in:

   ```sh
   node ../tutor-gpt-probe-tools/node_modules/@openai/codex/bin/codex.js login
   ```

   Use the supported ChatGPT browser sign-in flow. Login changes the official
   client's shared account state, so choose the intended account/workspace. Do not
   select API-key login. Complete browser authentication locally; never paste a
   login URL, token or authorization code into chat. Existing ChatGPT users may
   skip login; the probe checks its status itself.

3. Run one feasibility test (up to three small model turns):

   ```sh
   node tools/phase0/gpt-subscription-probe.mjs --live --cli ../tutor-gpt-probe-tools/node_modules/@openai/codex/bin/codex.js --output ../tutor-gpt-feasibility.json
   ```

   The output path must not already exist; failure to reserve it stops the run
   before authentication or usage. A later write/close error preserves completed
   checks in terminal JSON. For another run, choose a new filename. If the old
   probe reported `report_write_failed`, use the diagnostic above first.
   An optional `--model MODEL_ID` selects an exact model from the authenticated
   catalog. Otherwise the catalog's default is chosen once and held fixed.

Expected success: exit code **0**, `status: passed`, all nine checks `passed`,
ChatGPT account type, `ordinaryUsageAllowed: true`, at least one text delta,
validated assessment JSON, and cancellation terminal status `interrupted`.
The assessment checks a known arithmetic answer, not representative grading
quality. Cancellation can race with fast completion; that produces a blocked
result rather than a false pass. Cancellation does not refund usage already spent.

Return **only the JSON printed by the probe or the contents of
`../tutor-gpt-feasibility.json`**. It contains version, time, check states, a safe
model identifier, counts and fixed error categories. It excludes email/account
IDs, tokens, login URLs, user paths, raw provider errors and model response text.
Probe 0.0.2 also includes its version, Node/OS/architecture metadata, cleanup
status and safe filesystem stage/code where available. If writing or closing the
report fails, return the terminal JSON; a partial file is not authoritative.
Do not send Codex auth/config files, raw CLI stderr, environment dumps or logs.
If installation fails before a report exists, return the Node version, OS family,
and npm error code only; do not paste a full npm diagnostic log.

Your overseer task is just this account-specific local test and the sanitized
result. No plugin testing, credential handling, architecture implementation or
Phase 1 work is required at this point.

## What the probe does

With `--diagnose`, it performs only the filesystem checks described above;
`--diagnose` and `--live` cannot be combined. Without either flag, it only checks
version, cached login, app-server protocol,
account type, included allowance and model catalog. A successful metadata read
reports `metadata_only`, not inference success; allowance may still be blocked.
With `--live`, it also:

- Requires exact CLI version 0.162.1 and ChatGPT authentication; API-key accounts
  stop before app-server startup or inference, depending on when detected.
- Checks backend `ordinaryUsageAllowed` before each turn. False or null stops
  inference; percentages, credits and reset timestamps never imply permission.
- Uses `modelProvider: openai`, refuses custom OpenAI/ChatGPT routes/keys, requests the
  standard service tier, sets `allowProviderModelFallback: false`, and stops on
  returned-model mismatches or `model/rerouted` notifications.
- Creates one ephemeral thread in disposable system scratch, with no vault
  paths or learner data. Overrides history persistence and stores logs/SQLite in
  scratch. On exit it attempts to stop the child process and remove scratch.
  Normal shutdown closes stdin first so the launcher/native client can release
  files; a two-second signal fallback remains. Cleanup retries transient filesystem
  errors up to five times at increasing 200 ms intervals. A failure is reported
  without discarding completed checks or an earlier provider failure. This does
  not establish reliable Windows process-tree termination or file-lock release.
- Disables environment access with documented `environments: []`, supplies no
  dynamic tools/capability roots, disables discovered MCP servers and relevant
  shell/image/apps/plugins/agent features, suppresses project instructions and
  uses `approvalPolicy: never`. Every server request is denied; unexpected tool
  events stop the run. Read-only sandbox alone would still permit reads.
  Local hooks/plugin hooks and notification commands are disabled; host skill
  discovery and external memory import are suppressed.
- Requests a short arithmetic-mean explanation and one practice question;
  observes text deltas; requests a schema-constrained assessment of `mean(4,6,8)
  = 6` and validates it locally; interrupts a longer turn on its first text delta.
- Uses 45-second request/turn deadlines and a 100,000-character streamed-response
  ceiling. It makes no client retries or provider fallback. These interfaces do
  not supply a hard model output-token budget; the prompts and interruption bound
  this smoke test, and a hung turn kills the local process.

The probe preserves the official client's HOME/CODEX_HOME and login ownership.
It removes API-key/base-URL environment overrides only from the child environment;
the parent shell remains unchanged. It never performs login/logout, purchases,
usage resets, API-key creation or credit fallback. Usage reads explicitly set
`supportsLunaReserve: false`. Manual login above is the only authentication step.
Disconnect UI is still future work; automatic logout would affect a shared CLI
account and is intentionally absent from this diagnostic tool.

This is isolation by official configuration and observed protocol events, not
an independent operating-system security boundary. Real tool suppression and
Windows/Linux behavior remain unverified until a local pass. Ephemeral/local
history controls do not change the provider's account data-retention policy.

## Subscription limits and failure handling

Subscription capacity depends on account/plan, model, task size, current usage
and workspace policy; no fixed request count or unlimited-use promise is made.
The official backend permission flag is stronger than inferring access from
remaining percentages. It can be unavailable; the probe stops in that case.
Concurrent use can change capacity between the preflight and the request, so
the preflight cannot guarantee backend billing behavior atomically. The probe
never opts into extra credits, reserve recovery or paid API billing. Production
acceptance still needs current plan terms and verified exhaustion behavior.
This probe does not deliberately exhaust a subscription to test those errors.

| Safe failure category | Action |
| --- | --- |
| `needs_chatgpt_login`, `non_subscription_account_refused`, `authentication_failed`, `authentication_changed` | Check the intended account through the official client; manually authenticate if needed; never send credentials |
| `runtime_read_only`, `runtime_permission_denied` | Run locally with the normal writable official-client profile; do not copy managed cloud auth into a new home |
| `included_allowance_unknown` | Included capacity was not authoritatively established; return the sanitized report for protocol/account investigation |
| `included_allowance_unavailable`, `subscription_limit`, `rate_limit` | Stop; wait for plan recovery or resolve account policy. No purchases, reset or provider/API fallback |
| `unsupported_cli_version`, `cli_not_found` | Use the pinned official CLI path above |
| `report_path_exists` | Choose an unused report filename; existing files are preserved |
| `report_write_failed`, `report_path_check_failed` | Inspect safe `stage`/`systemCode`; run `--diagnose`. `report_prepare` fails before authentication; later write/close failures preserve check results in terminal JSON |
| `scratch_prepare_failed`, `filesystem_diagnostic_failed` | Return the safe diagnostic; scratch/report-parent access needs investigation; no credentials are needed |
| `scratch_cleanup_failed`, `process_stop_failed` | Return the report including cleanup/process status; earlier results remain available. Investigate client shutdown or local file locks before another live run |
| `model_not_in_catalog`, `thread_controls_mismatch`, `model_reroute_refused`, `custom_provider_route_refused` | Stop and return the report; investigate catalog/config/version rather than silently switching |
| `unexpected_tool_attempt`, `unexpected_server_request` | Stop and return the report; tool isolation is unresolved |
| `network_or_access`, `stream_disconnected`, `timeout` | Report the category; verify local connectivity, then explicitly rerun if desired |
| `assessment_output_invalid`, `tutoring_output_invalid`, `streaming_not_observed`, `response_too_large` | Transport/output acceptance failed; inspect the implementation using the safe report |
| `cancellation_raced_or_unverified` | Turn finished before interruption or did not confirm interruption; return the report; an explicit rerun may distinguish a race |
| `invalid_protocol`, `provider_error`, `probe_internal_error` | Preserve the safe report; investigate without exposing raw diagnostics |

## Evidence and remaining decisions

Cloud fixture validation: **44 passed, 0 failed/skipped**, covering out-of-order
stream notifications, schema acceptance/rejection, cancellation/race, API auth
refusal, quota/account changes, provider/model/service-tier refusal, tool/server
requests, diagnostic redaction, relative CLI paths, scratch cleanup and streaming
deadlines. Eight additional fixtures cover scratch preparation/cleanup failures,
preservation of provider failures and completed results, safe report write/close
errors, and a filesystem diagnostic that preserves existing files and makes no
client/model requests. The real filesystem diagnostic passed on Linux. These
checks do not establish actual Windows file-lock behavior or GPT inference.

Remaining Phase 0 work: local real-model pass; current eligibility/usage suitability
for a tutoring product; production-strength tool isolation and shared login/
disconnect semantics; model selection and quota-error presentation; architecture
review. Claude Code remains an independent optional investigation. Do not begin
Phase 1 without the user's instruction.

Pinned official sources (tag `rust-v0.162.1`, commit
`7a078f6bb4ce0dc2a81408b334ce52979d92c603`):

- [CLI installation and ChatGPT plan login](https://github.com/openai/codex/blob/7a078f6bb4ce0dc2a81408b334ce52979d92c603/README.md)
- [TypeScript SDK embedding, streaming, schema and cancellation](https://github.com/openai/codex/blob/7a078f6bb4ce0dc2a81408b334ce52979d92c603/sdk/typescript/README.md)
- [App-server documentation](https://github.com/openai/codex/blob/7a078f6bb4ce0dc2a81408b334ce52979d92c603/codex-rs/app-server/README.md)
- [Account protocol and ordinary included-usage permission](https://github.com/openai/codex/blob/7a078f6bb4ce0dc2a81408b334ce52979d92c603/codex-rs/app-server-protocol/src/protocol/v2/account.rs)
- [Thread/environment and fallback controls](https://github.com/openai/codex/blob/7a078f6bb4ce0dc2a81408b334ce52979d92c603/codex-rs/app-server-protocol/src/protocol/v2/thread.rs)
- [Turn schema/interruption protocol](https://github.com/openai/codex/blob/7a078f6bb4ce0dc2a81408b334ce52979d92c603/codex-rs/app-server-protocol/src/protocol/v2/turn.rs)
- [Current ChatGPT plan guidance; blocked here, review locally](https://help.openai.com/en/articles/11369540-using-codex-with-your-chatgpt-plan)
