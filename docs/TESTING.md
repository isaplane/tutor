# Validation and test boundaries

## Phase 2 checks

Use `npm run check` and `npm run acceptance:phase2 -- VAULT`. The latter validates
the exact disposable marker, tests statistics/language flow and cancellation in
a fresh root, and proves the existing learning-root paths/content unchanged.
It prints and saves a unique JSON report. `--audit` and clipboard modes verify
saved desktop lesson IDs/counts/lifecycle/output automatically and read-only.
See [the contract](PHASE2_LESSONS.md), [cloud report](phase2-cloud-acceptance.json)
and [short Windows commands/actions](PHASE2_WINDOWS_ACCEPTANCE.md).

Observed October 17, 2026 (America/New_York): `npm run check` passed lint,
strict typecheck, **53 application cases with zero failures/skips**, and build
on Linux Node v24.19.0. This retains all 38 foundation cases and adds 15 lesson/
command/report cases. Native filesystem default, saved-data audit and base64
source modes passed; the unmarked checkout was refused. A synthetic prior
foundation installation's 21 files and effective source-linked evidence remained
unchanged. The cloud bundle was deployed to the exact marked vault and verified
against the build. No benchmark or live-provider command was run.

Actual Phase 2 Windows editor interaction remains pending; mocks and Node storage
reports do not establish it. Do not repeat Phase 1 Windows acceptance, waived
performance checks, benchmarks or the passed GPT smoke test. Limits remain
provisional and production provider gates remain unverified. Historical Phase 1
and Phase 0 results/instructions below are retained for reference.

## Phase 1 checks

