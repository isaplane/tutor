# Phase 3 startup source audit

Reviewed November 12, 2026 (America/New_York). Source-only follow-up to plugin
0.3.1 at `a0d609f2ea859bc29c325c4a6298455aef74b336`. The Codex source remains pinned
to `7a078f6bb4ce0dc2a81408b334ce52979d92c603` / CLI 0.162.1.
**No readiness gate is promoted.** The initial source-only review requested no
Windows test; the later [installation-only check](PHASE3_WINDOWS_LAUNCHER_CHECK.md)
is now ready and does not start app-server.

## Confirmed source findings

| Boundary | Pinned source evidence | Implication |
| --- | --- | --- |
| Initial configuration | [Startup config](https://github.com/openai/codex/blob/7a078f6bb4ce0dc2a81408b334ce52979d92c603/codex-rs/app-server/src/lib.rs#L546) is loaded before RPC initialization | A later metadata/config response cannot prevent earlier path reads |
| Instruction files | [Model instructions](https://github.com/openai/codex/blob/7a078f6bb4ce0dc2a81408b334ce52979d92c603/codex-rs/core/src/config/mod.rs#L4014) and [compact prompt](https://github.com/openai/codex/blob/7a078f6bb4ce0dc2a81408b334ce52979d92c603/codex-rs/core/src/config/mod.rs#L4090) are read while building config; the [file reader](https://github.com/openai/codex/blob/7a078f6bb4ce0dc2a81408b334ce52979d92c603/codex-rs/core/src/config/mod.rs#L4611) passes no sandbox | Inherited `model_instructions_file` / `experimental_compact_prompt_file` are startup read paths, independent of the later exact tutor prompt |
| Catalog files | [Catalog loader](https://github.com/openai/codex/blob/7a078f6bb4ce0dc2a81408b334ce52979d92c603/codex-rs/core/src/config/mod.rs#L2160) reads the configured file; [config construction](https://github.com/openai/codex/blob/7a078f6bb4ce0dc2a81408b334ce52979d92c603/codex-rs/core/src/config/mod.rs#L4105) invokes it | An inherited `model_catalog_json` is another pre-RPC read path |
| Plugin startup | [Config input](https://github.com/openai/codex/blob/7a078f6bb4ce0dc2a81408b334ce52979d92c603/codex-rs/core/src/config/mod.rs#L1734) passes the Plugins feature into the manager; the entire reviewed [warmup body](https://github.com/openai/codex/blob/7a078f6bb4ce0dc2a81408b334ce52979d92c603/codex-rs/core-plugins/src/manager.rs#L2814) is guarded by `plugins_enabled` | Existing `features.plugins=false` has concrete source support for suppressing these curated/upgrade/remote/featured warmups; their mere construction is not evidence they run |
| Skills watcher | [Constructor](https://github.com/openai/codex/blob/7a078f6bb4ce0dc2a81408b334ce52979d92c603/codex-rs/app-server/src/skills_watcher.rs#L38) starts an event loop; paths are registered separately, and [thread registration](https://github.com/openai/codex/blob/7a078f6bb4ce0dc2a81408b334ce52979d92c603/codex-rs/app-server/src/skills_watcher.rs#L92) returns without an environment | Constructing this watcher alone does not establish an inherited recursive scan; other registration paths still need review |
| Debug skip switch | The [standalone switch](https://github.com/openai/codex/blob/7a078f6bb4ce0dc2a81408b334ce52979d92c603/codex-rs/app-server/src/main.rs#L64) is compiled only with debug assertions | Do not add a release command using it. This does not negate the supported Plugins feature guard |
| CLI profiles | The pinned [subcommand filter](https://github.com/openai/codex/blob/7a078f6bb4ce0dc2a81408b334ce52979d92c603/codex-rs/cli/src/main.rs#L1886) excludes app-server; its [startup call](https://github.com/openai/codex/blob/7a078f6bb4ce0dc2a81408b334ce52979d92c603/codex-rs/cli/src/main.rs#L1282) passes default loader overrides | A scratch profile is not an established supported app-server isolation workaround for this pin |

The [current launcher](../src/providers/codex-process.ts) does not override those
three file selectors. Its `project_doc_max_bytes=0`, empty notifications, feature
flags, scratch cwd and read-only turn sandbox do not neutralize the identified
config reads. This is a concrete gap in the candidate boundary, **not evidence
that the owner's configuration points at a vault or that any vault was read**.
No owner configuration or credential file was inspected in this review.

Replacing these paths with empty placeholder files is not a validated solution:
the instruction reader rejects empty/whitespace content, and the catalog loader
requires a valid nonempty model catalog. Supplying later thread instructions does
not avoid the earlier reads. Strict config checks do not make valid inherited
file selectors inert. Config also invokes an agent-role loader before these
reads; its path handling remains an additional inventory item.

The reviewed feature table recognizes all fifteen current disabled keys.
`js_repl` is marked Removed, so its false value is compatibility-only and
cannot count as an effective prevention control. Turn tool registration remains
separate: [clock, sleep, token-budget and user-input tools](https://github.com/openai/codex/blob/7a078f6bb4ce0dc2a81408b334ce52979d92c603/codex-rs/core/src/tools/spec_plan.rs#L1244)
have conditions beyond the environment-tool set. No tools-free inference proof
is supplied by an empty `environments` list.

## Current official guidance and eligibility

The [advanced configuration guide](https://developers.openai.com/codex/config-advanced)
continues to describe layered user/project configuration and per-run overrides.
Profiles overlay base user configuration; current general profile examples are
not proof of support for the pinned app-server command.

The [plan-usage overview](https://developers.openai.com/siwc/token-sharing-open-source)
still documents an app-owned route for open-source/local applications.
The [Help Center article](https://help.openai.com/en/articles/20001542-using-your-chatgpt-plan-in-other-apps-and-sites)
now includes Business workspace/admin/credit distinctions. Neither an account
label nor a model catalog establishes included-use permission. No credit purchase,
opt-in, plan change, registration or provider/authentication switch was made.
The selected Codex-managed route's eligibility remains unverified; tutoring is
not declared prohibited.

The [authentication guide](https://developers.openai.com/codex/auth) still describes
shared CLI/extension login caching and automatic refresh. Its general forced-login
logout warning is not proof that this app-server startup path deletes credentials;
the inspected shared-manager constructor does not call the separately exported
restriction-enforcement function. Actual shared-cache lifecycle remains unverified.
Never call that enforcement helper or copy credentials as a diagnostic shortcut.

The general Terms URL returned a Europe-specific page in this review. It cannot
establish which agreement applies to the owner. The older dated terms observation
in [readiness](PHASE3_READINESS.md) is historical, not a new current legal finding.

## Next implementation, before a local test

1. Inventory all startup config paths and external-auth/provider selectors,
   including instruction/compact/catalog files and agent-role inputs. Establish a
   supported per-process policy that prevents unintended reads **before** config
   materialization, without changing HOME/CODEX_HOME or shared configuration.
   Do not assume a profile, an empty map/file, later prompt override or post-start
   config inspection supplies this policy.
2. Implement that policy behind the unchanged startup gate. Add meaningful
   negative fixtures for inherited file selectors and plugin warmups, with canary
   data only in owned synthetic directories. Test API/custom-route refusal,
   native cleanup and preservation of the shared-client authentication contract.
   Synthetic fixtures alone cannot verify the official Windows runtime.
3. When source evidence and runnable checks establish safe startup, request one
   short metadata-only Windows diagnostic with zero model requests. Only then
   test the real authentication lifecycle. Do not repeat the passed GPT smoke
   test or Phase 1/2 acceptance.
4. Keep inference blocked until eligibility, turn isolation and authentication
   gates are supported by evidence. Preserve real subscription failures as
   unverified until safely observed; never deliberately exhaust an account.

## Earlier source-only review's execution boundary

The attached executor failed capability discovery and shell commands returned
`No usable execution environment is available`. The status service separately
reported running/current configuration with no capabilities; retained diagnostic
history was absent. This discrepancy is not diagnosed as a network, credential,
repository or vault fault. No settings, network policy or credentials were changed.

GitHub confirmed the working branch at `a0d609f`. This source/document review uses
that immutable commit and pinned official source. Local uncommitted work, current
vault marker/path, installed CLI and processes could not be inspected this time.
No code, dependencies, bundle, settings or vault files changed; application
version stays 0.3.1. No new lint/typecheck/test/build/desktop/live result is claimed.
The 120-test/build and exact-marker deployment results remain October 18 evidence.

Document validation for this milestone: 64 repository-relative links across the six
changed Markdown files resolved against the fetched tree; whitespace/final-newline
checks and eight source-text assertions passed in the orchestration runtime. These
checks do not execute TypeScript, Rust, the CLI, Obsidian or application tests.

## After execution was restored

The follow-up pinned source inventory confirms an additional startup path:
[the agent-role loader](https://github.com/openai/codex/blob/7a078f6bb4ce0dc2a81408b334ce52979d92c603/codex-rs/agent-roles/src/loader.rs#L23)
walks every active config layer, reads declared role files and discovers each
layer's `agents` directory before merging roles. Its API receives no multi-agent
feature switch. [File reads](https://github.com/openai/codex/blob/7a078f6bb4ce0dc2a81408b334ce52979d92c603/codex-rs/agent-roles/src/loader.rs#L219)
use no sandbox. CLI overrides are another layer, so replacing a later role value
cannot prevent reads from earlier layers. The
[TOML merge](https://github.com/openai/codex/blob/7a078f6bb4ce0dc2a81408b334ce52979d92c603/codex-rs/config/src/merge.rs#L90)
merges maps recursively; an empty map is not a clearing operation. Neutralizing
only the three file selectors would therefore be incomplete. No supported
release CLI control has been established to skip these paths while preserving
the shared authentication home. The startup gate remains unverified/blocked.

Independent 0.3.2 work now owns cancellation of pending utilities/connections and
waits for cleanup on Disconnect/unload/path changes. Linux lint/typecheck/build
and 133 tests passed; the
[real utility diagnostic](phase3-cloud-preflight-0.3.2.json) passed without
app-server/auth/model requests. These results close lifecycle implementation
gaps, not the startup boundary above or real Windows authentication. The existing
checkout, actual separate vault and exact marker were inspected after restoration;
[the current handoff](HANDOFF.md) records their changed state and fresh evidence.

## Current-release follow-up

On November 12, 2026 (America/New_York), read the official
[0.167.2 release](https://github.com/openai/codex/releases/tag/rust-v0.167.2) and
source at `ce21072c90d32c40af7a55b60b2fb35c84a43a6a`. This is a source-only comparison,
not an installed upgrade or execution result. The production pin stays 0.162.1.

- [The public app-server CLI](https://github.com/openai/codex/blob/ce21072c90d32c40af7a55b60b2fb35c84a43a6a/codex-rs/cli/src/main.rs#L1257)
  adds `--print-startup-config` but still passes default loader overrides to both
  that command and normal app-server startup. The internal ignore-user-config
  loader option is not thereby exposed as a supported release CLI boundary.
- [Printing startup config](https://github.com/openai/codex/blob/ce21072c90d32c40af7a55b60b2fb35c84a43a6a/codex-rs/app-server/src/startup_config.rs#L112)
  constructs ConfigManager and calls `load_managed_startup_config` before returning
  JSON. It is not a no-config/no-auth utility. Its optional startup sign-out path
  changes managed authentication; neither path was run or added to diagnostics.
- [Current config materialization](https://github.com/openai/codex/blob/ce21072c90d32c40af7a55b60b2fb35c84a43a6a/codex-rs/core/src/config/mod.rs#L4034)
  still calls the role loader; instruction/compact/catalog reads remain at lines
  4229, 4306 and 4317. [The role loader](https://github.com/openai/codex/blob/ce21072c90d32c40af7a55b60b2fb35c84a43a6a/codex-rs/agent-roles/src/loader.rs#L23)
  still processes active layers before merging and has no multi-agent feature
  argument. [Its role-file reads](https://github.com/openai/codex/blob/ce21072c90d32c40af7a55b60b2fb35c84a43a6a/codex-rs/agent-roles/src/loader.rs#L224)
  still use no sandbox. An upgrade alone is not a demonstrated fix.

The official [plan OAuth inference guide](https://developers.openai.com/siwc/token-sharing-open-source/models-and-inference)
also documents direct subscription-OAuth calls to public `/v1/responses` without
app-server. This could avoid an agent runtime, but requires a deliberate revision
of the accepted official-client-owned credentials contract, fresh app-specific
consent, protected per-machine credentials/renewal and verified included-use
semantics. General scope availability does not attest those gates. No registration,
login, copied tokens, provider/API fallback or architecture switch was made.

Independent diagnostic v2 now compares bounded selected-root bytes around the
safe version/schema utilities and fails on added, changed or missing files. The
[real Linux report](phase3-cloud-installation-preservation.json) passed cleanup
and preserved 65 current fixture files. A
[short Windows installation test](PHASE3_WINDOWS_LAUNCHER_CHECK.md) is ready for
one machine first. It supplies new native utility evidence only; startup/turn
isolation, eligibility and real Windows authentication remain unverified.
