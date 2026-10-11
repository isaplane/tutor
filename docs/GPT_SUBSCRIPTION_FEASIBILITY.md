# Phase 0 GPT subscription feasibility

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

   The output path must not already exist; an existing/unwritable output file
   stops the run before authentication or usage. For another run, choose a new filename.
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
Do not send Codex auth/config files, raw CLI stderr, environment dumps or logs.
If installation fails before a report exists, return the Node version, OS family,
and npm error code only; do not paste a full npm diagnostic log.

Your overseer task is just this account-specific local test and the sanitized
result. No plugin testing, credential handling, architecture implementation or
Phase 1 work is required at this point.

## What the probe does

Without `--live`, it only checks version, cached login, app-server protocol,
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
  scratch. Scratch is removed and the child process stopped on exit.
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
| `report_path_exists`, `report_write_failed` | Choose a new writable report path; no existing report is overwritten |
| `model_not_in_catalog`, `thread_controls_mismatch`, `model_reroute_refused`, `custom_provider_route_refused` | Stop and return the report; investigate catalog/config/version rather than silently switching |
| `unexpected_tool_attempt`, `unexpected_server_request` | Stop and return the report; tool isolation is unresolved |
| `network_or_access`, `stream_disconnected`, `timeout` | Report the category; verify local connectivity, then explicitly rerun if desired |
| `assessment_output_invalid`, `tutoring_output_invalid`, `streaming_not_observed`, `response_too_large` | Transport/output acceptance failed; inspect the implementation using the safe report |
| `cancellation_raced_or_unverified` | Turn finished before interruption or did not confirm interruption; return the report; an explicit rerun may distinguish a race |
| `invalid_protocol`, `provider_error`, `probe_internal_error` | Preserve the safe report; investigate without exposing raw diagnostics |

## Evidence and remaining decisions

Cloud fixture validation: **34 passed, 0 failed/skipped**, covering out-of-order
stream notifications, schema acceptance/rejection, cancellation/race, API auth
refusal, quota/account changes, provider/model/service-tier refusal, tool/server
requests, diagnostic redaction, relative CLI paths, scratch cleanup and streaming
deadlines. These are synthetic protocol checks, not GPT inference results.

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