Use Node 24 from the checkout root:

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm run check
npm run fixtures:test-vault
npm run deploy:test-vault
npm run benchmark
```

On October 11, 2026 (America/New_York), lint, strict typecheck, build and 32
application cases passed with zero failures/skips. Recovery tests inject six
distinct interrupted-write stages. Core tests cover author-preserving YAML,
unsaved buffers through a mock adapter, renames/copied IDs, unknown versions,
references/rubrics, lineage, conflict retention, writer/sync copies, cache failure/
deletion, bounds and deterministic targeted/full replay. Node's runner uses
`--test-isolation=none` so actual cases are reported in this managed runtime.

On October 17, 2026 (UTC), `npm run check` passed again on Linux Node v24.19.0:
lint, strict typecheck, **34 tests with zero failures/skips**, and build. This
includes the original 32 application cases plus two test-runner regressions for
Windows/POSIX path separators and filenames with spaces. The runner now uses
native path operations to locate compiled tests under `work/tests`, replacing a
forward-slash-only substitution that failed in the user's Windows step 4.
Windows path behavior is simulated through `node:path.win32`; an actual Windows
rerun was pending at that fix; the owner subsequently reported steps 1–9 passed.
No live provider test was run.

Later on October 17, 2026 (America/New_York), the owner reported Windows steps
1–9 without issues, supplying a new session/target pair and one `331 MB` reading
for the 10,000-event Obsidian root. Treat these as owner observations; no complete
measurement series, baseline or full app-performance pass was supplied. The
owner authorized automating or skipping the remaining work. Manual Task Manager/
stopwatch/per-limit worksheets are waived; app performance and numeric review
stay unverified/provisional.

`npm run acceptance:test-vault -- VAULT` now checks the existing fixture evidence
and cache without writing under `Learning`, exercises conflicts/rejections in a
fresh isolated root, and produces a unique JSON report with explicit skipped/
unverified gates. Targeted modes check copied session Source YAML, authored
markers, cache presence and actual export paths. See the revised
[Windows commands](PHASE1_WINDOWS_ACCEPTANCE.md#11-replace-the-remaining-checks-with-one-terminal-command).

Current cloud verification: lint, strict typecheck, **38 tests with zero failures/
skips**, and build passed. Four acceptance-tool tests cover read-only behavior,
actual conflict/rejection assertions, automatic ID/status/snapshot matching,
copied-session validation, renamed authored notes and snapshot-only export parts.
CLI source/audit/cache/export modes and two complete runs passed against new
fixtures inside the marked vault. File-path/SHA-256 comparisons confirmed every
existing `Learning` file and every audited fixture file stayed unchanged; the
unmarked checkout was refused. The Windows run was pending at this point. The
existing scale report was included, without rerunning the benchmark or GPT.

The owner subsequently supplied the [passing Windows report](phase1-windows-acceptance.json)
observed October 17, 2026 at 4:31 p.m. EDT (`2026-10-17T20:31:22.219Z`). On
Windows x64/Node v24.20.0, all three groups passed: existing fixture audit,
existing rebuilt cache and isolated filesystem acceptance. This verifies the
default helper on Windows; it does not separately validate every targeted mode
or clipboard loop. The report's benchmark attachment is `NOT_AVAILABLE` because
the stored report or referenced fixtures were missing. Step 9 remains an owner
report without archived Windows numbers; no benchmark rerun is requested.
`passed: true` covers only the executed automated groups. The requested bounded
Phase 1 verification is complete with its documented deferrals and provisional
limits. This documentation-only update validated JSON contents, local links and
whitespace; application checks were not rerun without a source change.

The marker-guarded fixture/deployment helpers passed and repeated initialization
preserved existing fixture data. Cloud 10k/100k fixture results are in
[phase1-cloud-scale.json](phase1-cloud-scale.json), with measurement limitations
and provisional limits in [PHASE1_FOUNDATION.md](PHASE1_FOUNDATION.md). A
concentrated 10k target additionally verifies bounded recent-window retrieval.
No Linux desktop acceptance is implied by Node core measurements.

Windows load/unload/restart and positive UI/storage flow are now **owner-reported
pass**. Actual unsaved/owned-write paths, open-dialog unload and sync/locks remain
unverified. Obsidian memory/startup/retrieval and numeric limit review are
**waived/deferred**, rather than passing. Use
[PHASE1_WINDOWS_ACCEPTANCE.md](PHASE1_WINDOWS_ACCEPTANCE.md). No Windows GPT
smoke-test rerun is required; no live provider ran during implementation.

## Reproduce the checks

From `/workspace/tutor`:

```sh
bash tools/phase0/install-tools.sh
bash tools/phase0/validate.sh
node tools/phase0/prepare-test-vault.mjs
```

The first command installs exact research-tool versions outside the checkout in
`/workspace/.tutor-phase0-tools`. No application dependencies or lockfile are
created by these Phase 0 installers; Phase 1 now has its own locked dependencies.
The validator compiles the historical design interfaces and a usage probe against
Obsidian 1.11.4's public types, then runs Node HTTP contract tests.
It also runs 44 Codex protocol/safety/filesystem fixtures; these exercise refusal
of API authentication, unknown/exhausted included allowance, changed models/routes,
unexpected tools, invalid output, cancellation races, timeouts, redaction and
scratch cleanup. Filesystem failures are injected to verify safe stage/code
reporting and preservation of completed results. Diagnostic fixtures verify that
existing files are preserved and no client/model requests occur. They do not
authenticate or call a real model; injected failures do not reproduce Windows locks.

The HTTP tests use an in-process local fixture shaped like Ollama's documented
API. They exercise streaming, UTF-8/chunk boundaries, structured answer checking,
provider errors, incomplete responses, cancellation and refusal of remote model
metadata. They are not real model
inference or a functional Obsidian lesson. Servers close after tests.

The vault preparer only accepts a fresh path or a directory carrying its exact
marker. It preserves existing marked files and refuses an arbitrary existing
directory. The default is `/workspace/tutor-dev-vault-phase0`, separate from the
checkout and any primary vault. No plugin is installed in it during Phase 0.

## Required GPT subscription probe

See [official-interface findings and the smallest local test](GPT_SUBSCRIPTION_FEASIBILITY.md).
On October 11, 2026 UTC, the public CLI 0.162.1 reported cached ChatGPT login,
but real app-server startup failed with `runtime_read_only` before initialization.
Tutoring, structured output, streaming and cancellation remain unrun against GPT.
The [sanitized result](gpt-subscription-probe-result.json) records each stage.

For cloud tooling reproduction, `bash tools/phase0/install-codex.sh` installs the
pinned official CLI outside the checkout. Installation does not sign in or make
inference requests. The validator does not run the live probe automatically.

Latest full validation: strict compile passed; 10 HTTP fixtures and 44 Codex
fixtures passed, with 0 failures/skips. Desktop/live checks remain separate gates.

The overseer's Windows run used Node v24.20.0 and PowerShell and returned the
old ambiguous `report_write_failed` message. Probe 0.0.2 adds a filesystem-only
`--diagnose` mode. Its real Linux check passed. The user returned a Windows x64
Node v24.20.0 result observed at `2026-10-11T18:25:28.056Z`: all five filesystem
checks passed, with no Codex startup/authentication, credential reads or model
requests. The subsequent user-reported Windows status-only result at
`2026-10-11T18:29:33.243Z` passed with CLI 0.162.1: ChatGPT authentication,
app-server protocol, subscription account (plan type unknown), included usage
permission, authenticated model catalog selection and cleanup. It returned
`metadata_only`; tutoring, streaming, assessment and cancellation remain unrun.
The next check is the documented local live probe.
Use the [Windows diagnostic instructions](GPT_SUBSCRIPTION_FEASIBILITY.md#windows-failure-diagnose-before-another-live-run)
before repeating a live run. The named diagnostic report is not created;
sanitized JSON is printed to the terminal.

## Optional real Ollama probe

This optional probe does not validate the required GPT subscription path. That
path needs official-client authentication, a real tutoring turn, structured
assessment, integration controls, cancellation and quota/billing behavior checks.

Once a local Ollama service and a suitable model are installed:

```sh
node tools/phase0/ollama-live-probe.mjs --model YOUR_INSTALLED_MODEL
```

The script only accepts a loopback service and an explicitly selected model;
it checks model metadata for local weights and rejects remote-model metadata. It
does not pull models, sign in, start a service or call a cloud endpoint. It tests
a real streaming instructional turn and schema-constrained arithmetic output.
Pass status requires provider completion and a validated answer. A missing service
or missing model exits nonzero. This script was not run successfully in Phase 0.

## Desktop acceptance still required

Open the disposable vault in Obsidian on Windows; Linux acceptance is deferred. Phase 1 must test
actual plugin load/unload and restart. Phase 2 must test live editor edits, explicit
submission, interrupted streaming, closed-note updates and resuming sessions.
Phase 7 must test generated `.base` files with Bases enabled and disabled.

## Application test plan

- Core: runtime schema rejection, reference integrity, graph cycles, deterministic
  replay, assistance/confidence eligibility and rubric versioning.
- Storage: repeated imports, same-ID conflicts, torn writes, recovery, renames,
  copied IDs, malformed YAML, unknown schema versions and sync conflicts.
- Sessions: submit races, edited assessed responses, unsaved buffers, provider
  failures, interrupted turns and resume after restart.
- Providers: contract tests plus explicit optional real integrations; never equate
  a mock result with account authorization or teaching quality.
- Learning quality: fixed statistics/language response sets reviewed against
  rubrics; assess false mastery and assisted versus independent performance.

Use the selected runner's actual counts/exit status. Disabled/skipped/live-unrun
checks remain distinct from passing deterministic tests.

Probe 0.0.3 regression checks additionally accept normal user-message lifecycle
notifications and preserve rejection/redaction of command and unknown item types.
The user-reported Windows live run of 0.0.2 stopped with `unexpected_tool_attempt`;
its missing item-type diagnostics prevent confirming which event triggered it.
See the handoff and saved sanitized report. No live acceptance pass is claimed.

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
rerun is needed for this smoke-test gate. A–H and the bounded storage-only Phase 1
implementation were subsequently authorized. Current terms, authentication
lifecycle and production isolation remain unverified.

## Growth and context-selection acceptance

The owner requires bounded files and responsive retrieval as the learning vault
grows. Before accepting the storage/context implementation, test segment and
session rollover, oversize handling without silent truncation, incremental/full
replay equivalence, source-revision cache invalidation and bounded graph expansion.
Use synthetic catalogs/history at increasing sizes (proposed starting fixtures:
10,000 and 100,000 events), measuring Windows memory, cold/warm startup and targeted
retrieval. Choose actual limits/latency targets from measured results. Verify
ordinary interactions do not scan/send all history, and deleting derived caches
preserves authoritative evidence. No scale result is claimed yet.
